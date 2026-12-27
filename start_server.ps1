param(
    [int]$Port = 8080
)

$ErrorActionPreference = "Stop"
$RootDir = [System.IO.Path]::GetFullPath($PSScriptRoot)

$MimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".csv"  = "text/csv; charset=utf-8"
    ".svg"  = "image/svg+xml"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".webp" = "image/webp"
    ".ico"  = "image/x-icon"
    ".md"   = "text/markdown; charset=utf-8"
}

$Listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $Port)
$Listener.Start()

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Price Detective - Server Jaringan Aktif (Port $Port)" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Akses dari PC ini:"
Write-Host "  -> http://localhost:$Port/" -ForegroundColor Yellow
Write-Host "  -> http://localhost:$Port/alur-uji-coba.html" -ForegroundColor Yellow
Write-Host ""
Write-Host "Akses dari perangkat lain (HP / Laptop) di Wi-Fi / Hotspot yang sama:"

$LocalIPs = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -ne "127.0.0.1" -and $_.IPAddress -notlike "169.254.*" } |
    Select-Object -ExpandProperty IPAddress -Unique

if ($LocalIPs) {
    foreach ($ip in $LocalIPs) {
        Write-Host "  -> http://${ip}:$Port/" -ForegroundColor Green
    }
} else {
    Write-Host "  (Cek IPv4 Anda dengan perintah 'ipconfig' di CMD)" -ForegroundColor Gray
}

Write-Host ""
Write-Host "Tips beda jaringan (Internet): teruskan port $Port via VS Code Ports (Public),"
Write-Host "cloudflared tunnel --url http://localhost:$Port, atau deploy ke Netlify/GitHub Pages."
Write-Host "Tekan Ctrl+C untuk menghentikan server."
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

try {
    while ($true) {
        $Client = $Listener.AcceptTcpClient()
        try {
            $Stream = $Client.GetStream()
            $Stream.ReadTimeout = 5000
            $Reader = New-Object System.IO.StreamReader($Stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)

            $RequestLine = $Reader.ReadLine()
            if ([string]::IsNullOrWhiteSpace($RequestLine)) {
                $Client.Close()
                continue
            }

            # Drain HTTP headers
            while ($true) {
                $HeaderLine = $Reader.ReadLine()
                if ([string]::IsNullOrEmpty($HeaderLine)) { break }
            }

            $Parts = $RequestLine.Split(" ")
            $Method = if ($Parts.Length -ge 1) { $Parts[0].ToUpperInvariant() } else { "GET" }
            $RawUrl = if ($Parts.Length -ge 2) { $Parts[1] } else { "/" }

            if ($Method -ne "GET" -and $Method -ne "HEAD") {
                $BodyBytes = [System.Text.Encoding]::UTF8.GetBytes("405 Method Not Allowed")
                $HeaderText = "HTTP/1.1 405 Method Not Allowed`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($BodyBytes.Length)`r`nConnection: close`r`n`r`n"
                $HeaderBytes = [System.Text.Encoding]::ASCII.GetBytes($HeaderText)
                $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
                $Stream.Write($BodyBytes, 0, $BodyBytes.Length)
                $Client.Close()
                continue
            }

            $CleanPath = $RawUrl.Split("?")[0]
            $CleanPath = [System.Uri]::UnescapeDataString($CleanPath).TrimStart("/")
            if ([string]::IsNullOrWhiteSpace($CleanPath)) {
                $CleanPath = "index.html"
            }

            # Normalize slashes & guard against path traversal
            $RelativeOsPath = $CleanPath -replace "/", "\"
            $TargetPath = [System.IO.Path]::GetFullPath((Join-Path $RootDir $RelativeOsPath))

            if (-not $TargetPath.StartsWith($RootDir, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $TargetPath -PathType Leaf)) {
                $NotFoundBytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
                $HeaderText = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($NotFoundBytes.Length)`r`nConnection: close`r`n`r`n"
                $HeaderBytes = [System.Text.Encoding]::ASCII.GetBytes($HeaderText)
                $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
                if ($Method -ne "HEAD") {
                    $Stream.Write($NotFoundBytes, 0, $NotFoundBytes.Length)
                }
                $Client.Close()
                continue
            }

            $Ext = [System.IO.Path]::GetExtension($TargetPath).ToLowerInvariant()
            $ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
            $FileBytes = [System.IO.File]::ReadAllBytes($TargetPath)

            $ResponseHeaders = "HTTP/1.1 200 OK`r`n" +
                "Content-Type: $ContentType`r`n" +
                "Content-Length: $($FileBytes.Length)`r`n" +
                "X-Content-Type-Options: nosniff`r`n" +
                "X-Frame-Options: DENY`r`n" +
                "Referrer-Policy: no-referrer`r`n" +
                "Cache-Control: no-cache`r`n" +
                "Connection: close`r`n`r`n"

            $HeaderBytes = [System.Text.Encoding]::ASCII.GetBytes($ResponseHeaders)
            $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
            if ($Method -ne "HEAD") {
                $Stream.Write($FileBytes, 0, $FileBytes.Length)
            }
            $Stream.Flush()
        } catch {
            # Ignore client disconnect errors cleanly
        } finally {
            $Client.Close()
        }
    }
} finally {
    $Listener.Stop()
}

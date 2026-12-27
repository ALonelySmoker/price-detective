# Panduan Akses Multi-Perangkat & Beda Jaringan — Price Detective

Aplikasi **Price Detective** sudah menggunakan path relatif dan Content-Security-Policy berbasis `'self'`, sehingga dapat diakses dari perangkat dan jaringan mana pun tanpa mengubah kode.

---

## Skenario 1 — Beda Perangkat, Jaringan Sama (Wi-Fi / Hotspot HP yang Sama)

Cocok untuk menguji langsung dari HP/tablet/laptop teman yang terhubung ke Wi-Fi atau hotspot yang sama dengan PC Anda.

1. Klik dua kali **[jalankan_server_jaringan.bat](jalankan_server_jaringan.bat)** (atau jalankan `powershell -ExecutionPolicy Bypass -File start_server.ps1 -Port 8080`).
2. Server akan mengikat ke semua antarmuka jaringan (`0.0.0.0:8080`) **tanpa memerlukan hak Administrator** dan langsung menampilkan alamat IP laptop Anda di terminal, misalnya:
   ```text
   Akses dari perangkat lain (HP / Laptop) di Wi-Fi / Hotspot yang sama:
     -> http://192.168.1.15:8080/
   ```
3. Jika muncul popup **Windows Defender Firewall**, centang **Private networks** lalu klik **Allow access**.
4. Buka browser di HP/laptop lain (pastikan berada di Wi-Fi/hotspot yang sama), lalu ketik alamat `http://<IP-Laptop>:8080/` (atau `http://<IP-Laptop>:8080/alur-uji-coba.html`).

---

## Skenario 2 — Beda Perangkat & Beda Jaringan (Internet / Kuota Seluler / Lokasi Berbeda)

Jika HP memakai kuota seluler atau dosen/anggota tim mengakses dari jaringan internet yang berbeda, gunakan salah satu dari dua metode berikut:

### Cara A: Hosting HTTPS Gratis Permanen *(Paling Direkomendasikan)*
Konfigurasi keamanan dan header HTTP sudah disiapkan di proyek ini (`netlify.toml`, `vercel.json`, `.nojekyll`):

1. **Netlify Drop (Tercepat, Tanpa Git/CLI, ~10 detik)**
   - Buka https://app.netlify.com/drop
   - Seret (*drag-and-drop*) seluruh folder `d:\projek aoll` ke halaman tersebut.
   - Netlify otomatis membaca `netlify.toml` dan memberi link HTTPS publik (misal `https://price-detective-tim.netlify.app`) yang langsung bisa dibuka dari HP/laptop mana pun di seluruh dunia.
2. **GitHub Pages**
   - Upload seluruh file proyek ke repository GitHub (`.nojekyll` sudah tersedia).
   - Masuk ke **Settings → Pages → Build and deployment → Deploy from a branch** (`main` / `root`).
   - Dapatkan link publik `https://<username>.github.io/<nama-repo>/`.
3. **Vercel / Cloudflare Pages**
   - Import folder/repo proyek ini; file `vercel.json` sudah siap dipakai.

### Cara B: Tunnel Sementara dari Laptop (Tanpa Upload ke Hosting)
Cocok saat Anda sedang presentasi live dan ingin mengekspose server lokal dari laptop ke jaringan internet sementara:

1. Jalankan **[jalankan_server_jaringan.bat](jalankan_server_jaringan.bat)** (port `8080`).
2. Teruskan port `8080` ke internet memakai salah satu alat berikut:
   - **VS Code Port Forwarding**: Buka tab **PORTS** di panel bawah VS Code → **Forward a Port** → ketik `8080` → klik kanan pada kolom **Visibility** → ubah dari *Private* ke **Public** → bagikan URL `https://...-8080.asse.devtunnels.ms`.
   - **Cloudflare Quick Tunnel** (jika `cloudflared` terpasang):
     ```bash
     cloudflared tunnel --url http://localhost:8080
     ```
     Salin URL `https://*.trycloudflare.com` yang muncul di terminal dan buka dari perangkat mana saja.

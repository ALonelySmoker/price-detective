#!/usr/bin/env python3
"""
Price Detective — Batch Image Optimizer & Security Sanitizer (Module 2 & 4)
Sesuai Proposal CBK2CAB3 Sistem Multimedia (Teknologi: Python · Pillow)

Fitur:
- Validasi berkas gambar asli (bukan sekadar ekstensi)
- Resize proporsional (maksimal 480x480 px)
- Hapus seluruh metadata EXIF (privasi & keamanan)
- Simpan ke WebP (fallback JPEG) dengan kualitas 80
- Gunakan nama berkas acak (UUID hex) untuk mencegah path traversal
- Hitung persentase pengurangan ukuran dan catat laporan ke JSON
"""

import argparse
import json
import os
import secrets
from pathlib import Path

from PIL import Image, ImageOps


ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def optimize_directory(input_dir: Path, output_dir: Path, max_dim: int = 480, quality: int = 80) -> list[dict]:
    output_dir.mkdir(parents=True, exist_ok=True)
    report = []

    for entry in sorted(input_dir.iterdir()):
        if not entry.is_file():
            continue

        orig_bytes = entry.stat().st_size
        if orig_bytes == 0:
            report.append({"original_file": entry.name, "status": "REJECTED", "reason": "Berkas kosong"})
            continue

        try:
            with Image.open(entry) as img:
                img.verify()

            with Image.open(entry) as img:
                if img.format not in ALLOWED_FORMATS:
                    report.append({
                        "original_file": entry.name,
                        "status": "REJECTED",
                        "reason": f"Format tidak diizinkan: {img.format}"
                    })
                    continue

                # Terapkan orientasi EXIF jika ada, lalu buang semua metadata EXIF
                clean_img = ImageOps.exif_transpose(img)
                if clean_img.mode not in ("RGB", "RGBA"):
                    clean_img = clean_img.convert("RGB")

                orig_w, orig_h = clean_img.size
                clean_img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
                new_w, new_h = clean_img.size

                # Salin pixel ke Image baru tanpa info/exif agar 100% bersih
                stripped = Image.new(clean_img.mode, clean_img.size)
                stripped.putdata(list(clean_img.getdata()))

                safe_name = f"pd_{secrets.token_hex(8)}.webp"
                out_path = output_dir / safe_name

                try:
                    stripped.save(out_path, format="WEBP", quality=quality, method=6)
                except OSError:
                    safe_name = f"pd_{secrets.token_hex(8)}.jpg"
                    out_path = output_dir / safe_name
                    stripped.convert("RGB").save(out_path, format="JPEG", quality=quality, optimize=True)

                comp_bytes = out_path.stat().st_size
                reduction_pct = ((orig_bytes - comp_bytes) / orig_bytes) * 100.0

                report.append({
                    "original_file": entry.name,
                    "safe_output_file": safe_name,
                    "status": "OK",
                    "dimensions_before": f"{orig_w}x{orig_h}",
                    "dimensions_after": f"{new_w}x{new_h}",
                    "bytes_before": orig_bytes,
                    "bytes_after": comp_bytes,
                    "reduction_pct": round(reduction_pct, 2),
                    "meets_target_50pct": reduction_pct >= 50.0,
                    "exif_removed": True
                })
        except Exception as exc:
            report.append({"original_file": entry.name, "status": "REJECTED", "reason": str(exc)})

    report_path = output_dir / "compression_report.json"
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)

    return report


def main():
    parser = argparse.ArgumentParser(description="Price Detective Batch Image Optimizer (Pillow)")
    parser.add_argument("--input", default="assets/raw", help="Folder gambar mentah")
    parser.add_argument("--output", default="assets/optimized", help="Folder output terkompresi")
    parser.add_argument("--max-dim", type=int, default=480, help="Dimensi maksimal (px)")
    parser.add_argument("--quality", type=int, default=80, help="Kualitas kompresi WebP/JPEG (1-100)")
    args = parser.parse_args()

    in_dir = Path(args.input)
    out_dir = Path(args.output)
    if not in_dir.exists():
        print(f"Folder input tidak ditemukan: {in_dir}")
        return

    results = optimize_directory(in_dir, out_dir, args.max_dim, args.quality)
    ok_count = sum(1 for r in results if r.get("status") == "OK")
    print(f"Selesai memproses {len(results)} berkas ({ok_count} berhasil). Laporan disimpan di {out_dir / 'compression_report.json'}")


if __name__ == "__main__":
    main()

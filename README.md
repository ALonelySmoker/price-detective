# Price Detective — Sistem Multimedia Interaktif Visualisasi & Deteksi Keawajaran Harga E-Commerce

Proyek Tugas Besar **CBK2CAB3 · Sistem Multimedia** — Telkom University (Informatika).

## Tim Penyusun
| Nama | NIM | Peran Utama | Tanggung Jawab |
| :--- | :--- | :--- | :--- |
| **Nandya Zahra Anrico** | 103032500001 | Data & Validasi | Dataset, pembersihan, perhitungan median & persentase |
| **Putri Aulia Nurazmi** | 103032500072 | Pengolahan Gambar | Resize, kompresi, pencatatan ukuran sebelum & sesudah |
| **Farrel Rajendra Labdajaya** | 103032500079 | Antarmuka & Grafik | Kartu produk, filter, indikator harga, grafik tren |
| **Reihan Vincent Paendong** | 103032500124 | Keamanan, Pengujian & Dokumentasi | Validasi input & berkas, pengujian, laporan, video |

## Empat Modul Utama
1. **Akuisisi & Pengolahan Data Multi-E-Commerce (`js/data-engine.js`)**
   - Mendukung data barang dari berbagai e-commerce (**Tokopedia, Shopee, Lazada, Blibli, TikTok Shop**) via impor **CSV / JSON** maupun **Form Input Barang Multi-E-Commerce + Kompresi Foto Otomatis**.
   - Validasi & karantina otomatis untuk harga kosong, negatif/nol, non-numerik, tanggal tidak valid, tautan berbahaya (`javascript:`), dan duplikat pengamatan.
   - Perhitungan **Median Pembanding** dan **Penyimpangan (%)**:
     $$\text{Penyimpangan (\%)} = \frac{\text{harga produk} - \text{median pembanding}}{\text{median pembanding}} \times 100\%$$
   - Deteksi **Risiko Diskon Palsu** dengan membandingkan klaim `harga_coret` terhadap riwayat harga & median pasar.
2. **Kompresi & Optimasi Foto Produk (`js/image-engine.js` & `scripts/optimize_images.py`)**
   - Setiap foto barang yang diunggah saat input produk (maupun di Lab Kompresi) otomatis di-resize proporsional (default 480 px) dan dikonversi ke **WebP / JPEG kualitas 80**.
   - Pengukuran ukuran sebelum & sesudah dengan target penghematan minimal **50%**:
     $$\text{Pengurangan ukuran (\%)} = \frac{\text{ukuran awal} - \text{ukuran hasil}}{\text{ukuran awal}} \times 100\%$$
   - Foto hasil kompresi langsung terpasang pada kartu perbandingan e-commerce beserta bukti ukuran dan status EXIF bersih.
3. **Distribusi & Visualisasi Interaktif (`index.html`, `css/styles.css`, `js/chart-engine.js`, `js/app.js`)**
   - Antarmuka responsif desktop & ponsel dengan mode terang dan mode gelap.
   - Meteran **Indikator Keawajaran Harga** (*Worth It / Wajar / Kemahalan*), kartu perbandingan lintas e-commerce (dengan badge Tokopedia/Shopee/Lazada/Blibli/TikTok Shop & track `-20% | median | +20%`), filter kategori/produk/e-commerce/toko/status, lazy loading gambar, dan grafik riwayat harga **Chart.js** (dengan fallback SVG offline).
   - **Guardrails Etis**: Selalu menampilkan sumber e-commerce dan tanggal pengamatan, tidak membuat tren palsu jika titik waktu $\le 1$, dan menampilkan peringatan jika toko pembanding $< 2$.
4. **Keamanan & Pengujian Otomatis (`js/security-tests.js`)**
   - Sanitasi teks berbasis `textContent` & `escapeHtml()` (anti-XSS) dan validasi tautan `https://`/`http://` saja.
   - Validasi header biner (*magic bytes*) gambar untuk menolak berkas palsu.
   - Penghapusan metadata EXIF & penamaan berkas acak aman (`pd_<hex>.webp`).
   - Suite uji otomatis **8 skenario terukur** langsung di tab **Keamanan & Pengujian**.

## Cara Menjalankan
Aplikasi dirancang **zero-build** dan berjalan mulus dengan dua cara:
1. **Langsung buka** `index.html` di browser modern (Chrome, Edge, Firefox) — bekerja penuh baik online maupun offline.
2. Atau jalankan lewat local web server (misal VS Code *Live Server* atau `python -m http.server 8000` di folder proyek).

Untuk menjalankan pipeline kompresi batch Python (opsional jika Python + Pillow terpasang):
```bash
pip install pillow
python scripts/optimize_images.py --input assets/raw --output assets/optimized --max-dim 480 --quality 80
```

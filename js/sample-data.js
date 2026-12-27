/**
 * Built-in Multi-E-Commerce sample datasets (10 everyday products, 59 observations)
 * & high-resolution product artwork generator.
 * 100% synced with data/sample_products.json and data/sample_products.csv.
 */
window.PriceDetectiveData = (() => {
  const ECOMMERCE_PLATFORMS = ["Tokopedia", "Shopee", "Lazada", "Blibli", "TikTok Shop"];

  const SAMPLE_DATASET = [
    { id: "PD-001", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko A Official", harga: 259000, harga_coret: 329000, tanggal: "2026-10-01", sumber: "Tokopedia · Toko A Official", url_produk: "https://www.tokopedia.com/contoh-toko-a/earbuds-x1", gambar: "earbuds", gambar_nama_acak: "pd_4a91c20b7e1288d1.webp", ukuran_awal_kb: 184.2, ukuran_kompres_kb: 38.4 },
    { id: "PD-002", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko A Official", harga: 249000, harga_coret: 329000, tanggal: "2026-10-10", sumber: "Tokopedia · Toko A Official", url_produk: "https://www.tokopedia.com/contoh-toko-a/earbuds-x1", gambar: "earbuds", gambar_nama_acak: "pd_4a91c20b7e1288d1.webp", ukuran_awal_kb: 184.2, ukuran_kompres_kb: 38.4 },
    { id: "PD-003", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko A Official", harga: 239000, harga_coret: 299000, tanggal: "2026-10-20", sumber: "Tokopedia · Toko A Official", url_produk: "https://www.tokopedia.com/contoh-toko-a/earbuds-x1", gambar: "earbuds", gambar_nama_acak: "pd_4a91c20b7e1288d1.webp", ukuran_awal_kb: 184.2, ukuran_kompres_kb: 38.4 },
    { id: "PD-004", ecommerce: "Shopee", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko B Store", harga: 275000, harga_coret: 349000, tanggal: "2026-10-01", sumber: "Shopee · Toko B Store", url_produk: "https://shopee.co.id/contoh-toko-b-earbuds-x1", gambar: "earbuds", gambar_nama_acak: "pd_7c18f03d44a910e2.webp", ukuran_awal_kb: 196.0, ukuran_kompres_kb: 41.2 },
    { id: "PD-005", ecommerce: "Shopee", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko B Store", harga: 275000, harga_coret: 349000, tanggal: "2026-10-10", sumber: "Shopee · Toko B Store", url_produk: "https://shopee.co.id/contoh-toko-b-earbuds-x1", gambar: "earbuds", gambar_nama_acak: "pd_7c18f03d44a910e2.webp", ukuran_awal_kb: 196.0, ukuran_kompres_kb: 41.2 },
    { id: "PD-006", ecommerce: "Shopee", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko B Store", harga: 269000, harga_coret: 349000, tanggal: "2026-10-20", sumber: "Shopee · Toko B Store", url_produk: "https://shopee.co.id/contoh-toko-b-earbuds-x1", gambar: "earbuds", gambar_nama_acak: "pd_7c18f03d44a910e2.webp", ukuran_awal_kb: 196.0, ukuran_kompres_kb: 41.2 },
    { id: "PD-007", ecommerce: "Lazada", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko C Mall", harga: 199000, harga_coret: null, tanggal: "2026-10-01", sumber: "Lazada · Toko C Mall", url_produk: "https://www.lazada.co.id/contoh-toko-c-earbuds-x1", gambar: "earbuds", gambar_nama_acak: "pd_92e3b17a55c820f4.webp", ukuran_awal_kb: 172.5, ukuran_kompres_kb: 35.8 },
    { id: "PD-008", ecommerce: "Lazada", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko C Mall", harga: 215000, harga_coret: null, tanggal: "2026-10-10", sumber: "Lazada · Toko C Mall", url_produk: "https://www.lazada.co.id/contoh-toko-c-earbuds-x1", gambar: "earbuds", gambar_nama_acak: "pd_92e3b17a55c820f4.webp", ukuran_awal_kb: 172.5, ukuran_kompres_kb: 35.8 },
    { id: "PD-009", ecommerce: "Lazada", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko C Mall", harga: 229000, harga_coret: null, tanggal: "2026-10-20", sumber: "Lazada · Toko C Mall", url_produk: "https://www.lazada.co.id/contoh-toko-c-earbuds-x1", gambar: "earbuds", gambar_nama_acak: "pd_92e3b17a55c820f4.webp", ukuran_awal_kb: 172.5, ukuran_kompres_kb: 35.8 },

    { id: "PD-010", ecommerce: "Tokopedia", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "Urban Official", harga: 790000, harga_coret: 1200000, tanggal: "2026-05-15", sumber: "Tokopedia · Urban Official", url_produk: "https://www.tokopedia.com/urban-official/sepatu-stride", gambar: "shoes", gambar_nama_acak: "pd_11d4a89c22f107a9.webp", ukuran_awal_kb: 248.6, ukuran_kompres_kb: 49.2 },
    { id: "PD-011", ecommerce: "Tokopedia", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "Urban Official", harga: 795000, harga_coret: 1200000, tanggal: "2026-06-15", sumber: "Tokopedia · Urban Official", url_produk: "https://www.tokopedia.com/urban-official/sepatu-stride", gambar: "shoes", gambar_nama_acak: "pd_11d4a89c22f107a9.webp", ukuran_awal_kb: 248.6, ukuran_kompres_kb: 49.2 },
    { id: "PD-012", ecommerce: "Tokopedia", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "Urban Official", harga: 795000, harga_coret: 1200000, tanggal: "2026-07-15", sumber: "Tokopedia · Urban Official", url_produk: "https://www.tokopedia.com/urban-official/sepatu-stride", gambar: "shoes", gambar_nama_acak: "pd_11d4a89c22f107a9.webp", ukuran_awal_kb: 248.6, ukuran_kompres_kb: 49.2 },
    { id: "PD-013", ecommerce: "Tokopedia", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "Urban Official", harga: 800000, harga_coret: 1200000, tanggal: "2026-08-15", sumber: "Tokopedia · Urban Official", url_produk: "https://www.tokopedia.com/urban-official/sepatu-stride", gambar: "shoes", gambar_nama_acak: "pd_11d4a89c22f107a9.webp", ukuran_awal_kb: 248.6, ukuran_kompres_kb: 49.2 },
    { id: "PD-014", ecommerce: "Tokopedia", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "Urban Official", harga: 799000, harga_coret: 1200000, tanggal: "2026-09-15", sumber: "Tokopedia · Urban Official", url_produk: "https://www.tokopedia.com/urban-official/sepatu-stride", gambar: "shoes", gambar_nama_acak: "pd_11d4a89c22f107a9.webp", ukuran_awal_kb: 248.6, ukuran_kompres_kb: 49.2 },
    { id: "PD-015", ecommerce: "Tokopedia", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "Urban Official", harga: 800000, harga_coret: 1200000, tanggal: "2026-10-20", sumber: "Tokopedia · Urban Official", url_produk: "https://www.tokopedia.com/urban-official/sepatu-stride", gambar: "shoes", gambar_nama_acak: "pd_11d4a89c22f107a9.webp", ukuran_awal_kb: 248.6, ukuran_kompres_kb: 49.2 },
    { id: "PD-016", ecommerce: "Shopee", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "RunnerHub ID", harga: 785000, harga_coret: 850000, tanggal: "2026-06-15", sumber: "Shopee · RunnerHub ID", url_produk: "https://shopee.co.id/runnerhub-sepatu-stride", gambar: "shoes", gambar_nama_acak: "pd_3b82e14f90a312c8.webp", ukuran_awal_kb: 232.0, ukuran_kompres_kb: 46.1 },
    { id: "PD-017", ecommerce: "Shopee", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "RunnerHub ID", harga: 780000, harga_coret: 850000, tanggal: "2026-08-15", sumber: "Shopee · RunnerHub ID", url_produk: "https://shopee.co.id/runnerhub-sepatu-stride", gambar: "shoes", gambar_nama_acak: "pd_3b82e14f90a312c8.webp", ukuran_awal_kb: 232.0, ukuran_kompres_kb: 46.1 },
    { id: "PD-018", ecommerce: "Shopee", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "RunnerHub ID", harga: 779000, harga_coret: 850000, tanggal: "2026-10-20", sumber: "Shopee · RunnerHub ID", url_produk: "https://shopee.co.id/runnerhub-sepatu-stride", gambar: "shoes", gambar_nama_acak: "pd_3b82e14f90a312c8.webp", ukuran_awal_kb: 232.0, ukuran_kompres_kb: 46.1 },
    { id: "PD-019", ecommerce: "Blibli", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "SportZone Pro", harga: 825000, harga_coret: 900000, tanggal: "2026-06-15", sumber: "Blibli · SportZone Pro", url_produk: "https://www.blibli.com/p/sepatu-urban-stride", gambar: "shoes", gambar_nama_acak: "pd_5e71d32a88b409e3.webp", ukuran_awal_kb: 240.4, ukuran_kompres_kb: 48.0 },
    { id: "PD-020", ecommerce: "Blibli", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "SportZone Pro", harga: 820000, harga_coret: 900000, tanggal: "2026-08-15", sumber: "Blibli · SportZone Pro", url_produk: "https://www.blibli.com/p/sepatu-urban-stride", gambar: "shoes", gambar_nama_acak: "pd_5e71d32a88b409e3.webp", ukuran_awal_kb: 240.4, ukuran_kompres_kb: 48.0 },
    { id: "PD-021", ecommerce: "Blibli", kategori: "Fashion & Olahraga", produk: "Sepatu Lari Urban Stride", toko: "SportZone Pro", harga: 835000, harga_coret: 950000, tanggal: "2026-10-20", sumber: "Blibli · SportZone Pro", url_produk: "https://www.blibli.com/p/sepatu-urban-stride", gambar: "shoes", gambar_nama_acak: "pd_5e71d32a88b409e3.webp", ukuran_awal_kb: 240.4, ukuran_kompres_kb: 48.0 },

    { id: "PD-022", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Keyboard Mekanikal K8 Pro", toko: "KeyCraft ID", harga: 899000, harga_coret: 999000, tanggal: "2026-09-01", sumber: "Tokopedia · KeyCraft ID", url_produk: "https://www.tokopedia.com/keycraft/k8-pro", gambar: "keyboard", gambar_nama_acak: "pd_6c20a14e77d190b5.webp", ukuran_awal_kb: 218.0, ukuran_kompres_kb: 44.5 },
    { id: "PD-023", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Keyboard Mekanikal K8 Pro", toko: "KeyCraft ID", harga: 899000, harga_coret: 999000, tanggal: "2026-10-01", sumber: "Tokopedia · KeyCraft ID", url_produk: "https://www.tokopedia.com/keycraft/k8-pro", gambar: "keyboard", gambar_nama_acak: "pd_6c20a14e77d190b5.webp", ukuran_awal_kb: 218.0, ukuran_kompres_kb: 44.5 },
    { id: "PD-024", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Keyboard Mekanikal K8 Pro", toko: "KeyCraft ID", harga: 889000, harga_coret: 999000, tanggal: "2026-10-20", sumber: "Tokopedia · KeyCraft ID", url_produk: "https://www.tokopedia.com/keycraft/k8-pro", gambar: "keyboard", gambar_nama_acak: "pd_6c20a14e77d190b5.webp", ukuran_awal_kb: 218.0, ukuran_kompres_kb: 44.5 },
    { id: "PD-025", ecommerce: "Shopee", kategori: "Elektronik", produk: "Keyboard Mekanikal K8 Pro", toko: "SwitchLab", harga: 910000, harga_coret: null, tanggal: "2026-09-01", sumber: "Shopee · SwitchLab", url_produk: "https://shopee.co.id/switchlab-k8-pro", gambar: "keyboard", gambar_nama_acak: "pd_8f13c55a01e722d0.webp", ukuran_awal_kb: 205.3, ukuran_kompres_kb: 42.0 },
    { id: "PD-026", ecommerce: "Shopee", kategori: "Elektronik", produk: "Keyboard Mekanikal K8 Pro", toko: "SwitchLab", harga: 905000, harga_coret: null, tanggal: "2026-10-01", sumber: "Shopee · SwitchLab", url_produk: "https://shopee.co.id/switchlab-k8-pro", gambar: "keyboard", gambar_nama_acak: "pd_8f13c55a01e722d0.webp", ukuran_awal_kb: 205.3, ukuran_kompres_kb: 42.0 },
    { id: "PD-027", ecommerce: "Shopee", kategori: "Elektronik", produk: "Keyboard Mekanikal K8 Pro", toko: "SwitchLab", harga: 899000, harga_coret: null, tanggal: "2026-10-20", sumber: "Shopee · SwitchLab", url_produk: "https://shopee.co.id/switchlab-k8-pro", gambar: "keyboard", gambar_nama_acak: "pd_8f13c55a01e722d0.webp", ukuran_awal_kb: 205.3, ukuran_kompres_kb: 42.0 },
    { id: "PD-028", ecommerce: "Blibli", kategori: "Elektronik", produk: "Keyboard Mekanikal K8 Pro", toko: "SetupStation", harga: 849000, harga_coret: null, tanggal: "2026-09-01", sumber: "Blibli · SetupStation", url_produk: "https://www.blibli.com/p/setupstation-k8-pro", gambar: "keyboard", gambar_nama_acak: "pd_2d94e61b33c481f7.webp", ukuran_awal_kb: 212.1, ukuran_kompres_kb: 43.2 },
    { id: "PD-029", ecommerce: "Blibli", kategori: "Elektronik", produk: "Keyboard Mekanikal K8 Pro", toko: "SetupStation", harga: 859000, harga_coret: null, tanggal: "2026-10-20", sumber: "Blibli · SetupStation", url_produk: "https://www.blibli.com/p/setupstation-k8-pro", gambar: "keyboard", gambar_nama_acak: "pd_2d94e61b33c481f7.webp", ukuran_awal_kb: 212.1, ukuran_kompres_kb: 43.2 },
    { id: "PD-030", ecommerce: "TikTok Shop", kategori: "Elektronik", produk: "Keyboard Mekanikal K8 Pro", toko: "MegaGadget Ekstrem", harga: 1850000, harga_coret: 2200000, tanggal: "2026-10-01", sumber: "TikTok Shop · MegaGadget Ekstrem", url_produk: "https://shop.tiktok.com/view/product/k8-pro", gambar: "keyboard", gambar_nama_acak: "pd_0a47b92c66d530e8.webp", ukuran_awal_kb: 224.8, ukuran_kompres_kb: 47.1 },
    { id: "PD-031", ecommerce: "TikTok Shop", kategori: "Elektronik", produk: "Keyboard Mekanikal K8 Pro", toko: "MegaGadget Ekstrem", harga: 1850000, harga_coret: 2200000, tanggal: "2026-10-20", sumber: "TikTok Shop · MegaGadget Ekstrem", url_produk: "https://shop.tiktok.com/view/product/k8-pro", gambar: "keyboard", gambar_nama_acak: "pd_0a47b92c66d530e8.webp", ukuran_awal_kb: 224.8, ukuran_kompres_kb: 47.1 },

    { id: "PD-032", ecommerce: "Tokopedia", kategori: "Aksesoris Komputer", produk: "Mouse Wireless Silent M3", toko: "KlikSmart", harga: 165000, harga_coret: 210000, tanggal: "2026-10-20", sumber: "Tokopedia · KlikSmart", url_produk: "https://www.tokopedia.com/kliksmart/mouse-m3", gambar: "mouse", gambar_nama_acak: "pd_c912d84a11b204e6.webp", ukuran_awal_kb: 156.4, ukuran_kompres_kb: 31.2 },
    { id: "PD-033", ecommerce: "Shopee", kategori: "Aksesoris Komputer", produk: "Mouse Wireless Silent M3", toko: "Toko Periferal", harga: 159000, harga_coret: null, tanggal: "2026-10-20", sumber: "Shopee · Toko Periferal", url_produk: "https://shopee.co.id/periferal-mouse-m3", gambar: "mouse", gambar_nama_acak: "pd_e401a39c55d812f9.webp", ukuran_awal_kb: 162.0, ukuran_kompres_kb: 33.0 },
    { id: "PD-034", ecommerce: "Lazada", kategori: "Aksesoris Komputer", produk: "Mouse Wireless Silent M3", toko: "GudangTech", harga: 172000, harga_coret: null, tanggal: "2026-10-20", sumber: "Lazada · GudangTech", url_produk: "https://www.lazada.co.id/gudangtech-mouse-m3", gambar: "mouse", gambar_nama_acak: "pd_b732f18e99a641c2.webp", ukuran_awal_kb: 158.9, ukuran_kompres_kb: 32.1 },

    { id: "PD-035", ecommerce: "Blibli", kategori: "Aksesoris Komputer", produk: "Monitor Gaming 27 IPS 144Hz", toko: "DisplayHub Tunggal", harga: 2899000, harga_coret: 3499000, tanggal: "2026-10-10", sumber: "Blibli · DisplayHub Tunggal", url_produk: "https://www.blibli.com/p/monitor-27-144hz", gambar: "monitor", gambar_nama_acak: "pd_f519c70d22e384a1.webp", ukuran_awal_kb: 295.0, ukuran_kompres_kb: 58.4 },
    { id: "PD-036", ecommerce: "Blibli", kategori: "Aksesoris Komputer", produk: "Monitor Gaming 27 IPS 144Hz", toko: "DisplayHub Tunggal", harga: 2850000, harga_coret: 3499000, tanggal: "2026-10-20", sumber: "Blibli · DisplayHub Tunggal", url_produk: "https://www.blibli.com/p/monitor-27-144hz", gambar: "monitor", gambar_nama_acak: "pd_f519c70d22e384a1.webp", ukuran_awal_kb: 295.0, ukuran_kompres_kb: 58.4 },

    { id: "PD-037", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Headphone Bluetooth ANC H2", toko: "SoundWave Official", harga: 510000, harga_coret: 550000, tanggal: "2026-09-15", sumber: "Tokopedia · SoundWave Official", url_produk: "https://www.tokopedia.com/soundwave/anc-h2", gambar: "headphone", gambar_nama_acak: "pd_a120c45f88b312d4.webp", ukuran_awal_kb: 210.5, ukuran_kompres_kb: 42.1 },
    { id: "PD-038", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Headphone Bluetooth ANC H2", toko: "SoundWave Official", harga: 489000, harga_coret: 550000, tanggal: "2026-10-20", sumber: "Tokopedia · SoundWave Official", url_produk: "https://www.tokopedia.com/soundwave/anc-h2", gambar: "headphone", gambar_nama_acak: "pd_a120c45f88b312d4.webp", ukuran_awal_kb: 210.5, ukuran_kompres_kb: 42.1 },
    { id: "PD-039", ecommerce: "Shopee", kategori: "Elektronik", produk: "Headphone Bluetooth ANC H2", toko: "AudioMart ID", harga: 495000, harga_coret: 540000, tanggal: "2026-09-15", sumber: "Shopee · AudioMart ID", url_produk: "https://shopee.co.id/audiomart-anc-h2", gambar: "headphone", gambar_nama_acak: "pd_b231d56e99c423e5.webp", ukuran_awal_kb: 204.0, ukuran_kompres_kb: 39.8 },
    { id: "PD-040", ecommerce: "Shopee", kategori: "Elektronik", produk: "Headphone Bluetooth ANC H2", toko: "AudioMart ID", harga: 429000, harga_coret: 520000, tanggal: "2026-10-20", sumber: "Shopee · AudioMart ID", url_produk: "https://shopee.co.id/audiomart-anc-h2", gambar: "headphone", gambar_nama_acak: "pd_b231d56e99c423e5.webp", ukuran_awal_kb: 204.0, ukuran_kompres_kb: 39.8 },
    { id: "PD-041", ecommerce: "Blibli", kategori: "Elektronik", produk: "Headphone Bluetooth ANC H2", toko: "GadgetHub Pro", harga: 525000, harga_coret: null, tanggal: "2026-09-15", sumber: "Blibli · GadgetHub Pro", url_produk: "https://www.blibli.com/p/gadgethub-anc-h2", gambar: "headphone", gambar_nama_acak: "pd_c342e67f00d534f6.webp", ukuran_awal_kb: 218.2, ukuran_kompres_kb: 44.0 },
    { id: "PD-042", ecommerce: "Blibli", kategori: "Elektronik", produk: "Headphone Bluetooth ANC H2", toko: "GadgetHub Pro", harga: 519000, harga_coret: null, tanggal: "2026-10-20", sumber: "Blibli · GadgetHub Pro", url_produk: "https://www.blibli.com/p/gadgethub-anc-h2", gambar: "headphone", gambar_nama_acak: "pd_c342e67f00d534f6.webp", ukuran_awal_kb: 218.2, ukuran_kompres_kb: 44.0 },

    { id: "PD-043", ecommerce: "Shopee", kategori: "Fashion & Olahraga", produk: "Smartwatch FitPro AMOLED", toko: "FitGear Mall", harga: 645000, harga_coret: 1099000, tanggal: "2026-09-01", sumber: "Shopee · FitGear Mall", url_produk: "https://shopee.co.id/fitgear-fitpro-amoled", gambar: "watch", gambar_nama_acak: "pd_d453f78a11e645a7.webp", ukuran_awal_kb: 192.4, ukuran_kompres_kb: 37.6 },
    { id: "PD-044", ecommerce: "Shopee", kategori: "Fashion & Olahraga", produk: "Smartwatch FitPro AMOLED", toko: "FitGear Mall", harga: 649000, harga_coret: 1099000, tanggal: "2026-10-20", sumber: "Shopee · FitGear Mall", url_produk: "https://shopee.co.id/fitgear-fitpro-amoled", gambar: "watch", gambar_nama_acak: "pd_d453f78a11e645a7.webp", ukuran_awal_kb: 192.4, ukuran_kompres_kb: 37.6 },
    { id: "PD-045", ecommerce: "Tokopedia", kategori: "Fashion & Olahraga", produk: "Smartwatch FitPro AMOLED", toko: "Wearable Store", harga: 640000, harga_coret: 699000, tanggal: "2026-09-01", sumber: "Tokopedia · Wearable Store", url_produk: "https://www.tokopedia.com/wearable/fitpro-amoled", gambar: "watch", gambar_nama_acak: "pd_e564a89b22f756b8.webp", ukuran_awal_kb: 188.0, ukuran_kompres_kb: 36.9 },
    { id: "PD-046", ecommerce: "Tokopedia", kategori: "Fashion & Olahraga", produk: "Smartwatch FitPro AMOLED", toko: "Wearable Store", harga: 635000, harga_coret: 699000, tanggal: "2026-10-20", sumber: "Tokopedia · Wearable Store", url_produk: "https://www.tokopedia.com/wearable/fitpro-amoled", gambar: "watch", gambar_nama_acak: "pd_e564a89b22f756b8.webp", ukuran_awal_kb: 188.0, ukuran_kompres_kb: 36.9 },
    { id: "PD-047", ecommerce: "TikTok Shop", kategori: "Fashion & Olahraga", produk: "Smartwatch FitPro AMOLED", toko: "ActiveWatch ID", harga: 665000, harga_coret: 750000, tanggal: "2026-10-20", sumber: "TikTok Shop · ActiveWatch ID", url_produk: "https://shop.tiktok.com/view/product/fitpro-amoled", gambar: "watch", gambar_nama_acak: "pd_f675b90c33a867c9.webp", ukuran_awal_kb: 195.2, ukuran_kompres_kb: 38.5 },

    { id: "PD-048", ecommerce: "Lazada", kategori: "Elektronik", produk: "Powerbank Fast Charge 20000mAh", toko: "DayaMax Official", harga: 205000, harga_coret: 245000, tanggal: "2026-09-20", sumber: "Lazada · DayaMax Official", url_produk: "https://www.lazada.co.id/dayamax-20000mah", gambar: "powerbank", gambar_nama_acak: "pd_12a4c56b78d901e2.webp", ukuran_awal_kb: 176.0, ukuran_kompres_kb: 34.5 },
    { id: "PD-049", ecommerce: "Lazada", kategori: "Elektronik", produk: "Powerbank Fast Charge 20000mAh", toko: "DayaMax Official", harga: 179000, harga_coret: 225000, tanggal: "2026-10-20", sumber: "Lazada · DayaMax Official", url_produk: "https://www.lazada.co.id/dayamax-20000mah", gambar: "powerbank", gambar_nama_acak: "pd_12a4c56b78d901e2.webp", ukuran_awal_kb: 176.0, ukuran_kompres_kb: 34.5 },
    { id: "PD-050", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Powerbank Fast Charge 20000mAh", toko: "ChargeStation", harga: 195000, harga_coret: null, tanggal: "2026-10-20", sumber: "Tokopedia · ChargeStation", url_produk: "https://www.tokopedia.com/chargestation/pb-20000", gambar: "powerbank", gambar_nama_acak: "pd_23b5d67c89e012f3.webp", ukuran_awal_kb: 170.2, ukuran_kompres_kb: 33.1 },
    { id: "PD-051", ecommerce: "Shopee", kategori: "Elektronik", produk: "Powerbank Fast Charge 20000mAh", toko: "VoltStore ID", harga: 199000, harga_coret: 230000, tanggal: "2026-10-20", sumber: "Shopee · VoltStore ID", url_produk: "https://shopee.co.id/voltstore-pb-20000", gambar: "powerbank", gambar_nama_acak: "pd_34c6e78d90f123a4.webp", ukuran_awal_kb: 168.8, ukuran_kompres_kb: 32.8 },

    { id: "PD-052", ecommerce: "Tokopedia", kategori: "Aksesoris Komputer", produk: "SSD NVMe 1TB Gen4", toko: "RakitPC Official", harga: 1199000, harga_coret: 1299000, tanggal: "2026-09-20", sumber: "Tokopedia · RakitPC Official", url_produk: "https://www.tokopedia.com/rakitpc/nvme-1tb-gen4", gambar: "ssd", gambar_nama_acak: "pd_45d7f89e01a234b5.webp", ukuran_awal_kb: 182.0, ukuran_kompres_kb: 36.2 },
    { id: "PD-053", ecommerce: "Tokopedia", kategori: "Aksesoris Komputer", produk: "SSD NVMe 1TB Gen4", toko: "RakitPC Official", harga: 1149000, harga_coret: 1299000, tanggal: "2026-10-20", sumber: "Tokopedia · RakitPC Official", url_produk: "https://www.tokopedia.com/rakitpc/nvme-1tb-gen4", gambar: "ssd", gambar_nama_acak: "pd_45d7f89e01a234b5.webp", ukuran_awal_kb: 182.0, ukuran_kompres_kb: 36.2 },
    { id: "PD-054", ecommerce: "Shopee", kategori: "Aksesoris Komputer", produk: "SSD NVMe 1TB Gen4", toko: "KompStore Jaya", harga: 1185000, harga_coret: null, tanggal: "2026-10-20", sumber: "Shopee · KompStore Jaya", url_produk: "https://shopee.co.id/kompstore-nvme-1tb", gambar: "ssd", gambar_nama_acak: "pd_56e8a90f12b345c6.webp", ukuran_awal_kb: 179.5, ukuran_kompres_kb: 35.4 },
    { id: "PD-055", ecommerce: "Blibli", kategori: "Aksesoris Komputer", produk: "SSD NVMe 1TB Gen4", toko: "TechVault Mall", harga: 1250000, harga_coret: null, tanggal: "2026-10-20", sumber: "Blibli · TechVault Mall", url_produk: "https://www.blibli.com/p/techvault-nvme-1tb", gambar: "ssd", gambar_nama_acak: "pd_67f9b01a23c456d7.webp", ukuran_awal_kb: 185.1, ukuran_kompres_kb: 37.0 },

    { id: "PD-056", ecommerce: "TikTok Shop", kategori: "Gaya Hidup", produk: "Tumbler Vacuum Stainless 750ml", toko: "HydraLiving ID", harga: 139000, harga_coret: 165000, tanggal: "2026-09-25", sumber: "TikTok Shop · HydraLiving ID", url_produk: "https://shop.tiktok.com/view/product/tumbler-750", gambar: "tumbler", gambar_nama_acak: "pd_78a0c12b34d567e8.webp", ukuran_awal_kb: 164.0, ukuran_kompres_kb: 31.5 },
    { id: "PD-057", ecommerce: "TikTok Shop", kategori: "Gaya Hidup", produk: "Tumbler Vacuum Stainless 750ml", toko: "HydraLiving ID", harga: 119000, harga_coret: 165000, tanggal: "2026-10-20", sumber: "TikTok Shop · HydraLiving ID", url_produk: "https://shop.tiktok.com/view/product/tumbler-750", gambar: "tumbler", gambar_nama_acak: "pd_78a0c12b34d567e8.webp", ukuran_awal_kb: 164.0, ukuran_kompres_kb: 31.5 },
    { id: "PD-058", ecommerce: "Shopee", kategori: "Gaya Hidup", produk: "Tumbler Vacuum Stainless 750ml", toko: "DailyCup Store", harga: 135000, harga_coret: null, tanggal: "2026-10-20", sumber: "Shopee · DailyCup Store", url_produk: "https://shopee.co.id/dailycup-tumbler-750", gambar: "tumbler", gambar_nama_acak: "pd_89b1d23c45e678f9.webp", ukuran_awal_kb: 159.5, ukuran_kompres_kb: 30.9 },
    { id: "PD-059", ecommerce: "Tokopedia", kategori: "Gaya Hidup", produk: "Tumbler Vacuum Stainless 750ml", toko: "BotolKu Official", harga: 139000, harga_coret: null, tanggal: "2026-10-20", sumber: "Tokopedia · BotolKu Official", url_produk: "https://www.tokopedia.com/botolku/tumbler-750", gambar: "tumbler", gambar_nama_acak: "pd_90c2e34d56f789a0.webp", ukuran_awal_kb: 161.2, ukuran_kompres_kb: 31.8 }
  ];

  const DIRTY_ROWS_INJECTION = [
    { id: "ERR-01", ecommerce: "Shopee", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko Kosong", harga: "", harga_coret: null, tanggal: "2026-10-20", sumber: "Shopee · Feed Eksternal", gambar: "earbuds" },
    { id: "ERR-02", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko Negatif", harga: -150000, harga_coret: null, tanggal: "2026-10-20", sumber: "Tokopedia · Feed Eksternal", gambar: "earbuds" },
    { id: "ERR-03", ecommerce: "Lazada", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko Tidak Valid", harga: "gratis-promo", harga_coret: null, tanggal: "2026-10-20", sumber: "Lazada · Feed Eksternal", gambar: "earbuds" },
    { id: "ERR-04", ecommerce: "Tokopedia", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko A Official", harga: 239000, harga_coret: 299000, tanggal: "2026-10-20", sumber: "Tokopedia · Duplikat", gambar: "earbuds" },
    { id: "ERR-05", ecommerce: "Blibli", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "Toko Tanggal Rusak", harga: 245000, harga_coret: null, tanggal: "2026-15-99", sumber: "Blibli · Feed Eksternal", gambar: "earbuds" },
    { id: "XSS-01", ecommerce: "TikTok Shop", kategori: "Elektronik", produk: "Earbuds Nirkabel X1", toko: "<img src=x onerror=alert('XSS')>Toko Aman Tersanitasi", harga: 242000, harga_coret: 290000, tanggal: "2026-10-20", sumber: "<script>steal()</script>TikTok Shop", url_produk: "javascript:alert('XSS')", gambar: "earbuds", gambar_nama_acak: "pd_xss_safe_9182.webp", ukuran_awal_kb: 180.0, ukuran_kompres_kb: 36.0 }
  ];

  const PROPOSAL_TEAM = [
    { name: "Nandya Zahra Anrico", nim: "103032500001", role: "Data & Validasi", tasks: "Dataset, pembersihan, perhitungan median dan persentase" },
    { name: "Putri Aulia Nurazmi", nim: "103032500072", role: "Pengolahan Gambar", tasks: "Resize, kompresi, pencatatan ukuran sebelum dan sesudah" },
    { name: "Farrel Rajendra Labdajaya", nim: "103032500079", role: "Antarmuka & Grafik", tasks: "Kartu produk, filter, indikator harga, grafik tren" },
    { name: "Reihan Vincent Paendong", nim: "103032500124", role: "Keamanan, Pengujian & Dokumentasi", tasks: "Validasi input dan berkas, pengujian, laporan, video" }
  ];

  const SAMPLE_IMAGE_PRESETS = [
    { id: "shoes", label: "Sepatu Lari Urban Stride", subtitle: "Foto Katalog · 1200×1200 px · Badge Promo" },
    { id: "earbuds", label: "Earbuds Nirkabel X1", subtitle: "Foto Studio · 1200×1200 px" },
    { id: "keyboard", label: "Keyboard Mekanikal K8 Pro", subtitle: "Foto Meja Kerja · 1200×1200 px" },
    { id: "mouse", label: "Mouse Wireless Silent M3", subtitle: "Foto Detail · 1200×1200 px" },
    { id: "monitor", label: "Monitor Gaming 27 IPS 144Hz", subtitle: "Foto Layar · 1200×1200 px" }
  ];

  function getProductSvgDataUri(type = "default") {
    const pal = {
      earbuds: { bg1: "#1D1A21", bg2: "#7A1D32", accent: "#F59E0B", fg: "#FAF8F6" },
      shoes: { bg1: "#141D26", bg2: "#8B1E32", accent: "#10B981", fg: "#F8FAFC" },
      keyboard: { bg1: "#181C26", bg2: "#334155", accent: "#38BDF8", fg: "#F1F5F9" },
      mouse: { bg1: "#1A222E", bg2: "#5B2133", accent: "#FBBF24", fg: "#F8FAFC" },
      monitor: { bg1: "#111827", bg2: "#6F1D2E", accent: "#34D399", fg: "#E2E8F0" },
      headphone: { bg1: "#13222E", bg2: "#0F766E", accent: "#FBBF24", fg: "#F8FAFC" },
      watch: { bg1: "#1B1B27", bg2: "#7F1D3A", accent: "#34D399", fg: "#F8FAFC" },
      powerbank: { bg1: "#16202C", bg2: "#1D4ED8", accent: "#38BDF8", fg: "#F8FAFC" },
      ssd: { bg1: "#181C24", bg2: "#3F3F46", accent: "#F59E0B", fg: "#F4F4F5" },
      tumbler: { bg1: "#12262A", bg2: "#047857", accent: "#FDE68A", fg: "#F8FAFC" },
      default: { bg1: "#1F242D", bg2: "#7A1D32", accent: "#F59E0B", fg: "#F9FAFB" }
    }[type] || { bg1: "#1F242D", bg2: "#7A1D32", accent: "#F59E0B", fg: "#F9FAFB" };

    const shapes = {
      earbuds: `
        <rect x="70" y="60" width="100" height="110" rx="28" fill="${pal.fg}" opacity="0.96"/>
        <rect x="70" y="96" width="100" height="4" fill="${pal.bg2}" opacity="0.35"/>
        <circle cx="100" cy="116" r="14" fill="${pal.bg2}"/>
        <circle cx="140" cy="116" r="14" fill="${pal.bg2}"/>
        <circle cx="120" cy="144" r="4" fill="${pal.accent}"/>
      `,
      shoes: `
        <path d="M46 144 C64 144 74 110 96 106 C116 102 128 122 152 124 C178 126 196 132 196 146 L194 156 L46 156 Z" fill="${pal.fg}"/>
        <path d="M44 152 L198 152 L194 166 C150 170 84 170 46 164 Z" fill="${pal.accent}"/>
        <path d="M98 120 L132 132" stroke="${pal.bg2}" stroke-width="5" stroke-linecap="round"/>
        <path d="M110 112 L140 124" stroke="${pal.bg2}" stroke-width="5" stroke-linecap="round"/>
      `,
      keyboard: `
        <rect x="42" y="78" width="156" height="84" rx="12" fill="${pal.fg}" opacity="0.96"/>
        <rect x="52" y="88" width="18" height="14" rx="3" fill="${pal.bg1}"/><rect x="74" y="88" width="18" height="14" rx="3" fill="${pal.bg1}"/>
        <rect x="96" y="88" width="18" height="14" rx="3" fill="${pal.bg1}"/><rect x="118" y="88" width="18" height="14" rx="3" fill="${pal.bg1}"/>
        <rect x="140" y="88" width="18" height="14" rx="3" fill="${pal.bg1}"/><rect x="162" y="88" width="26" height="14" rx="3" fill="${pal.accent}"/>
        <rect x="52" y="108" width="24" height="14" rx="3" fill="${pal.bg1}"/><rect x="80" y="108" width="18" height="14" rx="3" fill="${pal.bg1}"/>
        <rect x="102" y="108" width="18" height="14" rx="3" fill="${pal.bg1}"/><rect x="124" y="108" width="18" height="14" rx="3" fill="${pal.bg1}"/>
        <rect x="146" y="108" width="42" height="14" rx="3" fill="${pal.bg2}"/>
        <rect x="52" y="128" width="22" height="14" rx="3" fill="${pal.bg1}"/><rect x="78" y="128" width="76" height="14" rx="3" fill="${pal.bg1}"/>
        <rect x="158" y="128" width="30" height="14" rx="3" fill="${pal.accent}"/>
      `,
      mouse: `
        <rect x="86" y="54" width="68" height="124" rx="34" fill="${pal.fg}" opacity="0.96"/>
        <line x1="120" y1="54" x2="120" y2="104" stroke="${pal.bg1}" stroke-width="3"/>
        <rect x="115" y="72" width="10" height="22" rx="5" fill="${pal.accent}"/>
        <path d="M86 104 Q120 112 154 104" stroke="${pal.bg2}" stroke-width="3" fill="none"/>
      `,
      monitor: `
        <rect x="42" y="58" width="156" height="96" rx="8" fill="${pal.fg}"/>
        <rect x="50" y="66" width="140" height="78" rx="4" fill="${pal.bg1}"/>
        <polyline points="62,126 92,102 122,114 156,82 178,92" fill="none" stroke="${pal.accent}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="108" y="154" width="24" height="16" fill="${pal.fg}" opacity="0.85"/>
        <rect x="86" y="170" width="68" height="8" rx="4" fill="${pal.fg}"/>
      `,
      headphone: `
        <path d="M62 128 A58 58 0 0 1 178 128" fill="none" stroke="${pal.fg}" stroke-width="12" stroke-linecap="round"/>
        <rect x="50" y="118" width="26" height="54" rx="12" fill="${pal.fg}"/>
        <rect x="164" y="118" width="26" height="54" rx="12" fill="${pal.fg}"/>
        <rect x="58" y="128" width="10" height="34" rx="5" fill="${pal.accent}"/>
        <rect x="172" y="128" width="10" height="34" rx="5" fill="${pal.accent}"/>
      `,
      watch: `
        <rect x="96" y="42" width="48" height="32" rx="8" fill="${pal.fg}" opacity="0.75"/>
        <rect x="96" y="166" width="48" height="32" rx="8" fill="${pal.fg}" opacity="0.75"/>
        <rect x="74" y="68" width="92" height="104" rx="24" fill="${pal.fg}"/>
        <rect x="84" y="78" width="72" height="84" rx="16" fill="${pal.bg1}"/>
        <circle cx="120" cy="120" r="22" fill="none" stroke="${pal.accent}" stroke-width="5"/>
        <line x1="120" y1="120" x2="120" y2="106" stroke="${pal.fg}" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="120" y1="120" x2="132" y2="120" stroke="${pal.accent}" stroke-width="3.5" stroke-linecap="round"/>
      `,
      powerbank: `
        <rect x="74" y="48" width="92" height="144" rx="18" fill="${pal.fg}"/>
        <rect x="88" y="64" width="64" height="26" rx="6" fill="${pal.bg1}"/>
        <circle cx="102" cy="77" r="4" fill="${pal.accent}"/><circle cx="116" cy="77" r="4" fill="${pal.accent}"/><circle cx="130" cy="77" r="4" fill="${pal.accent}"/>
        <polygon points="124,108 106,136 120,136 116,164 134,132 120,132" fill="${pal.bg2}"/>
      `,
      ssd: `
        <rect x="46" y="88" width="148" height="64" rx="8" fill="${pal.fg}"/>
        <rect x="58" y="100" width="46" height="40" rx="4" fill="${pal.bg1}"/>
        <rect x="114" y="100" width="52" height="16" rx="3" fill="${pal.accent}"/>
        <rect x="114" y="124" width="34" height="16" rx="3" fill="${pal.bg2}"/>
        <rect x="176" y="102" width="10" height="36" rx="2" fill="${pal.accent}"/>
      `,
      tumbler: `
        <rect x="88" y="48" width="64" height="20" rx="6" fill="${pal.accent}"/>
        <path d="M84 72 L156 72 L148 188 C147 194 142 198 136 198 L104 198 C98 198 93 194 92 188 Z" fill="${pal.fg}"/>
        <rect x="92" y="108" width="56" height="18" rx="4" fill="${pal.bg2}" opacity="0.85"/>
      `,
      default: `
        <rect x="64" y="64" width="112" height="112" rx="22" fill="${pal.fg}" opacity="0.94"/>
        <circle cx="120" cy="120" r="28" fill="${pal.accent}"/>
      `
    };

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${pal.bg1}"/>
          <stop offset="100%" stop-color="${pal.bg2}"/>
        </linearGradient>
      </defs>
      <rect width="240" height="240" rx="22" fill="url(#g)"/>
      <circle cx="195" cy="45" r="36" fill="${pal.accent}" opacity="0.16"/>
      ${shapes[type] || shapes.default}
    </svg>`;

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  async function generateHighResSampleImageFile(type = "shoes", label = "Sepatu Lari Urban Stride", subtitle = "Foto Produk E-Commerce · 1200×1200px") {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1200;
    const ctx = canvas.getContext("2d");

    const themes = {
      shoes: ["#13202E", "#8B1E32", "#10B981", "#F59E0B"],
      earbuds: ["#1E1824", "#7C1C31", "#F59E0B", "#38BDF8"],
      keyboard: ["#141B29", "#334155", "#38BDF8", "#10B981"],
      mouse: ["#192231", "#5E1D31", "#FBBF24", "#60A5FA"],
      monitor: ["#0E1726", "#7A1D31", "#34D399", "#F97316"]
    };
    const [c1, c2, c3, c4] = themes[type] || themes.shoes;

    const grad = ctx.createLinearGradient(0, 0, 1200, 1200);
    grad.addColorStop(0, c1);
    grad.addColorStop(0.55, c2);
    grad.addColorStop(1, "#0B111A");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 1200);

    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 2;
    for (let x = 80; x < 1200; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1200);
      ctx.stroke();
    }
    for (let y = 80; y < 1200; y += 120) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1200, y);
      ctx.stroke();
    }

    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.015 + (i % 5) * 0.008})`;
      ctx.beginPath();
      ctx.arc((i * 197) % 1200, (i * 313) % 1200, 75 + (i % 5) * 42, 0, Math.PI * 2);
      ctx.fill();
    }

    const imgData = ctx.getImageData(0, 0, 1200, 1200);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const noise = ((i * 2654435761) % 23) - 11;
      data[i] = Math.min(255, Math.max(0, data[i] + noise));
      data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise));
      data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise));
    }
    ctx.putImageData(imgData, 0, 0);

    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.beginPath();
    ctx.roundRect(180, 210, 840, 740, 44);
    ctx.fill();

    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.arc(600, 480, 165, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = c3;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(600, 480, 132, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = c4;
    ctx.beginPath();
    ctx.roundRect(530, 425, 140, 110, 26);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(600, 480, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#BE123C";
    ctx.beginPath();
    ctx.roundRect(760, 255, 215, 74, 16);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 30px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PROMO -33%", 867, 303);

    ctx.fillStyle = "#14161A";
    ctx.font = "800 44px sans-serif";
    ctx.fillText(label.slice(0, 30), 600, 742);

    ctx.fillStyle = "#525866";
    ctx.font = "600 26px sans-serif";
    ctx.fillText(subtitle.slice(0, 46), 600, 796);

    const swatches = ["#DC2626", "#16A34A", "#2563EB", "#F59E0B", "#14161A"];
    swatches.forEach((hex, idx) => {
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.roundRect(350 + idx * 104, 845, 84, 34, 8);
      ctx.fill();
    });

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        const file = new File([blob], `${type}_sample_1200px.png`, { type: "image/png" });
        resolve(file);
      }, "image/png");
    });
  }

  const ID_TO_EN_SEARCH_MAP = {
    hp: "phone",
    ponsel: "phone",
    handphone: "phone",
    smartphone: "phone",
    telepon: "phone",
    sepatu: "shoe",
    sandal: "shoe",
    sneakers: "shoe",
    jam: "watch",
    "jam tangan": "watch",
    smartwatch: "watch",
    tas: "bag",
    ransel: "bag",
    dompet: "bag",
    kacamata: "sunglasses",
    parfum: "perfume",
    wangi: "fragrance",
    baju: "shirt",
    kaos: "shirt",
    kemeja: "shirt",
    gaun: "dress",
    jaket: "jacket",
    celana: "jeans",
    kursi: "chair",
    meja: "table",
    sofa: "sofa",
    kasur: "bed",
    lemari: "furniture",
    dapur: "kitchen",
    panci: "kitchen",
    pisau: "kitchen",
    blender: "kitchen",
    gelas: "glass",
    skincare: "beauty",
    kosmetik: "beauty",
    kecantikan: "beauty",
    lipstik: "lipstick",
    bedak: "beauty",
    sabun: "beauty",
    motor: "motorcycle",
    mobil: "vehicle",
    helm: "motorcycle",
    bola: "sports",
    olahraga: "sports",
    laptop: "laptop",
    komputer: "laptop",
    tablet: "tablet",
    ipad: "tablet",
    earphone: "earphone",
    headset: "headphone",
    speaker: "speaker",
    charger: "charger",
    buah: "fruit",
    apel: "apple",
    susu: "milk",
    kopi: "coffee",
    teh: "tea",
    madu: "honey",
    coklat: "chocolate",
    camilan: "snack"
  };

  /**
   * Original Vector Mascot: "Deti" si Rubah Detektif (Detective Fox)
   * Moods: "happy" | "searching" | "excited" | "alert" | "helpful"
   */
  function getMascotSvg(mood = "happy") {
    const uid = Math.random().toString(36).slice(2, 7);
    const bgId = `detiBg_${uid}`;
    const furId = `foxFur_${uid}`;
    const eyes = {
      happy: `
        <circle cx="80" cy="108" r="7.5" fill="#181826"/>
        <circle cx="120" cy="108" r="7.5" fill="#181826"/>
        <circle cx="82.5" cy="105.5" r="2.6" fill="#FFFFFF"/>
        <circle cx="122.5" cy="105.5" r="2.6" fill="#FFFFFF"/>
      `,
      searching: `
        <circle cx="82" cy="108" r="7.5" fill="#181826"/>
        <circle cx="122" cy="108" r="8.5" fill="#181826"/>
        <circle cx="84.5" cy="105.5" r="2.5" fill="#FFFFFF"/>
        <circle cx="124.5" cy="105" r="3" fill="#FFFFFF"/>
        <path d="M71 96 Q82 92 91 96" stroke="#7C2D12" stroke-width="3" fill="none" stroke-linecap="round"/>
      `,
      excited: `
        <path d="M72 109 Q80 99 88 109" stroke="#181826" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M112 109 Q120 99 128 109" stroke="#181826" stroke-width="4" fill="none" stroke-linecap="round"/>
        <polygon points="46,72 49,80 57,83 49,86 46,94 43,86 35,83 43,80" fill="#FBBF24"/>
        <polygon points="158,64 160,70 166,72 160,74 158,80 156,74 150,72 156,70" fill="#10B981"/>
      `,
      alert: `
        <circle cx="80" cy="110" r="7.5" fill="#181826"/>
        <circle cx="120" cy="110" r="7.5" fill="#181826"/>
        <circle cx="82" cy="108" r="2.5" fill="#FFFFFF"/>
        <circle cx="122" cy="108" r="2.5" fill="#FFFFFF"/>
        <line x1="70" y1="96" x2="90" y2="101" stroke="#7C2D12" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="130" y1="96" x2="110" y2="101" stroke="#7C2D12" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="158" cy="60" r="15" fill="#E11D48"/>
        <text x="158" y="66" text-anchor="middle" font-size="19" font-weight="900" fill="#FFFFFF" font-family="sans-serif">!</text>
      `,
      helpful: `
        <circle cx="80" cy="108" r="7.5" fill="#181826"/>
        <circle cx="120" cy="108" r="7.5" fill="#181826"/>
        <circle cx="82.5" cy="105.5" r="2.6" fill="#FFFFFF"/>
        <circle cx="122.5" cy="105.5" r="2.6" fill="#FFFFFF"/>
        <circle cx="158" cy="62" r="14" fill="#0EA5E9"/>
        <text x="158" y="68" text-anchor="middle" font-size="17" font-weight="900" fill="#FFFFFF" font-family="sans-serif">?</text>
      `
    }[mood] || "";

    const mouth = {
      happy: `<path d="M91 128 Q100 137 109 128" stroke="#181826" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
      searching: `<ellipse cx="100" cy="130" rx="5" ry="4" fill="#181826"/>`,
      excited: `<path d="M88 126 Q100 142 112 126 Z" fill="#E11D48" stroke="#181826" stroke-width="2.5" stroke-linejoin="round"/>`,
      alert: `<path d="M92 133 Q100 126 108 133" stroke="#181826" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
      helpful: `<path d="M91 128 Q100 136 109 128" stroke="#181826" stroke-width="3.2" fill="none" stroke-linecap="round"/>`
    }[mood] || `<path d="M91 128 Q100 137 109 128" stroke="#181826" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;

    const glassGroup =
      mood === "searching"
        ? `
          <g transform="translate(8, -10) rotate(-10 140 130)">
            <line x1="154" y1="146" x2="176" y2="170" stroke="#78350F" stroke-width="9" stroke-linecap="round"/>
            <circle cx="136" cy="126" r="25" fill="rgba(56,189,248,0.28)" stroke="#0284C7" stroke-width="6.5"/>
            <path d="M124 114 A14 14 0 0 1 138 108" stroke="#FFFFFF" stroke-width="3.5" fill="none" stroke-linecap="round"/>
          </g>
        `
        : `
          <g transform="translate(0, 0)">
            <line x1="156" y1="150" x2="176" y2="172" stroke="#78350F" stroke-width="8.5" stroke-linecap="round"/>
            <circle cx="142" cy="134" r="21" fill="rgba(56,189,248,0.25)" stroke="#0284C7" stroke-width="6"/>
            <path d="M132 124 A11 11 0 0 1 143 119" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>
          </g>
        `;

    return `
      <svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="Maskot Deti si Rubah Detektif">
        <defs>
          <radialGradient id="${bgId}" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stop-color="#FEF3C7"/>
            <stop offset="100%" stop-color="#FFE4E6"/>
          </radialGradient>
          <linearGradient id="${furId}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FB923C"/>
            <stop offset="100%" stop-color="#EA580C"/>
          </linearGradient>
        </defs>

        <!-- Soft circular backdrop -->
        <circle cx="100" cy="104" r="82" fill="url(#${bgId})"/>

        <!-- Detective coat collar & bowtie -->
        <path d="M56 176 C62 146 138 146 144 176 Z" fill="#1E293B"/>
        <path d="M84 150 L100 166 L116 150 Z" fill="#FFF7ED"/>
        <polygon points="100,162 90,156 90,168" fill="#E11D48"/>
        <polygon points="100,162 110,156 110,168" fill="#E11D48"/>
        <circle cx="100" cy="162" r="3.5" fill="#FBBF24"/>

        <!-- Fox Ears -->
        <polygon points="48,88 54,42 86,68" fill="url(#${furId})" stroke="#C2410C" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="56,78 59,53 77,68" fill="#FFF7ED"/>
        <polygon points="152,88 146,42 114,68" fill="url(#${furId})" stroke="#C2410C" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="144,78 141,53 123,68" fill="#FFF7ED"/>

        <!-- Fox Head -->
        <ellipse cx="100" cy="108" rx="54" ry="46" fill="url(#${furId})"/>
        <!-- Cream Cheeks -->
        <path d="M47 112 C48 142 74 154 100 154 C126 154 152 142 153 112 C136 118 118 110 100 124 C82 110 64 118 47 112 Z" fill="#FFF7ED"/>
        <!-- Rosy Blush -->
        <ellipse cx="67" cy="122" rx="8" ry="4.5" fill="#FB7185" opacity="0.45"/>
        <ellipse cx="133" cy="122" rx="8" ry="4.5" fill="#FB7185" opacity="0.45"/>

        <!-- Detective Cap (Deerstalker) -->
        <path d="M56 76 C62 46 138 46 144 76 Z" fill="#BE123C"/>
        <path d="M50 76 Q100 64 150 76 Q100 84 50 76 Z" fill="#881337"/>
        <path d="M74 62 Q100 54 126 62" stroke="#FDA4AF" stroke-width="2" fill="none" stroke-dasharray="5,4"/>
        <circle cx="100" cy="51" r="5" fill="#FBBF24"/>

        <!-- Eyes, Nose, Mouth -->
        ${eyes}
        <ellipse cx="100" cy="120" rx="6.5" ry="4.8" fill="#181826"/>
        <ellipse cx="98.5" cy="118.5" rx="2" ry="1.2" fill="#FFFFFF" opacity="0.65"/>
        ${mouth}

        <!-- Magnifying Glass -->
        ${glassGroup}
      </svg>
    `;
  }

  return {
    ECOMMERCE_PLATFORMS,
    SAMPLE_DATASET,
    DIRTY_ROWS_INJECTION,
    PROPOSAL_TEAM,
    SAMPLE_IMAGE_PRESETS,
    ID_TO_EN_SEARCH_MAP,
    getProductSvgDataUri,
    getMascotSvg,
    generateHighResSampleImageFile
  };
})();

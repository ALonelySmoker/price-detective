/**
 * Module 4: Security Utilities (XSS-safe escaping) & 10-Point Automated Verification Suite
 * Covers all 4 Proposal Modules + Extreme Numeric Validation + CSV RFC-4180 Round-Trip.
 */
window.PriceDetectiveSecurity = (() => {
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  async function runAutomatedVerificationSuite() {
    const Engine = window.PriceDetectiveEngine;
    const ImgEngine = window.PriceDetectiveImage;
    const SampleData = window.PriceDetectiveData;

    const results = [];

    function record(id, moduleName, title, passed, detail, startMs) {
      const durationMs = Math.max(0, Math.round(performance.now() - startMs));
      results.push({ id, moduleName, title, passed: Boolean(passed), detail, durationMs });
    }

    // T-01: Data Validation & Quarantine
    {
      const t0 = performance.now();
      const dirtySample = [
        { ecommerce: "Tokopedia", produk: "Item A", toko: "Toko Valid", harga: 100000, tanggal: "2026-10-20" },
        { ecommerce: "Shopee", produk: "Item A", toko: "Toko Kosong", harga: "", tanggal: "2026-10-20" },
        { ecommerce: "Lazada", produk: "Item A", toko: "Toko Negatif", harga: -50000, tanggal: "2026-10-20" },
        { ecommerce: "Blibli", produk: "Item A", toko: "Toko Invalid", harga: "abc", tanggal: "2026-10-20" },
        { ecommerce: "Tokopedia", produk: "Item A", toko: "Toko Valid", harga: 100000, tanggal: "2026-10-20" },
        { ecommerce: "Shopee", produk: "Item A", toko: "Toko Tanggal Salah", harga: 100000, tanggal: "2026-15-99" }
      ];
      const cleanRes = Engine.validateAndCleanDataset(dirtySample);
      record(
        "T-01",
        "Modul 1 · Validasi Data",
        "Menolak harga kosong, negatif, tidak valid, tanggal salah, dan duplikat",
        cleanRes.stats.validCount === 1 && cleanRes.stats.rejectedCount === 5,
        `Dari 6 baris uji: ${cleanRes.stats.validCount} baris valid diterima, ${cleanRes.stats.rejectedCount} baris bermasalah dikarantina.`,
        t0
      );
    }

    // T-02: Median & Deviation Benchmark (Proposal Slide 2 & 14)
    {
      const t0 = performance.now();
      const medianVal = Engine.computeMedian([239000, 269000, 229000]);
      const devA = Engine.computeDeviationPercent(239000, medianVal);
      const devB = Engine.computeDeviationPercent(269000, medianVal);
      const devC = Engine.computeDeviationPercent(229000, medianVal);
      const matchProposal =
        medianVal === 239000 &&
        devA.toFixed(1) === "0.0" &&
        devB.toFixed(1) === "12.6" &&
        devC.toFixed(1) === "-4.2";
      record(
        "T-02",
        "Modul 1 · Analisis Median",
        "Rumus median & penyimpangan presisi sesuai proposal (0.0%, +12.6%, -4.2%)",
        matchProposal,
        `Median = ${Engine.formatRupiah(medianVal)}; Deviasi = [${devA.toFixed(1)}%, +${devB.toFixed(1)}%, ${devC.toFixed(1)}%].`,
        t0
      );
    }

    // T-03: Zero Median Guard & Outlier Resilience
    {
      const t0 = performance.now();
      const devZero = Engine.computeDeviationPercent(100000, 0);
      const outlierMedian = Engine.computeMedian([859000, 889000, 899000, 1850000]);
      record(
        "T-03",
        "Modul 1 · Guard Edge Case",
        "Median 0 tidak membagi nol & median tahan harga ekstrem (Rp 1.850.000)",
        devZero === null && outlierMedian === 894000,
        `Guard median=0 mengembalikan null; median tetap stabil di ${Engine.formatRupiah(outlierMedian)} meski ada outlier Rp 1.850.000.`,
        t0
      );
    }

    // T-04: Image Compression >= 50% + EXIF + Random Filename + Data URL
    {
      const t0 = performance.now();
      try {
        const sampleFile = await SampleData.generateHighResSampleImageFile("shoes", "Uji Otomatis Kompresi");
        const compRes = await ImgEngine.compressImageFile(sampleFile, { maxDimension: 480, quality: 0.8, format: "webp" });
        const randomPattern = /^pd_[a-f0-9]{16}\.(webp|jpg)$/.test(compRes.safeFilename);
        const validDataUrl = /^data:image\/(webp|jpeg);base64,/.test(compRes.compressedDataUrl);
        ImgEngine.revokeResultUrls(compRes);
        record(
          "T-04",
          "Modul 2 · Kompresi Gambar",
          "Resize + WebP/JPEG q=80 mencapai penghematan ≥ 50%, tanpa EXIF, nama acak",
          compRes.meetsTarget50 && compRes.exifRemoved && randomPattern && validDataUrl,
          `Ukuran awal ${ImgEngine.formatBytes(compRes.originalBytes)} → ${ImgEngine.formatBytes(compRes.compressedBytes)} (hemat ${compRes.reductionPct.toFixed(1)}%, rasio ${compRes.compressionRatio.toFixed(1)}×), berkas: ${compRes.safeFilename}.`,
          t0
        );
      } catch (err) {
        record("T-04", "Modul 2 · Kompresi Gambar", "Kompresi gambar otomatis", false, err.message, t0);
      }
    }

    // T-05: No False Trend Guard & Insufficient Comparator Guard
    {
      const t0 = performance.now();
      const catalog = Engine.analyzeCatalog(SampleData.SAMPLE_DATASET);
      const singleTimeProduct = catalog.products.find((p) => p.produk.includes("Mouse Wireless"));
      const singleStoreProduct = catalog.products.find((p) => p.produk.includes("Monitor Gaming"));
      record(
        "T-05",
        "Modul 3 · Guard Visualisasi",
        "Tidak membuat tren palsu (≤ 1 titik waktu) & peringatan pembanding sedikit (< 2 toko)",
        Boolean(singleTimeProduct && !singleTimeProduct.hasEnoughTimePoints && singleStoreProduct && singleStoreProduct.insufficientComparators),
        `Mouse M3 (${singleTimeProduct?.uniqueDates.length} titik waktu) menonaktifkan grafik; Monitor 27 (${singleStoreProduct?.storeCount} toko) menandai pembanding kurang.`,
        t0
      );
    }

    // T-06: XSS Text Neutralization
    {
      const t0 = performance.now();
      const payload = '<img src=x onerror="window.__xssTriggered=true"><script>window.__xssTriggered=true</script>';
      const sandboxNode = document.createElement("div");
      sandboxNode.textContent = payload;
      const hasChildElement = sandboxNode.children.length > 0;
      const escaped = escapeHtml(payload);
      record(
        "T-06",
        "Modul 4 · Keamanan Teks (XSS)",
        "Payload HTML/Script dirender sebagai teks murni (bukan HTML mentah)",
        !hasChildElement && escaped.includes("&lt;script&gt;") && !window.__xssTriggered,
        "0 elemen HTML berbahaya terbentuk di DOM; teks ter-escape aman.",
        t0
      );
    }

    // T-07: Magic-Bytes Image Rejection
    {
      const t0 = performance.now();
      const spoofedFile = new File(["<html><script>alert(1)</script></html>"], "malicious_fake.jpg", { type: "image/jpeg" });
      const magicRes = await ImgEngine.validateImageMagicBytes(spoofedFile);
      record(
        "T-07",
        "Modul 4 · Keamanan Berkas",
        "Menolak berkas HTML/skrip yang menyamar dengan ekstensi .jpg",
        magicRes.valid === false,
        `Berkas palsu "malicious_fake.jpg" ditolak: ${magicRes.reason}`,
        t0
      );
    }

    // T-08: Safe E-Commerce URL Validation
    {
      const t0 = performance.now();
      const okUrl = Engine.validateSafeHttpUrl("https://www.tokopedia.com/contoh/produk");
      const badUrlJs = Engine.validateSafeHttpUrl("javascript:alert('XSS')");
      const badUrlData = Engine.validateSafeHttpUrl("data:text/html,<script>alert(1)</script>");
      record(
        "T-08",
        "Modul 4 · Keamanan Tautan",
        "Hanya menerima URL https/http dan memblokir skema berbahaya (javascript:/data:)",
        Boolean(okUrl) && badUrlJs === null && badUrlData === null,
        `URL https diterima (${okUrl}); skema javascript: & data: diblokir (null).`,
        t0
      );
    }

    // T-09: Extreme Numeric Input & Schema Integrity
    {
      const t0 = performance.now();
      const extremeRows = [
        { ecommerce: "Tokopedia", produk: "Test Ekstrem", toko: "Toko Inf", harga: Infinity, tanggal: "2026-10-20" },
        { ecommerce: "Shopee", produk: "Test Ekstrem", toko: "Toko Triliun", harga: 999999999999999, tanggal: "2026-10-20" },
        { ecommerce: "Lazada", produk: "Test Ekstrem", toko: "Toko Nol", harga: 0, tanggal: "2026-10-20" },
        null
      ];
      const extRes = Engine.validateAndCleanDataset(extremeRows);
      record(
        "T-09",
        "Modul 4 · Numerik Ekstrem & Skema",
        "Menolak nilai Infinity, angka melampaui batas wajar, nol, dan baris null",
        extRes.stats.validCount === 0 && extRes.stats.rejectedCount === 4,
        `Seluruh ${extRes.stats.rejectedCount}/4 baris ekstrem/rusak berhasil dikarantina tanpa crash.`,
        t0
      );
    }

    // T-10: RFC-4180 CSV Export & Round-Trip Integrity
    {
      const t0 = performance.now();
      const trickyRow = {
        id: "CSV-1",
        ecommerce: "Tokopedia",
        kategori: "Audio, Video & Hifi",
        produk: 'Speaker "Pro" Studio, 20W',
        toko: 'Toko "Maju", Jaya',
        harga: 450000,
        harga_coret: 600000,
        tanggal: "2026-10-20",
        sumber: 'Tokopedia · Toko "Maju", Jaya',
        url_produk: "https://www.tokopedia.com/maju/speaker",
        gambar: "default",
        gambar_nama_acak: "pd_csvtest.webp",
        ukuran_awal_kb: 180,
        ukuran_kompres_kb: 35
      };
      const csvOut = Engine.serializeToCSV([trickyRow]);
      const parsedBack = Engine.parseCSV(csvOut);
      const intact =
        parsedBack.length === 1 &&
        parsedBack[0].produk === trickyRow.produk &&
        parsedBack[0].toko === trickyRow.toko &&
        parsedBack[0].kategori === trickyRow.kategori;
      record(
        "T-10",
        "Modul 1 · Integritas Ekspor CSV",
        "Ekspor & impor ulang CSV menjaga karakter koma dan tanda kutip ganda (RFC-4180)",
        intact,
        `Round-trip produk [${parsedBack[0]?.produk || ""}] dan toko [${parsedBack[0]?.toko || ""}] utuh 100%.`,
        t0
      );
    }

    // T-11: Network-Aware Adaptive Distribution & Zero-Leak Low-Data Deferral
    {
      const t0 = performance.now();
      const Adaptive = window.PriceDetectiveAdaptive;
      let passed = false;
      let detail = "Modul js/adaptive.js tidak termuat.";
      if (Adaptive) {
        const prevPref = Adaptive.getPreference();
        try {
          Adaptive.setPreference("rendah");
          const sampleUrl = "https://cdn.dummyjson.com/products/images/demo-thumb.webp";
          const html = Adaptive.buildAdaptiveImgTag({
            url: sampleUrl,
            alt: "Produk Uji",
            className: "live-card-thumb"
          });
          const holder = document.createElement("div");
          holder.innerHTML = html;
          const imgNode = holder.querySelector("img");
          const initialSrc = imgNode ? imgNode.getAttribute("src") || "" : "";
          const noEarlyRemoteSrc =
            initialSrc !== sampleUrl &&
            initialSrc.startsWith("data:image/svg+xml") &&
            Boolean(imgNode && imgNode.dataset.adaptiveSrc === sampleUrl);
          const loadedOk = Adaptive.loadDeferredImage(imgNode);
          const restoredOk = Boolean(imgNode && imgNode.getAttribute("src") === sampleUrl && !imgNode.dataset.adaptiveSrc);
          const tiersOk =
            Adaptive.TIERS.tinggi.width === 960 &&
            Adaptive.TIERS.sedang.width === 640 &&
            Adaptive.TIERS.rendah.width === 320 &&
            Adaptive.TIERS.rendah.savingVsHighPct >= 85;
          passed = noEarlyRemoteSrc && loadedOk && restoredOk && tiersOk;
          detail = `3 tier aktif (960/640/320 px, hemat ${Adaptive.TIERS.rendah.savingVsHighPct}%); mode hemat menahan src eksternal (0 request) hingga diketuk.`;
        } finally {
          Adaptive.setPreference(prevPref);
        }
      }
      record(
        "T-11",
        "Modul 3 · Distribusi Adaptif",
        "Varian resolusi 960/640/320 px dan mode hemat menahan unduhan foto internet sebelum diketuk",
        passed,
        detail,
        t0
      );
    }

    const passedCount = results.filter((r) => r.passed).length;
    return {
      results,
      passedCount,
      totalCount: results.length,
      timestamp: new Date().toLocaleString("id-ID")
    };
  }

  return {
    escapeHtml,
    runAutomatedVerificationSuite
  };
})();

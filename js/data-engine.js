/**
 * Module 1: Data Acquisition, Validation, Normalization, Median, Deviation,
 * Fake-Discount Intelligence, Trust Score & RFC-4180 CSV Serialization.
 */
window.PriceDetectiveEngine = (() => {
  const MAX_REASONABLE_PRICE = 1e12; // Rp 1 Triliun upper bound sanity check

  const IDR_FORMAT = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  });

  function formatRupiah(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) return "—";
    return IDR_FORMAT.format(Math.round(value));
  }

  function normalizeText(raw) {
    if (raw === null || raw === undefined) return "";
    return String(raw).trim().replace(/\s+/g, " ");
  }

  function hasDangerousHtmlPattern(str) {
    if (!str) return false;
    return /<\s*script|onerror\s*=|onload\s*=|<\s*img|<\s*iframe|javascript:/i.test(String(str));
  }

  /**
   * Only allows safe http:// or https:// URLs; rejects javascript:, data:, vbscript:, etc.
   */
  function validateSafeHttpUrl(raw) {
    const s = normalizeText(raw);
    if (!s) return null;
    try {
      const parsed = new URL(s);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
      return null;
    } catch {
      return null;
    }
  }

  function validateCompressedImageDataUrl(raw) {
    if (typeof raw !== "string") return null;
    if (/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(raw)) {
      return raw;
    }
    if (/^https:\/\/(cdn\.dummyjson\.com|images\.openfoodfacts\.org|[a-z0-9-]+\.openfoodfacts\.org)\//i.test(raw)) {
      return raw;
    }
    return null;
  }

  function parsePrice(raw) {
    if (raw === null || raw === undefined || raw === "") return NaN;
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : NaN;
    const s = String(raw).trim();
    if (!s) return NaN;
    const strippedCurrency = s.replace(/^(rp\.?|idr)\s*/i, "").trim();
    if (!/^-?[\d.,]+$/.test(strippedCurrency)) return NaN;

    let normalized = strippedCurrency;
    if (/^-?\d{1,3}(\.\d{3})+$/.test(normalized)) {
      normalized = normalized.replace(/\./g, "");
    } else if (/^-?\d{1,3}(,\d{3})+$/.test(normalized)) {
      normalized = normalized.replace(/,/g, "");
    } else {
      normalized = normalized.replace(/,/g, ".");
    }
    const num = Number(normalized);
    return Number.isFinite(num) ? num : NaN;
  }

  function parseIsoDate(raw) {
    const s = normalizeText(raw);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return null;
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (
      dt.getUTCFullYear() !== year ||
      dt.getUTCMonth() !== month - 1 ||
      dt.getUTCDate() !== day
    ) {
      return null;
    }
    return s;
  }

  function parseCSV(csvText) {
    const rows = [];
    let current = [];
    let cell = "";
    let inQuotes = false;
    const text = String(csvText || "")
      .replace(/^\uFEFF/, "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n");

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          current.push(cell);
          cell = "";
        } else if (ch === "\n") {
          current.push(cell);
          if (current.some((c) => c.trim() !== "")) rows.push(current);
          current = [];
          cell = "";
        } else {
          cell += ch;
        }
      }
    }
    if (cell.length > 0 || current.length > 0) {
      current.push(cell);
      if (current.some((c) => c.trim() !== "")) rows.push(current);
    }

    if (rows.length < 2) {
      throw new Error("CSV harus memiliki baris header dan minimal satu baris data.");
    }

    const headers = rows[0].map((h) => h.trim().toLowerCase());
    return rows.slice(1).map((cols, idx) => {
      const obj = { _rowNumber: idx + 2 };
      headers.forEach((h, cIdx) => {
        obj[h] = cols[cIdx] !== undefined ? cols[cIdx] : "";
      });
      return obj;
    });
  }

  function serializeToCSV(rows, headers) {
    const cols = headers || [
      "id",
      "ecommerce",
      "kategori",
      "produk",
      "toko",
      "harga",
      "harga_coret",
      "tanggal",
      "sumber",
      "url_produk",
      "gambar",
      "gambar_nama_acak",
      "ukuran_awal_kb",
      "ukuran_kompres_kb"
    ];

    const escapeCell = (rawVal) => {
      if (rawVal === null || rawVal === undefined) return "";
      const str = String(rawVal);
      if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [cols.map(escapeCell).join(",")];
    rows.forEach((row) => {
      lines.push(cols.map((col) => escapeCell(row[col])).join(","));
    });
    return lines.join("\r\n");
  }

  function parseJSONInput(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.data)) return parsed.data;
    if (parsed && Array.isArray(parsed.products)) return parsed.products;
    throw new Error("Format JSON harus berupa array objek atau objek dengan properti 'data'.");
  }

  function pickField(row, candidates) {
    for (const key of candidates) {
      if (row[key] !== undefined && row[key] !== null) return row[key];
    }
    return undefined;
  }

  function validateAndCleanDataset(rawRows) {
    if (!Array.isArray(rawRows)) {
      throw new Error("Dataset tidak valid: harus berupa daftar baris.");
    }

    const validRows = [];
    const rejectedRows = [];
    const seenKeys = new Set();
    let xssNeutralizedCount = 0;

    rawRows.forEach((raw, idx) => {
      const rowNum = raw && raw._rowNumber ? raw._rowNumber : idx + 1;
      if (!raw || typeof raw !== "object") {
        rejectedRows.push({
          rowNum,
          ecommerce: "Lainnya",
          produk: "(Tidak Valid)",
          toko: "(Tidak Valid)",
          hargaRaw: "(Kosong)",
          tanggalRaw: "(Kosong)",
          reasons: ["Struktur baris bukan objek data valid"]
        });
        return;
      }

      const rawEcommerce = normalizeText(pickField(raw, ["ecommerce", "platform", "marketplace"])) || "Lainnya";
      const rawKategori = normalizeText(pickField(raw, ["kategori", "category", "cat"])) || "Umum";
      const rawProduk = normalizeText(pickField(raw, ["produk", "product", "nama_produk", "name"]));
      const rawToko = normalizeText(pickField(raw, ["toko", "store", "shop", "merchant"]));
      const rawSumber = normalizeText(pickField(raw, ["sumber", "source"])) || `${rawEcommerce} · ${rawToko}`;
      const rawUrl = pickField(raw, ["url_produk", "url", "link"]);
      const rawHarga = pickField(raw, ["harga", "price"]);
      const rawHargaCoret = pickField(raw, ["harga_coret", "original_price", "strikethrough_price"]);
      const rawTanggal = pickField(raw, ["tanggal", "date", "observed_at"]);
      const rawGambar = normalizeText(pickField(raw, ["gambar", "image", "image_type"])) || "default";
      const rawRandomFilename = normalizeText(pickField(raw, ["gambar_nama_acak", "safe_filename"])) || "pd_auto_asset.webp";
      const rawDataUrl = validateCompressedImageDataUrl(pickField(raw, ["gambar_data_url", "compressedDataUrl"]));
      const rawAwalKb = Number(pickField(raw, ["ukuran_awal_kb", "original_kb"]));
      const rawKompresKb = Number(pickField(raw, ["ukuran_kompres_kb", "compressed_kb"]));

      const reasons = [];

      if (!rawProduk) reasons.push("Nama produk kosong");
      if (!rawToko) reasons.push("Nama toko/sumber kosong");

      const parsedPrice = parsePrice(rawHarga);
      if (rawHarga === "" || rawHarga === null || rawHarga === undefined) {
        reasons.push("Harga kosong");
      } else if (Number.isNaN(parsedPrice) || !Number.isFinite(parsedPrice)) {
        reasons.push(`Harga tidak valid ("${String(rawHarga)}")`);
      } else if (parsedPrice <= 0) {
        reasons.push(`Harga negatif atau nol (${parsedPrice})`);
      } else if (parsedPrice > MAX_REASONABLE_PRICE) {
        reasons.push(`Harga ekstrem melampaui batas wajar (${parsedPrice})`);
      }

      const validDate = parseIsoDate(rawTanggal);
      if (!validDate) {
        reasons.push(`Tanggal tidak valid ("${String(rawTanggal || "")}")`);
      }

      let parsedCoret = null;
      if (rawHargaCoret !== undefined && rawHargaCoret !== null && String(rawHargaCoret).trim() !== "") {
        const c = parsePrice(rawHargaCoret);
        if (Number.isFinite(c) && c > parsedPrice && c <= MAX_REASONABLE_PRICE) {
          parsedCoret = c;
        }
      }

      if (reasons.length > 0) {
        rejectedRows.push({
          rowNum,
          ecommerce: rawEcommerce,
          produk: rawProduk || "(Kosong)",
          toko: rawToko || "(Kosong)",
          hargaRaw: rawHarga === undefined || rawHarga === null || rawHarga === "" ? "(Kosong)" : String(rawHarga),
          tanggalRaw: String(rawTanggal || "(Kosong)"),
          reasons
        });
        return;
      }

      const dedupKey = `${rawKategori.toLowerCase()}|${rawProduk.toLowerCase()}|${rawEcommerce.toLowerCase()}|${rawToko.toLowerCase()}|${validDate}`;
      if (seenKeys.has(dedupKey)) {
        rejectedRows.push({
          rowNum,
          ecommerce: rawEcommerce,
          produk: rawProduk,
          toko: rawToko,
          hargaRaw: formatRupiah(parsedPrice),
          tanggalRaw: validDate,
          reasons: ["Duplikat pengamatan (produk + e-commerce + toko + tanggal sama)"]
        });
        return;
      }
      seenKeys.add(dedupKey);

      const safeUrl = validateSafeHttpUrl(rawUrl);
      const unsafeUrlBlocked = Boolean(rawUrl && normalizeText(rawUrl) && !safeUrl);
      const hasXss = [rawEcommerce, rawKategori, rawProduk, rawToko, rawSumber].some(hasDangerousHtmlPattern) || unsafeUrlBlocked;
      if (hasXss) xssNeutralizedCount++;

      validRows.push({
        id: normalizeText(raw.id) || `ROW-${rowNum}`,
        ecommerce: rawEcommerce,
        kategori: rawKategori,
        produk: rawProduk,
        toko: rawToko,
        sumber: rawSumber,
        url_produk: safeUrl,
        unsafeUrlBlocked,
        harga: parsedPrice,
        harga_coret: parsedCoret,
        tanggal: validDate,
        gambar: rawGambar,
        gambar_nama_acak: rawRandomFilename,
        gambar_data_url: rawDataUrl,
        ukuran_awal_kb: Number.isFinite(rawAwalKb) && rawAwalKb > 0 ? rawAwalKb : 185.0,
        ukuran_kompres_kb: Number.isFinite(rawKompresKb) && rawKompresKb > 0 ? rawKompresKb : 39.0,
        xssFlagged: hasXss
      });
    });

    return {
      validRows,
      rejectedRows,
      stats: {
        totalRaw: rawRows.length,
        validCount: validRows.length,
        rejectedCount: rejectedRows.length,
        xssNeutralizedCount
      }
    };
  }

  function computeMedian(numbers) {
    const valid = numbers.filter((n) => typeof n === "number" && Number.isFinite(n) && n > 0);
    if (valid.length === 0) return null;
    const sorted = [...valid].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 1) return sorted[mid];
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function computeDeviationPercent(price, median) {
    if (!median || median <= 0 || !Number.isFinite(price)) return null;
    return ((price - median) / median) * 100;
  }

  function classifyDeviation(devPct) {
    if (devPct === null || !Number.isFinite(devPct)) {
      return { key: "unknown", label: "Median tidak tersedia", shortLabel: "Belum Ada Median", badgeClass: "badge-info", pctStr: "—" };
    }
    const rounded = Number(devPct.toFixed(1));
    const sign = rounded > 0 ? "+" : "";
    const pctStr = `${sign}${rounded.toFixed(1)}%`;

    if (rounded < -5) {
      return { key: "worth", label: `Di bawah median (${pctStr})`, shortLabel: "Worth It", badgeClass: "badge-worth", pctStr };
    }
    if (rounded <= 5) {
      return { key: "fair", label: `Dekat median (${pctStr})`, shortLabel: "Wajar", badgeClass: "badge-fair", pctStr };
    }
    return { key: "high", label: `Di atas median (${pctStr})`, shortLabel: "Di Atas Median", badgeClass: "badge-high", pctStr };
  }

  function evaluateListingMetrics(item, median, histMax, storeCount) {
    const devPct = computeDeviationPercent(item.harga, median);
    const status = classifyDeviation(devPct);
    const claimedDiscountPct =
      item.harga_coret && item.harga_coret > item.harga
        ? Math.round(((item.harga_coret - item.harga) / item.harga_coret) * 100)
        : null;

    // Real discount compared to market median (positive means cheaper than median)
    const realDiscountPct =
      median && median > 0 ? Number((((median - item.harga) / median) * 100).toFixed(1)) : 0;

    // Gap between what the merchant claims and the actual market saving
    const discountGapPct =
      claimedDiscountPct !== null ? Number((claimedDiscountPct - Math.max(0, realDiscountPct)).toFixed(1)) : 0;

    let fakeDiscountRisk = "RENDAH";
    let fakeDiscountReason = null;
    if (claimedDiscountPct !== null) {
      if (item.harga_coret > histMax * 1.15 && median && item.harga_coret > median * 1.25) {
        fakeDiscountRisk = "TINGGI";
        fakeDiscountReason = `Klaim diskon ${claimedDiscountPct}% memakai harga coret ${formatRupiah(item.harga_coret)}, jauh melampaui riwayat tertinggi pasar (${formatRupiah(histMax)}).`;
      } else if (claimedDiscountPct >= 20 && median && item.harga >= median * 0.95) {
        fakeDiscountRisk = "SEDANG";
        fakeDiscountReason = `Klaim diskon ${claimedDiscountPct}%, namun harga jual ${formatRupiah(item.harga)} masih setara atau di atas median pasar (${formatRupiah(median)}).`;
      }
    }

    // Transparent Fairness & Trust Score (0 - 100)
    const baseDev = devPct ?? 0;
    let trustScore = Math.round(Math.max(8, Math.min(96, 56 - baseDev * 1.45)));
    if (fakeDiscountRisk === "TINGGI") {
      trustScore = Math.max(8, trustScore - 10);
    } else if (fakeDiscountRisk === "SEDANG") {
      trustScore = Math.max(8, trustScore - 5);
    }

    let trustLabel = "WAJAR";
    let trustTone = "fair";
    if (trustScore >= 66) {
      trustLabel = "WORTH IT";
      trustTone = "worth";
    } else if (trustScore < 42) {
      trustLabel = "KEMAHALAN";
      trustTone = "high";
    }

    const scoreReasons = [];
    if (devPct !== null) {
      if (devPct < -5) {
        scoreReasons.push({ tone: "worth", text: `Harga jual ${Math.abs(devPct).toFixed(1)}% lebih rendah dari median pasar (${formatRupiah(median)}).` });
      } else if (devPct <= 5) {
        scoreReasons.push({ tone: "caution", text: `Harga berada di rentang wajar pasar (${status.pctStr} terhadap median ${formatRupiah(median)}).` });
      } else {
        scoreReasons.push({ tone: "danger", text: `Harga ${devPct.toFixed(1)}% lebih tinggi dibandingkan median pembanding (${formatRupiah(median)}).` });
      }
    }

    if (fakeDiscountRisk === "TINGGI") {
      scoreReasons.push({ tone: "danger", text: `Indikasi diskon palsu TINGGI: ${fakeDiscountReason}` });
    } else if (fakeDiscountRisk === "SEDANG") {
      scoreReasons.push({ tone: "caution", text: `Perlu waspada (Risiko SEDANG): ${fakeDiscountReason}` });
    } else if (claimedDiscountPct !== null) {
      scoreReasons.push({ tone: "worth", text: `Klaim potongan ${claimedDiscountPct}% masih proporsional terhadap riwayat harga pasar.` });
    } else {
      scoreReasons.push({ tone: "info", text: "Penjual menampilkan harga langsung tanpa klaim harga coret." });
    }

    if (storeCount < 2) {
      scoreReasons.push({ tone: "caution", text: "Pembanding kurang dari 2 toko: median belum merepresentasikan pasar luas." });
    }
    if (item.xssFlagged) {
      scoreReasons.push({ tone: "info", text: "Terdapat pola teks/URL tidak aman pada masukan mentah yang telah disanitasi otomatis." });
    }

    return {
      deviationPct: devPct,
      status,
      claimedDiscountPct,
      realDiscountPct,
      discountGapPct,
      fakeDiscountRisk,
      fakeDiscountReason,
      trustScore,
      trustLabel,
      trustTone,
      scoreReasons
    };
  }

  function analyzeCatalog(validRows) {
    const groups = new Map();

    validRows.forEach((row) => {
      const key = `${row.kategori}|||${row.produk}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          kategori: row.kategori,
          produk: row.produk,
          gambar: row.gambar,
          allRows: []
        });
      }
      groups.get(key).allRows.push(row);
    });

    const products = [];

    groups.forEach((g) => {
      const byStore = new Map();
      const dateSet = new Set();

      g.allRows.forEach((r) => {
        dateSet.add(r.tanggal);
        const storeKey = `${r.ecommerce}|||${r.toko}`;
        if (!byStore.has(storeKey)) byStore.set(storeKey, []);
        byStore.get(storeKey).push(r);
      });

      const storeLatest = [];
      const seriesByStore = [];
      const chronologyByStore = new Map();

      byStore.forEach((records, storeKey) => {
        const sorted = [...records].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
        const latest = { ...sorted[sorted.length - 1] };
        const withPhoto = [...sorted].reverse().find((x) => x.gambar_data_url);
        if (withPhoto && !latest.gambar_data_url) {
          latest.gambar_data_url = withPhoto.gambar_data_url;
          latest.gambar_nama_acak = withPhoto.gambar_nama_acak;
          latest.ukuran_awal_kb = withPhoto.ukuran_awal_kb;
          latest.ukuran_kompres_kb = withPhoto.ukuran_kompres_kb;
        }
        storeLatest.push(latest);
        chronologyByStore.set(
          storeKey,
          sorted.map((pt) => ({ tanggal: pt.tanggal, harga: pt.harga, harga_coret: pt.harga_coret }))
        );
        seriesByStore.push({
          toko: `${latest.ecommerce} · ${latest.toko}`,
          ecommerce: latest.ecommerce,
          points: sorted.map((pt) => ({ tanggal: pt.tanggal, harga: pt.harga, harga_coret: pt.harga_coret }))
        });
      });

      const sortedDates = [...dateSet].sort();
      const latestPrices = storeLatest.map((s) => s.harga);
      const median = computeMedian(latestPrices);
      const mean = latestPrices.length > 0 ? latestPrices.reduce((a, b) => a + b, 0) / latestPrices.length : null;
      const histAllPrices = g.allRows.map((r) => r.harga);
      const histMax = Math.max(...histAllPrices);
      const histMin = Math.min(...histAllPrices);

      const listings = storeLatest.map((item) => {
        const storeKey = `${item.ecommerce}|||${item.toko}`;
        const metrics = evaluateListingMetrics(item, median, histMax, storeLatest.length);
        const savingsPct =
          item.ukuran_awal_kb > 0
            ? ((item.ukuran_awal_kb - item.ukuran_kompres_kb) / item.ukuran_awal_kb) * 100
            : 0;

        return {
          ...item,
          storeKey,
          ...metrics,
          imageReductionPct: savingsPct,
          chronology: chronologyByStore.get(storeKey) || []
        };
      });

      const bestListing = [...listings].sort((a, b) => a.harga - b.harga)[0];
      const highRiskListing = listings.find((l) => l.fakeDiscountRisk === "TINGGI") || null;
      const insufficientComparators = listings.length < 2;
      const hasEnoughTimePoints = sortedDates.length > 1;
      const maxCoret = Math.max(0, ...g.allRows.map((r) => r.harga_coret || 0));
      const platforms = [...new Set(listings.map((l) => l.ecommerce))];

      products.push({
        key: g.key,
        kategori: g.kategori,
        produk: g.produk,
        gambar: g.gambar,
        median,
        mean,
        histMin,
        histMax,
        maxCoret: maxCoret > 0 ? maxCoret : null,
        platforms,
        storeCount: listings.length,
        observationCount: g.allRows.length,
        uniqueDates: sortedDates,
        hasEnoughTimePoints,
        insufficientComparators,
        fairnessScore: bestListing ? bestListing.trustScore : 50,
        fairnessLabel: bestListing ? bestListing.trustLabel : "WAJAR",
        fairnessTone: bestListing ? bestListing.trustTone : "fair",
        highRiskListing,
        listings,
        seriesByStore
      });
    });

    const categories = [...new Set(products.map((p) => p.kategori))].sort();
    const allPlatforms = [...new Set(validRows.map((r) => r.ecommerce))].sort();

    return { products, categories, allPlatforms };
  }

  /* --------------------------------------------------------------------------
     Hybrid Real-Time Open Product Search (DummyJSON + Open Food Facts + 5 Marketplaces)
     -------------------------------------------------------------------------- */
  const liveSearchCache = new Map();
  const USD_TO_IDR_ESTIMATE = 16000;

  function buildMarketplaceSearchUrls(rawQuery) {
    const q = normalizeText(rawQuery);
    const enc = encodeURIComponent(q);
    return [
      { id: "tokopedia", name: "Tokopedia", url: `https://www.tokopedia.com/search?st=product&q=${enc}` },
      { id: "shopee", name: "Shopee", url: `https://shopee.co.id/search?keyword=${enc}` },
      { id: "lazada", name: "Lazada", url: `https://www.lazada.co.id/catalog/?q=${enc}` },
      { id: "blibli", name: "Blibli", url: `https://www.blibli.com/cari/${enc}` },
      { id: "tiktok", name: "TikTok Shop", url: `https://www.tiktok.com/search?q=${enc}%20shop` }
    ];
  }

  function expandIndonesianQuery(rawQuery) {
    const cleaned = normalizeText(rawQuery).toLowerCase();
    if (!cleaned) return [];
    const map = (window.PriceDetectiveData && window.PriceDetectiveData.ID_TO_EN_SEARCH_MAP) || {};
    const terms = new Set([cleaned]);

    if (map[cleaned]) terms.add(map[cleaned]);
    cleaned.split(/\s+/).forEach((word) => {
      if (map[word]) terms.add(map[word]);
    });
    return [...terms].slice(0, 3);
  }

  async function fetchJsonWithTimeout(url, timeoutMs = 6500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function formatCategoryIndonesian(rawCat) {
    const c = String(rawCat || "").toLowerCase();
    if (/phone|laptop|tablet|mobile|electronic/.test(c)) return "Elektronik";
    if (/shoe|watch|shirt|dress|top|bag|jewel|sunglass|sport|fashion/.test(c)) return "Fashion & Olahraga";
    if (/grocer|food|snack|beverage|drink|coffee|tea|milk|noodle/.test(c)) return "Makanan & Minuman";
    if (/beauty|fragrance|skin/.test(c)) return "Kecantikan & Perawatan";
    if (/furniture|home|kitchen/.test(c)) return "Rumah & Dapur";
    return "Produk Live Web";
  }

  async function searchLiveProducts(rawQuery) {
    const query = normalizeText(rawQuery);
    const todayIso = new Date().toISOString().slice(0, 10);
    if (query.length < 2) {
      return { items: [], sourcesUsed: [], offline: false, query, observedDate: todayIso };
    }

    const cacheKey = query.toLowerCase();
    if (liveSearchCache.has(cacheKey)) {
      return liveSearchCache.get(cacheKey);
    }

    const terms = expandIndonesianQuery(query);
    const sourcesUsed = [];
    const seenIds = new Set();
    const items = [];
    let networkSuccessCount = 0;

    // 1. DummyJSON (query original + top English synonym if different)
    const dummyPromises = terms.slice(0, 2).map(async (term) => {
      try {
        const data = await fetchJsonWithTimeout(
          `https://dummyjson.com/products/search?q=${encodeURIComponent(term)}&limit=12`,
          6000
        );
        networkSuccessCount++;
        if (data && Array.isArray(data.products)) {
          data.products.forEach((p) => {
            const uid = `dj-${p.id}`;
            if (seenIds.has(uid)) return;
            seenIds.add(uid);
            const estIdr = Number.isFinite(p.price) && p.price > 0
              ? Math.round((p.price * USD_TO_IDR_ESTIMATE) / 1000) * 1000
              : null;
            items.push({
              liveId: uid,
              title: normalizeText(p.title),
              brand: normalizeText(p.brand) || "Global Catalog",
              category: formatCategoryIndonesian(p.category),
              rawCategory: normalizeText(p.category),
              description: normalizeText(p.description),
              estimatedIdr: estIdr,
              usdPrice: Number.isFinite(p.price) ? p.price : null,
              apiDiscountPct: Number.isFinite(p.discountPercentage) ? Math.round(p.discountPercentage) : null,
              rating: Number.isFinite(p.rating) ? Number(p.rating.toFixed(1)) : null,
              thumbnail: validateCompressedImageDataUrl(p.thumbnail) || null,
              sourceName: "Live API · DummyJSON",
              observedDate: todayIso,
              marketplaceLinks: buildMarketplaceSearchUrls(p.title)
            });
          });
          if (data.products.length > 0 && !sourcesUsed.includes("DummyJSON")) {
            sourcesUsed.push("DummyJSON");
          }
        }
      } catch {
        // Handled gracefully
      }
    });

    // 2. Open Food Facts (for Indonesian FMCG / snacks / drinks; skip if tech/fashion query already matched well)
    const isLikelyNonFood = /\b(iphone|samsung|macbook|laptop|tablet|ipad|watch|jam|sepatu|shoe|shirt|baju|keyboard|mouse|monitor|ssd|headphone|earbuds|parfum|perfume|kacamata|sunglass|motor|mobil|sofa|kursi|meja)\b/i.test(query);
    const offPromise = isLikelyNonFood
      ? Promise.resolve()
      : (async () => {
          try {
            const offUrl = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,brands,categories,image_front_small_url,image_url`;
            const data = await fetchJsonWithTimeout(offUrl, 6000);
            networkSuccessCount++;
            if (data && Array.isArray(data.products)) {
              let added = 0;
              data.products.forEach((p) => {
                const name = normalizeText(p.product_name);
                if (!name || name.length < 3) return;
                const uid = `off-${p.code || name.toLowerCase()}`;
                if (seenIds.has(uid)) return;
                seenIds.add(uid);
                const brand = normalizeText(p.brands).split(",")[0] || "Open Food Facts";
                const thumb = validateCompressedImageDataUrl(p.image_front_small_url || p.image_url);
                items.push({
                  liveId: uid,
                  title: name,
                  brand,
                  category: "Makanan & Minuman",
                  rawCategory: normalizeText(p.categories).split(",")[0] || "FMCG",
                  description: `Produk terdaftar pada database terbuka Open Food Facts (merek: ${brand}).`,
                  estimatedIdr: null,
                  usdPrice: null,
                  apiDiscountPct: null,
                  rating: null,
                  thumbnail: thumb || null,
                  sourceName: "Live API · Open Food Facts",
                  observedDate: todayIso,
                  marketplaceLinks: buildMarketplaceSearchUrls(`${brand !== "Open Food Facts" ? `${brand} ` : ""}${name}`)
                });
                added++;
              });
              if (added > 0 && !sourcesUsed.includes("Open Food Facts")) {
                sourcesUsed.push("Open Food Facts");
              }
            }
          } catch {
            // Handled gracefully
          }
        })();

    await Promise.all([...dummyPromises, offPromise]);

    const result = {
      items: items.slice(0, 16),
      sourcesUsed,
      offline: networkSuccessCount === 0,
      query,
      expandedTerms: terms,
      observedDate: todayIso
    };

    if (networkSuccessCount > 0) {
      liveSearchCache.set(cacheKey, result);
    }
    return result;
  }

  return {
    MAX_REASONABLE_PRICE,
    formatRupiah,
    normalizeText,
    hasDangerousHtmlPattern,
    validateSafeHttpUrl,
    parsePrice,
    parseIsoDate,
    parseCSV,
    serializeToCSV,
    parseJSONInput,
    validateAndCleanDataset,
    computeMedian,
    computeDeviationPercent,
    classifyDeviation,
    evaluateListingMetrics,
    analyzeCatalog,
    buildMarketplaceSearchUrls,
    expandIndonesianQuery,
    searchLiveProducts
  };
})();

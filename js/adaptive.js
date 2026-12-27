/**
 * Price Detective — Modul 3: Distribusi Adaptif (Network-Aware Adaptive Delivery)
 * - Mendeteksi kondisi jaringan melalui Network Information API (dengan fallback aman Firefox/Safari)
 * - Menyajikan 3 varian resolusi nyata (960px / 640px / 320px WebP) sesuai bandwidth
 * - Mode Hemat Data (320px) mencegah unduhan foto eksternal SEBELUM elemen <img> dibuat (0-leak Network)
 * - Mendukung switcher manual untuk demo dosen & sinkronisasi lintas komponen
 */
window.PriceDetectiveAdaptive = (() => {
  "use strict";

  const STORAGE_KEY = "pd_mode_jaringan";
  const BASELINE_HIGH_BYTES = 32528; // foto-tinggi.webp (960x640)

  const TIERS = {
    tinggi: {
      id: "tinggi",
      shortLabel: "Cepat · 960px",
      label: "Kualitas Tinggi (960 × 640 px)",
      shortMode: "Jaringan Cepat",
      width: 960,
      height: 640,
      assetPath: "assets/adaptif/foto-tinggi.webp",
      approxKb: 31.8,
      savingVsHighPct: 0,
      remotePolicy: "Foto produk real-time dimuat otomatis (lazy-load).",
      badgeClass: "badge-worth"
    },
    sedang: {
      id: "sedang",
      shortLabel: "Sedang · 640px",
      label: "Kualitas Sedang (640 × 427 px)",
      shortMode: "Jaringan Sedang",
      width: 640,
      height: 427,
      assetPath: "assets/adaptif/foto-sedang.webp",
      approxKb: 12.6,
      savingVsHighPct: 60.3,
      remotePolicy: "Foto produk real-time dimuat bertahap (lazy-load).",
      badgeClass: "badge-fair"
    },
    rendah: {
      id: "rendah",
      shortLabel: "Hemat · 320px",
      label: "Mode Hemat Data (320 × 213 px)",
      shortMode: "Jaringan Lemah",
      width: 320,
      height: 213,
      assetPath: "assets/adaptif/foto-rendah.webp",
      approxKb: 3.5,
      savingVsHighPct: 89.1,
      remotePolicy: "Foto internet ditunda (0 request) sampai pengguna mengetuk foto.",
      badgeClass: "badge-caution"
    }
  };

  function getConnection() {
    return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
  }

  function escapeAttr(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  let preference = "auto";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "auto" || saved === "tinggi" || saved === "sedang" || saved === "rendah") {
      preference = saved;
    }
  } catch {}

  function detectNetworkTier() {
    const conn = getConnection();
    if (!conn) return "sedang";
    const eff = String(conn.effectiveType || "").toLowerCase();
    if (conn.saveData || /(^|-)2g$/.test(eff) || eff === "3g") {
      return "rendah";
    }
    if (typeof conn.downlink === "number" && Number.isFinite(conn.downlink) && conn.downlink < 5) {
      return "sedang";
    }
    return "tinggi";
  }

  function getEffectiveMode() {
    return preference === "auto" ? detectNetworkTier() : preference;
  }

  function getPreference() {
    return preference;
  }

  function getTierInfo(modeId) {
    return TIERS[modeId || getEffectiveMode()] || TIERS.sedang;
  }

  function getTelemetry() {
    const conn = getConnection();
    const effectiveMode = getEffectiveMode();
    const supported = Boolean(conn);
    const effectiveType = conn && conn.effectiveType ? String(conn.effectiveType) : "tidak didukung";
    const downlink = conn && typeof conn.downlink === "number" ? `${conn.downlink} Mbps` : "—";
    const saveData = Boolean(conn && conn.saveData);
    const sourceLabel =
      preference !== "auto"
        ? "Dipilih manual (mode demo)"
        : supported
        ? `Otomatis · ${effectiveType.toUpperCase()}${saveData ? " + Save-Data" : ""}`
        : "Fallback Sedang (browser tanpa Network Info API)";

    return {
      preference,
      effectiveMode,
      tier: getTierInfo(effectiveMode),
      supported,
      effectiveType,
      downlink,
      saveData,
      sourceLabel,
      deferredCount: countDeferredImages()
    };
  }

  // Theme-friendly inline SVG placeholder (zero external HTTP requests!)
  const DEFERRED_PLACEHOLDER_SVG =
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">` +
        `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
        `<stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#1E293B"/>` +
        `</linearGradient></defs>` +
        `<rect width="160" height="160" rx="14" fill="url(#g)"/>` +
        `<rect x="10" y="10" width="140" height="140" rx="10" fill="none" stroke="#94A3B8" stroke-opacity="0.35" stroke-dasharray="6 4"/>` +
        `<g fill="none" stroke="#F8FAFC" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">` +
        `<rect x="52" y="42" width="56" height="42" rx="8"/>` +
        `<circle cx="70" cy="58" r="4"/>` +
        `<path d="M56 78l14-12 10 8 12-11 12 15"/>` +
        `</g>` +
        `<text x="80" y="108" text-anchor="middle" font-family="Plus Jakarta Sans,system-ui,sans-serif" font-size="12" font-weight="700" fill="#F8FAFC">Ketuk muat foto</text>` +
        `<text x="80" y="126" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="10" fill="#FDBA74">Mode Hemat Data</text>` +
        `</svg>`
    );

  function isRemoteHttpUrl(url) {
    return /^https?:\/\//i.test(String(url || "").trim());
  }

  function shouldDeferRemoteImage(url) {
    return getEffectiveMode() === "rendah" && isRemoteHttpUrl(url);
  }

  /**
   * Builds an <img> element string with ZERO network leak when in low-data mode.
   * The remote URL is NEVER put in `src` while mode === "rendah".
   */
  function buildAdaptiveImgTag({ url, alt = "", className = "", fallbackUrl = "", lazy = true }) {
    const cleanUrl = String(url || "").trim();
    const safeFallback = escapeAttr(fallbackUrl || "");
    const safeAlt = escapeAttr(alt);
    if (shouldDeferRemoteImage(cleanUrl)) {
      return `<img class="${escapeAttr(className)} adaptive-deferred" src="${DEFERRED_PLACEHOLDER_SVG}" data-adaptive-src="${escapeAttr(
        cleanUrl
      )}" data-fallback-src="${safeFallback}" alt="${safeAlt}" role="button" tabindex="0" title="Mode Hemat Data: ketuk untuk mengunduh foto produk ini" />`;
    }
    const finalSrc = escapeAttr(cleanUrl || fallbackUrl || DEFERRED_PLACEHOLDER_SVG);
    const loadingAttr = lazy ? ' loading="lazy" decoding="async"' : ' decoding="async"';
    return `<img class="${escapeAttr(className)}" src="${finalSrc}" data-fallback-src="${safeFallback}" alt="${safeAlt}"${loadingAttr} />`;
  }

  function loadDeferredImage(imgEl) {
    if (!imgEl || !imgEl.dataset || !imgEl.dataset.adaptiveSrc) return false;
    const realSrc = imgEl.dataset.adaptiveSrc;
    const fallbackSrc = imgEl.dataset.fallbackSrc || "";
    delete imgEl.dataset.adaptiveSrc;
    imgEl.dataset.adaptiveLoaded = "1";
    imgEl.classList.remove("adaptive-deferred");
    imgEl.classList.add("adaptive-loaded");
    imgEl.removeAttribute("role");
    imgEl.removeAttribute("tabindex");
    imgEl.removeAttribute("title");
    if (fallbackSrc) {
      imgEl.addEventListener(
        "error",
        () => {
          imgEl.src = fallbackSrc;
        },
        { once: true }
      );
    }
    imgEl.src = realSrc;
    notifyChange();
    return true;
  }

  function loadAllDeferredImages(root = document) {
    const nodes = root.querySelectorAll("img[data-adaptive-src]");
    let count = 0;
    nodes.forEach((img) => {
      if (loadDeferredImage(img)) count++;
    });
    return count;
  }

  function countDeferredImages(root = document) {
    return root.querySelectorAll("img[data-adaptive-src]").length;
  }

  function syncExistingRemoteImages() {
    if (getEffectiveMode() !== "rendah") {
      // Switching back to medium/high automatically loads any deferred images
      const nodes = document.querySelectorAll("img[data-adaptive-src]");
      nodes.forEach((img) => {
        const realSrc = img.dataset.adaptiveSrc;
        delete img.dataset.adaptiveSrc;
        img.classList.remove("adaptive-deferred");
        img.removeAttribute("role");
        img.removeAttribute("tabindex");
        img.removeAttribute("title");
        img.src = realSrc;
      });
    }
  }

  function notifyChange() {
    try {
      window.dispatchEvent(new CustomEvent("pd:adaptive-change", { detail: getTelemetry() }));
    } catch {}
  }

  function setPreference(nextPref) {
    const valid = nextPref === "auto" || nextPref === "tinggi" || nextPref === "sedang" || nextPref === "rendah";
    preference = valid ? nextPref : "auto";
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {}
    syncExistingRemoteImages();
    notifyChange();
    return getTelemetry();
  }

  let fetchSeq = 0;
  let lastObjectUrl = null;

  async function fetchActiveVariant(modeOverride) {
    const m = modeOverride || getEffectiveMode();
    const tier = getTierInfo(m);
    const seq = ++fetchSeq;
    try {
      const resp = await fetch(tier.assetPath, { cache: "no-store" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const blob = await resp.blob();
      if (seq !== fetchSeq && !modeOverride) return null;
      const objectUrl = URL.createObjectURL(blob);
      if (!modeOverride) {
        if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
        lastObjectUrl = objectUrl;
      }
      const bytes = blob.size;
      const savingPct = Math.max(0, ((BASELINE_HIGH_BYTES - bytes) / BASELINE_HIGH_BYTES) * 100);
      return {
        mode: m,
        tier,
        bytes,
        kbText: `${(bytes / 1024).toFixed(1)} KB`,
        savingPct: Number(savingPct.toFixed(1)),
        objectUrl,
        fromFallback: false
      };
    } catch {
      // Safe fallback when opened directly via file:// without local server
      return {
        mode: m,
        tier,
        bytes: Math.round(tier.approxKb * 1024),
        kbText: `${tier.approxKb.toFixed(1)} KB`,
        savingPct: tier.savingVsHighPct,
        objectUrl: tier.assetPath,
        fromFallback: true
      };
    }
  }

  // Global delegated click & keyboard handler for click-to-load deferred images
  document.addEventListener(
    "click",
    (e) => {
      const img = e.target && e.target.closest ? e.target.closest("img[data-adaptive-src]") : null;
      if (!img) return;
      e.preventDefault();
      e.stopPropagation();
      loadDeferredImage(img);
    },
    true
  );

  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const img = e.target && e.target.closest ? e.target.closest("img[data-adaptive-src]") : null;
      if (!img) return;
      e.preventDefault();
      e.stopPropagation();
      loadDeferredImage(img);
    },
    true
  );

  // Listen to real network changes when supported by browser
  const conn = getConnection();
  if (conn && typeof conn.addEventListener === "function") {
    conn.addEventListener("change", () => {
      if (preference === "auto") {
        syncExistingRemoteImages();
        notifyChange();
      }
    });
  }

  return {
    STORAGE_KEY,
    TIERS,
    BASELINE_HIGH_BYTES,
    DEFERRED_PLACEHOLDER_SVG,
    getPreference,
    setPreference,
    detectNetworkTier,
    getEffectiveMode,
    getTierInfo,
    getTelemetry,
    shouldDeferRemoteImage,
    buildAdaptiveImgTag,
    loadDeferredImage,
    loadAllDeferredImages,
    countDeferredImages,
    fetchActiveVariant
  };
})();

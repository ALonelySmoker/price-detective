/**
 * Module 2 & Module 4 (Image Compression, Security, RGB Histogram, ELA & Sobel Edge Lab)
 * - Binary magic-bytes validation (JPEG, PNG, WebP)
 * - Aspect-ratio resize + WebP/JPEG compression + EXIF removal verification
 * - Cryptographically random filename (pd_<hex>.webp)
 * - Real-time RGB + Luminance Histogram on HiDPI Canvas
 * - Visual Forensic Modes: Error Level Analysis (ELA) & Sobel Edge Detection
 * - Bandwidth savings estimator
 */
window.PriceDetectiveImage = (() => {
  const MAX_BYTES = 15 * 1024 * 1024;

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
    if (bytes < 1024) return `${Math.round(bytes)} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  function generateSafeRandomFilename(ext = "webp") {
    const bytes = new Uint8Array(8);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `pd_${hex}.${ext}`;
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Gagal mengonversi gambar terkompresi."));
      reader.readAsDataURL(blob);
    });
  }

  async function validateImageMagicBytes(file) {
    if (!file || file.size === 0) {
      return { valid: false, format: null, reason: "Berkas kosong atau tidak ditemukan." };
    }
    if (file.size > MAX_BYTES) {
      return { valid: false, format: null, reason: `Ukuran berkas melebihi batas aman (${formatBytes(MAX_BYTES)}).` };
    }

    const slice = file.slice(0, 16);
    const buf = await slice.arrayBuffer();
    const b = new Uint8Array(buf);

    if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
      return { valid: true, format: "jpeg", mime: "image/jpeg" };
    }
    if (
      b.length >= 8 &&
      b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
      b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a
    ) {
      return { valid: true, format: "png", mime: "image/png" };
    }
    if (
      b.length >= 12 &&
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
    ) {
      return { valid: true, format: "webp", mime: "image/webp" };
    }

    return {
      valid: false,
      format: null,
      reason: "Signature magic-bytes tidak cocok dengan JPEG, PNG, atau WebP (berkas ditolak demi keamanan)."
    };
  }

  async function detectExifMarker(blob) {
    const buf = await blob.slice(0, 65536).arrayBuffer();
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length - 9; i++) {
      if (
        bytes[i] === 0xff &&
        bytes[i + 1] === 0xe1 &&
        bytes[i + 4] === 0x45 &&
        bytes[i + 5] === 0x78 &&
        bytes[i + 6] === 0x69 &&
        bytes[i + 7] === 0x66
      ) {
        return true;
      }
    }
    return false;
  }

  function loadImageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Gagal mendekode pixel gambar."));
      };
      img.src = url;
    });
  }

  function computeCompressionMetrics(originalBytes, compressedBytes) {
    const savedBytes = Math.max(0, originalBytes - compressedBytes);
    const reductionPct = originalBytes > 0 ? ((originalBytes - compressedBytes) / originalBytes) * 100 : 0;
    const ratio = compressedBytes > 0 ? originalBytes / compressedBytes : 1;
    return {
      savedBytes,
      reductionPct,
      ratio,
      savedPer1kViews: savedBytes * 1000,
      savedPer10kViews: savedBytes * 10000
    };
  }

  function revokeResultUrls(res) {
    if (!res) return;
    if (res.originalUrl) URL.revokeObjectURL(res.originalUrl);
    if (res.compressedUrl) URL.revokeObjectURL(res.compressedUrl);
  }

  async function compressImageFile(file, options = {}) {
    const maxDimension = Number(options.maxDimension || 480);
    const quality = Number(options.quality || 0.8);
    const requestedFormat = options.format === "jpeg" ? "image/jpeg" : "image/webp";

    const magicCheck = await validateImageMagicBytes(file);
    if (!magicCheck.valid) {
      throw new Error(magicCheck.reason);
    }

    const exifBefore = await detectExifMarker(file);
    const img = await loadImageFromBlob(file);

    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;

    let targetW = origW;
    let targetH = origH;
    if (origW > maxDimension || origH > maxDimension) {
      const ratio = Math.min(maxDimension / origW, maxDimension / origH);
      targetW = Math.max(1, Math.round(origW * ratio));
      targetH = Math.max(1, Math.round(origH * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let outBlob = await new Promise((resolve) => canvas.toBlob(resolve, requestedFormat, quality));
    let actualMime = requestedFormat;
    if (!outBlob || (requestedFormat === "image/webp" && outBlob.type !== "image/webp")) {
      actualMime = "image/jpeg";
      outBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    }

    const exifAfter = await detectExifMarker(outBlob);
    const ext = actualMime === "image/webp" ? "webp" : "jpg";
    const safeFilename = generateSafeRandomFilename(ext);
    const compressedDataUrl = await blobToDataUrl(outBlob);

    const originalBytes = file.size;
    const compressedBytes = outBlob.size;
    const metrics = computeCompressionMetrics(originalBytes, compressedBytes);

    return {
      sourceFile: file,
      originalFilename: file.name,
      safeFilename,
      detectedInputFormat: magicCheck.format.toUpperCase(),
      outputFormat: ext.toUpperCase(),
      qualityPct: Math.round(quality * 100),
      originalDimensions: `${origW} × ${origH}`,
      targetDimensions: `${targetW} × ${targetH}`,
      origW,
      origH,
      targetW,
      targetH,
      originalBytes,
      compressedBytes,
      originalKb: Number((originalBytes / 1024).toFixed(1)),
      compressedKb: Number((compressedBytes / 1024).toFixed(1)),
      reductionPct: metrics.reductionPct,
      compressionRatio: metrics.ratio,
      savedBytes: metrics.savedBytes,
      savedPer1kViews: metrics.savedPer1kViews,
      savedPer10kViews: metrics.savedPer10kViews,
      meetsTarget50: metrics.reductionPct >= 50,
      exifBefore,
      exifRemoved: !exifAfter,
      originalUrl: URL.createObjectURL(file),
      compressedUrl: URL.createObjectURL(outBlob),
      compressedDataUrl,
      compressedBlob: outBlob
    };
  }

  /* --------------------------------------------------------------------------
     Real-Time RGB + Luminance Histogram
     -------------------------------------------------------------------------- */
  async function computeAndRenderHistogram(canvasEl, blobOrFile) {
    if (!canvasEl || !blobOrFile) return null;
    const img = await loadImageFromBlob(blobOrFile);

    // Downsample to max 360px for instant histogram computation
    const scale = Math.min(1, 360 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.drawImage(img, 0, 0, w, h);
    const { data } = octx.getImageData(0, 0, w, h);

    const r = new Uint32Array(256);
    const g = new Uint32Array(256);
    const b = new Uint32Array(256);
    const luma = new Uint32Array(256);

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    const totalPixels = w * h;

    for (let i = 0; i < data.length; i += 4) {
      const rv = data[i];
      const gv = data[i + 1];
      const bv = data[i + 2];
      const lv = Math.min(255, Math.round(0.299 * rv + 0.587 * gv + 0.114 * bv));
      r[rv]++;
      g[gv]++;
      b[bv]++;
      luma[lv]++;
      sumR += rv;
      sumG += gv;
      sumB += bv;
    }

    let maxBin = 1;
    // Ignore extreme clipping spikes at 0 and 255 slightly so midtones stay readable
    for (let i = 2; i < 254; i++) {
      if (r[i] > maxBin) maxBin = r[i];
      if (g[i] > maxBin) maxBin = g[i];
      if (b[i] > maxBin) maxBin = b[i];
    }
    if (maxBin < 4) {
      for (let i = 0; i < 256; i++) {
        maxBin = Math.max(maxBin, r[i], g[i], b[i]);
      }
    }

    const dpr = Math.max(window.devicePixelRatio || 1, 2);
    const cssW = canvasEl.clientWidth || 440;
    const cssH = canvasEl.clientHeight || 128;
    canvasEl.width = Math.round(cssW * dpr);
    canvasEl.height = Math.round(cssH * dpr);

    const ctx = canvasEl.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(20,22,26,0.08)";
    ctx.lineWidth = 1;
    for (let q = 1; q <= 3; q++) {
      const x = (cssW * q) / 4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cssH);
      ctx.stroke();
    }

    const drawChannel = (bins, strokeColor, fillColor) => {
      ctx.beginPath();
      ctx.moveTo(0, cssH);
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * cssW;
        const norm = Math.min(1, bins[i] / maxBin);
        const y = cssH - norm * (cssH - 10);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(cssW, cssH);
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * cssW;
        const norm = Math.min(1, bins[i] / maxBin);
        const y = cssH - norm * (cssH - 10);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    };

    drawChannel(luma, isDark ? "rgba(226,232,240,0.45)" : "rgba(20,22,26,0.3)", isDark ? "rgba(226,232,240,0.08)" : "rgba(20,22,26,0.05)");
    drawChannel(r, "#EF4444", "rgba(239, 68, 68, 0.16)");
    drawChannel(g, "#10B981", "rgba(16, 185, 129, 0.16)");
    drawChannel(b, "#3B82F6", "rgba(59, 130, 246, 0.16)");

    return {
      meanR: Math.round(sumR / totalPixels),
      meanG: Math.round(sumG / totalPixels),
      meanB: Math.round(sumB / totalPixels)
    };
  }

  /* --------------------------------------------------------------------------
     Visual Forensic Mode 1: Error Level Analysis (ELA)
     -------------------------------------------------------------------------- */
  async function renderErrorLevelAnalysis(targetCanvas, sourceBlob, options = {}) {
    const scaleFactor = Number(options.scale || 15);
    const refQuality = Number(options.refQuality || 0.78);
    const img = await loadImageFromBlob(sourceBlob);

    const maxDim = 540;
    const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 1) * ratio));
    const h = Math.max(1, Math.round((img.naturalHeight || 1) * ratio));

    const origCanvas = document.createElement("canvas");
    origCanvas.width = w;
    origCanvas.height = h;
    const origCtx = origCanvas.getContext("2d", { willReadFrequently: true });
    origCtx.drawImage(img, 0, 0, w, h);
    const origData = origCtx.getImageData(0, 0, w, h).data;

    // Re-encode at known JPEG reference quality
    const reBlob = await new Promise((resolve) => origCanvas.toBlob(resolve, "image/jpeg", refQuality));
    const reImg = await loadImageFromBlob(reBlob);

    const reCanvas = document.createElement("canvas");
    reCanvas.width = w;
    reCanvas.height = h;
    const reCtx = reCanvas.getContext("2d", { willReadFrequently: true });
    reCtx.drawImage(reImg, 0, 0, w, h);
    const reData = reCtx.getImageData(0, 0, w, h).data;

    targetCanvas.width = w;
    targetCanvas.height = h;
    const outCtx = targetCanvas.getContext("2d");
    const outImgData = outCtx.createImageData(w, h);
    const out = outImgData.data;

    let totalDiff = 0;
    let highDiffPixels = 0;
    const pixels = w * h;

    for (let i = 0; i < origData.length; i += 4) {
      const dr = Math.abs(origData[i] - reData[i]);
      const dg = Math.abs(origData[i + 1] - reData[i + 1]);
      const db = Math.abs(origData[i + 2] - reData[i + 2]);
      const avg = (dr + dg + db) / 3;
      totalDiff += avg;
      if (avg > 12) highDiffPixels++;

      out[i] = Math.min(255, Math.round(dr * scaleFactor));
      out[i + 1] = Math.min(255, Math.round(dg * scaleFactor));
      out[i + 2] = Math.min(255, Math.round(db * scaleFactor));
      out[i + 3] = 255;
    }

    outCtx.putImageData(outImgData, 0, 0);

    const meanError = totalDiff / pixels;
    const highDiffPct = (highDiffPixels / pixels) * 100;
    return {
      meanError: Number(meanError.toFixed(2)),
      highDiffPct: Number(highDiffPct.toFixed(1)),
      scaleFactor,
      refQualityPct: Math.round(refQuality * 100)
    };
  }

  /* --------------------------------------------------------------------------
     Visual Forensic Mode 2: Sobel Edge Detection (3x3 Convolution)
     -------------------------------------------------------------------------- */
  async function renderEdgeDetection(targetCanvas, sourceBlob, options = {}) {
    const threshold = Number(options.threshold || 42);
    const img = await loadImageFromBlob(sourceBlob);

    const maxDim = 540;
    const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 1) * ratio));
    const h = Math.max(1, Math.round((img.naturalHeight || 1) * ratio));

    const srcCanvas = document.createElement("canvas");
    srcCanvas.width = w;
    srcCanvas.height = h;
    const srcCtx = srcCanvas.getContext("2d", { willReadFrequently: true });
    srcCtx.drawImage(img, 0, 0, w, h);
    const src = srcCtx.getImageData(0, 0, w, h).data;

    const gray = new Float32Array(w * h);
    for (let i = 0, p = 0; i < src.length; i += 4, p++) {
      gray[p] = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
    }

    targetCanvas.width = w;
    targetCanvas.height = h;
    const outCtx = targetCanvas.getContext("2d");
    const outImgData = outCtx.createImageData(w, h);
    const out = outImgData.data;

    let edgePixels = 0;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const gx =
          -gray[idx - w - 1] + gray[idx - w + 1] +
          -2 * gray[idx - 1] + 2 * gray[idx + 1] +
          -gray[idx + w - 1] + gray[idx + w + 1];
        const gy =
          -gray[idx - w - 1] - 2 * gray[idx - w] - gray[idx - w + 1] +
          gray[idx + w - 1] + 2 * gray[idx + w] + gray[idx + w + 1];

        const mag = Math.min(255, Math.sqrt(gx * gx + gy * gy));
        const val = mag >= threshold ? Math.round(mag) : 0;
        if (val > 0) edgePixels++;

        const o = idx * 4;
        // High-contrast cyan-emerald forensic tint on dark slate canvas
        out[o] = val > 0 ? Math.min(255, Math.round(val * 0.25)) : 12;
        out[o + 1] = val > 0 ? Math.min(255, Math.round(val * 0.92)) : 15;
        out[o + 2] = val > 0 ? Math.min(255, Math.round(val * 0.82)) : 20;
        out[o + 3] = 255;
      }
    }

    outCtx.putImageData(outImgData, 0, 0);

    return {
      edgeDensityPct: Number(((edgePixels / (w * h)) * 100).toFixed(1)),
      threshold
    };
  }

  return {
    formatBytes,
    generateSafeRandomFilename,
    validateImageMagicBytes,
    computeCompressionMetrics,
    revokeResultUrls,
    compressImageFile,
    computeAndRenderHistogram,
    renderErrorLevelAnalysis,
    renderEdgeDetection
  };
})();

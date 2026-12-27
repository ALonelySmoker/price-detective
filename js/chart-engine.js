/**
 * Module 3 (Visualization): Theme-Aware, HiDPI Multi-Chart Engine
 * 1. Price History Trend Chart (strictly enforces Proposal guard: > 1 valid timestamp)
 * 2. Claimed Discount vs Real Discount (vs Median) Comparison Bar Chart
 * 3. Product Offer Status Distribution Chart
 * Uses Chart.js when online and crisp interactive SVG fallbacks when offline.
 */
window.PriceDetectiveChart = (() => {
  let activeChartInstance = null;

  function getThemeColors() {
    const cs = getComputedStyle(document.documentElement);
    const pick = (name, fb) => cs.getPropertyValue(name).trim() || fb;
    return {
      palette: [
        pick("--chart-1", "#047857"),
        pick("--chart-2", "#D97706"),
        pick("--chart-3", "#1D4ED8"),
        pick("--chart-4", "#8B1E32"),
        pick("--chart-5", "#0891B2")
      ],
      worth: pick("--worth", "#047857"),
      caution: pick("--caution", "#B45309"),
      danger: pick("--danger", "#BE123C"),
      info: pick("--info", "#1D4ED8"),
      ink: pick("--ink", "#14161A"),
      surface: pick("--surface", "#FFFFFF"),
      tick: pick("--chart-tick", "#525866"),
      grid: pick("--chart-grid", "rgba(20, 22, 26, 0.08)")
    };
  }

  function destroyActiveChart() {
    if (activeChartInstance) {
      activeChartInstance.destroy();
      activeChartInstance = null;
    }
  }

  function formatShortRupiah(val) {
    const abs = Math.abs(val);
    if (abs >= 1e6) {
      const jt = Number((val / 1e6).toFixed(2));
      return `Rp${String(jt).replace(".", ",")}jt`;
    }
    if (abs >= 1e3) {
      const rb = Number((val / 1e3).toFixed(1));
      return `Rp${String(rb).replace(".", ",")}rb`;
    }
    return `Rp${Math.round(val)}`;
  }

  function formatShortDate(iso) {
    if (!iso || iso.length < 10) return iso || "";
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const m = Number(iso.slice(5, 7));
    const d = iso.slice(8, 10);
    return `${d} ${months[m - 1] || iso.slice(5, 7)}`;
  }

  function bindSvgTooltips(wrapperEl) {
    const tooltip = wrapperEl.querySelector(".svg-tooltip");
    if (!tooltip) return;
    wrapperEl.querySelectorAll("[data-tip]").forEach((node) => {
      node.addEventListener("mouseenter", () => {
        tooltip.textContent = node.getAttribute("data-tip") || "";
        tooltip.style.opacity = "1";
      });
      node.addEventListener("mousemove", (e) => {
        const rect = wrapperEl.getBoundingClientRect();
        tooltip.style.left = `${e.clientX - rect.left}px`;
        tooltip.style.top = `${e.clientY - rect.top}px`;
      });
      node.addEventListener("mouseleave", () => {
        tooltip.style.opacity = "0";
      });
    });
  }

  /* --------------------------------------------------------------------------
     1. Price History Trend Chart
     -------------------------------------------------------------------------- */
  function renderPriceHistory(containerEl, product, options = {}) {
    const showStrikeRef = options.showStrikeRef !== false;
    const showMedianRef = options.showMedianRef !== false;
    const Engine = window.PriceDetectiveEngine;
    const escapeHtml = window.PriceDetectiveSecurity.escapeHtml;
    const theme = getThemeColors();

    destroyActiveChart();
    containerEl.innerHTML = "";

    if (!product) {
      containerEl.innerHTML = `<div class="chart-guard"><h4>Belum ada produk dipilih</h4><p>Pilih produk pada filter di atas untuk menampilkan riwayat harga.</p></div>`;
      return;
    }

    // Strict Proposal Rule (Slide 10 & 16): Never fabricate trends with <= 1 timestamp
    if (!product.hasEnoughTimePoints) {
      containerEl.innerHTML = `
        <div class="chart-guard" role="status">
          <span class="badge badge-info">Guard: Tidak Membuat Tren Palsu</span>
          <h4>Grafik Riwayat Belum Tersedia (${product.uniqueDates.length} Titik Waktu)</h4>
          <p>Produk <strong>${escapeHtml(product.produk)}</strong> baru memiliki ${product.uniqueDates.length} tanggal pengamatan valid (${escapeHtml(product.uniqueDates[0] || "—")}). Sesuai spesifikasi proposal, grafik tren hanya digambar bila terdapat lebih dari satu titik waktu valid.</p>
        </div>
      `;
      return;
    }

    const labels = product.uniqueDates;
    const shortLabels = labels.map(formatShortDate);

    const datasets = product.seriesByStore.map((storeSeries, idx) => {
      const color = theme.palette[idx % theme.palette.length];
      const pointMap = new Map(storeSeries.points.map((p) => [p.tanggal, p.harga]));
      return {
        label: storeSeries.toko,
        data: labels.map((d) => (pointMap.has(d) ? pointMap.get(d) : null)),
        borderColor: color,
        backgroundColor: color,
        borderWidth: 2.4,
        pointRadius: 4.5,
        pointHoverRadius: 7,
        pointBorderColor: theme.surface,
        pointBorderWidth: 1.5,
        spanGaps: true,
        tension: 0.2
      };
    });

    if (showMedianRef && product.median) {
      datasets.push({
        label: `Median pasar (${Engine.formatRupiah(product.median)})`,
        data: labels.map(() => product.median),
        borderColor: theme.caution,
        backgroundColor: theme.caution,
        borderWidth: 1.8,
        borderDash: [4, 4],
        pointRadius: 0,
        pointHoverRadius: 0,
        fill: false
      });
    }

    if (showStrikeRef && product.maxCoret) {
      datasets.push({
        label: `Harga coret tertinggi (${Engine.formatRupiah(product.maxCoret)})`,
        data: labels.map(() => product.maxCoret),
        borderColor: theme.danger,
        backgroundColor: theme.danger,
        borderWidth: 2,
        borderDash: [7, 5],
        pointRadius: 0,
        pointHoverRadius: 0,
        fill: false
      });
    }

    if (typeof window.Chart === "function") {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-label", `Grafik riwayat harga ${product.produk}`);
      containerEl.appendChild(canvas);

      activeChartInstance = new window.Chart(canvas.getContext("2d"), {
        type: "line",
        data: { labels: shortLabels, datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          devicePixelRatio: Math.max(window.devicePixelRatio || 1, 2),
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: theme.tick,
                boxWidth: 10,
                boxHeight: 10,
                usePointStyle: true,
                padding: 14,
                font: { family: "Plus Jakarta Sans, sans-serif", size: 11.5, weight: "600" }
              }
            },
            tooltip: {
              backgroundColor: theme.ink,
              titleColor: theme.surface,
              bodyColor: theme.surface,
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                title: (items) => {
                  const idx = items[0]?.dataIndex ?? 0;
                  return `Tanggal: ${labels[idx] || shortLabels[idx]}`;
                },
                label: (ctx) => {
                  if (ctx.parsed.y === null) return `${ctx.dataset.label}: —`;
                  return ` ${ctx.dataset.label}: ${Engine.formatRupiah(ctx.parsed.y)}`;
                }
              }
            }
          },
          scales: {
            x: {
              ticks: {
                color: theme.tick,
                autoSkip: true,
                maxRotation: 0,
                font: { family: "JetBrains Mono, monospace", size: 11 }
              },
              grid: { display: false }
            },
            y: {
              ticks: {
                color: theme.tick,
                font: { family: "JetBrains Mono, monospace", size: 11 },
                callback: (val) => formatShortRupiah(Number(val))
              },
              grid: { color: theme.grid }
            }
          }
        }
      });
      return;
    }

    renderOfflineLineSvg(containerEl, labels, shortLabels, datasets, theme);
  }

  function renderOfflineLineSvg(containerEl, rawLabels, shortLabels, datasets, theme) {
    const Engine = window.PriceDetectiveEngine;
    const escapeHtml = window.PriceDetectiveSecurity.escapeHtml;
    const allVals = datasets.flatMap((d) => d.data.filter((v) => typeof v === "number"));
    const minVal = Math.min(...allVals) * 0.94;
    const maxVal = Math.max(...allVals) * 1.04;
    const range = Math.max(1, maxVal - minVal);

    const W = 720;
    const H = 270;
    const pad = { top: 18, right: 24, bottom: 38, left: 78 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const xAt = (i) => (rawLabels.length <= 1 ? pad.left + plotW / 2 : pad.left + (i / (rawLabels.length - 1)) * plotW);
    const yAt = (val) => pad.top + plotH - ((val - minVal) / range) * plotH;

    let gridSvg = "";
    for (let t = 0; t <= 4; t++) {
      const val = minVal + (range * t) / 4;
      const y = yAt(val);
      gridSvg += `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="${theme.grid}" stroke-width="1"/>`;
      gridSvg += `<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="${theme.tick}" font-size="10.5" font-family="JetBrains Mono, monospace">${escapeHtml(formatShortRupiah(val))}</text>`;
    }

    shortLabels.forEach((lbl, i) => {
      const x = xAt(i);
      gridSvg += `<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="${theme.tick}" font-size="10.5" font-family="JetBrains Mono, monospace">${escapeHtml(lbl)}</text>`;
    });

    let linesSvg = "";
    datasets.forEach((ds) => {
      const pts = [];
      ds.data.forEach((v, i) => {
        if (typeof v === "number") pts.push({ x: xAt(i), y: yAt(v), val: v, date: rawLabels[i] });
      });
      if (pts.length > 0) {
        const dAttr = pts.map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
        const dash = ds.borderDash ? `stroke-dasharray="${ds.borderDash.join(",")}"` : "";
        linesSvg += `<path d="${dAttr}" fill="none" stroke="${ds.borderColor}" stroke-width="${ds.borderWidth}" ${dash}/>`;
        if (ds.pointRadius > 0) {
          pts.forEach((p) => {
            const tip = `${ds.label} (${p.date}): ${Engine.formatRupiah(p.val)}`;
            linesSvg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${ds.borderColor}" stroke="${theme.surface}" stroke-width="1.5" style="cursor:pointer;" data-tip="${escapeHtml(tip)}"/>`;
          });
        }
      }
    });

    const legendHtml = datasets
      .map(
        (ds) =>
          `<span style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:${theme.tick};margin:2px 12px 2px 0;">
            <span style="width:10px;height:10px;border-radius:50%;background:${ds.borderColor};display:inline-block;"></span>${escapeHtml(ds.label)}
          </span>`
      )
      .join("");

    containerEl.innerHTML = `
      <div class="svg-chart-wrap">
        <div class="svg-tooltip"></div>
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;max-height:260px;" role="img" aria-label="Grafik riwayat harga">
          ${gridSvg}
          ${linesSvg}
        </svg>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;padding-top:6px;">${legendHtml}</div>
      </div>
    `;
    bindSvgTooltips(containerEl.querySelector(".svg-chart-wrap"));
  }

  /* --------------------------------------------------------------------------
     2. Claimed Discount vs Real Discount (vs Median) Chart
     -------------------------------------------------------------------------- */
  function renderDiscountComparison(containerEl, product) {
    const escapeHtml = window.PriceDetectiveSecurity.escapeHtml;
    const theme = getThemeColors();

    destroyActiveChart();
    containerEl.innerHTML = "";

    if (!product || !product.listings || product.listings.length === 0) {
      containerEl.innerHTML = `<div class="chart-guard"><h4>Data perbandingan tidak tersedia</h4><p>Pilih produk untuk membandingkan klaim diskon dengan diskon riil terhadap median.</p></div>`;
      return;
    }

    const labels = product.listings.map((l) => `${l.ecommerce} · ${l.toko}`.slice(0, 26));
    const claimedData = product.listings.map((l) => (l.claimedDiscountPct !== null ? l.claimedDiscountPct : 0));
    const realData = product.listings.map((l) => Number(l.realDiscountPct.toFixed(1)));

    if (typeof window.Chart === "function") {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-label", `Perbandingan diskon klaim dan diskon riil ${product.produk}`);
      containerEl.appendChild(canvas);

      activeChartInstance = new window.Chart(canvas.getContext("2d"), {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Diskon Klaim (Harga Coret %)",
              data: claimedData,
              backgroundColor: theme.danger,
              borderRadius: 5,
              maxBarThickness: 34
            },
            {
              label: "Diskon Riil vs Median (%)",
              data: realData,
              backgroundColor: theme.worth,
              borderRadius: 5,
              maxBarThickness: 34
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          devicePixelRatio: Math.max(window.devicePixelRatio || 1, 2),
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: theme.tick,
                usePointStyle: true,
                padding: 14,
                font: { family: "Plus Jakarta Sans, sans-serif", size: 11.5, weight: "600" }
              }
            },
            tooltip: {
              backgroundColor: theme.ink,
              titleColor: theme.surface,
              bodyColor: theme.surface,
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y > 0 ? "+" : ""}${ctx.parsed.y}%`
              }
            }
          },
          scales: {
            x: {
              ticks: {
                color: theme.tick,
                maxRotation: 15,
                autoSkip: false,
                font: { family: "Plus Jakarta Sans, sans-serif", size: 11 }
              },
              grid: { display: false }
            },
            y: {
              ticks: {
                color: theme.tick,
                font: { family: "JetBrains Mono, monospace", size: 11 },
                callback: (v) => `${v}%`
              },
              grid: { color: theme.grid }
            }
          }
        }
      });
      return;
    }

    // Offline SVG bar fallback
    const W = 720;
    const H = 260;
    const pad = { top: 20, right: 20, bottom: 52, left: 52 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const minV = Math.min(0, ...realData, ...claimedData);
    const maxV = Math.max(10, ...realData, ...claimedData) * 1.15;
    const range = Math.max(1, maxV - minV);
    const yAt = (v) => pad.top + plotH - ((v - minV) / range) * plotH;
    const zeroY = yAt(0);
    const groupW = plotW / Math.max(1, labels.length);
    const barW = Math.min(28, groupW * 0.28);

    let bars = `<line x1="${pad.left}" y1="${zeroY.toFixed(1)}" x2="${W - pad.right}" y2="${zeroY.toFixed(1)}" stroke="${theme.tick}" stroke-width="1"/>`;
    labels.forEach((lbl, i) => {
      const cx = pad.left + groupW * i + groupW / 2;
      const cVal = claimedData[i];
      const rVal = realData[i];
      const cY = yAt(Math.max(0, cVal));
      const cH = Math.abs(zeroY - yAt(cVal));
      const rY = rVal >= 0 ? yAt(rVal) : zeroY;
      const rH = Math.abs(zeroY - yAt(rVal));
      bars += `<rect x="${(cx - barW - 2).toFixed(1)}" y="${cY.toFixed(1)}" width="${barW.toFixed(1)}" height="${cH.toFixed(1)}" rx="4" fill="${theme.danger}" data-tip="${escapeHtml(lbl)} · Klaim: ${cVal}%"/>`;
      bars += `<rect x="${(cx + 2).toFixed(1)}" y="${rY.toFixed(1)}" width="${barW.toFixed(1)}" height="${rH.toFixed(1)}" rx="4" fill="${theme.worth}" data-tip="${escapeHtml(lbl)} · Riil vs Median: ${rVal}%"/>`;
      bars += `<text x="${cx.toFixed(1)}" y="${H - 18}" text-anchor="middle" fill="${theme.tick}" font-size="10">${escapeHtml(lbl.slice(0, 18))}</text>`;
    });

    containerEl.innerHTML = `
      <div class="svg-chart-wrap">
        <div class="svg-tooltip"></div>
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;max-height:260px;" role="img" aria-label="Perbandingan diskon klaim vs diskon riil">${bars}</svg>
      </div>
    `;
    bindSvgTooltips(containerEl.querySelector(".svg-chart-wrap"));
  }

  /* --------------------------------------------------------------------------
     3. Product Status Distribution Chart (Across Active Filtered Offers)
     -------------------------------------------------------------------------- */
  function renderStatusDistribution(containerEl, listings) {
    const escapeHtml = window.PriceDetectiveSecurity.escapeHtml;
    const theme = getThemeColors();

    destroyActiveChart();
    containerEl.innerHTML = "";

    const items = Array.isArray(listings) ? listings : [];
    if (items.length === 0) {
      containerEl.innerHTML = `<div class="chart-guard"><h4>Tidak ada penawaran pada filter aktif</h4><p>Ubah atau reset filter untuk melihat distribusi status harga.</p></div>`;
      return;
    }

    const counts = {
      worth: items.filter((l) => l.status.key === "worth").length,
      fair: items.filter((l) => l.status.key === "fair").length,
      high: items.filter((l) => l.status.key === "high").length,
      fakeHigh: items.filter((l) => l.fakeDiscountRisk === "TINGGI").length
    };

    const labels = [
      "Di Bawah Median (Worth It)",
      "Dekat Median (Wajar)",
      "Di Atas Median (Kemahalan)",
      "Indikasi Diskon Palsu Tinggi"
    ];
    const data = [counts.worth, counts.fair, counts.high, counts.fakeHigh];
    const colors = [theme.worth, theme.caution, theme.danger, theme.info];

    if (typeof window.Chart === "function") {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-label", "Distribusi status keawajaran harga produk");
      containerEl.appendChild(canvas);

      activeChartInstance = new window.Chart(canvas.getContext("2d"), {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Jumlah Penawaran",
              data,
              backgroundColor: colors,
              borderRadius: 6,
              maxBarThickness: 32
            }
          ]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          devicePixelRatio: Math.max(window.devicePixelRatio || 1, 2),
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: theme.ink,
              titleColor: theme.surface,
              bodyColor: theme.surface,
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: (ctx) => ` ${ctx.parsed.x} penawaran (${Math.round((ctx.parsed.x / items.length) * 100)}% dari ${items.length})`
              }
            }
          },
          scales: {
            x: {
              beginAtZero: true,
              ticks: {
                color: theme.tick,
                precision: 0,
                font: { family: "JetBrains Mono, monospace", size: 11 }
              },
              grid: { color: theme.grid }
            },
            y: {
              ticks: {
                color: theme.tick,
                font: { family: "Plus Jakarta Sans, sans-serif", size: 11.5, weight: "600" }
              },
              grid: { display: false }
            }
          }
        }
      });
      return;
    }

    // Crisp offline HTML/SVG horizontal distribution fallback
    const maxC = Math.max(1, ...data);
    const rowsHtml = labels
      .map((lbl, idx) => {
        const pct = Math.round((data[idx] / maxC) * 100);
        return `
          <div style="display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:600;">
              <span>${escapeHtml(lbl)}</span>
              <span class="mono">${data[idx]} penawaran</span>
            </div>
            <div style="height:10px;border-radius:999px;background:${theme.grid};overflow:hidden;">
              <div style="height:100%;width:${pct}%;background:${colors[idx]};border-radius:999px;"></div>
            </div>
          </div>
        `;
      })
      .join("");

    containerEl.innerHTML = `<div style="display:flex;flex-direction:column;gap:14px;padding:12px 4px;">${rowsHtml}</div>`;
  }

  return {
    renderPriceHistory,
    renderDiscountComparison,
    renderStatusDistribution,
    destroyActiveChart
  };
})();

/**
 * Price Detective v2.1 — Customer-Friendly Search & Dual-Page Controller
 * - Customer-first 2-step flow: Global Search & Catalog -> Plain-Language Price Comparison
 * - Dedicated Lab Multimedia view preserving 100% of CBK2CAB3 proposal modules
 * - Strict CSP compliant (zero inline scripts)
 */
(() => {
  const Data = window.PriceDetectiveData;
  const Engine = window.PriceDetectiveEngine;
  const ImgEngine = window.PriceDetectiveImage;
  const Adaptive = window.PriceDetectiveAdaptive || null;
  const ChartEngine = window.PriceDetectiveChart;
  const Security = window.PriceDetectiveSecurity;
  const escapeHtml = Security.escapeHtml;

  const STORAGE_THEME_KEY = "pd_theme_v2";
  const STORAGE_DATASET_KEY = "pd_custom_rows_v21";
  const STORAGE_CHECKLIST_KEY = "pd_test_checklist_v2";

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  function getPlatformBadgeClass(platform) {
    const p = String(platform || "").toLowerCase();
    if (p.includes("tokopedia")) return "ecom-tokopedia";
    if (p.includes("shopee")) return "ecom-shopee";
    if (p.includes("lazada")) return "ecom-lazada";
    if (p.includes("blibli")) return "ecom-blibli";
    if (p.includes("tiktok")) return "ecom-tiktok";
    return "ecom-default";
  }

  function triggerTextDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function makeDropzoneKeyboardAccessible(el, fileInput) {
    if (!el || !fileInput) return;
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fileInput.click();
      }
    });
  }

  function highlightTokens(text, query) {
    const safe = escapeHtml(text);
    const tokens = String(query || "")
      .trim()
      .split(/\s+/)
      .filter((t) => t.length >= 2)
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (tokens.length === 0) return safe;
    const regex = new RegExp(`(${tokens.join("|")})`, "gi");
    return safe.replace(regex, '<mark class="search-hl">$1</mark>');
  }

  function getCustomerFriendlyStatus(product) {
    if (product.highRiskListing) {
      return { label: "Waspada Diskon Palsu", badgeClass: "badge-danger", tone: "danger" };
    }
    if (product.insufficientComparators) {
      return { label: "Baru 1 Toko", badgeClass: "badge-caution", tone: "caution" };
    }
    const lowest = [...product.listings].sort((a, b) => a.harga - b.harga)[0];
    if (lowest && lowest.deviationPct !== null && lowest.deviationPct < -5) {
      return { label: "Harga Bagus", badgeClass: "badge-worth", tone: "worth" };
    }
    return { label: "Harga Wajar", badgeClass: "badge-fair", tone: "caution" };
  }

  function getCategoryTone(category) {
    const c = String(category || "").toLowerCase();
    if (c.includes("elektronik")) return "sky";
    if (c.includes("fashion") || c.includes("olahraga")) return "coral";
    if (c.includes("komputer") || c.includes("aksesoris")) return "indigo";
    if (c.includes("gaya") || c.includes("hidup")) return "mint";
    return "orange";
  }

  function getFriendlyDeviationLabel(item) {
    if (item.deviationPct === null || !Number.isFinite(item.deviationPct)) {
      return { text: "Belum ada pembanding", cls: "badge-info" };
    }
    const val = Number(item.deviationPct.toFixed(1));
    if (val < -5) return { text: `Lebih murah ${Math.abs(val).toFixed(1)}%`, cls: "badge-worth" };
    if (val < 0) return { text: `${Math.abs(val).toFixed(1)}% di bawah pasaran`, cls: "badge-worth" };
    if (val === 0) return { text: "Sesuai harga pasaran", cls: "badge-fair" };
    if (val <= 5) return { text: `${val.toFixed(1)}% di atas pasaran`, cls: "badge-fair" };
    return { text: `Lebih mahal ${val.toFixed(1)}%`, cls: "badge-danger" };
  }

  /* ==========================================================================
     Shared Theme Controller
     ========================================================================== */
  let onThemeChangeCallback = null;

  function applyTheme(theme) {
    const normalized = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", normalized);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, normalized);
    } catch {}
    const label = document.getElementById("themeLabel");
    if (label) label.textContent = normalized === "dark" ? "Mode Terang" : "Mode Gelap";
    if (typeof onThemeChangeCallback === "function") {
      onThemeChangeCallback(normalized);
    }
  }

  function initTheme() {
    let saved = "light";
    try {
      saved = localStorage.getItem(STORAGE_THEME_KEY) || localStorage.getItem("pd_theme") || "light";
    } catch {}
    applyTheme(saved);

    document.getElementById("themeToggleBtn")?.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  /* ==========================================================================
     Shared 10-Test Security Suite Renderer
     ========================================================================== */
  async function executeAndRenderTestSuite(summaryEl, listEl) {
    if (!summaryEl || !listEl) return;
    summaryEl.className = "badge badge-info";
    summaryEl.textContent = "Menjalankan 10 skenario uji...";

    const report = await Security.runAutomatedVerificationSuite();
    const allPassed = report.passedCount === report.totalCount;
    summaryEl.className = `badge ${allPassed ? "badge-worth" : "badge-danger"}`;
    summaryEl.textContent = `${report.passedCount}/${report.totalCount} Lulus · ${report.timestamp}`;

    const tabBadge = document.getElementById("tabCountTests");
    if (tabBadge) tabBadge.textContent = `${report.passedCount}/${report.totalCount}`;
    const kpiScore = document.getElementById("kpiTestScore");
    if (kpiScore) kpiScore.textContent = `${report.passedCount}/${report.totalCount}`;

    listEl.innerHTML = "";
    report.results.forEach((r) => {
      const row = document.createElement("div");
      row.className = "test-row";
      row.innerHTML = `
        <div>
          <div class="test-meta">${escapeHtml(r.id)} · ${escapeHtml(r.moduleName)} · ${r.durationMs} ms</div>
          <div class="test-title">${escapeHtml(r.title)}</div>
          <div class="test-detail">${escapeHtml(r.detail)}</div>
        </div>
        <span class="badge ${r.passed ? "badge-worth" : "badge-danger"}">${r.passed ? "LULUS" : "GAGAL"}</span>
      `;
      listEl.appendChild(row);
    });
  }

  /* ==========================================================================
     PAGE 1: CUSTOMER SEARCH & LAB MULTIMEDIA CONTROLLER (index.html)
     ========================================================================== */
  function initDashboardPage() {
    const state = {
      mainView: "shop", // "shop" | "lab"
      shopSubView: "catalog", // "catalog" | "compare" | "live_inspect"
      activeLabTab: "dataset",
      baseDataset: [...Data.SAMPLE_DATASET],
      rawRows: [...Data.SAMPLE_DATASET],
      dataSourceLabel: "Dataset Bawaan",
      isModified: false,
      validationResult: null,
      catalog: null,

      // Global Search & Catalog Filters
      searchQuery: "",
      selectedCategory: "ALL",
      budgetFilter: "ALL",
      selectedPlatform: "ALL",
      statusFilter: "ALL",
      catalogSort: "relevance",
      acActiveIndex: -1,

      // Real-Time Live API Search State
      liveRequestSeq: 0,
      liveLoading: false,
      liveResult: null,
      activeLiveProduct: null,

      // Comparison View State
      selectedProductKey: null,
      activeListingStore: null,
      storeSortBy: "price_asc",
      chartMode: "history",
      showStrikeRef: true,
      showMedianRef: true,
      lastAddedProductKey: null,

      // Image Lab State
      compressionHistory: [],
      pendingFormPhoto: null,
      activeImageResult: null,
      activeImageFile: null,
      activeSamplePresetId: "shoes",
      imageViewMode: "compare",
      elaScale: 15,
      sobelThreshold: 42
    };

    function setHeroMascot(mood = "happy", message = "") {
      const avatarEl = document.getElementById("heroMascotAvatar");
      const bubbleEl = document.getElementById("heroMascotBubble");
      if (avatarEl && typeof Data.getMascotSvg === "function") {
        avatarEl.innerHTML = Data.getMascotSvg(mood);
        avatarEl.classList.toggle("is-searching", mood === "searching");
      }
      if (bubbleEl && message) {
        bubbleEl.textContent = message;
      }
    }

    onThemeChangeCallback = () => {
      if (state.mainView === "shop" && state.shopSubView === "compare") {
        renderComparisonWorkspace();
      }
      if (state.activeImageResult && state.activeImageResult.compressedBlob) {
        updateHistogramForBlob(state.activeImageResult.compressedBlob);
      }
    };

    // ---------- Dataset Bootstrap (fetch JSON -> localStorage -> sample-data fallback) ----------
    async function bootstrapDataset() {
      let fetchedRows = null;
      if (window.location.protocol !== "file:") {
        try {
          const resp = await fetch("data/sample_products.json", { cache: "no-cache" });
          if (resp.ok) {
            const parsed = await resp.json();
            if (Array.isArray(parsed) && parsed.length > 0) {
              fetchedRows = parsed;
              state.baseDataset = parsed;
              state.dataSourceLabel = "data/sample_products.json";
            }
          }
        } catch {
          // Graceful fallback
        }
      }

      if (!fetchedRows) {
        state.baseDataset = [...Data.SAMPLE_DATASET];
        state.dataSourceLabel =
          window.location.protocol === "file:"
            ? "Fallback Offline (sample-data.js)"
            : "Dataset Bawaan (sample-data.js)";
      }

      try {
        const stored = localStorage.getItem(STORAGE_DATASET_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            state.rawRows = parsed;
            state.isModified = true;
            state.dataSourceLabel = "Tersimpan di Browser (Lokal)";
          } else {
            state.rawRows = [...state.baseDataset];
          }
        } else {
          state.rawRows = [...state.baseDataset];
        }
      } catch {
        state.rawRows = [...state.baseDataset];
      }

      updateSourceIndicator();
      recomputeCatalog(false);

      if (window.location.hash === "#lab") {
        switchMainView("lab");
      }
    }

    function persistRowsLocally() {
      state.isModified = true;
      state.dataSourceLabel = "Tersimpan di Browser (Lokal)";
      try {
        localStorage.setItem(STORAGE_DATASET_KEY, JSON.stringify(state.rawRows));
      } catch {
        try {
          const slim = state.rawRows.map((r) => ({ ...r, gambar_data_url: null }));
          localStorage.setItem(STORAGE_DATASET_KEY, JSON.stringify(slim));
        } catch {}
      }
      updateSourceIndicator();
    }

    function resetToBaseDataset() {
      try { localStorage.removeItem(STORAGE_DATASET_KEY); } catch {}
      state.rawRows = [...state.baseDataset];
      state.isModified = false;
      state.dataSourceLabel =
        window.location.protocol === "file:"
          ? "Fallback Offline (sample-data.js)"
          : "data/sample_products.json";
      resetSearchAndFilters();
      updateSourceIndicator();
      recomputeCatalog(false);
      showToast("Data dikembalikan ke katalog awal.");
    }

    function updateSourceIndicator() {
      const txt = document.getElementById("dataSourceText");
      const labReset = document.getElementById("resetToDefaultBtn");
      const shopReset = document.getElementById("shopResetDataBtn");
      if (txt) txt.textContent = state.dataSourceLabel;
      if (labReset) labReset.hidden = !state.isModified;
      if (shopReset) shopReset.hidden = !state.isModified;
    }

    // ---------- Top-Level View & Sub-View Navigation ----------
    function switchMainView(view) {
      state.mainView = view === "lab" ? "lab" : "shop";
      document.querySelectorAll("[data-main-view]").forEach((btn) => {
        const isActive = btn.dataset.mainView === state.mainView;
        btn.classList.toggle("active", isActive);
        if (isActive) btn.setAttribute("aria-current", "page");
        else btn.removeAttribute("aria-current");
      });
      document.getElementById("view-shop").classList.toggle("active", state.mainView === "shop");
      document.getElementById("view-lab").classList.toggle("active", state.mainView === "lab");

      if (state.mainView === "shop") {
        renderShopView();
      } else if (state.activeLabTab === "kompresi" && !state.activeImageResult) {
        loadSampleImagePreset(state.activeSamplePresetId);
      }
    }

    function switchLabTab(tabName) {
      state.activeLabTab = tabName;
      document.querySelectorAll("[data-lab-tab]").forEach((btn) => {
        const match = btn.dataset.labTab === tabName;
        btn.classList.toggle("active", match);
        btn.setAttribute("aria-selected", match ? "true" : "false");
      });
      document.querySelectorAll("#view-lab .tab-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `tab-${tabName}`);
      });
      if (tabName === "kompresi" && !state.activeImageResult) {
        loadSampleImagePreset(state.activeSamplePresetId);
      }
    }

    function openAddFormWithPrefill(productName = "") {
      switchMainView("lab");
      switchLabTab("dataset");
      const prodInput = document.getElementById("obsProd");
      const tokoInput = document.getElementById("obsToko");
      if (prodInput && productName) {
        prodInput.value = productName;
      }
      const form = document.getElementById("addObservationForm");
      if (form) {
        form.scrollIntoView({ behavior: "smooth", block: "center" });
        (productName ? tokoInput : prodInput)?.focus();
      }
    }

    function openLiveProductInspector(liveItem) {
      if (!liveItem) return;
      state.activeLiveProduct = liveItem;
      state.shopSubView = "live_inspect";
      closeAutocomplete();
      switchMainView("shop");
      renderShopView();
      setHeroMascot("helpful", `Yuk cek harga asli "${liveItem.title}" di 5 marketplace, lalu masukkan ke kotak banding cepat!`);
      document.getElementById("liveProductView")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function openCustomQuickCompare(queryText) {
      const q = Engine.normalizeText(queryText) || "Produk Pilihan Saya";
      const todayIso = new Date().toISOString().slice(0, 10);
      openLiveProductInspector({
        liveId: `custom-${Date.now()}`,
        title: q,
        brand: "Pencarian Bebas",
        category: "Produk Pilihan",
        description: "Buka tombol marketplace di bawah untuk mengecek harga live, lalu masukkan 2–4 harga toko agar Deti menghitung median & mengecek diskon palsu.",
        estimatedIdr: null,
        usdPrice: null,
        apiDiscountPct: null,
        rating: null,
        thumbnail: null,
        sourceName: "Input Pencarian Pengguna",
        observedDate: todayIso,
        marketplaceLinks: Engine.buildMarketplaceSearchUrls(q)
      });
    }

    function openProductComparison(productKey) {
      if (!productKey) return;
      state.selectedProductKey = productKey;
      state.activeListingStore = null;
      state.shopSubView = "compare";
      closeAutocomplete();
      switchMainView("shop");
      renderShopView();
      const prod = getActiveProduct();
      if (prod) {
        if (prod.highRiskListing) {
          setHeroMascot("alert", `Eits hati-hati! Ada klaim diskon yang mencurigakan pada ${prod.produk}.`);
        } else if (prod.listings.some((l) => l.status.key === "worth")) {
          setHeroMascot("excited", `Mantap! Ada toko dengan harga lebih hemat dari pasaran untuk ${prod.produk}!`);
        } else {
          setHeroMascot("happy", `Ini perbandingan lengkap ${prod.produk} dari ${prod.storeCount} toko.`);
        }
      }
      document.getElementById("productCompareView")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function backToCatalog() {
      state.shopSubView = "catalog";
      state.activeListingStore = null;
      renderShopView();
      if (!state.searchQuery.trim()) {
        setHeroMascot("happy", "Halo! Mau cari barang apa hari ini? Ketik apa saja, aku bantu lacak real-time!");
      }
    }

    function initNavigation() {
      document.querySelectorAll("[data-main-view]").forEach((btn) => {
        btn.addEventListener("click", () => switchMainView(btn.dataset.mainView));
      });

      document.querySelectorAll("[data-lab-tab]").forEach((btn) => {
        btn.addEventListener("click", () => switchLabTab(btn.dataset.labTab));
      });

      document.getElementById("brandHomeLink")?.addEventListener("click", (e) => {
        e.preventDefault();
        state.shopSubView = "catalog";
        switchMainView("shop");
      });

      document.getElementById("quickAddProductBtn")?.addEventListener("click", () => {
        const q = state.searchQuery.trim();
        if (q) openCustomQuickCompare(q);
        else openAddFormWithPrefill("");
      });

      document.getElementById("backToCatalogBtn")?.addEventListener("click", backToCatalog);
      document.getElementById("backFromLiveBtn")?.addEventListener("click", backToCatalog);
      document.getElementById("customCompareFromQueryBtn")?.addEventListener("click", () => {
        openCustomQuickCompare(state.searchQuery.trim());
      });
      document.getElementById("resetToDefaultBtn")?.addEventListener("click", resetToBaseDataset);
      document.getElementById("shopResetDataBtn")?.addEventListener("click", resetToBaseDataset);
    }

    // ---------- Core Data Recompute ----------
    function recomputeCatalog(preserveSelection = true) {
      state.validationResult = Engine.validateAndCleanDataset(state.rawRows);
      state.catalog = Engine.analyzeCatalog(state.validationResult.validRows);

      const products = state.catalog.products;
      if (!preserveSelection || !products.some((p) => p.key === state.selectedProductKey)) {
        state.selectedProductKey = products[0]?.key || null;
        state.activeListingStore = null;
      }

      renderCategoryPills();
      populateShopDropdowns();
      updateLabKpis();
      renderValidationPanel();
      renderShopView();
    }

    function updateLabKpis() {
      const { stats, validRows } = state.validationResult;
      const { products } = state.catalog;
      const totalListings = products.reduce((acc, p) => acc + p.listings.length, 0);

      document.getElementById("kpiValidRows").textContent = String(stats.validCount);
      document.getElementById("kpiProductsSub").textContent = `${products.length} produk · ${totalListings} penawaran toko`;
      document.getElementById("kpiRejectedRows").textContent = String(stats.rejectedCount);
      document.getElementById("kpiXssSub").textContent = `${stats.xssNeutralizedCount} pola XSS disanitasi`;

      const allSavings = validRows
        .filter((r) => r.ukuran_awal_kb > 0)
        .map((r) => ((r.ukuran_awal_kb - r.ukuran_kompres_kb) / r.ukuran_awal_kb) * 100);
      const avgSaving =
        state.compressionHistory.length > 0
          ? state.compressionHistory.reduce((s, x) => s + x.reductionPct, 0) / state.compressionHistory.length
          : allSavings.length > 0
            ? allSavings.reduce((a, b) => a + b, 0) / allSavings.length
            : 0;

      document.getElementById("kpiImageSaving").textContent = `${avgSaving.toFixed(1)}%`;
      document.getElementById("kpiImageSavingSub").textContent =
        state.compressionHistory.length > 0
          ? `Dari ${state.compressionHistory.length} uji kompresi sesi ini`
          : "Rata-rata aset terkompresi dataset";

      const tabQuar = document.getElementById("tabCountQuarantine");
      if (tabQuar) tabQuar.textContent = String(stats.rejectedCount);
    }

    function renderCategoryPills() {
      const wrap = document.getElementById("categoryPills");
      if (!wrap || !state.catalog) return;
      const categories = ["ALL", ...state.catalog.categories];
      if (!categories.includes(state.selectedCategory)) state.selectedCategory = "ALL";

      wrap.innerHTML = "";
      categories.forEach((cat) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `chip-btn${state.selectedCategory === cat ? " active" : ""}`;
        btn.textContent = cat === "ALL" ? `Semua (${state.catalog.products.length})` : cat;
        btn.addEventListener("click", () => {
          state.selectedCategory = cat;
          state.shopSubView = "catalog";
          renderCategoryPills();
          renderShopView();
        });
        wrap.appendChild(btn);
      });
    }

    function populateShopDropdowns() {
      const platSelect = document.getElementById("filterPlatform");
      const prodSelect = document.getElementById("filterProduct");
      const { allPlatforms, products } = state.catalog;

      platSelect.innerHTML = `<option value="ALL">Semua Marketplace</option>`;
      allPlatforms.forEach((plat) => {
        const opt = document.createElement("option");
        opt.value = plat;
        opt.textContent = plat;
        platSelect.appendChild(opt);
      });
      if (!allPlatforms.includes(state.selectedPlatform)) state.selectedPlatform = "ALL";
      platSelect.value = state.selectedPlatform;

      prodSelect.innerHTML = "";
      products.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.key;
        opt.textContent = `${p.produk} (${p.storeCount} toko)`;
        prodSelect.appendChild(opt);
      });
      if (state.selectedProductKey) prodSelect.value = state.selectedProductKey;
    }

    // ---------- True Global Multi-Keyword Product Search Engine ----------
    function scoreProductMatch(product, rawQuery) {
      const q = String(rawQuery || "").trim().toLowerCase();
      if (!q) return 1;
      const tokens = q.split(/\s+/).filter(Boolean);
      const friendlyStatus = getCustomerFriendlyStatus(product).label.toLowerCase();
      const storesBlob = product.listings
        .map((l) => `${l.toko} ${l.ecommerce} ${l.sumber}`)
        .join(" ")
        .toLowerCase();
      const prodLower = product.produk.toLowerCase();
      const catLower = product.kategori.toLowerCase();
      const fullHaystack = `${prodLower} ${catLower} ${storesBlob} ${friendlyStatus} ${
        product.highRiskListing ? "diskon palsu mark up markup" : ""
      }`;

      for (const tok of tokens) {
        if (!fullHaystack.includes(tok)) return 0;
      }

      let score = 10;
      if (prodLower === q) score += 100;
      else if (prodLower.startsWith(q)) score += 60;
      else if (prodLower.includes(q)) score += 40;
      tokens.forEach((tok) => {
        if (prodLower.includes(tok)) score += 20;
        else if (catLower.includes(tok)) score += 10;
        else score += 5;
      });
      return score;
    }

    function getMatchingProducts(includeFilters = true) {
      if (!state.catalog) return [];
      const q = state.searchQuery.trim();

      let list = state.catalog.products
        .map((product) => {
          const lowestPrice = Math.min(...product.listings.map((l) => l.harga));
          const matchScore = scoreProductMatch(product, q);
          return { product, lowestPrice, matchScore };
        })
        .filter((entry) => entry.matchScore > 0);

      if (includeFilters) {
        if (state.selectedCategory !== "ALL") {
          list = list.filter((e) => e.product.kategori === state.selectedCategory);
        }
        if (state.selectedPlatform !== "ALL") {
          list = list.filter((e) => e.product.platforms.includes(state.selectedPlatform));
        }
        if (state.budgetFilter === "UNDER_250") {
          list = list.filter((e) => e.lowestPrice < 250000);
        } else if (state.budgetFilter === "250_TO_1M") {
          list = list.filter((e) => e.lowestPrice >= 250000 && e.lowestPrice <= 1000000);
        } else if (state.budgetFilter === "OVER_1M") {
          list = list.filter((e) => e.lowestPrice > 1000000);
        }
        if (state.statusFilter === "fake_risk") {
          list = list.filter((e) => Boolean(e.product.highRiskListing) || e.product.listings.some((l) => l.fakeDiscountRisk === "SEDANG"));
        } else if (state.statusFilter === "worth") {
          list = list.filter((e) => e.product.listings.some((l) => l.status.key === "worth"));
        } else if (state.statusFilter === "fair") {
          list = list.filter((e) => !e.product.highRiskListing && e.product.listings.some((l) => l.status.key === "fair"));
        }
      }

      list.sort((a, b) => {
        if (state.catalogSort === "price_asc") return a.lowestPrice - b.lowestPrice;
        if (state.catalogSort === "price_desc") return b.lowestPrice - a.lowestPrice;
        if (state.catalogSort === "trust_desc") return b.product.fairnessScore - a.product.fairnessScore;
        if (state.catalogSort === "stores_desc") return b.product.storeCount - a.product.storeCount;
        // Relevance: matchScore desc, then storeCount desc
        if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
        return b.product.storeCount - a.product.storeCount;
      });

      return list;
    }

    function resetSearchAndFilters() {
      state.searchQuery = "";
      state.selectedCategory = "ALL";
      state.budgetFilter = "ALL";
      state.selectedPlatform = "ALL";
      state.statusFilter = "ALL";
      state.catalogSort = "relevance";
      state.shopSubView = "catalog";
      state.liveResult = null;
      state.liveLoading = false;
      state.liveRequestSeq++;

      const searchEl = document.getElementById("globalSearchInput");
      const clearBtn = document.getElementById("clearSearchBtn");
      if (searchEl) searchEl.value = "";
      if (clearBtn) clearBtn.hidden = true;
      document.getElementById("filterPlatform").value = "ALL";
      document.getElementById("filterStatus").value = "ALL";
      document.getElementById("catalogSort").value = "relevance";
      document.querySelectorAll("#budgetPills .chip-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.budget === "ALL");
      });
      closeAutocomplete();
      renderMarketplaceLiveBar();
      renderLiveSearchSection();
      renderCategoryPills();
      renderShopView();
      setHeroMascot("happy", "Halo! Mau cari barang apa hari ini? Ketik apa saja, aku bantu lacak real-time!");
    }

    // ---------- Hybrid Real-Time Open API Search & 5 Live Marketplace Bar ----------
    function renderMarketplaceLiveBar() {
      const bar = document.getElementById("marketplaceLiveBar");
      if (!bar) return;
      const q = state.searchQuery.trim();
      if (q.length < 2) {
        bar.hidden = true;
        bar.innerHTML = "";
        return;
      }

      const links = Engine.buildMarketplaceSearchUrls(q);
      const linksHtml = links
        .map(
          (m) =>
            `<a class="mp-btn mp-${escapeHtml(m.id)}" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.name)} ↗</a>`
        )
        .join("");

      bar.hidden = false;
      bar.innerHTML = `
        <div style="font-size:12.5px;font-weight:700;color:var(--ink);">
          Cek harga live "<span style="color:var(--brand-ink);">${escapeHtml(q)}</span>" langsung di 5 marketplace:
        </div>
        <div class="mp-links-row">${linksHtml}</div>
      `;
    }

    let liveDebounceTimer = null;
    function scheduleLiveSearch(immediate = false) {
      clearTimeout(liveDebounceTimer);
      const q = state.searchQuery.trim();
      renderMarketplaceLiveBar();

      if (q.length < 2) {
        state.liveResult = null;
        state.liveLoading = false;
        state.liveRequestSeq++;
        renderLiveSearchSection();
        return;
      }

      const execute = async () => {
        const reqId = ++state.liveRequestSeq;
        state.liveLoading = true;
        renderLiveSearchSection();
        setHeroMascot("searching", `Sebentar ya, aku lagi melacak "${q}" secara real-time di internet...`);

        const res = await Engine.searchLiveProducts(q);
        if (reqId !== state.liveRequestSeq) return; // Stale response ignored

        state.liveLoading = false;
        state.liveResult = res;
        renderLiveSearchSection();

        const localCount = getMatchingProducts(true).length;
        if (res.items.length > 0) {
          setHeroMascot(
            "excited",
            `Ketemu ${res.items.length} produk live untuk "${q}"! Klik barang mana pun untuk cek 5 marketplace & bandingkan harganya.`
          );
        } else if (res.offline) {
          setHeroMascot("helpful", `Koneksi internet lagi offline — kamu tetap bisa cek katalog lokal atau bandingkan "${q}" manual!`);
        } else if (localCount > 0) {
          setHeroMascot("happy", `Ketemu ${localCount} barang terverifikasi di katalog lokal untuk "${q}"!`);
        } else {
          setHeroMascot("helpful", `Belum ada di API terbuka, tapi kamu bisa langsung cek "${q}" lewat 5 tombol marketplace di atas!`);
        }

        const menu = document.getElementById("searchAutocomplete");
        if (menu && !menu.hidden) {
          renderAutocomplete();
        }
      };

      if (immediate) execute();
      else liveDebounceTimer = setTimeout(execute, 380);
    }

    function renderLiveSearchSection() {
      const sec = document.getElementById("liveSearchSection");
      const grid = document.getElementById("liveResultsGrid");
      const titleEl = document.getElementById("liveResultsTitle");
      const subEl = document.getElementById("liveResultsSub");
      const badgeEl = document.getElementById("liveSourcesBadge");
      if (!sec || !grid) return;

      const q = state.searchQuery.trim();
      if (q.length < 2) {
        sec.hidden = true;
        return;
      }

      sec.hidden = false;

      if (state.liveLoading) {
        titleEl.textContent = `Mencari "${q}" secara real-time...`;
        badgeEl.className = "badge badge-info";
        badgeEl.textContent = "Menghubungi Live API...";
        subEl.textContent = "Mengambil data produk dari DummyJSON & Open Food Facts (dengan penerjemah kata kunci ID→EN).";
        grid.innerHTML = `<div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div>`;
        return;
      }

      const res = state.liveResult;
      if (!res) {
        sec.hidden = true;
        return;
      }

      if (res.offline) {
        titleEl.textContent = `Mode Offline · "${q}"`;
        badgeEl.className = "badge badge-caution";
        badgeEl.textContent = "Offline Fallback";
        subEl.textContent = "Live Open API tidak dapat dijangkau saat ini. Gunakan tombol Cek Live 5 Marketplace atau Bandingkan Harga Manual.";
        grid.innerHTML = "";
        return;
      }

      if (res.items.length === 0) {
        titleEl.textContent = `Pencarian Live Web untuk "${q}" (0 produk di Open API)`;
        badgeEl.className = "badge badge-neutral";
        badgeEl.textContent = "Cek 5 Marketplace";
        subEl.textContent = "Produk spesifik ini belum terdaftar di DummyJSON / Open Food Facts — klik 5 tombol marketplace di atas untuk lihat harga asli lalu klik Bandingkan Harga Manual.";
        grid.innerHTML = "";
        return;
      }

      titleEl.textContent = `Hasil Real-Time "${q}" (${res.items.length} Produk Ditemukan)`;
      badgeEl.className = "badge badge-worth";
      badgeEl.textContent = `Live: ${res.sourcesUsed.join(" + ")}`;
      subEl.textContent = `Diambil real-time pada ${res.observedDate}. Klik salah satu kartu untuk buka 5 marketplace & hitung median harga aslinya.`;

      grid.innerHTML = "";
      res.items.forEach((item) => {
        const card = document.createElement("article");
        card.className = "live-card";
        card.tabIndex = 0;
        card.setAttribute("role", "button");

        const fallbackSvg = Data.getProductSvgDataUri("default");
        const imgHtml = Adaptive
          ? Adaptive.buildAdaptiveImgTag({
              url: item.thumbnail,
              alt: item.title,
              className: "live-card-thumb",
              fallbackUrl: fallbackSvg
            })
          : `<img class="live-card-thumb" src="${escapeHtml(item.thumbnail || fallbackSvg)}" alt="${escapeHtml(item.title)}" loading="lazy" />`;
        const priceHtml = item.estimatedIdr
          ? `<div><div class="catalog-price-label">Estimasi referensi</div><div class="catalog-price-low">${escapeHtml(Engine.formatRupiah(item.estimatedIdr))}</div></div>`
          : `<div><div class="catalog-price-label">Harga toko</div><div class="catalog-price-median">Cek live di marketplace</div></div>`;

        card.innerHTML = `
          <div class="catalog-card-top">
            ${imgHtml}
            <div style="flex:1;min-width:0;">
              <div class="catalog-cat">${escapeHtml(item.brand)} · ${escapeHtml(item.category)}</div>
              <h3 class="catalog-title">${highlightTokens(item.title, q)}</h3>
              <span class="badge badge-info">${escapeHtml(item.sourceName)}</span>
            </div>
          </div>
          <div class="catalog-pricing">
            ${priceHtml}
            <div style="text-align:right;flex-shrink:0;">
              <div class="catalog-price-label">Diamati</div>
              <div class="mono" style="font-size:11.5px;font-weight:700;color:var(--ink-secondary);white-space:nowrap;">${escapeHtml(item.observedDate)}</div>
            </div>
          </div>
          <div class="catalog-card-foot">
            <span class="panel-sub" style="margin:0;">${item.rating ? `Rating ${item.rating}/5` : "Siap dicek di 5 toko"}</span>
            <span class="btn btn-primary btn-xs">Cek &amp; Bandingkan →</span>
          </div>
        `;

        const imgEl = card.querySelector("img");
        if (imgEl && !imgEl.dataset.adaptiveSrc) {
          imgEl.addEventListener("error", () => {
            imgEl.src = fallbackSvg;
          });
        }

        card.addEventListener("click", () => openLiveProductInspector(item));
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openLiveProductInspector(item);
          }
        });
        grid.appendChild(card);
      });
      updateAdaptiveLiveBanner();
    }

    function renderLiveProductInspector() {
      const item = state.activeLiveProduct;
      const card = document.getElementById("liveProductInfoCard");
      const srcBadge = document.getElementById("liveInspectSourceBadge");
      const feedback = document.getElementById("quickCompareFeedback");
      if (!item || !card) return;

      if (srcBadge) srcBadge.textContent = `${item.sourceName} · ${item.observedDate}`;
      if (feedback) feedback.hidden = true;

      const fallbackSvg = Data.getProductSvgDataUri("default");
      const heroPhotoHtml = Adaptive
        ? Adaptive.buildAdaptiveImgTag({
            url: item.thumbnail,
            alt: item.title,
            className: "live-product-photo",
            fallbackUrl: fallbackSvg,
            lazy: false
          })
        : `<img class="live-product-photo" src="${escapeHtml(item.thumbnail || fallbackSvg)}" alt="${escapeHtml(item.title)}" />`;
      const mpHtml = item.marketplaceLinks
        .map(
          (m) =>
            `<a class="mp-btn mp-${escapeHtml(m.id)}" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.name)} ↗</a>`
        )
        .join("");

      card.innerHTML = `
        ${heroPhotoHtml}
        <div style="margin-top:12px;">
          <div class="catalog-cat">${escapeHtml(item.brand)} · ${escapeHtml(item.category)}</div>
          <h2 class="panel-title" style="font-size:18px;margin-top:3px;">${escapeHtml(item.title)}</h2>
          <p class="panel-sub" style="margin-top:6px;">${escapeHtml(item.description || "")}</p>
        </div>
        ${
          item.estimatedIdr
            ? `<div class="catalog-pricing" style="margin-top:12px;">
                <div>
                  <div class="catalog-price-label">Estimasi Referensi Global</div>
                  <div class="catalog-price-low">${escapeHtml(Engine.formatRupiah(item.estimatedIdr))}</div>
                </div>
                <div style="text-align:right;font-size:11px;color:var(--ink-muted);">
                  USD $${item.usdPrice} (kurs est. Rp 16rb)<br/>Bukan harga toko lokal
                </div>
              </div>`
            : ""
        }
        <div style="margin-top:14px;">
          <div class="kpi-label" style="margin-bottom:8px;">1. Buka Harga Live di Marketplace:</div>
          <div class="mp-links-row">${mpHtml}</div>
        </div>
      `;

      const imgEl = card.querySelector("img");
      if (imgEl && !imgEl.dataset.adaptiveSrc) {
        imgEl.addEventListener("error", () => {
          imgEl.src = fallbackSvg;
        });
      }

      // Reset quick compare form inputs & focus first price input
      const form = document.getElementById("quickCompareForm");
      if (form) {
        form.reset();
        form.querySelector('input[name="price_0"]')?.focus();
      }
    }

    function initQuickCompareForm() {
      const form = document.getElementById("quickCompareForm");
      if (!form) return;

      const platforms = ["Tokopedia", "Shopee", "Lazada", "Blibli"];
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const item = state.activeLiveProduct;
        const feedback = document.getElementById("quickCompareFeedback");
        if (!item) return;

        const fd = new FormData(form);
        const todayIso = new Date().toISOString().slice(0, 10);
        const newRows = [];

        platforms.forEach((plat, idx) => {
          const priceStr = String(fd.get(`price_${idx}`) || "").trim();
          if (!priceStr) return;
          const storeStr = String(fd.get(`store_${idx}`) || `${plat} Store`).trim();
          const strikeStr = String(fd.get(`strike_${idx}`) || "").trim();
          const mpLink = item.marketplaceLinks.find((m) => m.name === plat)?.url || null;

          newRows.push({
            id: `LIVE-${Date.now()}-${idx}`,
            ecommerce: plat,
            kategori: item.category || "Produk Live Web",
            produk: item.title,
            toko: storeStr,
            harga: priceStr,
            harga_coret: strikeStr || null,
            tanggal: todayIso,
            sumber: `${plat} · ${storeStr}`,
            url_produk: mpLink,
            gambar: "default",
            gambar_nama_acak: ImgEngine.generateSafeRandomFilename("webp"),
            gambar_data_url: item.thumbnail || null,
            ukuran_awal_kb: 185.0,
            ukuran_kompres_kb: 38.0
          });
        });

        if (newRows.length === 0) {
          feedback.hidden = false;
          feedback.className = "form-feedback err";
          feedback.textContent = "Masukkan minimal 1 harga toko (disarankan 2–3 toko) untuk dianalisis.";
          return;
        }

        const probe = Engine.validateAndCleanDataset([...state.rawRows, ...newRows]);
        const addedValid = probe.stats.validCount - state.validationResult.stats.validCount;

        if (addedValid <= 0) {
          const lastErr = probe.rejectedRows[probe.rejectedRows.length - 1];
          feedback.hidden = false;
          feedback.className = "form-feedback err";
          feedback.textContent = `Harga tidak valid: ${lastErr ? lastErr.reasons.join("; ") : "periksa kembali angka harga."}`;
          return;
        }

        state.rawRows = [...state.rawRows, ...newRows];
        persistRowsLocally();
        recomputeCatalog(true);

        const targetKey = `${Engine.normalizeText(item.category || "Produk Live Web")}|||${Engine.normalizeText(item.title)}`;
        showToast(`${addedValid} harga toko untuk "${item.title}" berhasil dianalisis!`);
        openProductComparison(targetKey);
      });
    }

    // ---------- Live Autocomplete Dropdown ----------
    function closeAutocomplete() {
      const menu = document.getElementById("searchAutocomplete");
      const input = document.getElementById("globalSearchInput");
      if (menu) menu.hidden = true;
      if (input) input.setAttribute("aria-expanded", "false");
      state.acActiveIndex = -1;
    }

    function renderAutocomplete() {
      const menu = document.getElementById("searchAutocomplete");
      const input = document.getElementById("globalSearchInput");
      if (!menu || !input) return;

      const q = state.searchQuery.trim();
      if (!q) {
        closeAutocomplete();
        return;
      }

      const matches = getMatchingProducts(false).slice(0, 4);
      const liveMatches =
        state.liveResult && state.liveResult.query.toLowerCase() === q.toLowerCase()
          ? state.liveResult.items.slice(0, 4)
          : [];

      menu.innerHTML = "";
      state.acActiveIndex = -1;

      matches.forEach(({ product, lowestPrice }) => {
        const st = getCustomerFriendlyStatus(product);
        const item = document.createElement("button");
        item.type = "button";
        item.className = "ac-item";
        item.setAttribute("role", "option");
        item.dataset.productKey = product.key;
        const imgSrc = product.listings.find((l) => l.gambar_data_url)?.gambar_data_url || Data.getProductSvgDataUri(product.gambar);
        item.innerHTML = `
          <img class="ac-thumb" src="${imgSrc}" alt="" />
          <div class="ac-info">
            <div class="ac-title">${highlightTokens(product.produk, q)}</div>
            <div class="ac-sub">Katalog Terverifikasi · ${product.storeCount} toko (${escapeHtml(product.platforms.join(", "))})</div>
          </div>
          <div class="ac-price">
            <div class="ac-price-val">${escapeHtml(Engine.formatRupiah(lowestPrice))}</div>
            <span class="badge ${st.badgeClass}" style="margin-top:2px;">${escapeHtml(st.label)}</span>
          </div>
        `;
        item.addEventListener("click", () => openProductComparison(product.key));
        menu.appendChild(item);
      });

      liveMatches.forEach((liveItem) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "ac-item";
        item.setAttribute("role", "option");
        const acFallback = Data.getProductSvgDataUri("default");
        const acImgHtml = Adaptive
          ? Adaptive.buildAdaptiveImgTag({
              url: liveItem.thumbnail,
              alt: "",
              className: "ac-thumb",
              fallbackUrl: acFallback
            })
          : `<img class="ac-thumb" src="${escapeHtml(liveItem.thumbnail || acFallback)}" alt="" />`;
        item.innerHTML = `
          ${acImgHtml}
          <div class="ac-info">
            <div class="ac-title">${highlightTokens(liveItem.title, q)}</div>
            <div class="ac-sub">${escapeHtml(liveItem.sourceName)} · ${escapeHtml(liveItem.brand)}</div>
          </div>
          <div class="ac-price">
            <div class="ac-price-val">${liveItem.estimatedIdr ? escapeHtml(Engine.formatRupiah(liveItem.estimatedIdr)) : "Cek Live"}</div>
            <span class="badge badge-info" style="margin-top:2px;">Live Web</span>
          </div>
        `;
        item.addEventListener("click", () => openLiveProductInspector(liveItem));
        menu.appendChild(item);
      });

      if (matches.length === 0 && liveMatches.length === 0) {
        const addItem = document.createElement("button");
        addItem.type = "button";
        addItem.className = "ac-item";
        addItem.setAttribute("role", "option");
        addItem.innerHTML = `
          <div class="ac-info">
            <div class="ac-title">Cari Live &amp; Bandingkan "${escapeHtml(q)}"</div>
            <div class="ac-sub">Tekan Enter untuk melacak di Live API &amp; 5 marketplace atau bandingkan cepat</div>
          </div>
          <span class="badge badge-brand">Cari Live</span>
        `;
        addItem.addEventListener("click", () => {
          closeAutocomplete();
          scheduleLiveSearch(true);
        });
        menu.appendChild(addItem);
      }

      menu.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }

    function initSearchAndFilters() {
      const searchInput = document.getElementById("globalSearchInput");
      const clearBtn = document.getElementById("clearSearchBtn");
      const searchWrap = document.getElementById("searchBoxWrap");

      searchInput.addEventListener("input", () => {
        state.searchQuery = searchInput.value;
        clearBtn.hidden = state.searchQuery.length === 0;
        if (state.shopSubView !== "catalog") {
          state.shopSubView = "catalog";
        }
        renderAutocomplete();
        renderShopView();
        scheduleLiveSearch(false);
      });

      document.getElementById("triggerLiveSearchBtn")?.addEventListener("click", () => {
        state.searchQuery = searchInput.value;
        clearBtn.hidden = state.searchQuery.length === 0;
        state.shopSubView = "catalog";
        closeAutocomplete();
        renderShopView();
        if (state.searchQuery.trim().length >= 2) {
          scheduleLiveSearch(true);
        } else {
          searchInput.focus();
          showToast("Ketik minimal 2 huruf nama barang untuk mencari real-time.");
        }
      });

      searchInput.addEventListener("focus", () => {
        if (state.searchQuery.trim().length > 0) {
          renderAutocomplete();
        }
      });

      searchInput.addEventListener("keydown", (e) => {
        const menu = document.getElementById("searchAutocomplete");
        const items = menu && !menu.hidden ? Array.from(menu.querySelectorAll(".ac-item")) : [];

        if (e.key === "ArrowDown" && items.length > 0) {
          e.preventDefault();
          state.acActiveIndex = (state.acActiveIndex + 1) % items.length;
          items.forEach((el, idx) => el.classList.toggle("is-active", idx === state.acActiveIndex));
        } else if (e.key === "ArrowUp" && items.length > 0) {
          e.preventDefault();
          state.acActiveIndex = (state.acActiveIndex - 1 + items.length) % items.length;
          items.forEach((el, idx) => el.classList.toggle("is-active", idx === state.acActiveIndex));
        } else if (e.key === "Enter") {
          e.preventDefault();
          if (state.acActiveIndex >= 0 && items[state.acActiveIndex]) {
            items[state.acActiveIndex].click();
          } else {
            closeAutocomplete();
            if (state.searchQuery.trim().length >= 2) {
              scheduleLiveSearch(true);
            }
          }
        } else if (e.key === "Escape") {
          closeAutocomplete();
        }
      });

      clearBtn.addEventListener("click", () => {
        state.searchQuery = "";
        searchInput.value = "";
        clearBtn.hidden = true;
        state.liveResult = null;
        state.liveLoading = false;
        state.liveRequestSeq++;
        closeAutocomplete();
        renderMarketplaceLiveBar();
        renderLiveSearchSection();
        renderShopView();
        setHeroMascot("happy", "Halo! Mau cari barang apa hari ini? Ketik apa saja, aku bantu lacak real-time!");
        searchInput.focus();
      });

      document.addEventListener("click", (e) => {
        if (searchWrap && !searchWrap.contains(e.target)) {
          closeAutocomplete();
        }
      });

      // Quick search chips (trigger real-time live search too!)
      document.querySelectorAll("[data-quick-query]").forEach((chip) => {
        chip.addEventListener("click", () => {
          const q = chip.dataset.quickQuery;
          state.searchQuery = q;
          state.statusFilter = "ALL";
          state.shopSubView = "catalog";
          searchInput.value = q;
          clearBtn.hidden = false;
          document.getElementById("filterStatus").value = "ALL";
          closeAutocomplete();
          renderShopView();
          scheduleLiveSearch(true);
        });
      });

      document.querySelectorAll("[data-quick-status]").forEach((chip) => {
        chip.addEventListener("click", () => {
          state.searchQuery = "";
          state.statusFilter = chip.dataset.quickStatus;
          state.shopSubView = "catalog";
          searchInput.value = "";
          clearBtn.hidden = true;
          document.getElementById("filterStatus").value = state.statusFilter;
          closeAutocomplete();
          renderShopView();
        });
      });

      // Budget pills
      document.querySelectorAll("#budgetPills .chip-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.budgetFilter = btn.dataset.budget;
          state.shopSubView = "catalog";
          document.querySelectorAll("#budgetPills .chip-btn").forEach((b) => b.classList.toggle("active", b === btn));
          renderShopView();
        });
      });

      // Compact controls
      document.getElementById("filterPlatform").addEventListener("change", (e) => {
        state.selectedPlatform = e.target.value;
        renderShopView();
      });

      document.getElementById("filterStatus").addEventListener("change", (e) => {
        state.statusFilter = e.target.value;
        renderShopView();
      });

      document.getElementById("catalogSort").addEventListener("change", (e) => {
        state.catalogSort = e.target.value;
        renderCatalogGrid();
      });

      // Comparison view controls
      document.getElementById("filterProduct").addEventListener("change", (e) => {
        state.selectedProductKey = e.target.value;
        state.activeListingStore = null;
        renderComparisonWorkspace();
      });

      document.getElementById("filterSort").addEventListener("change", (e) => {
        state.storeSortBy = e.target.value;
        renderStoreCards(getActiveProduct());
      });

      document.getElementById("toggleStrikeRef").addEventListener("change", (e) => {
        state.showStrikeRef = e.target.checked;
        renderChartSection(getActiveProduct());
      });

      document.getElementById("toggleMedianRef").addEventListener("change", (e) => {
        state.showMedianRef = e.target.checked;
        renderChartSection(getActiveProduct());
      });

      document.querySelectorAll("[data-chart-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.chartMode = btn.dataset.chartMode;
          document.querySelectorAll("[data-chart-mode]").forEach((b) => b.classList.toggle("active", b === btn));
          renderChartSection(getActiveProduct());
        });
      });
    }

    // ---------- Render Shop View (Catalog OR Comparison OR Live Product Inspector) ----------
    function renderShopView() {
      const browseEl = document.getElementById("catalogBrowseView");
      const compareEl = document.getElementById("productCompareView");
      const liveInspectEl = document.getElementById("liveProductView");
      if (!browseEl || !compareEl || !liveInspectEl) return;

      if (state.shopSubView === "live_inspect" && state.activeLiveProduct) {
        browseEl.hidden = true;
        compareEl.hidden = true;
        liveInspectEl.hidden = false;
        renderLiveProductInspector();
      } else if (state.shopSubView === "compare" && getActiveProduct()) {
        browseEl.hidden = true;
        liveInspectEl.hidden = true;
        compareEl.hidden = false;
        renderComparisonWorkspace();
      } else {
        state.shopSubView = "catalog";
        browseEl.hidden = false;
        compareEl.hidden = true;
        liveInspectEl.hidden = true;
        renderCatalogGrid();
      }
    }

    function renderCatalogGrid() {
      const grid = document.getElementById("catalogGrid");
      const meta = document.getElementById("catalogResultMeta");
      if (!grid || !meta) return;

      const matches = getMatchingProducts(true);
      const q = state.searchQuery.trim();
      const totalProducts = state.catalog ? state.catalog.products.length : 0;

      if (q) {
        meta.innerHTML = `Ditemukan <strong>${matches.length} barang</strong> untuk kata kunci "<strong>${escapeHtml(q)}</strong>"`;
      } else {
        meta.innerHTML = `Menampilkan <strong>${matches.length} dari ${totalProducts} barang</strong> siap dibandingkan`;
      }

      grid.innerHTML = "";

      if (matches.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.innerHTML = `
          <h3>${q ? `"${escapeHtml(q)}" belum ada di katalog tersimpan` : "Tidak ada barang yang cocok dengan filter"}</h3>
          <p>${
            q
              ? "Lihat hasil pencarian real-time di atas, klik 5 tombol cek live marketplace, atau langsung bandingkan harga toko pilihan Anda sekarang."
              : "Coba ubah kategori, rentang harga, atau status untuk melihat pilihan barang lainnya."
          }</p>
          <div class="action-row" style="justify-content:center;">
            ${q ? `<button type="button" class="btn btn-primary btn-sm" id="emptyAddQueryBtn">Bandingkan Cepat "${escapeHtml(q)}" →</button>` : ""}
            <button type="button" class="btn btn-secondary btn-sm" id="emptyResetBtn">Tampilkan Semua Barang</button>
          </div>
        `;
        grid.appendChild(empty);
        empty.querySelector("#emptyAddQueryBtn")?.addEventListener("click", () => openCustomQuickCompare(q));
        empty.querySelector("#emptyResetBtn")?.addEventListener("click", resetSearchAndFilters);
        return;
      }

      matches.forEach(({ product, lowestPrice }) => {
        const st = getCustomerFriendlyStatus(product);
        const card = document.createElement("article");
        card.className = "catalog-card";
        card.dataset.catTone = getCategoryTone(product.kategori);
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", `Bandingkan ${product.produk}, mulai ${Engine.formatRupiah(lowestPrice)}`);

        const imgSrc =
          product.listings.find((l) => l.gambar_data_url)?.gambar_data_url ||
          Data.getProductSvgDataUri(product.gambar);

        const platBadges = product.platforms
          .map((p) => `<span class="ecom-badge ${getPlatformBadgeClass(p)}">${escapeHtml(p)}</span>`)
          .join("");

        card.innerHTML = `
          <div class="catalog-card-top">
            <img class="catalog-thumb" src="${imgSrc}" alt="${escapeHtml(product.produk)}" loading="lazy" />
            <div style="flex:1;min-width:0;">
              <div class="catalog-cat">${escapeHtml(product.kategori)}</div>
              <h2 class="catalog-title">${highlightTokens(product.produk, q)}</h2>
              <span class="badge ${st.badgeClass}">${escapeHtml(st.label)}</span>
            </div>
          </div>

          <div class="catalog-pricing">
            <div>
              <div class="catalog-price-label">Termurah saat ini</div>
              <div class="catalog-price-low">${escapeHtml(Engine.formatRupiah(lowestPrice))}</div>
            </div>
            <div style="text-align:right;">
              <div class="catalog-price-label">Harga pasaran</div>
              <div class="catalog-price-median">${escapeHtml(Engine.formatRupiah(product.median))}</div>
            </div>
          </div>

          <div class="catalog-card-foot">
            <div class="catalog-platforms">${platBadges}</div>
            <span class="btn btn-soft btn-xs">Bandingkan ${product.storeCount} Toko →</span>
          </div>
        `;

        card.addEventListener("click", () => openProductComparison(product.key));
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openProductComparison(product.key);
          }
        });
        grid.appendChild(card);
      });
    }

    // ---------- Comparison Workspace (Selected Product) ----------
    function getActiveProduct() {
      if (!state.catalog) return null;
      return state.catalog.products.find((p) => p.key === state.selectedProductKey) || null;
    }

    function renderComparisonWorkspace() {
      const product = getActiveProduct();
      if (!product) return;

      const prodSelect = document.getElementById("filterProduct");
      if (prodSelect) prodSelect.value = product.key;

      renderPlainVerdictBanner(product);
      renderStoreCards(product);
      renderGaugeAndVerdict(product);
      renderChartSection(product);
    }

    function renderPlainVerdictBanner(product) {
      const banner = document.getElementById("plainVerdictBanner");
      if (!banner) return;

      const sorted = [...product.listings].sort((a, b) => a.harga - b.harga);
      const cheapest = sorted[0];
      const st = getCustomerFriendlyStatus(product);

      let explanation = "";
      if (product.insufficientComparators) {
        explanation = `Saat ini baru ada 1 toko (${cheapest.ecommerce} · ${cheapest.toko}) dengan harga ${Engine.formatRupiah(cheapest.harga)}. Tambahkan minimal 1 toko pembanding lain agar harga pasaran lebih akurat.`;
      } else if (product.highRiskListing) {
        const hr = product.highRiskListing;
        explanation = `Harga pasaran barang ini ${Engine.formatRupiah(product.median)}. Hati-hati: ${hr.ecommerce} (${hr.toko}) mengklaim diskon ${hr.claimedDiscountPct}% dari harga coret ${Engine.formatRupiah(hr.harga_coret)}, padahal riwayat harga pasarnya hanya di kisaran ${Engine.formatRupiah(product.histMin)}–${Engine.formatRupiah(product.histMax)}. Pilihan paling hemat ada di ${cheapest.ecommerce} (${Engine.formatRupiah(cheapest.harga)}).`;
      } else if (cheapest.deviationPct !== null && cheapest.deviationPct < -5) {
        explanation = `Harga pasaran barang ini ${Engine.formatRupiah(product.median)}. Pilihan paling hemat ada di ${cheapest.ecommerce} (${cheapest.toko}) seharga ${Engine.formatRupiah(cheapest.harga)} — ${Math.abs(cheapest.deviationPct).toFixed(1)}% lebih murah dari pasaran.`;
      } else {
        explanation = `Harga pasaran barang ini ${Engine.formatRupiah(product.median)} dari ${product.storeCount} toko. Penawaran termurah di ${cheapest.ecommerce} (${cheapest.toko}) seharga ${Engine.formatRupiah(cheapest.harga)} dan masih sesuai kisaran wajar.`;
      }

      const detiMood = product.highRiskListing
        ? "alert"
        : product.insufficientComparators
          ? "helpful"
          : cheapest.deviationPct !== null && cheapest.deviationPct < -5
            ? "excited"
            : "happy";

      banner.className = `plain-verdict-banner tone-${st.tone}`;
      banner.innerHTML = `
        <div style="display:flex;align-items:center;gap:14px;flex:1;min-width:260px;">
          <div class="mascot-mini" aria-hidden="true">${Data.getMascotSvg(detiMood)}</div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="badge ${st.badgeClass}">${escapeHtml(st.label)}</span>
              <span class="badge badge-neutral">${escapeHtml(product.kategori)}</span>
            </div>
            <h2 class="plain-verdict-title">${escapeHtml(product.produk)}</h2>
            <p class="plain-verdict-copy">${escapeHtml(explanation)}</p>
          </div>
        </div>
        <div style="text-align:right;">
          <div class="catalog-price-label">Harga Pasaran (Median)</div>
          <div class="kpi-value" style="font-size:22px;color:var(--brand-ink);">${escapeHtml(Engine.formatRupiah(product.median))}</div>
          <div class="panel-sub" style="margin-top:2px;">Termurah: <strong class="mono">${escapeHtml(Engine.formatRupiah(cheapest.harga))}</strong></div>
        </div>
      `;
    }

    function renderStoreCards(product) {
      const gridEl = document.getElementById("cardsGrid");
      const headingEl = document.getElementById("storeOffersHeading");
      const countEl = document.getElementById("storeOffersCount");
      if (!gridEl || !product) return;

      let items = [...product.listings];
      items.sort((a, b) => {
        if (state.storeSortBy === "price_asc") return a.harga - b.harga;
        if (state.storeSortBy === "price_desc") return b.harga - a.harga;
        if (state.storeSortBy === "trust_desc") return b.trustScore - a.trustScore;
        if (state.storeSortBy === "gap_desc") return b.discountGapPct - a.discountGapPct;
        if (state.storeSortBy === "dev_asc") return (a.deviationPct ?? 0) - (b.deviationPct ?? 0);
        return 0;
      });

      if (headingEl) headingEl.textContent = `Perbandingan ${items.length} Toko · ${product.produk}`;
      if (countEl) countEl.textContent = `${items.length} toko`;

      gridEl.innerHTML = "";
      const lazyImages = [];

      items.forEach((item, idx) => {
        const card = document.createElement("article");
        card.className = `product-card${state.activeListingStore === item.storeKey ? " is-selected" : ""}`;
        card.tabIndex = 0;
        card.setAttribute("role", "button");

        const toggleFocus = () => {
          state.activeListingStore = state.activeListingStore === item.storeKey ? null : item.storeKey;
          renderGaugeAndVerdict(product);
          renderStoreCards(product);
        };
        card.addEventListener("click", toggleFocus);
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleFocus();
          }
        });

        const clampedDev = item.deviationPct === null ? 0 : Math.max(-20, Math.min(20, item.deviationPct));
        const markerLeftPct = ((clampedDev + 20) / 40) * 100;
        const friendlyDev = getFriendlyDeviationLabel(item);

        const head = document.createElement("div");
        head.className = "card-head";

        const thumbWrap = document.createElement("div");
        thumbWrap.className = "thumb-wrap";
        const img = document.createElement("img");
        img.alt = `${item.produk} - ${item.ecommerce} ${item.toko}`;
        img.loading = "lazy";
        img.dataset.src = item.gambar_data_url || Data.getProductSvgDataUri(item.gambar);
        lazyImages.push(img);
        const kbBadge = document.createElement("span");
        kbBadge.className = "thumb-kb";
        kbBadge.textContent = `${item.ukuran_kompres_kb.toFixed(0)} KB`;
        thumbWrap.appendChild(img);
        thumbWrap.appendChild(kbBadge);

        const main = document.createElement("div");
        main.className = "card-main";

        const platRow = document.createElement("div");
        platRow.className = "card-platform-row";
        const ecomBadge = document.createElement("span");
        ecomBadge.className = `ecom-badge ${getPlatformBadgeClass(item.ecommerce)}`;
        ecomBadge.textContent = item.ecommerce;
        const storeEl = document.createElement("span");
        storeEl.className = "card-store";
        storeEl.textContent = item.toko;
        platRow.appendChild(ecomBadge);
        platRow.appendChild(storeEl);

        if (idx === 0 && state.storeSortBy === "price_asc" && items.length > 1) {
          const cheapestTag = document.createElement("span");
          cheapestTag.className = "badge badge-worth";
          cheapestTag.textContent = "Paling Hemat";
          platRow.appendChild(cheapestTag);
        }

        const priceRow = document.createElement("div");
        priceRow.className = "card-price-row";
        const priceEl = document.createElement("span");
        priceEl.className = "card-price";
        priceEl.textContent = Engine.formatRupiah(item.harga);
        priceRow.appendChild(priceEl);
        if (item.harga_coret) {
          const strikeEl = document.createElement("span");
          strikeEl.className = "card-strike";
          strikeEl.textContent = Engine.formatRupiah(item.harga_coret);
          priceRow.appendChild(strikeEl);
        }

        const badgesRow = document.createElement("div");
        badgesRow.className = "card-badges";
        const devBadge = document.createElement("span");
        devBadge.className = `badge ${friendlyDev.cls}`;
        devBadge.textContent = friendlyDev.text;
        badgesRow.appendChild(devBadge);

        if (item.claimedDiscountPct !== null) {
          const discBadge = document.createElement("span");
          const riskCls =
            item.fakeDiscountRisk === "TINGGI"
              ? "badge-danger"
              : item.fakeDiscountRisk === "SEDANG"
                ? "badge-caution"
                : "badge-info";
          discBadge.className = `badge ${riskCls}`;
          discBadge.textContent =
            item.fakeDiscountRisk === "TINGGI"
              ? `Klaim -${item.claimedDiscountPct}% (Palsu?)`
              : `Klaim -${item.claimedDiscountPct}%`;
          badgesRow.appendChild(discBadge);
        }

        main.appendChild(platRow);
        main.appendChild(priceRow);
        main.appendChild(badgesRow);
        head.appendChild(thumbWrap);
        head.appendChild(main);

        const meta = document.createElement("div");
        meta.className = "card-meta";
        const srcLine = document.createElement("span");
        srcLine.textContent = `Diamati ${item.tanggal} · ${item.sumber}`;
        meta.appendChild(srcLine);

        const posWrap = document.createElement("div");
        posWrap.className = "pos-bar-wrap";
        posWrap.innerHTML = `
          <div class="pos-track">
            <div class="pos-median-tick" title="Harga Pasaran (Median)"></div>
            <div class="pos-marker" style="left:${markerLeftPct.toFixed(1)}%"></div>
          </div>
          <div class="pos-labels">
            <span>Lebih murah</span>
            <span>Pasaran</span>
            <span>Lebih mahal</span>
          </div>
        `;

        const footer = document.createElement("div");
        footer.className = "card-footer";
        const scoreChip = document.createElement("span");
        scoreChip.className = "card-score-chip";
        scoreChip.textContent = `Skor ${item.trustScore}/100`;

        const actions = document.createElement("div");
        actions.className = "card-actions";

        const detailBtn = document.createElement("button");
        detailBtn.type = "button";
        detailBtn.className = "btn btn-secondary btn-xs";
        detailBtn.textContent = "Detail & Riwayat";
        detailBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          openDetailDrawer(product, item);
        });
        actions.appendChild(detailBtn);

        if (item.url_produk) {
          const extLink = document.createElement("a");
          extLink.className = "btn btn-primary btn-xs";
          extLink.href = item.url_produk;
          extLink.target = "_blank";
          extLink.rel = "noopener noreferrer";
          extLink.textContent = "Buka Toko ↗";
          extLink.addEventListener("click", (e) => e.stopPropagation());
          actions.appendChild(extLink);
        }

        footer.appendChild(scoreChip);
        footer.appendChild(actions);

        card.appendChild(head);
        card.appendChild(meta);
        card.appendChild(posWrap);
        card.appendChild(footer);
        gridEl.appendChild(card);
      });

      setupLazyImages(lazyImages);
    }

    function renderGaugeAndVerdict(product) {
      const gaugeTitle = document.getElementById("gaugeProductName");
      const gaugeSub = document.getElementById("gaugeProductSub");
      const gaugeScoreEl = document.getElementById("gaugeScoreText");
      const gaugeCaptionEl = document.getElementById("gaugeCaptionText");
      const needle = document.getElementById("gaugeNeedle");
      const verdictBox = document.getElementById("verdictBox");
      if (!product) return;

      const selectedListing = state.activeListingStore
        ? product.listings.find((l) => l.storeKey === state.activeListingStore)
        : [...product.listings].sort((a, b) => a.harga - b.harga)[0];

      const score = selectedListing ? selectedListing.trustScore : product.fairnessScore;
      const label = selectedListing ? selectedListing.trustLabel : product.fairnessLabel;
      const tone = selectedListing ? selectedListing.trustTone : product.fairnessTone;

      gaugeTitle.textContent = selectedListing ? `${selectedListing.ecommerce} · ${selectedListing.toko}` : product.produk;
      if (selectedListing) {
        const coretPart = selectedListing.harga_coret
          ? ` · Harga coret ${Engine.formatRupiah(selectedListing.harga_coret)} (klaim -${selectedListing.claimedDiscountPct}%)`
          : "";
        gaugeSub.textContent = `${Engine.formatRupiah(selectedListing.harga)}${coretPart}`;
      } else {
        gaugeSub.textContent = `Median pasar: ${Engine.formatRupiah(product.median)}`;
      }

      const angleDeg = ((50 - score) / 50) * 82;
      needle.setAttribute("transform", `rotate(${angleDeg.toFixed(1)} 120 118)`);
      gaugeScoreEl.textContent = `${label} ${score}/100`;
      gaugeScoreEl.style.color =
        tone === "worth" ? "var(--worth)" : tone === "fair" ? "var(--caution)" : "var(--danger)";
      gaugeCaptionEl.textContent = `Harga pasaran (median): ${Engine.formatRupiah(product.median)} dari ${product.storeCount} toko`;

      const riskListing =
        selectedListing && selectedListing.fakeDiscountRisk !== "RENDAH"
          ? selectedListing
          : product.highRiskListing;

      if (product.insufficientComparators) {
        verdictBox.className = "verdict-card tone-caution";
        verdictBox.innerHTML = `
          <div class="verdict-head">Pembanding Terlalu Sedikit (${product.storeCount} Toko)</div>
          <p class="verdict-body">Minimal dibutuhkan 2 toko pembanding agar harga pasaran lebih akurat.</p>
        `;
      } else if (riskListing && riskListing.fakeDiscountRisk === "TINGGI") {
        verdictBox.className = "verdict-card tone-danger";
        verdictBox.innerHTML = `
          <div class="verdict-head">Status: ${escapeHtml(label)} · Risiko Diskon Palsu: TINGGI</div>
          <p class="verdict-body">${escapeHtml(riskListing.fakeDiscountReason)}</p>
        `;
      } else if (riskListing && riskListing.fakeDiscountRisk === "SEDANG") {
        verdictBox.className = "verdict-card tone-caution";
        verdictBox.innerHTML = `
          <div class="verdict-head">Status: ${escapeHtml(label)} · Risiko Diskon Palsu: SEDANG</div>
          <p class="verdict-body">${escapeHtml(riskListing.fakeDiscountReason)}</p>
        `;
      } else {
        verdictBox.className = "verdict-card tone-worth";
        verdictBox.innerHTML = `
          <div class="verdict-head">Status: ${escapeHtml(label)} · Risiko Diskon Palsu: RENDAH</div>
          <p class="verdict-body">Harga sesuai dengan riwayat pengamatan (${Engine.formatRupiah(product.histMin)} – ${Engine.formatRupiah(product.histMax)}).</p>
        `;
      }
    }

    function renderChartSection(product) {
      const container = document.getElementById("chartContainer");
      const heading = document.getElementById("chartHeading");
      const sub = document.getElementById("chartSubtitle");
      const historyControls = document.getElementById("historyChartControls");

      if (historyControls) {
        historyControls.style.display = state.chartMode === "history" ? "inline-flex" : "none";
      }

      if (state.chartMode === "history") {
        heading.textContent = "Riwayat Harga per Tanggal";
        sub.textContent = product
          ? `${product.produk} · ${product.uniqueDates.length} tanggal pengamatan (${product.observationCount} catatan)`
          : "Pilih produk untuk melihat riwayat harga.";
        ChartEngine.renderPriceHistory(container, product, {
          showStrikeRef: state.showStrikeRef,
          showMedianRef: state.showMedianRef
        });
      } else if (state.chartMode === "discount") {
        heading.textContent = "Diskon Klaim Toko vs Hemat Nyata";
        sub.textContent = product
          ? `Membandingkan diskon coret yang diklaim toko dengan selisih nyata terhadap median (${Engine.formatRupiah(product.median)})`
          : "";
        ChartEngine.renderDiscountComparison(container, product);
      } else {
        const allListings = state.catalog ? state.catalog.products.flatMap((p) => p.listings) : [];
        heading.textContent = "Distribusi Status Harga Seluruh Katalog";
        sub.textContent = `Sebaran kewajaran harga pada ${allListings.length} penawaran toko.`;
        ChartEngine.renderStatusDistribution(container, allListings);
      }
    }

    function setupLazyImages(images) {
      if (!("IntersectionObserver" in window)) {
        images.forEach((img) => {
          img.src = img.dataset.src;
          img.classList.add("loaded");
        });
        return;
      }
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const img = entry.target;
              img.onload = () => img.classList.add("loaded");
              img.src = img.dataset.src;
              obs.unobserve(img);
            }
          });
        },
        { rootMargin: "100px" }
      );
      images.forEach((img) => observer.observe(img));
    }

    // ---------- Slide-Over Detail Drawer ----------
    let lastFocusedBeforeDrawer = null;

    function openDetailDrawer(product, item) {
      const drawer = document.getElementById("detailDrawer");
      const backdrop = document.getElementById("drawerBackdrop");
      const titleEl = document.getElementById("drawerTitle");
      const subEl = document.getElementById("drawerSub");
      const bodyEl = document.getElementById("drawerBody");
      if (!drawer || !backdrop || !bodyEl) return;

      lastFocusedBeforeDrawer = document.activeElement;
      titleEl.textContent = product.produk;
      subEl.textContent = `${item.ecommerce} · ${item.toko} · ${product.kategori}`;

      const riskBadgeCls =
        item.fakeDiscountRisk === "TINGGI"
          ? "badge-danger"
          : item.fakeDiscountRisk === "SEDANG"
            ? "badge-caution"
            : "badge-worth";

      const reasonsHtml = item.scoreReasons
        .map(
          (r) => `
            <li class="reason-item">
              <span class="reason-dot ${escapeHtml(r.tone)}" aria-hidden="true"></span>
              <span>${escapeHtml(r.text)}</span>
            </li>
          `
        )
        .join("");

      const chronologyHtml =
        item.chronology.length > 0
          ? item.chronology
              .map(
                (pt) => `
                  <div class="timeline-row">
                    <span class="mono" style="color:var(--ink-muted);">${escapeHtml(pt.tanggal)}</span>
                    <div style="display:flex;align-items:baseline;gap:8px;">
                      <strong class="mono">${escapeHtml(Engine.formatRupiah(pt.harga))}</strong>
                      ${pt.harga_coret ? `<span class="mono" style="font-size:11.5px;color:var(--ink-muted);text-decoration:line-through;">${escapeHtml(Engine.formatRupiah(pt.harga_coret))}</span>` : ""}
                    </div>
                  </div>
                `
              )
              .join("")
          : `<p class="panel-sub">Belum ada kronologi pengamatan.</p>`;

      bodyEl.innerHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <span class="ecom-badge ${getPlatformBadgeClass(item.ecommerce)}">${escapeHtml(item.ecommerce)}</span>
          <span class="badge ${item.status.badgeClass}">${escapeHtml(item.status.label)}</span>
          <span class="badge ${riskBadgeCls}">Risiko Diskon Palsu: ${escapeHtml(item.fakeDiscountRisk)}</span>
        </div>

        <div class="drawer-kv-grid">
          <div class="kv-item">
            <div class="kv-label">Harga Toko Ini</div>
            <div class="kv-val">${escapeHtml(Engine.formatRupiah(item.harga))}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Harga Pasaran (Median)</div>
            <div class="kv-val">${escapeHtml(Engine.formatRupiah(product.median))}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Klaim Diskon vs Nyata</div>
            <div class="kv-val">${item.claimedDiscountPct !== null ? `-${item.claimedDiscountPct}%` : "Tanpa coret"} vs ${item.realDiscountPct > 0 ? `+${item.realDiscountPct}%` : `${item.realDiscountPct}%`}</div>
          </div>
          <div class="kv-item">
            <div class="kv-label">Skor Keawajaran</div>
            <div class="kv-val">${item.trustScore}/100 (${escapeHtml(item.trustLabel)})</div>
          </div>
        </div>

        <div class="drawer-section">
          <h3 class="drawer-section-title">Kenapa Diberi Skor Ini?</h3>
          <ul class="reason-list">${reasonsHtml}</ul>
        </div>

        <div class="drawer-section">
          <h3 class="drawer-section-title">Riwayat Harga Toko Ini (${item.chronology.length} Catatan)</h3>
          <div class="timeline-list">${chronologyHtml}</div>
        </div>

        <div class="drawer-section">
          <h3 class="drawer-section-title">Informasi Sumber &amp; Foto Terkompresi</h3>
          <div class="card-meta">
            <span><strong>Sumber:</strong> ${escapeHtml(item.sumber)} (${escapeHtml(item.tanggal)})</span>
            <span class="mono" style="font-size:11.5px;"><strong>Berkas Aman:</strong> ${escapeHtml(item.gambar_nama_acak)}</span>
            <span class="mono" style="font-size:11.5px;"><strong>Ukuran Foto:</strong> ${item.ukuran_awal_kb.toFixed(1)} KB → ${item.ukuran_kompres_kb.toFixed(1)} KB (-${item.imageReductionPct.toFixed(1)}%) · EXIF Bersih</span>
          </div>
          ${
            item.url_produk
              ? `<div style="margin-top:10px;"><a class="btn btn-primary btn-sm" href="${escapeHtml(item.url_produk)}" target="_blank" rel="noopener noreferrer">Kunjungi Toko ↗</a></div>`
              : ""
          }
        </div>
      `;

      drawer.classList.add("open");
      backdrop.classList.add("open");
      drawer.setAttribute("aria-hidden", "false");
      backdrop.setAttribute("aria-hidden", "false");
      document.body.classList.add("drawer-open");
      document.getElementById("closeDrawerBtn")?.focus();
    }

    function closeDetailDrawer() {
      const drawer = document.getElementById("detailDrawer");
      const backdrop = document.getElementById("drawerBackdrop");
      if (!drawer || !backdrop || !drawer.classList.contains("open")) return;
      drawer.classList.remove("open");
      backdrop.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
      backdrop.setAttribute("aria-hidden", "true");
      document.body.classList.remove("drawer-open");
      if (lastFocusedBeforeDrawer && typeof lastFocusedBeforeDrawer.focus === "function") {
        lastFocusedBeforeDrawer.focus();
      }
    }

    function initDrawerEvents() {
      document.getElementById("closeDrawerBtn")?.addEventListener("click", closeDetailDrawer);
      document.getElementById("drawerBackdrop")?.addEventListener("click", closeDetailDrawer);
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeDetailDrawer();
      });
    }

    // ---------- Lab Tab 1: Dataset & Add Product Form ----------
    function renderValidationPanel() {
      const { stats, rejectedRows, validRows } = state.validationResult;
      document.getElementById("valRawCount").textContent = String(stats.totalRaw);
      document.getElementById("valValidCount").textContent = String(stats.validCount);
      document.getElementById("valRejectedCount").textContent = String(stats.rejectedCount);
      document.getElementById("valXssCount").textContent = String(stats.xssNeutralizedCount);

      const tbody = document.getElementById("quarantineTableBody");
      tbody.innerHTML = "";
      if (rejectedRows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--ink-muted);">Tidak ada baris bermasalah. Seluruh dataset lolos validasi.</td></tr>`;
      } else {
        rejectedRows.forEach((r) => {
          const tr = document.createElement("tr");
          tr.innerHTML = `
            <td class="mono">#${r.rowNum}</td>
            <td><span class="ecom-badge ${getPlatformBadgeClass(r.ecommerce)}">${escapeHtml(r.ecommerce)}</span></td>
            <td>${escapeHtml(r.produk)}</td>
            <td>${escapeHtml(r.toko)}</td>
            <td class="mono">${escapeHtml(r.hargaRaw)} · ${escapeHtml(r.tanggalRaw)}</td>
            <td><span class="badge badge-danger">${escapeHtml(r.reasons.join("; "))}</span></td>
          `;
          tbody.appendChild(tr);
        });
      }

      const previewBody = document.getElementById("validPreviewBody");
      previewBody.innerHTML = "";
      [...validRows].reverse().slice(0, 15).forEach((r) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><span class="ecom-badge ${getPlatformBadgeClass(r.ecommerce)}">${escapeHtml(r.ecommerce)}</span></td>
          <td>${escapeHtml(r.kategori)}</td>
          <td><strong>${escapeHtml(r.produk)}</strong></td>
          <td>${escapeHtml(r.toko)} ${r.xssFlagged ? '<span class="badge badge-info">XSS Disanitasi</span>' : ""}</td>
          <td class="mono">${escapeHtml(Engine.formatRupiah(r.harga))}</td>
          <td class="mono">${escapeHtml(r.tanggal)}</td>
        `;
        previewBody.appendChild(tr);
      });
    }

    function initDatasetControls() {
      const fileInput = document.getElementById("datasetFileInput");
      const dropzone = document.getElementById("datasetDropzone");
      makeDropzoneKeyboardAccessible(dropzone, fileInput);

      async function handleDatasetFile(file) {
        if (!file) return;
        try {
          const text = await file.text();
          const ext = file.name.split(".").pop().toLowerCase();
          const rows = ext === "json" ? Engine.parseJSONInput(text) : Engine.parseCSV(text);
          state.rawRows = rows;
          persistRowsLocally();
          recomputeCatalog(false);
          showToast(`Berhasil memuat ${file.name} (${rows.length} baris mentah).`);
        } catch (err) {
          showToast(`Gagal membaca berkas: ${err.message}`);
        }
      }

      dropzone.addEventListener("click", () => fileInput.click());
      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        handleDatasetFile(e.dataTransfer.files[0]);
      });
      fileInput.addEventListener("change", (e) => {
        handleDatasetFile(e.target.files[0]);
        e.target.value = "";
      });

      document.getElementById("loadCleanSampleBtn").addEventListener("click", () => {
        state.rawRows = [...state.baseDataset];
        state.isModified = false;
        try { localStorage.removeItem(STORAGE_DATASET_KEY); } catch {}
        updateSourceIndicator();
        recomputeCatalog(false);
        showToast("Dataset contoh bersih dimuat ulang.");
      });

      document.getElementById("loadDirtySampleBtn").addEventListener("click", () => {
        state.rawRows = [...state.baseDataset, ...Data.DIRTY_ROWS_INJECTION];
        state.isModified = true;
        state.dataSourceLabel = "Mode Simulasi Data Kotor + XSS";
        updateSourceIndicator();
        recomputeCatalog(false);
        showToast("Simulasi data kotor & XSS aktif. Periksa Log Karantina.");
      });

      document.getElementById("resetDatasetBtn").addEventListener("click", resetToBaseDataset);

      document.getElementById("downloadCsvBtn").addEventListener("click", () => {
        const csvContent = Engine.serializeToCSV(state.validationResult.validRows);
        triggerTextDownload("price_detective_clean.csv", "\uFEFF" + csvContent, "text/csv;charset=utf-8");
        showToast(`CSV bersih (${state.validationResult.validRows.length} baris) berhasil diunduh.`);
      });

      document.getElementById("downloadJsonBtn").addEventListener("click", () => {
        triggerTextDownload(
          "price_detective_clean.json",
          JSON.stringify(state.validationResult.validRows, null, 2),
          "application/json;charset=utf-8"
        );
        showToast(`JSON bersih (${state.validationResult.validRows.length} baris) berhasil diunduh.`);
      });

      const obsPhotoInput = document.getElementById("obsPhotoInput");
      const obsPhotoPreview = document.getElementById("obsPhotoPreview");
      const obsPhotoStatus = document.getElementById("obsPhotoStatus");
      const obsGenerateBtn = document.getElementById("obsGeneratePhotoBtn");
      const feedbackEl = document.getElementById("obsFormFeedback");
      const viewNewBtn = document.getElementById("viewNewProductBtn");

      viewNewBtn?.addEventListener("click", () => {
        if (state.lastAddedProductKey) {
          openProductComparison(state.lastAddedProductKey);
        }
      });

      async function compressAttachedPhoto(file) {
        if (!file) return;
        try {
          const res = await ImgEngine.compressImageFile(file, { maxDimension: 480, quality: 0.8, format: "webp" });
          if (state.pendingFormPhoto) ImgEngine.revokeResultUrls(state.pendingFormPhoto);
          state.pendingFormPhoto = res;
          state.compressionHistory.unshift(res);
          renderCompressionLog();
          updateLabKpis();

          obsPhotoPreview.src = res.compressedDataUrl;
          obsPhotoPreview.hidden = false;
          obsPhotoStatus.innerHTML = `<span class="badge badge-worth">Terkompres ${res.outputFormat} (-${res.reductionPct.toFixed(1)}%)</span> <span class="mono">${escapeHtml(ImgEngine.formatBytes(res.originalBytes))} → ${escapeHtml(ImgEngine.formatBytes(res.compressedBytes))} · EXIF Bersih</span>`;
          showToast(`Foto terkompres ${res.reductionPct.toFixed(1)}% lebih kecil.`);
        } catch (err) {
          state.pendingFormPhoto = null;
          obsPhotoPreview.hidden = true;
          obsPhotoStatus.innerHTML = `<span class="badge badge-danger">Ditolak: ${escapeHtml(err.message)}</span>`;
          showToast(err.message);
        }
      }

      obsPhotoInput.addEventListener("change", (e) => {
        compressAttachedPhoto(e.target.files[0]);
        e.target.value = "";
      });

      obsGenerateBtn.addEventListener("click", async () => {
        const prodName = document.getElementById("obsProd").value.trim() || "Produk E-Commerce";
        const ecomName = document.getElementById("obsEcom").value || "Tokopedia";
        const file = await Data.generateHighResSampleImageFile("earbuds", prodName, `Foto ${ecomName} · 1200×1200px`);
        await compressAttachedPhoto(file);
      });

      document.getElementById("addObservationForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const ecom = String(fd.get("ecommerce") || "Lainnya");
        const toko = String(fd.get("toko") || "").trim();
        const kategori = String(fd.get("kategori") || "").trim();
        const produk = String(fd.get("produk") || "").trim();
        const hargaRaw = String(fd.get("harga") || "").trim();
        const coretRaw = String(fd.get("harga_coret") || "").trim();
        const tanggal = String(fd.get("tanggal") || "").trim();
        const urlRaw = String(fd.get("url_produk") || "").trim();
        const photo = state.pendingFormPhoto;

        const newRow = {
          id: `USR-${Date.now()}`,
          ecommerce: ecom,
          kategori,
          produk,
          toko,
          harga: hargaRaw,
          harga_coret: coretRaw || null,
          tanggal,
          sumber: `${ecom} · ${toko}`,
          url_produk: urlRaw || null,
          gambar: String(fd.get("gambar") || "default"),
          gambar_nama_acak: photo ? photo.safeFilename : ImgEngine.generateSafeRandomFilename("webp"),
          gambar_data_url: photo ? photo.compressedDataUrl : null,
          ukuran_awal_kb: photo ? photo.originalKb : 185.0,
          ukuran_kompres_kb: photo ? photo.compressedKb : 39.0
        };

        const probeResult = Engine.validateAndCleanDataset([...state.rawRows, newRow]);
        const prevRejected = state.validationResult.stats.rejectedCount;
        const wasQuarantined = probeResult.stats.rejectedCount > prevRejected;

        state.rawRows = [...state.rawRows, newRow];
        if (!wasQuarantined) {
          persistRowsLocally();
        }
        recomputeCatalog(true);

        if (wasQuarantined) {
          const lastErr = probeResult.rejectedRows[probeResult.rejectedRows.length - 1];
          const reasonMsg = lastErr ? lastErr.reasons.join("; ") : "Data tidak memenuhi kriteria validasi.";
          feedbackEl.hidden = false;
          feedbackEl.className = "form-feedback form-span-full err";
          feedbackEl.textContent = `Masukan dikarantina (tidak masuk katalog): ${reasonMsg}`;
          if (viewNewBtn) viewNewBtn.hidden = true;
          showToast(`Data dikarantina: ${reasonMsg}`);
          return;
        }

        const targetKey = `${Engine.normalizeText(kategori)}|||${Engine.normalizeText(produk)}`;
        state.lastAddedProductKey = targetKey;
        if (viewNewBtn) viewNewBtn.hidden = false;

        feedbackEl.hidden = false;
        feedbackEl.className = "form-feedback form-span-full ok";
        feedbackEl.textContent = `Berhasil disimpan ke katalog & browser: ${produk} (${ecom} · ${toko}).`;

        state.pendingFormPhoto = null;
        obsPhotoPreview.hidden = true;
        obsPhotoStatus.textContent = "Opsional: unggah JPG/PNG/WebP asli atau generate sampel 1200px.";
        e.target.reset();
        document.getElementById("obsDateInput").value = "2026-10-20";
        document.getElementById("obsKat").value = "Elektronik";
        document.getElementById("obsProd").value = "Earbuds Nirkabel X1";
        showToast(`Penawaran ${produk} (${ecom}) tersimpan!`);
      });
    }

    // ---------- Lab Tab 2: Image Compression, RGB Histogram & Forensic Lab ----------
    async function updateHistogramForBlob(blob) {
      const histCanvas = document.getElementById("rgbHistogramCanvas");
      const statsEl = document.getElementById("histogramStats");
      if (!histCanvas || !blob) return;
      try {
        const stats = await ImgEngine.computeAndRenderHistogram(histCanvas, blob);
        if (stats && statsEl) {
          statsEl.innerHTML = `
            <span style="color:#EF4444;">R: ${stats.meanR}</span>
            <span style="color:#10B981;">G: ${stats.meanG}</span>
            <span style="color:#3B82F6;">B: ${stats.meanB}</span>
          `;
        }
      } catch {}
    }

    async function renderForensicView() {
      const compareWrap = document.getElementById("compareModeWrap");
      const forensicWrap = document.getElementById("forensicModeWrap");
      const paramWrap = document.getElementById("forensicParamWrap");
      const paramLabel = document.getElementById("forensicParamLabel");
      const paramSlider = document.getElementById("forensicParamSlider");
      const paramVal = document.getElementById("forensicParamVal");
      const explainBox = document.getElementById("forensicExplainBox");
      const canvas = document.getElementById("forensicCanvas");

      if (state.imageViewMode === "compare") {
        compareWrap.hidden = false;
        forensicWrap.hidden = true;
        paramWrap.style.display = "none";
        return;
      }

      compareWrap.hidden = true;
      forensicWrap.hidden = false;
      paramWrap.style.display = "inline-flex";

      if (!state.activeImageResult) return;

      if (state.imageViewMode === "ela") {
        paramLabel.textContent = "Amplifikasi ELA:";
        paramSlider.min = "5";
        paramSlider.max = "30";
        paramSlider.value = String(state.elaScale);
        paramVal.textContent = `${state.elaScale}×`;

        const ela = await ImgEngine.renderErrorLevelAnalysis(canvas, state.activeImageResult.sourceFile, {
          scale: state.elaScale,
          refQuality: 0.78
        });
        explainBox.innerHTML = `
          <strong>Error Level Analysis (ELA) · Residual Rata-rata: <span class="mono">${ela.meanError}</span> · Area Kontras Tinggi: <span class="mono">${ela.highDiffPct}%</span></strong><br/>
          ELA mengompresi ulang citra pada kualitas JPEG ${ela.refQualityPct}% lalu memperkuat selisih piksel (${ela.scaleFactor}×). Area homogen tampil gelap merata, sedangkan tepi tajam, teks tempelan promo, atau bagian yang diedit ulang pada tingkat kompresi berbeda menyala lebih terang.
        `;
      } else if (state.imageViewMode === "edge") {
        paramLabel.textContent = "Ambang Sobel:";
        paramSlider.min = "15";
        paramSlider.max = "120";
        paramSlider.value = String(state.sobelThreshold);
        paramVal.textContent = String(state.sobelThreshold);

        const edge = await ImgEngine.renderEdgeDetection(canvas, state.activeImageResult.compressedBlob, {
          threshold: state.sobelThreshold
        });
        explainBox.innerHTML = `
          <strong>Deteksi Tepi Sobel (3×3) · Kerapatan Tepi: <span class="mono">${edge.edgeDensityPct}%</span> (Threshold ${edge.threshold})</strong><br/>
          Operator konvolusi Sobel mengekstraksi gradien intensitas horizontal dan vertikal pada hasil kompresi untuk memverifikasi ketajaman siluet produk dan teks setelah resize + kompresi WebP/JPEG.
        `;
      }
    }

    async function processImageInLab(file, recordInHistory = true) {
      if (!file) return;
      const maxDimension = Number(document.getElementById("imgMaxDimSelect").value);
      const format = document.getElementById("imgFormatSelect").value;
      const quality = Number(document.getElementById("imgQualityInput").value) / 100;
      const alertBox = document.getElementById("imgSecurityAlert");

      try {
        const res = await ImgEngine.compressImageFile(file, { maxDimension, format, quality });
        if (state.activeImageResult && !state.compressionHistory.includes(state.activeImageResult)) {
          ImgEngine.revokeResultUrls(state.activeImageResult);
        }
        state.activeImageResult = res;
        state.activeImageFile = file;

        if (recordInHistory) {
          state.compressionHistory.unshift(res);
          if (state.compressionHistory.length > 15) {
            const removed = state.compressionHistory.pop();
            ImgEngine.revokeResultUrls(removed);
          }
          renderCompressionLog();
          updateLabKpis();
        }

        alertBox.className = "badge badge-worth";
        alertBox.textContent = `Valid (${res.detectedInputFormat}) · EXIF Bersih · Nama Aman: ${res.safeFilename}`;

        document.getElementById("imgBeforePreview").src = res.originalUrl;
        document.getElementById("imgAfterPreview").src = res.compressedUrl;
        document.getElementById("compareAfterTag").textContent = `${res.outputFormat} q=${res.qualityPct}`;
        document.getElementById("statOrigSize").textContent = ImgEngine.formatBytes(res.originalBytes);
        document.getElementById("statCompSize").textContent = ImgEngine.formatBytes(res.compressedBytes);

        const redEl = document.getElementById("statReduction");
        redEl.textContent = `-${res.reductionPct.toFixed(1)}% (${res.compressionRatio.toFixed(1)}×)`;
        redEl.style.color = res.meetsTarget50 ? "var(--worth)" : "var(--caution)";

        document.getElementById("imgDimInfo").textContent =
          `Dimensi: ${res.originalDimensions} → ${res.targetDimensions} · ${res.outputFormat} q=${res.qualityPct} · Target ≥ 50%: ${res.meetsTarget50 ? "TERCAPAI" : "BELUM TERCAPAI"}`;

        document.getElementById("bandwidthStrip").innerHTML = `
          <span><strong>Estimasi Hemat Bandwidth:</strong> <span class="mono">${escapeHtml(ImgEngine.formatBytes(res.savedPer1kViews))}</span> / 1.000 tayangan</span>
          <span class="mono" style="font-weight:700;color:var(--worth);">${escapeHtml(ImgEngine.formatBytes(res.savedPer10kViews))} / 10.000 tayangan</span>
        `;

        document.getElementById("downloadCompressedBtn").disabled = false;
        await updateHistogramForBlob(res.compressedBlob);
        await renderForensicView();
      } catch (err) {
        alertBox.className = "badge badge-danger";
        alertBox.textContent = `DITOLAK KEAMANAN: ${err.message}`;
        showToast(err.message);
      }
    }

    async function loadSampleImagePreset(presetId) {
      const preset = Data.SAMPLE_IMAGE_PRESETS.find((p) => p.id === presetId) || Data.SAMPLE_IMAGE_PRESETS[0];
      state.activeSamplePresetId = preset.id;
      document.querySelectorAll("#sampleImageChips .chip-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.presetId === preset.id);
      });
      const file = await Data.generateHighResSampleImageFile(preset.id, preset.label, preset.subtitle);
      await processImageInLab(file, true);
    }

    function renderCompressionLog() {
      const tbody = document.getElementById("compressionLogBody");
      if (!tbody) return;
      tbody.innerHTML = "";
      if (state.compressionHistory.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--ink-muted);">Belum ada riwayat kompresi pada sesi ini.</td></tr>`;
        return;
      }
      state.compressionHistory.forEach((item) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td class="mono">${escapeHtml(item.originalFilename)}</td>
          <td class="mono">${escapeHtml(item.safeFilename)}</td>
          <td class="mono">${escapeHtml(item.originalDimensions)} → ${escapeHtml(item.targetDimensions)}</td>
          <td class="mono">${escapeHtml(ImgEngine.formatBytes(item.originalBytes))} → ${escapeHtml(ImgEngine.formatBytes(item.compressedBytes))}</td>
          <td><span class="badge ${item.meetsTarget50 ? "badge-worth" : "badge-caution"}">-${item.reductionPct.toFixed(1)}% (${item.compressionRatio.toFixed(1)}×)</span></td>
          <td><span class="badge badge-info">${item.exifRemoved ? "EXIF Bersih" : "Cek EXIF"}</span></td>
        `;
        tbody.appendChild(tr);
      });
    }

    function initImageLab() {
      const chipsWrap = document.getElementById("sampleImageChips");
      Data.SAMPLE_IMAGE_PRESETS.forEach((preset) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `chip-btn${preset.id === state.activeSamplePresetId ? " active" : ""}`;
        btn.dataset.presetId = preset.id;
        btn.textContent = preset.label.split(" ").slice(0, 2).join(" ");
        btn.addEventListener("click", () => loadSampleImagePreset(preset.id));
        chipsWrap.appendChild(btn);
      });

      const fileInput = document.getElementById("imgFileInput");
      const dropzone = document.getElementById("imgDropzone");
      const qualitySlider = document.getElementById("imgQualityInput");
      const qualityVal = document.getElementById("imgQualityVal");
      const maxDimSelect = document.getElementById("imgMaxDimSelect");
      const formatSelect = document.getElementById("imgFormatSelect");
      const compareSlider = document.getElementById("compareSlider");
      const compareStage = document.getElementById("compareStage");

      makeDropzoneKeyboardAccessible(dropzone, fileInput);

      const updateComparePosition = (pct) => {
        const clamped = Math.max(0, Math.min(100, pct));
        compareSlider.value = String(Math.round(clamped));
        document.getElementById("compareAfterLayer").style.clipPath = `inset(0 0 0 ${clamped}%)`;
        document.getElementById("compareDivider").style.left = `${clamped}%`;
      };

      compareSlider.addEventListener("input", () => updateComparePosition(Number(compareSlider.value)));

      let isDraggingCompare = false;
      const moveCompareFromPointer = (clientX) => {
        const rect = compareStage.getBoundingClientRect();
        if (rect.width <= 0) return;
        updateComparePosition(((clientX - rect.left) / rect.width) * 100);
      };

      compareStage.addEventListener("pointerdown", (e) => {
        isDraggingCompare = true;
        compareStage.setPointerCapture(e.pointerId);
        moveCompareFromPointer(e.clientX);
      });
      compareStage.addEventListener("pointermove", (e) => {
        if (!isDraggingCompare) return;
        moveCompareFromPointer(e.clientX);
      });
      compareStage.addEventListener("pointerup", () => { isDraggingCompare = false; });
      compareStage.addEventListener("pointercancel", () => { isDraggingCompare = false; });

      let reprocessTimer = null;
      const scheduleRecompress = () => {
        qualityVal.textContent = `${qualitySlider.value}%`;
        clearTimeout(reprocessTimer);
        reprocessTimer = setTimeout(() => {
          if (state.activeImageFile) processImageInLab(state.activeImageFile, false);
        }, 120);
      };

      qualitySlider.addEventListener("input", scheduleRecompress);
      maxDimSelect.addEventListener("change", scheduleRecompress);
      formatSelect.addEventListener("change", scheduleRecompress);

      document.querySelectorAll("[data-img-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.imageViewMode = btn.dataset.imgMode;
          document.querySelectorAll("[data-img-mode]").forEach((b) => b.classList.toggle("active", b === btn));
          renderForensicView();
        });
      });

      document.getElementById("forensicParamSlider").addEventListener("input", (e) => {
        const val = Number(e.target.value);
        if (state.imageViewMode === "ela") state.elaScale = val;
        else if (state.imageViewMode === "edge") state.sobelThreshold = val;
        renderForensicView();
      });

      dropzone.addEventListener("click", () => fileInput.click());
      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        processImageInLab(e.dataTransfer.files[0], true);
      });
      fileInput.addEventListener("change", (e) => {
        processImageInLab(e.target.files[0], true);
        e.target.value = "";
      });

      document.getElementById("testSpoofedImgBtn").addEventListener("click", async () => {
        const fake = new File(["<html><script>alert('xss')</script></html>"], "promo_palsu.jpg", { type: "image/jpeg" });
        await processImageInLab(fake, false);
      });

      document.getElementById("downloadCompressedBtn").addEventListener("click", () => {
        if (!state.activeImageResult) return;
        const a = document.createElement("a");
        a.href = state.activeImageResult.compressedUrl;
        a.download = state.activeImageResult.safeFilename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
    }

    // ---------- Lab Tab 3 & 4: Security & Team ----------
    function initSecurityAndTeam() {
      const summaryEl = document.getElementById("testSummaryBadge");
      const listEl = document.getElementById("testResultsList");
      document.getElementById("runAllTestsBtn").addEventListener("click", () => {
        executeAndRenderTestSuite(summaryEl, listEl);
      });

      const xssInput = document.getElementById("xssTesterInput");
      const xssOutput = document.getElementById("xssTesterOutput");
      const updateXss = () => { xssOutput.textContent = xssInput.value; };
      xssInput.addEventListener("input", updateXss);
      updateXss();

      const teamBody = document.getElementById("teamTableBody");
      teamBody.innerHTML = "";
      Data.PROPOSAL_TEAM.forEach((m) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><strong>${escapeHtml(m.name)}</strong><div class="mono" style="font-size:12px;color:var(--ink-muted);">${escapeHtml(m.nim)}</div></td>
          <td><span class="badge badge-brand">${escapeHtml(m.role)}</span></td>
          <td>${escapeHtml(m.tasks)}</td>
        `;
        teamBody.appendChild(tr);
      });

      executeAndRenderTestSuite(summaryEl, listEl);
    }

    // ---------- Adaptive Distribution UI Controller ----------
    function updateAdaptiveLiveBanner() {
      const banner = document.getElementById("adaptiveLiveBanner");
      const textEl = document.getElementById("adaptiveLiveBannerText");
      const telDeferred = document.getElementById("adaptiveTelDeferred");
      if (!Adaptive) return;
      const deferred = Adaptive.countDeferredImages();
      if (telDeferred) telDeferred.textContent = `${deferred} foto`;
      if (!banner || !textEl) return;
      const eff = Adaptive.getEffectiveMode();
      if (eff === "rendah" && deferred > 0) {
        banner.hidden = false;
        textEl.textContent = `Mode Hemat Data (320 px) aktif — ${deferred} foto internet ditunda (0 request) untuk menghemat kuota. Ketuk foto untuk memuat satuan.`;
      } else {
        banner.hidden = true;
      }
    }

    function initAdaptiveDistributionUI() {
      if (!Adaptive) return;

      const topbarSelect = document.getElementById("topbarAdaptiveSelect");
      const topbarDot = document.getElementById("topbarAdaptiveDot");
      const homeImg = document.getElementById("adaptiveHomeImg");
      const homeResTag = document.getElementById("adaptiveHomeResTag");
      const homeBadge = document.getElementById("adaptiveHomeBadge");
      const homeMeta = document.getElementById("adaptiveHomeMeta");
      const labImg = document.getElementById("adaptiveLabImg");
      const labBadge = document.getElementById("adaptiveLabTierBadge");
      const labRes = document.getElementById("adaptiveLabRes");
      const labSize = document.getElementById("adaptiveLabSize");
      const labSaving = document.getElementById("adaptiveLabSaving");
      const labMeta = document.getElementById("adaptiveLabMeta");
      const tabBadge = document.getElementById("tabBadgeAdaptive");
      const telSource = document.getElementById("adaptiveTelSource");
      const telType = document.getElementById("adaptiveTelType");
      const telDownlink = document.getElementById("adaptiveTelDownlink");
      const tierBody = document.getElementById("adaptiveTierTableBody");

      async function renderAdaptivePanels() {
        const tel = Adaptive.getTelemetry();
        const pref = tel.preference;
        const mode = tel.effectiveMode;
        const tier = tel.tier;

        if (topbarSelect) topbarSelect.value = pref;
        if (topbarDot) topbarDot.className = `adaptive-dot mode-${mode}`;
        if (tabBadge) tabBadge.textContent = `${tier.width}px`;

        document.querySelectorAll("[data-adaptive-mode]").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.adaptiveMode === pref);
        });

        if (telSource) telSource.textContent = tel.sourceLabel;
        if (telType) telType.textContent = tel.supported ? tel.effectiveType.toUpperCase() : "Fallback (640px)";
        if (telDownlink) {
          telDownlink.textContent = tel.supported
            ? `${tel.downlink} · Save-Data: ${tel.saveData ? "ON" : "OFF"}`
            : "Tidak tersedia";
        }

        if (tierBody) {
          const order = ["tinggi", "sedang", "rendah"];
          tierBody.innerHTML = order
            .map((id) => {
              const t = Adaptive.TIERS[id];
              const isAct = id === mode;
              return `
                <tr class="${isAct ? "adaptive-tier-active" : ""}">
                  <td>${escapeHtml(t.shortMode)} ${isAct ? '<span class="badge badge-brand">Aktif</span>' : ""}</td>
                  <td class="mono">${t.width} × ${t.height} px</td>
                  <td class="mono">${t.approxKb.toFixed(1)} KB</td>
                  <td class="mono">${t.savingVsHighPct > 0 ? "-" + t.savingVsHighPct.toFixed(1) + "%" : "Baseline"}</td>
                  <td>${escapeHtml(t.remotePolicy)}</td>
                </tr>`;
            })
            .join("");
        }

        updateAdaptiveLiveBanner();

        const loaded = await Adaptive.fetchActiveVariant();
        if (!loaded) return;

        if (homeImg) homeImg.src = loaded.objectUrl;
        if (labImg) labImg.src = loaded.objectUrl;
        if (homeResTag) homeResTag.textContent = `${loaded.tier.width} × ${loaded.tier.height} px`;

        if (homeBadge) {
          homeBadge.className = `badge ${loaded.tier.badgeClass}`;
          homeBadge.textContent = `${loaded.tier.shortMode} · ${loaded.kbText}`;
        }
        if (labBadge) {
          labBadge.className = `badge ${loaded.tier.badgeClass}`;
          labBadge.textContent = loaded.tier.label;
        }
        if (labRes) labRes.textContent = `${loaded.tier.width} × ${loaded.tier.height}`;
        if (labSize) labSize.textContent = loaded.kbText;
        if (labSaving) {
          labSaving.textContent = loaded.savingPct > 0 ? `-${loaded.savingPct.toFixed(1)}%` : "Baseline";
        }

        const savingNote = loaded.savingPct > 0 ? ` (hemat ${loaded.savingPct.toFixed(1)}% vs 960 px)` : "";
        const msg = `${loaded.tier.label} · ${loaded.kbText}${savingNote} · ${tel.sourceLabel}. ${loaded.tier.remotePolicy}`;
        if (homeMeta) homeMeta.textContent = msg;
        if (labMeta) labMeta.textContent = msg;
      }

      if (topbarSelect) {
        topbarSelect.addEventListener("change", () => {
          Adaptive.setPreference(topbarSelect.value);
          if (state.liveResult && state.liveResult.items.length > 0) {
            renderLiveSearchSection();
          }
          showToast(`Mode distribusi diubah: ${Adaptive.getTierInfo().shortLabel}`);
        });
      }

      document.querySelectorAll("[data-adaptive-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          Adaptive.setPreference(btn.dataset.adaptiveMode);
          if (state.liveResult && state.liveResult.items.length > 0) {
            renderLiveSearchSection();
          }
          showToast(`Mode distribusi diubah: ${Adaptive.getTierInfo().shortLabel}`);
        });
      });

      document.getElementById("loadAllDeferredBtn")?.addEventListener("click", () => {
        const n = Adaptive.loadAllDeferredImages();
        updateAdaptiveLiveBanner();
        if (n > 0) showToast(`${n} foto produk dimuat atas permintaan pengguna.`);
      });

      document.getElementById("adaptiveHomeOpenLabBtn")?.addEventListener("click", () => {
        switchMainView("lab", "distribusi");
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      document.getElementById("adaptiveDemoSearchBtn")?.addEventListener("click", () => {
        Adaptive.setPreference("rendah");
        switchMainView("shop");
        const input = document.getElementById("globalSearchInput");
        if (input) {
          input.value = "iPhone";
          state.searchQuery = "iPhone";
          document.getElementById("clearSearchBtn").hidden = false;
        }
        renderMarketplaceLiveBar();
        triggerLiveSearch("iPhone", true);
        window.scrollTo({ top: 0, behavior: "smooth" });
        showToast('Mode Hemat Data (320px) aktif — mencari "iPhone" dengan 0 request foto eksternal.');
      });

      window.addEventListener("pd:adaptive-change", () => {
        renderAdaptivePanels();
      });

      renderAdaptivePanels();
    }

    // Boot
    setHeroMascot("happy", "Halo! Mau cari barang apa hari ini? Ketik apa saja, aku bantu lacak real-time!");
    initNavigation();
    initSearchAndFilters();
    initQuickCompareForm();
    initDrawerEvents();
    initDatasetControls();
    initImageLab();
    initSecurityAndTeam();
    initAdaptiveDistributionUI();
    bootstrapDataset();
  }

  /* ==========================================================================
     PAGE 2: WORKFLOW, SIMULATOR & SECURITY SUITE (alur-uji-coba.html)
     ========================================================================== */
  function initWorkflowPage() {
    const wfMascot = document.getElementById("wfMascotWrap");
    if (wfMascot && typeof Data.getMascotSvg === "function") {
      wfMascot.innerHTML = Data.getMascotSvg("happy");
    }
    const PIPE_DETAILS = {
      a1: {
        badge: "Modul 1 · Akuisisi Data",
        title: "Input Multi-E-Commerce (CSV, JSON & Form)",
        detail: "Menerima data penawaran dari Tokopedia, Shopee, Lazada, Blibli, dan TikTok Shop. Mendukung fetch data/sample_products.json otomatis dengan fallback sample-data.js saat dibuka via file://.",
        file: "js/data-engine.js · js/app.js"
      },
      a2: {
        badge: "Modul 1 & 4 · Karantina",
        title: "Validasi Ketat, Deduplikasi & Anti-XSS",
        detail: "Menolak harga kosong, nol/negatif, non-numerik, angka ekstrem (> Rp 1T), tanggal tidak valid, URL berbahaya (javascript:/data:), serta duplikat produk+toko+tanggal.",
        file: "js/data-engine.js (validateAndCleanDataset)"
      },
      a3: {
        badge: "Modul 1 · Statistik Tahan Outlier",
        title: "Perhitungan Median Pembanding & Deviasi (%)",
        detail: "Rumus: ((harga − median) ÷ median) × 100%. Memakai median agar satu toko dengan harga mark-up ekstrem tidak merusak acuan kewajaran pasar.",
        file: "js/data-engine.js (computeMedian)"
      },
      a4: {
        badge: "Modul 1 · Deteksi Manipulasi",
        title: "Deteksi Diskon Palsu & Skor Keawajaran",
        detail: "Membandingkan harga coret terhadap riwayat tertinggi pasar & median untuk menghitung Diskon Klaim vs Diskon Riil serta mengelompokkan risiko (RENDAH / SEDANG / TINGGI).",
        file: "js/data-engine.js (evaluateListingMetrics)"
      },
      a5: {
        badge: "Modul 3 · Guardrails Etis",
        title: "Anti Tren Palsu & Transparansi Sumber",
        detail: "Menonaktifkan grafik garis jika titik waktu ≤ 1, memberi peringatan jika toko pembanding < 2, selalu menampilkan sumber + tanggal pengamatan, dan disclaimer non-mutlak.",
        file: "js/chart-engine.js · js/app.js"
      },
      b1: {
        badge: "Modul 2 · Akuisisi Citra",
        title: "Unggah Foto Produk atau Sampel 1200×1200 px",
        detail: "Pengguna dapat mengunggah foto JPG/PNG/WebP asli (hingga 15 MB) atau memilih salah satu dari 5 sampel produk resolusi tinggi bawaan.",
        file: "js/image-engine.js · js/sample-data.js"
      },
      b2: {
        badge: "Modul 4 · Keamanan Berkas",
        title: "Pemeriksaan Header Biner (Magic Bytes)",
        detail: "Membaca 16 byte awal file untuk memastikan signature JPEG (FF D8 FF), PNG (89 50 4E 47), atau WebP (RIFF..WEBP). Berkas HTML/skrip ber-ekstensi .jpg langsung ditolak.",
        file: "js/image-engine.js (validateImageMagicBytes)"
      },
      b3: {
        badge: "Modul 2 · Kompresi & Privasi",
        title: "Resize Proporsional, WebP q=80 & Hapus EXIF",
        detail: "Mengubah skala maksimal (default 480 px), mengonversi ke WebP/JPEG via re-encoding kanvas yang menghapus metadata EXIF/GPS, lalu memberi nama acak aman pd_<hex>.webp.",
        file: "js/image-engine.js · scripts/optimize_images.py"
      },
      b4: {
        badge: "Modul 2 · Forensik Visual",
        title: "Histogram RGB, ELA & Deteksi Tepi Sobel",
        detail: "Menghitung penghematan ukuran (target ≥ 50%), estimasi hemat bandwidth, distribusi warna RGB real-time, peta anomali kompresi ELA, dan gradien tepi Sobel 3×3.",
        file: "js/image-engine.js"
      },
      b5: {
        badge: "Modul 3 · Distribusi Adaptif",
        title: "Distribusi Adaptif, Katalog & Multi-Grafik",
        detail: "Menyajikan 3 varian gambar multi-resolusi (960/640/320 px, hemat hingga 89,1%) sesuai Network Information API, penundaan unduhan 0-request saat Mode Hemat Data, 3 grafik HiDPI adaptif tema, dan Slide-Over Drawer kronologi harga.",
        file: "index.html · js/adaptive.js · js/chart-engine.js"
      }
    };

    function renderPipeInspector(key) {
      const info = PIPE_DETAILS[key] || PIPE_DETAILS.a1;
      const box = document.getElementById("pipeInspector");
      if (!box) return;
      box.innerHTML = `
        <div style="flex:1;min-width:240px;">
          <span class="badge badge-brand">${escapeHtml(info.badge)}</span>
          <h3 style="margin:6px 0 4px;font-size:15px;">${escapeHtml(info.title)}</h3>
          <p style="margin:0;font-size:13px;color:var(--ink-secondary);">${escapeHtml(info.detail)}</p>
        </div>
        <div style="text-align:right;">
          <div class="kpi-label">Berkas Terkait</div>
          <div class="mono" style="font-size:12px;font-weight:700;color:var(--brand-ink);margin-top:3px;">${escapeHtml(info.file)}</div>
        </div>
      `;
    }

    document.querySelectorAll(".pipe-node").forEach((node) => {
      node.addEventListener("click", () => {
        document.querySelectorAll(".pipe-node").forEach((n) => n.classList.toggle("active", n === node));
        renderPipeInspector(node.dataset.pipe);
      });
    });
    renderPipeInspector("a1");

    const SIM_PRESETS = {
      normal: { a: 239000, coret: 299000, histMax: 275000, b: 269000, c: 229000, d: 0 },
      markup: { a: 800000, coret: 1200000, histMax: 835000, b: 779000, c: 835000, d: 0 },
      real_discount: { a: 680000, coret: 850000, histMax: 850000, b: 820000, c: 835000, d: 810000 },
      outlier: { a: 889000, coret: 999000, histMax: 910000, b: 899000, c: 859000, d: 1850000 }
    };

    function updateSimulator() {
      const valA = Number(document.getElementById("simA").value);
      const valCoret = Number(document.getElementById("simCoret").value);
      const valHistMax = Number(document.getElementById("simHistMax").value);
      const valB = Number(document.getElementById("simB").value);
      const valC = Number(document.getElementById("simC").value);
      const valD = Number(document.getElementById("simD").value);

      const entries = [
        { name: "Tokopedia (Fokus)", val: valA },
        { name: "Shopee", val: valB },
        { name: "Lazada", val: valC },
        { name: "TikTok Shop", val: valD }
      ].filter((e) => Number.isFinite(e.val) && e.val > 0);

      const medianEl = document.getElementById("simMedian");
      const meanEl = document.getElementById("simMean");
      const scoreEl = document.getElementById("simScore");
      const verdictBox = document.getElementById("simVerdictBox");
      const verdictHead = document.getElementById("simVerdictHead");
      const verdictBody = document.getElementById("simVerdictBody");
      const bdEl = document.getElementById("simBreakdown");

      if (entries.length === 0) {
        medianEl.textContent = "Tidak tersedia";
        meanEl.textContent = "—";
        scoreEl.textContent = "—";
        verdictBox.className = "verdict-card";
        verdictHead.textContent = "Guard Median Kosong";
        verdictBody.textContent = "Masukkan minimal 1 harga valid (> 0) untuk menjalankan simulasi.";
        bdEl.innerHTML = "";
        return;
      }

      const prices = entries.map((e) => e.val);
      const median = Engine.computeMedian(prices);
      const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
      const effectiveHistMax = Number.isFinite(valHistMax) && valHistMax > 0 ? valHistMax : Math.max(...prices);

      medianEl.textContent = Engine.formatRupiah(median);
      meanEl.textContent = Engine.formatRupiah(mean);

      const focusItem = {
        harga: valA > 0 ? valA : entries[0].val,
        harga_coret: valCoret > (valA > 0 ? valA : entries[0].val) ? valCoret : null
      };
      const evalRes = Engine.evaluateListingMetrics(focusItem, median, effectiveHistMax, entries.length);

      scoreEl.textContent = `${evalRes.trustScore}/100`;
      scoreEl.style.color =
        evalRes.trustTone === "worth" ? "var(--worth)" : evalRes.trustTone === "fair" ? "var(--caution)" : "var(--danger)";

      const toneCls =
        evalRes.fakeDiscountRisk === "TINGGI"
          ? "tone-danger"
          : evalRes.fakeDiscountRisk === "SEDANG"
            ? "tone-caution"
            : "tone-worth";

      verdictBox.className = `verdict-card ${toneCls}`;
      verdictHead.textContent = `Status: ${evalRes.trustLabel} · Risiko Diskon Palsu: ${evalRes.fakeDiscountRisk}`;
      verdictBody.textContent =
        evalRes.fakeDiscountReason ||
        `Diskon riil terhadap median: ${evalRes.realDiscountPct > 0 ? `+${evalRes.realDiscountPct}%` : `${evalRes.realDiscountPct}%`}. ${
          evalRes.claimedDiscountPct !== null ? `Klaim harga coret -${evalRes.claimedDiscountPct}% masih wajar.` : "Tanpa harga coret."
        }`;

      bdEl.innerHTML = entries
        .map((e) => {
          const dev = Engine.computeDeviationPercent(e.val, median);
          const cls = Engine.classifyDeviation(dev);
          return `
            <div class="sim-item">
              <span><strong>${escapeHtml(e.name)}</strong> · <span class="mono">${escapeHtml(Engine.formatRupiah(e.val))}</span></span>
              <span class="badge ${cls.badgeClass}">${escapeHtml(cls.pctStr)} · ${escapeHtml(cls.shortLabel)}</span>
            </div>
          `;
        })
        .join("");
    }

    document.querySelectorAll("[data-sim-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = SIM_PRESETS[btn.dataset.simPreset];
        if (!p) return;
        document.querySelectorAll("[data-sim-preset]").forEach((b) => b.classList.toggle("active", b === btn));
        document.getElementById("simA").value = String(p.a);
        document.getElementById("simCoret").value = String(p.coret);
        document.getElementById("simHistMax").value = String(p.histMax);
        document.getElementById("simB").value = String(p.b);
        document.getElementById("simC").value = String(p.c);
        document.getElementById("simD").value = String(p.d);
        updateSimulator();
      });
    });

    ["simA", "simCoret", "simHistMax", "simB", "simC", "simD"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", updateSimulator);
    });
    updateSimulator();

    const wfSummary = document.getElementById("wfTestSummary");
    const wfList = document.getElementById("wfTestResults");
    document.getElementById("wfRunTestsBtn")?.addEventListener("click", () => {
      executeAndRenderTestSuite(wfSummary, wfList);
    });

    const STAGES = [
      {
        id: "1",
        badge: "Tahap 1 · Pencarian Global & Perbandingan",
        title: "Uji Pencarian Barang, Autocomplete & Detail Kronologi",
        steps: [
          {
            key: "s1_1",
            title: "1.1 Cari 'Sepatu' & 'Earbuds' di Pencarian Global",
            action: "Buka Beranda → ketik 'sepatu' di kolom pencarian utama → lihat saran autocomplete → klik Sepatu Lari Urban Stride.",
            engine: "scoreProductMatch() mencari lintas 10 produk & 5 marketplace secara real-time beserta highlight kata kunci.",
            expect: "Saran muncul instan, halaman perbandingan terbuka dengan ringkasan bahasa sederhana dan peringatan diskon palsu."
          },
          {
            key: "s1_2",
            title: "1.2 Uji 3 Mode Grafik & Slide-Over Drawer",
            action: "Di halaman perbandingan produk, coba tab grafik 'Diskon Klaim vs Riil' dan klik 'Detail & Riwayat' pada kartu toko.",
            engine: "chart-engine.js memetakan klaim potongan vs diskon riil; drawer menampilkan kronologi & alasan skor.",
            expect: "Grafik terbaca tajam dan drawer tertutup bersih saat tombol Escape ditekan."
          },
          {
            key: "s1_3",
            title: "1.3 Uji Guard Anti Tren Palsu & Pembanding Sedikit",
            action: "Cari 'Mouse' (Mouse Wireless Silent M3) lalu cari 'Monitor' (Monitor Gaming 27 IPS 144Hz).",
            engine: "chart-engine.js mengecek uniqueDates.length > 1; data-engine.js menandai insufficientComparators jika toko < 2.",
            expect: "Mouse M3 menampilkan panel guard (tanpa grafik palsu); Monitor 27 menampilkan peringatan < 2 toko."
          }
        ]
      },
      {
        id: "2",
        badge: "Tahap 2 · Tambah Barang & Persistensi",
        title: "Uji Tambah Barang dari Pencarian Kosong + Kompresi Foto",
        steps: [
          {
            key: "s2_1",
            title: "2.1 Cari Barang Baru → Tambah Harga + Foto 1200px",
            action: "Ketik 'iPhone 15' di pencarian → klik '+ Tambahkan iPhone 15 Sekarang' → isi toko & harga → Generate Foto 1200px → Simpan.",
            engine: "image-engine.js mengompres ke WebP q=80 tanpa EXIF; app.js menyimpan ke localStorage dan katalog.",
            expect: "Barang baru langsung bisa dicari di beranda dan bertahan setelah halaman di-refresh."
          },
          {
            key: "s2_2",
            title: "2.2 Uji Validasi Harga Negatif & Reset Data",
            action: "Masukkan harga '-5000' untuk mengecek peringatan karantina, lalu klik 'Reset ke Data Awal'.",
            engine: "validateAndCleanDataset() mengarantina baris invalid tanpa merusak median; Reset membersihkan localStorage.",
            expect: "Banner merah menjelaskan alasan karantina; Reset mengembalikan katalog awal."
          }
        ]
      },
      {
        id: "3",
        badge: "Tahap 3 · Data Kotor & Ekspor",
        title: "Uji Simulasi Data Kotor + XSS & Ekspor CSV/JSON",
        steps: [
          {
            key: "s3_1",
            title: "3.1 Jalankan Simulasi Data Kotor + Payload XSS",
            action: "Buka Lab Multimedia → Input & Validasi Data → klik 'Simulasi Data Kotor + XSS', lalu uji 'Ekspor CSV'.",
            engine: "5 baris rusak dikarantina, 1 payload XSS & URL javascript: disanitasi, ekspor memakai standar RFC-4180.",
            expect: "0 alert() XSS, tabel Karantina merinci 5 alasan penolakan, dan berkas CSV valid terunduh."
          }
        ]
      },
      {
        id: "4",
        badge: "Tahap 4 · Lab Citra & Forensik",
        title: "Uji Kompresi, Histogram RGB, ELA & Sobel",
        steps: [
          {
            key: "s4_1",
            title: "4.1 Uji Slider Before/After, Kualitas & Histogram RGB",
            action: "Buka Lab Multimedia → Lab Citra & Forensik → pilih sampel → geser kualitas dan seret pembanding Before/After.",
            engine: "Kompresi ulang berjalan otomatis, menghitung rasio & hemat bandwidth, serta memperbarui Histogram RGB.",
            expect: "Penghematan ≥ 50% (TERCAPAI), histogram RGB tampil nyata, dan estimasi bandwidth tercatat."
          },
          {
            key: "s4_2",
            title: "4.2 Uji Mode ELA Forensik, Sobel & Tolak Berkas Palsu",
            action: "Pindah ke mode 'ELA Forensik' dan 'Deteksi Tepi (Sobel)', lalu klik 'Uji Tolak Berkas Palsu'.",
            engine: "ELA membandingkan residual JPEG; Sobel mengekstraksi tepi; magic-bytes menolak HTML palsu.",
            expect: "Peta ELA & Sobel tergambar jelas dengan penjelasan singkat, dan berkas palsu ditolak."
          }
        ]
      },
      {
        id: "5",
        badge: "Tahap 5 · Keamanan 10/10",
        title: "Verifikasi 10 Pengujian Otomatis & Anti-XSS",
        steps: [
          {
            key: "s5_1",
            title: "5.1 Jalankan 10 Pengujian Otomatis",
            action: "Klik 'Jalankan 10 Pengujian Sekarang' di bagian 3 halaman ini (atau di Lab Multimedia → Keamanan).",
            engine: "js/security-tests.js memverifikasi T-01 hingga T-10 termasuk numerik ekstrem & round-trip CSV.",
            expect: "Ringkasan menampilkan '10/10 Lulus' tanpa satu pun kegagalan."
          },
          {
            key: "s5_2",
            title: "5.2 Uji Playground Anti-XSS",
            action: "Di Lab Multimedia → Keamanan, ketik tag <script> atau <img onerror=...> pada kolom uji teks.",
            engine: "Output dirender menggunakan element.textContent.",
            expect: "Tag HTML tampil sebagai teks murni tanpa eksekusi skrip."
          }
        ]
      },
      {
        id: "6",
        badge: "Tahap 6 · Tema & Responsivitas",
        title: "Uji Mode Gelap & Layar Ponsel (390×844)",
        steps: [
          {
            key: "s6_1",
            title: "6.1 Sinkronisasi Mode Gelap Antar-Halaman",
            action: "Aktifkan Mode Gelap, cek pencarian & grafik di Beranda, lalu pindah ke halaman Alur & Simulator.",
            engine: "Tema tersimpan di localStorage dan memperbarui palet Chart.js serta CSS tokens di kedua halaman.",
            expect: "Kedua halaman konsisten gelap dengan kontras tinggi."
          },
          {
            key: "s6_2",
            title: "6.2 Uji Layar Mobile 390×844",
            action: "Buka DevTools (F12 → Device Toolbar 390×844) dan gulir seluruh bagian halaman.",
            engine: "Grid responsif dan overflow-x: clip mencegah elemen melebar keluar viewport.",
            expect: "Tampilan rapi tanpa scroll horizontal."
          }
        ]
      }
    ];

    let checkedMap = {};
    try { checkedMap = JSON.parse(localStorage.getItem(STORAGE_CHECKLIST_KEY) || "{}"); } catch {}

    let stageFilter = "ALL";
    const totalSteps = STAGES.reduce((acc, s) => acc + s.steps.length, 0);

    function updateProgress() {
      const done = Object.values(checkedMap).filter(Boolean).length;
      const pct = Math.round((done / totalSteps) * 100);
      document.getElementById("progressText").textContent = `${done} / ${totalSteps} Langkah (${pct}%)`;
      document.getElementById("progressFill").style.width = `${pct}%`;
    }

    function renderStages() {
      const container = document.getElementById("stagesContainer");
      if (!container) return;
      container.innerHTML = "";
      const visible = stageFilter === "ALL" ? STAGES : STAGES.filter((s) => s.id === stageFilter);

      visible.forEach((stage) => {
        const card = document.createElement("div");
        card.className = "stage-card";
        card.innerHTML = `
          <div>
            <span class="badge badge-brand">${escapeHtml(stage.badge)}</span>
            <h3 style="margin:6px 0 0;font-size:15.5px;">${escapeHtml(stage.title)}</h3>
          </div>
        `;

        const list = document.createElement("div");
        list.className = "step-list";

        stage.steps.forEach((step) => {
          const isChecked = Boolean(checkedMap[step.key]);
          const label = document.createElement("label");
          label.className = `step-item${isChecked ? " checked" : ""}`;

          const cb = document.createElement("input");
          cb.type = "checkbox";
          cb.className = "step-check";
          cb.checked = isChecked;
          cb.addEventListener("change", () => {
            checkedMap[step.key] = cb.checked;
            try { localStorage.setItem(STORAGE_CHECKLIST_KEY, JSON.stringify(checkedMap)); } catch {}
            label.classList.toggle("checked", cb.checked);
            updateProgress();
          });

          const body = document.createElement("div");
          body.innerHTML = `
            <div style="font-size:14px;font-weight:800;">${escapeHtml(step.title)}</div>
            <div class="step-cols">
              <div class="step-box"><strong>1. Aksi</strong>${escapeHtml(step.action)}</div>
              <div class="step-box"><strong>2. Proses Kode</strong>${escapeHtml(step.engine)}</div>
              <div class="step-box"><strong>3. Hasil Diharapkan</strong>${escapeHtml(step.expect)}</div>
            </div>
          `;

          label.appendChild(cb);
          label.appendChild(body);
          list.appendChild(label);
        });

        card.appendChild(list);
        container.appendChild(card);
      });
    }

    document.querySelectorAll("[data-stage-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stageFilter = btn.dataset.stageFilter;
        document.querySelectorAll("[data-stage-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        renderStages();
      });
    });

    document.getElementById("resetProgressBtn")?.addEventListener("click", () => {
      checkedMap = {};
      try { localStorage.removeItem(STORAGE_CHECKLIST_KEY); } catch {}
      updateProgress();
      renderStages();
      showToast("Progres checklist uji coba direset.");
    });

    updateProgress();
    renderStages();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    const page = document.body.dataset.page;
    if (page === "workflow") {
      initWorkflowPage();
    } else {
      initDashboardPage();
    }
  });
})();

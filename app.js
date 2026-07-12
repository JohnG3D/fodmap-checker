// ═══════════════════════════════════════
// FODMAP Checker — App Logic
// ═══════════════════════════════════════

(function () {
  "use strict";

  // ── DOM References ────────────────────
  const searchInput = document.getElementById("search-input");
  const clearBtn = document.getElementById("clear-search");
  const categoryGrid = document.getElementById("category-grid");
  const categoryView = document.getElementById("category-view");
  const resultsView = document.getElementById("results-view");
  const backBtn = document.getElementById("back-btn");
  const resultsTitle = document.getElementById("results-title");
  const resultsCount = document.getElementById("results-count");
  const foodList = document.getElementById("food-list");
  const filterPills = document.querySelectorAll(".filter-pill");

  // Scan
  const btnCamera = document.getElementById("btn-camera");
  const fileUpload = document.getElementById("file-upload");
  const previewImg = document.getElementById("preview-img");
  const cameraContainer = document.getElementById("camera-container");
  const cameraVideo = document.getElementById("camera-video");
  const btnCapture = document.getElementById("btn-capture");
  const btnCancelCamera = document.getElementById("btn-cancel-camera");
  const captureCanvas = document.getElementById("capture-canvas");
  const scanProgress = document.getElementById("scan-progress");
  const scanStatus = document.getElementById("scan-status");
  const scanProgressBar = document.getElementById("scan-progress-bar");
  const scanResults = document.getElementById("scan-results");
  const manualIngredients = document.getElementById("manual-ingredients");
  const btnAnalyze = document.getElementById("btn-analyze");

  // Tabs
  const tabs = document.querySelectorAll(".tab");
  const views = {
    browse: document.getElementById("view-browse"),
    scan: document.getElementById("view-scan"),
    guide: document.getElementById("view-guide"),
  };

  let activeFilter = "all";
  let currentCategory = null;
  let currentResults = [];
  let cameraStream = null;

  // ── Initialize ────────────────────────
  function init() {
    renderCategories();
    renderFodmapGuide();
    bindEvents();
  }

  // ── Event Bindings ────────────────────
  function bindEvents() {
    // Search
    searchInput.addEventListener("input", onSearch);
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      clearBtn.classList.remove("visible");
      showCategories();
    });

    // Tabs
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        Object.values(views).forEach((v) => (v.style.display = "none"));
        views[tab.dataset.tab].style.display = "";
      });
    });

    // Back button
    backBtn.addEventListener("click", showCategories);

    // Filter pills
    filterPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        filterPills.forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        activeFilter = pill.dataset.filter;
        renderFoodList(currentResults);
      });
    });

    // Scan — camera
    btnCamera.addEventListener("click", startCamera);
    btnCapture.addEventListener("click", capturePhoto);
    btnCancelCamera.addEventListener("click", stopCamera);

    // Scan — file upload
    fileUpload.addEventListener("change", onFileSelected);

    // Scan — manual analyze
    btnAnalyze.addEventListener("click", () => {
      const text = manualIngredients.value.trim();
      if (text) analyzeIngredients(text);
    });
  }

  // ── Tab: Browse ───────────────────────

  function renderCategories() {
    categoryGrid.innerHTML = CATEGORIES.map(
      (cat) => `
      <div class="category-card" data-cat="${cat.id}">
        <div class="icon">${cat.icon}</div>
        <div class="label">${cat.label}</div>
      </div>`
    ).join("");

    categoryGrid.querySelectorAll(".category-card").forEach((card) => {
      card.addEventListener("click", () => {
        const catId = card.dataset.cat;
        showCategory(catId);
      });
    });
  }

  function showCategories() {
    categoryView.style.display = "";
    resultsView.style.display = "none";
    currentCategory = null;
  }

  function showCategory(catId) {
    const cat = CATEGORIES.find((c) => c.id === catId);
    currentCategory = catId;
    currentResults = FODMAP_DB.filter((f) => f.category === catId);
    currentResults.sort(sortFoods);
    resultsTitle.textContent = cat ? `${cat.icon} ${cat.label}` : catId;

    activeFilter = "all";
    filterPills.forEach((p) => p.classList.remove("active"));
    filterPills[0].classList.add("active");

    categoryView.style.display = "none";
    resultsView.style.display = "";
    renderFoodList(currentResults);
  }

  // ── Search ────────────────────────────

  function onSearch() {
    const q = searchInput.value.trim().toLowerCase();
    clearBtn.classList.toggle("visible", q.length > 0);

    if (q.length === 0) {
      showCategories();
      return;
    }

    // Switch to browse tab
    tabs.forEach((t) => t.classList.remove("active"));
    tabs[0].classList.add("active");
    Object.values(views).forEach((v) => (v.style.display = "none"));
    views.browse.style.display = "";

    currentResults = FODMAP_DB.filter((f) =>
      f.name.toLowerCase().includes(q) ||
      f.category.toLowerCase().includes(q) ||
      f.notes.toLowerCase().includes(q)
    );
    currentResults.sort(sortFoods);

    resultsTitle.textContent = `Search: "${searchInput.value.trim()}"`;
    activeFilter = "all";
    filterPills.forEach((p) => p.classList.remove("active"));
    filterPills[0].classList.add("active");

    categoryView.style.display = "none";
    resultsView.style.display = "";
    backBtn.style.display = "";
    renderFoodList(currentResults);
  }

  function sortFoods(a, b) {
    const order = { low: 0, moderate: 1, high: 2 };
    if (order[a.level] !== order[b.level]) return order[a.level] - order[b.level];
    return a.name.localeCompare(b.name);
  }

  // ── Render Food List ──────────────────

  function renderFoodList(items) {
    const filtered = activeFilter === "all" ? items : items.filter((f) => f.level === activeFilter);
    resultsCount.textContent = `${filtered.length} item${filtered.length !== 1 ? "s" : ""}`;

    if (filtered.length === 0) {
      foodList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🔍</div>
          <p>No foods found. Try a different search term.</p>
        </div>`;
      return;
    }

    foodList.innerHTML = filtered.map((food, i) => {
      const typesHtml = food.types.length > 0
        ? `<div class="fodmap-tags">${food.types.map((t) => {
            const info = FODMAP_TYPES[t] || { icon: "⚠️", name: t };
            return `<span class="fodmap-tag">${info.icon} ${info.name}</span>`;
          }).join("")}</div>`
        : "";

      const notesHtml = food.notes
        ? `<div class="notes">💡 ${escapeHtml(food.notes)}</div>`
        : "";

      const servingRow = food.serving
        ? `<div class="detail-row"><span class="label">Safe serving:</span><span class="value">${escapeHtml(food.serving)}</span></div>`
        : "";

      return `
        <div class="food-card ${food.level}" data-idx="${i}">
          <div class="food-top">
            <span class="food-name">${escapeHtml(food.name)}</span>
            <span class="badge ${food.level}">${food.level === "low" ? "✅ Low" : food.level === "moderate" ? "⚠️ Moderate" : "🚫 High"}</span>
          </div>
          <div class="food-detail">
            <div class="detail-row"><span class="label">Category:</span><span class="value">${escapeHtml(food.category)}</span></div>
            ${servingRow}
            ${typesHtml}
            ${notesHtml}
          </div>
        </div>`;
    }).join("");

    // Expand/collapse
    foodList.querySelectorAll(".food-card").forEach((card) => {
      card.addEventListener("click", () => card.classList.toggle("expanded"));
    });
  }

  // ── Tab: Scan ─────────────────────────

  async function startCamera() {
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      cameraVideo.srcObject = cameraStream;
      cameraContainer.style.display = "";
    } catch (err) {
      alert("Could not access camera. Please upload an image instead, or check your browser permissions.");
    }
  }

  function stopCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      cameraStream = null;
    }
    cameraVideo.srcObject = null;
    cameraContainer.style.display = "none";
  }

  function capturePhoto() {
    const canvas = captureCanvas;
    canvas.width = cameraVideo.videoWidth;
    canvas.height = cameraVideo.videoHeight;
    canvas.getContext("2d").drawImage(cameraVideo, 0, 0);
    stopCamera();

    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      previewImg.src = url;
      previewImg.classList.add("active");
      runOCR(blob);
    }, "image/jpeg", 0.92);
  }

  function onFileSelected(e) {
    const file = e.target.files[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    previewImg.src = url;
    previewImg.classList.add("active");
    runOCR(file);
    fileUpload.value = "";
  }

  async function runOCR(imageSource) {
    scanProgress.classList.add("active");
    scanResults.classList.remove("active");
    scanStatus.textContent = "Loading OCR engine...";
    scanProgressBar.style.width = "10%";

    try {
      const worker = await Tesseract.createWorker("eng", 1, {
        logger: (m) => {
          if (m.status === "recognizing text") {
            const pct = Math.round(10 + m.progress * 80);
            scanProgressBar.style.width = pct + "%";
            scanStatus.textContent = "Reading text from image...";
          }
        },
      });

      scanProgressBar.style.width = "90%";
      scanStatus.textContent = "Analyzing text...";

      const { data } = await worker.recognize(imageSource);
      await worker.terminate();

      scanProgressBar.style.width = "100%";
      scanStatus.textContent = "Done!";

      setTimeout(() => {
        scanProgress.classList.remove("active");
        if (data.text.trim()) {
          analyzeIngredients(data.text, true);
        } else {
          scanResults.innerHTML = `
            <div class="empty-state">
              <div class="empty-icon">😕</div>
              <p>Could not read any text from the image. Try a clearer photo, or type the ingredients manually below.</p>
            </div>`;
          scanResults.classList.add("active");
        }
      }, 400);
    } catch (err) {
      scanProgress.classList.remove("active");
      scanResults.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">❌</div>
          <p>Error reading image. Please try again or type the ingredients manually.</p>
        </div>`;
      scanResults.classList.add("active");
    }
  }

  // ── Ingredient Analysis ───────────────

  function analyzeIngredients(rawText, fromOCR) {
    // Clean up the text
    let text = rawText
      .replace(/\n/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    // Try to extract just the ingredient list if there's more text
    const ingMatch = text.match(/ingredients?\s*[:：]\s*(.*)/i);
    if (ingMatch) text = ingMatch[1];

    // Remove trailing periods or parenthetical notes at end
    text = text.replace(/\.\s*$/, "");

    // Split by commas (most common delimiter on ingredient labels)
    let ingredients = text.split(/,|;/).map((s) => s.trim().toLowerCase()).filter(Boolean);

    // Also handle period-separated lists
    if (ingredients.length <= 1 && text.includes(".")) {
      ingredients = text.split(".").map((s) => s.trim().toLowerCase()).filter(Boolean);
    }

    // Analyze each ingredient
    const results = ingredients.map((ing) => {
      // Check against HIGH_FODMAP_INGREDIENTS watchlist
      let match = null;
      let bestLen = 0;
      for (const item of HIGH_FODMAP_INGREDIENTS) {
        if (ing.includes(item.pattern) && item.pattern.length > bestLen) {
          match = item;
          bestLen = item.pattern.length;
        }
      }

      if (match) {
        return {
          name: ing,
          status: match.severity === "low" ? "ok" : match.severity === "caution" ? "caution" : "bad",
          fodmap: match.fodmap,
          tip: match.tip,
          severity: match.severity,
        };
      }

      // Check against main food DB with precise matching
      const dbMatch = findBestFoodMatch(ing);

      if (dbMatch) {
        return {
          name: ing,
          status: dbMatch.level === "low" ? "ok" : dbMatch.level === "moderate" ? "caution" : "bad",
          fodmap: dbMatch.types.join(", ") || "—",
          tip: dbMatch.notes || "",
          severity: dbMatch.level,
        };
      }

      // Unknown — probably safe (most basic ingredients are)
      return {
        name: ing,
        status: "ok",
        fodmap: "—",
        tip: "Not a known FODMAP concern",
        severity: "unknown",
      };
    });

    // Determine overall verdict
    const highCount = results.filter((r) => r.status === "bad").length;
    const cautionCount = results.filter((r) => r.status === "caution").length;

    let verdictClass, verdictIcon, verdictText, verdictSub;
    if (highCount > 0) {
      verdictClass = "unsafe";
      verdictIcon = "🚫";
      verdictText = "Not Low-FODMAP Friendly";
      verdictSub = `Found ${highCount} high-FODMAP ingredient${highCount > 1 ? "s" : ""}${cautionCount > 0 ? ` and ${cautionCount} to watch` : ""}`;
    } else if (cautionCount > 0) {
      verdictClass = "warning";
      verdictIcon = "⚠️";
      verdictText = "Use Caution";
      verdictSub = `${cautionCount} ingredient${cautionCount > 1 ? "s" : ""} may be a concern — check details`;
    } else {
      verdictClass = "safe";
      verdictIcon = "✅";
      verdictText = "Looks Low-FODMAP Friendly!";
      verdictSub = "No high-FODMAP ingredients detected";
    }

    // Sort: bad first, then caution, then ok
    const statusOrder = { bad: 0, caution: 1, ok: 2 };
    results.sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);

    // Render
    scanResults.innerHTML = `
      <div class="scan-verdict ${verdictClass}">
        <div class="verdict-icon">${verdictIcon}</div>
        <div class="verdict-text">${verdictText}</div>
        <div class="verdict-sub">${escapeHtml(verdictSub)}</div>
      </div>
      <h3>Ingredient Breakdown (${results.length} found)</h3>
      <div class="ingredient-list">
        ${results.map((r) => `
          <div class="ingredient-item ${r.status}">
            <span class="ing-icon">${r.status === "ok" ? "✅" : r.status === "caution" ? "⚠️" : "🚫"}</span>
            <div>
              <div class="ing-name">${escapeHtml(r.name)}</div>
              ${r.tip ? `<div class="ing-info">${escapeHtml(r.tip)}</div>` : ""}
              ${r.fodmap && r.fodmap !== "—" ? `<div class="ing-info">FODMAP type: ${escapeHtml(r.fodmap)}</div>` : ""}
            </div>
          </div>
        `).join("")}
      </div>
      ${fromOCR ? `
        <details class="detected-text-box">
          <summary>Show detected text</summary>
          <pre>${escapeHtml(rawText)}</pre>
        </details>
      ` : ""}
    `;
    scanResults.classList.add("active");
  }

  // ── Tab: Guide ────────────────────────

  function renderFodmapGuide() {
    const container = document.getElementById("fodmap-types-list");
    container.innerHTML = Object.values(FODMAP_TYPES).map(
      (t) => `
      <div class="fodmap-type-card">
        <div class="type-icon">${t.icon}</div>
        <div>
          <div class="type-name">${t.full}</div>
          <div class="type-desc">${t.description}</div>
        </div>
      </div>`
    ).join("");
  }

  // ── Food Matching (precise) ────────────

  function findBestFoodMatch(ingredient) {
    const ing = ingredient.trim().toLowerCase();
    if (!ing || ing.length < 2) return null;

    // Skip very generic words that cause false matches
    const skipWords = new Set(["water", "salt", "oil", "sugar", "color", "colour", "acid", "starch", "flavor", "flavour", "iron", "zinc", "niacin"]);
    if (skipWords.has(ing)) return null;

    let bestMatch = null;
    let bestScore = 0;

    for (const food of FODMAP_DB) {
      const fn = food.name.toLowerCase();
      // Get the base name (before any parenthetical)
      const baseName = fn.split("(")[0].trim();

      // Exact match on base name
      if (ing === baseName) return food;

      // Exact match on full name
      if (ing === fn) return food;

      // Ingredient contains the full base name as a word boundary match
      // e.g. "garlic powder" contains "garlic" but "water" shouldn't match "watermelon"
      const wordPattern = new RegExp("\\b" + escapeRegex(baseName) + "\\b");
      if (baseName.length >= 4 && wordPattern.test(ing)) {
        const score = baseName.length;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = food;
        }
      }

      // Base name contains the full ingredient as a word
      const ingPattern = new RegExp("\\b" + escapeRegex(ing) + "\\b");
      if (ing.length >= 4 && ingPattern.test(baseName)) {
        const score = ing.length;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = food;
        }
      }
    }

    return bestMatch;
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // ── Utility ───────────────────────────

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // ── Boot ──────────────────────────────
  init();
})();

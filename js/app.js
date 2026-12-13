/* AssetWeave App Controller — Bilingual EN/ZH, Hero Cinema, 10 Isaac Sim Interactive Assets & Lightbox */

(() => {
  "use strict";

  // ── 0. Bilingual State (EN / 中文) ──────────────────────────────────
  const DICT = window.ASSETWEAVE_I18N || {};
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  let currentLang =
    urlLang === "zh" || urlLang === "en"
      ? urlLang
      : (localStorage.getItem("aw_lang") === "zh" ? "zh" : "en");

  function lookup(obj, pathStr) {
    return pathStr.split(".").reduce((acc, k) => (acc != null ? acc[k] : undefined), obj);
  }

  // ── 1. Clean Navigation (no scroll progress bar) ────────────────────

  // ── 2. Five-Scene Unified Hero Cinema ───────────────────────────────
  const scenes = window.ASSETWEAVE_HERO_SCENES || [];
  const heroVideo = document.getElementById("heroVideo");
  const heroTabs = document.getElementById("heroSceneTabs");
  const heroIdxEl = document.getElementById("heroSceneIndex");
  const heroPlatEl = document.getElementById("heroScenePlatform");
  const heroTitleEl = document.getElementById("heroSceneTitle");
  const heroDescEl = document.getElementById("heroSceneDesc");
  const heroPrevBtn = document.getElementById("heroPrevBtn");
  const heroNextBtn = document.getElementById("heroNextBtn");
  const heroPlayBtn = document.getElementById("heroPlayBtn");

  let activeSceneIdx = 0;

  function updatePlayIcon(isPlaying) {
    if (!heroPlayBtn) return;
    heroPlayBtn.innerHTML = isPlaying
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
  }

  function renderHeroTabs() {
    if (!heroTabs || !scenes.length) return;
    heroTabs.innerHTML = scenes
      .map((sc, i) => {
        const loc = sc[currentLang] || sc.en;
        return `
        <button class="scene-tab ${i === activeSceneIdx ? "active" : ""}" type="button" role="tab" aria-selected="${i === activeSceneIdx}" data-idx="${i}">
          <span class="scene-tab-num">${sc.index}</span>
          <span class="scene-tab-title">${loc.shortTitle}</span>
          <span class="scene-tab-sub">${loc.shortSub}</span>
        </button>`;
      })
      .join("");
  }

  function selectHeroScene(idx, keepVideo = false) {
    if (!scenes.length || !heroVideo) return;
    activeSceneIdx = (idx + scenes.length) % scenes.length;
    const sc = scenes[activeSceneIdx];
    const loc = sc[currentLang] || sc.en;

    heroIdxEl.textContent = sc.index;
    heroPlatEl.textContent = loc.platform;
    heroTitleEl.textContent = loc.title;
    heroDescEl.textContent = loc.description;

    if (!keepVideo) {
      heroVideo.poster = sc.poster;
      if (heroVideo.getAttribute("src") !== sc.video) {
        heroVideo.src = sc.video;
        heroVideo.load();
      }
      const p = heroVideo.play();
      if (p && typeof p.then === "function") {
        p.then(() => updatePlayIcon(true)).catch(() => updatePlayIcon(false));
      }
    }

    heroTabs.querySelectorAll(".scene-tab").forEach((btn, i) => {
      const on = i === activeSceneIdx;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  if (heroTabs && scenes.length) {
    renderHeroTabs();
    heroTabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".scene-tab");
      if (btn) selectHeroScene(Number(btn.dataset.idx));
    });
    heroPrevBtn?.addEventListener("click", () => selectHeroScene(activeSceneIdx - 1));
    heroNextBtn?.addEventListener("click", () => selectHeroScene(activeSceneIdx + 1));
    heroPlayBtn?.addEventListener("click", () => {
      if (heroVideo.paused) {
        heroVideo.play();
        updatePlayIcon(true);
      } else {
        heroVideo.pause();
        updatePlayIcon(false);
      }
    });
    selectHeroScene(0);
  }

  // ── 3. Unified 5 Assets + 5 Isaac Sim Environments Showcase ─────────
  const exhibits = window.createAssetWeaveUnifiedExhibits ? window.createAssetWeaveUnifiedExhibits() : [];
  const assetTabs = document.getElementById("assetTabs");
  const envTabs = document.getElementById("envTabs");
  const wbWrap = document.getElementById("wbCanvasWrap");
  const wbCanvas = document.getElementById("wbCanvas");
  const wbCtx = wbCanvas ? wbCanvas.getContext("2d") : null;
  const wbCodePill = document.getElementById("wbCodePill");
  const wbPhasePill = document.getElementById("wbPhasePill");
  const wbDragHint = document.getElementById("wbDragHint");
  const wbDragHintText = document.getElementById("wbDragHintText");
  const wbToggles = document.getElementById("wbToggles");
  const wbResetBtn = document.getElementById("wbResetBtn");
  const wbFamilyLabel = document.getElementById("wbFamilyLabel");
  const wbAssetName = document.getElementById("wbAssetName");
  const wbMetrics = document.getElementById("wbMetrics");
  const wbTactileBox = document.getElementById("wbTactileBox");
  const wbTactileTitle = document.getElementById("wbTactileTitle");
  const wbTactileBadge = document.getElementById("wbTactileBadge");
  const wbTactileCanvas = document.getElementById("wbTactileCanvas");
  const wbTacCtx = wbTactileCanvas ? wbTactileCanvas.getContext("2d") : null;
  const wbStageCol = document.getElementById("wbStageCol");
  const wbPanelCol = document.getElementById("wbPanelCol");
  const wbLiveBox = document.getElementById("wbLiveBox");
  const wbCurveTitle = document.getElementById("wbCurveTitle");
  const wbCurveLine = document.getElementById("wbCurveLine");
  const wbCurveHead = document.getElementById("wbCurveHead");
  const wbSpecs = document.getElementById("wbSpecs");

  let activeExIdx = 0;
  let interacted = false;

  function canvasCoords(e) {
    const rect = wbCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * wbCanvas.width,
      y: ((e.clientY - rect.top) / rect.height) * wbCanvas.height,
    };
  }

  function renderExhibitTabs() {
    if (!exhibits.length) return;
    const renderBtn = (ex, i) => {
      const meta = ex.getMeta(currentLang);
      return `
      <button type="button" class="family-tab ${i === activeExIdx ? "active" : ""}" role="tab" aria-selected="${i === activeExIdx}" data-ex="${i}">
        <span class="family-code">${ex.code}</span>
        <span>${meta.tab}</span>
      </button>`;
    };
    if (assetTabs) {
      assetTabs.innerHTML = exhibits
        .map((ex, i) => (ex.group === "asset" ? renderBtn(ex, i) : ""))
        .join("");
    }
    if (envTabs) {
      envTabs.innerHTML = exhibits
        .map((ex, i) => (ex.group === "env" ? renderBtn(ex, i) : ""))
        .join("");
    }
  }

  function renderToggles(ex) {
    const zh = currentLang === "zh";
    wbToggles.innerHTML = (ex.toggles || [])
      .map(
        (tg) =>
          `<button type="button" class="wb-toggle-btn ${tg.active ? "active" : ""}" data-tg="${tg.id}">${zh ? tg.zh : tg.en}</button>`
      )
      .join("");
  }

  function selectExhibit(idx) {
    activeExIdx = idx;
    const ex = exhibits[idx];
    const meta = ex.getMeta(currentLang);
    wbCodePill.textContent = ex.code;
    wbDragHintText.textContent = meta.hint;
    wbFamilyLabel.textContent = `${ex.code} · ${meta.family}`;
    wbAssetName.textContent = meta.name;

    renderToggles(ex);

    const tel = ex.getTelemetry(currentLang);
    wbMetrics.innerHTML = tel.metrics
      .map(
        (m, i) => `
      <div class="wb-metric-card">
        <div class="wb-metric-top">
          <span class="wb-metric-lbl" id="wbm-lbl-${i}">${m.label}</span>
          <span class="wb-metric-val" id="wbm-val-${i}">${m.val}</span>
        </div>
        <div class="wb-bar-track">
          <div class="wb-bar-fill" id="wbm-bar-${i}" style="width:${m.pct}%;background:${m.color}"></div>
        </div>
      </div>`
      )
      .join("");

    wbSpecs.innerHTML = meta.specs
      .map((s) => `<div class="wb-spec"><span class="wb-spec-k">${s.k}</span><span class="wb-spec-v">${s.v}</span></div>`)
      .join("");

    if (wbTactileBox) {
      wbTactileBox.hidden = !ex.hasTactile;
      if (ex.hasTactile) {
        const zh = currentLang === "zh";
        if (wbTactileTitle) {
          wbTactileTitle.textContent = meta.tactileTitle || (zh ? "OP3 双指触觉阵列 (2 × 80 通道)" : "OP3 Bilateral Tactile (2 × 80 ch)");
        }
        if (wbTactileBadge) {
          wbTactileBadge.textContent = meta.tactileBadge || "OP3";
        }
      }
    }

    // Auto-balance left & right columns: tactile exhibits place the 3-card spec strip under the viewport
    // so both columns match (~560 px vs ~555 px) with zero empty space on either side!
    if (wbSpecs && wbLiveBox && wbStageCol && wbPanelCol) {
      if (ex.hasTactile) {
        wbStageCol.appendChild(wbSpecs);
        wbPanelCol.appendChild(wbLiveBox);
      } else {
        wbPanelCol.appendChild(wbLiveBox);
        wbPanelCol.appendChild(wbSpecs);
      }
    }

    document.querySelectorAll(".selector-rows .family-tab").forEach((btn) => {
      const on = Number(btn.dataset.ex) === idx;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function updateTelemetryUI(ex) {
    const tel = ex.getTelemetry(currentLang);
    wbPhasePill.textContent = tel.phase;
    tel.metrics.forEach((m, i) => {
      const lblEl = document.getElementById(`wbm-lbl-${i}`);
      const valEl = document.getElementById(`wbm-val-${i}`);
      const barEl = document.getElementById(`wbm-bar-${i}`);
      if (lblEl) lblEl.textContent = m.label;
      if (valEl) valEl.textContent = m.val;
      if (barEl) {
        barEl.style.width = `${Math.max(0, Math.min(100, m.pct))}%`;
        barEl.style.background = m.color;
      }
    });

    if (ex.hasTactile && wbTacCtx && window.renderOP3MiniTactile) {
      window.renderOP3MiniTactile(wbTacCtx, wbTactileCanvas.width, wbTactileCanvas.height, tel.tactile, currentLang);
    }

    wbCurveTitle.textContent = tel.curveTitle;
    const vals = tel.curveValues || [];
    if (vals.length && wbCurveLine && wbCurveHead) {
      const pl = 8, pr = 412, pt = 14, pb = 110;
      const lo = tel.curveMin, hi = tel.curveMax;
      const span = Math.max(hi - lo, 1e-4);
      const pts = [];
      let lastX = pr, lastY = (pt + pb) * 0.5;
      for (let i = 0; i < vals.length; i++) {
        const x = pl + (i / (vals.length - 1)) * (pr - pl);
        const norm = Math.max(0, Math.min(1, (vals[i] - lo) / span));
        const y = pb - norm * (pb - pt);
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        lastX = x; lastY = y;
      }
      wbCurveLine.setAttribute("points", pts.join(" "));
      wbCurveHead.setAttribute("cx", lastX.toFixed(1));
      wbCurveHead.setAttribute("cy", lastY.toFixed(1));
    }
  }

  if ((assetTabs || envTabs) && exhibits.length && wbCtx) {
    renderExhibitTabs();
    const onTabClick = (e) => {
      const btn = e.target.closest(".family-tab");
      if (btn) selectExhibit(Number(btn.dataset.ex));
    };
    assetTabs?.addEventListener("click", onTabClick);
    envTabs?.addEventListener("click", onTabClick);

    wbToggles.addEventListener("click", (e) => {
      const btn = e.target.closest(".wb-toggle-btn");
      if (!btn) return;
      const ex = exhibits[activeExIdx];
      const tg = ex.toggles.find((t) => t.id === btn.dataset.tg);
      if (tg) {
        tg.active = !tg.active;
        if (typeof ex.onToggle === "function") ex.onToggle(tg.id);
        renderToggles(ex);
      }
    });

    wbResetBtn.addEventListener("click", () => {
      exhibits[activeExIdx].reset();
    });

    wbWrap.addEventListener("pointerdown", (e) => {
      const ex = exhibits[activeExIdx];
      const pt = canvasCoords(e);
      if (ex.onDown(pt.x, pt.y, wbCanvas.width, wbCanvas.height)) {
        wbWrap.classList.add("dragging");
        wbWrap.setPointerCapture(e.pointerId);
        renderToggles(ex);
        if (!interacted) {
          interacted = true;
          wbDragHint.style.opacity = "0.28";
        }
      }
    });

    wbWrap.addEventListener("pointermove", (e) => {
      const ex = exhibits[activeExIdx];
      const pt = canvasCoords(e);
      ex.onMove(pt.x, pt.y, wbCanvas.width, wbCanvas.height);
    });

    const release = () => {
      wbWrap.classList.remove("dragging");
      exhibits[activeExIdx].onUp();
    };
    wbWrap.addEventListener("pointerup", release);
    wbWrap.addEventListener("pointercancel", release);

    selectExhibit(0);

    // 60 fps live physics loop
    let lastTs = performance.now();
    let frameTick = 0;
    function tick(now) {
      const dt = Math.min(0.025, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;
      const ex = exhibits[activeExIdx];
      ex.step(dt);
      ex.render(wbCtx, wbCanvas.width, wbCanvas.height);
      if (frameTick % 2 === 0) updateTelemetryUI(ex);
      frameTick++;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ── 4. Apply Language Across Entire Page ────────────────────────────
  function applyLanguage(lang) {
    currentLang = lang === "zh" ? "zh" : "en";
    localStorage.setItem("aw_lang", currentLang);
    document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";

    const pack = DICT[currentLang] || DICT.en;
    if (pack) {
      document.title = pack.pageTitle;
      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const val = lookup(pack, el.getAttribute("data-i18n"));
        if (typeof val === "string") el.textContent = val;
      });
      const fig1 = document.getElementById("fig1Card");
      if (fig1 && pack.overview?.fig1ZoomCaption) {
        fig1.setAttribute("data-caption", pack.overview.fig1ZoomCaption);
      }
    }

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const active = btn.dataset.lang === currentLang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    // Update Hero & 10-Exhibit Interactive UI without restarting playback
    renderHeroTabs();
    selectHeroScene(activeSceneIdx, true);
    if (exhibits.length) {
      renderExhibitTabs();
      selectExhibit(activeExIdx);
      updateTelemetryUI(exhibits[activeExIdx]);
    }
    if (typeof window.updateWeaveLabLang === "function") {
      window.updateWeaveLabLang(currentLang);
    }
  }

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
  });
  applyLanguage(currentLang);

  // ── 5. Expandable Lightbox (Images & Video Clips) ───────────────────
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImg");
  const lbVideo = document.getElementById("lightboxVideo");
  const lbCap = document.getElementById("lightboxCaption");
  const lbClose = document.getElementById("lightboxClose");

  function closeLightbox() {
    lightbox?.classList.remove("open");
    lightbox?.setAttribute("aria-hidden", "true");
    if (lbVideo) {
      lbVideo.pause();
      lbVideo.removeAttribute("src");
      lbVideo.load();
      lbVideo.hidden = true;
    }
  }

  document.querySelectorAll("[data-zoom]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!lightbox || !lbImg) return;
      if (lbVideo) { lbVideo.pause(); lbVideo.hidden = true; }
      lbImg.hidden = false;
      lbImg.src = el.getAttribute("data-zoom");
      lbImg.alt = el.getAttribute("data-caption") || "";
      lbCap.textContent = el.getAttribute("data-caption") || "";
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
    });
  });

  document.querySelectorAll("[data-video-zoom]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!lightbox || !lbVideo) return;
      if (lbImg) lbImg.hidden = true;
      lbVideo.hidden = false;
      lbVideo.src = el.getAttribute("data-video-zoom");
      lbVideo.currentTime = 0;
      lbVideo.play().catch(() => {});
      lbCap.textContent = el.getAttribute("data-caption") || "";
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
    });
  });

  lbClose?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });
})();

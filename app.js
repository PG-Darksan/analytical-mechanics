/* ==========================================================================
   解析力学アトラス — UIコントローラー・KaTeX連携・クイズ・検索・来客数カウンター
   ========================================================================== */
(() => {
  const DATA = window.AM_DATA;
  const SIMS = window.AM_SIMS;

  /* ------------------------------------------------------------------------
     KaTeX Auto-Render Helper
     ------------------------------------------------------------------------ */
  function renderMath(target) {
    if (!target || typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(target, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false,
        strict: false
      });
    } catch (_) {}
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ------------------------------------------------------------------------
     Theme Toggle (Light / Dark)
     ------------------------------------------------------------------------ */
  function initTheme() {
    const btn = document.getElementById("theme-toggle-btn");
    const sunIcon = document.getElementById("theme-icon-sun");
    const moonIcon = document.getElementById("theme-icon-moon");
    const STORAGE_KEY = "am_atlas_theme_v1";

    function apply(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      if (sunIcon && moonIcon) {
        sunIcon.style.display = theme === "dark" ? "block" : "none";
        moonIcon.style.display = theme === "dark" ? "none" : "block";
      }
      window.dispatchEvent(new CustomEvent("am-theme-change", { detail: { theme } }));
    }

    let saved = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch (_) {}
    apply(saved === "dark" ? "dark" : "light");

    if (btn) {
      btn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        apply(next);
        try {
          window.localStorage.setItem(STORAGE_KEY, next);
        } catch (_) {}
      });
    }
  }

  /* ------------------------------------------------------------------------
     Navigation, Reading Progress, Mobile Drawer, Back-to-Top
     ------------------------------------------------------------------------ */
  function initNavigation() {
    const progressEl = document.getElementById("reading-progress");
    const backTopBtn = document.getElementById("back-to-top-btn");
    const mobileBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-nav-drawer");
    const navLinks = document.querySelectorAll(".main-nav .nav-link");
    const sections = Array.from(document.querySelectorAll("main section[id]"));

    function onScroll() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      if (progressEl) progressEl.style.width = `${pct}%`;
      if (backTopBtn) backTopBtn.classList.toggle("visible", scrollTop > 420);

      let currentId = "";
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= 130) currentId = sec.id;
      }
      navLinks.forEach((a) => {
        a.classList.toggle("active", a.getAttribute("href") === `#${currentId}`);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (backTopBtn) {
      backTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    if (mobileBtn && drawer) {
      mobileBtn.addEventListener("click", () => {
        const open = drawer.classList.toggle("open");
        mobileBtn.setAttribute("aria-expanded", String(open));
      });
      drawer.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          drawer.classList.remove("open");
          mobileBtn.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     Chapter 1: Degrees of Freedom Explorer
     ------------------------------------------------------------------------ */
  function initDofExplorer() {
    const tabWrap = document.getElementById("dof-tabs");
    const stage = document.getElementById("dof-stage");
    if (!tabWrap || !stage || !DATA) return;

    function renderModel(id) {
      const m = DATA.DOF_MODELS.find((x) => x.id === id) || DATA.DOF_MODELS[0];
      tabWrap.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.dofId === m.id);
      });

      stage.innerHTML = `
        <div class="dof-layout">
          <div class="dof-svg-stage">${m.svg}</div>
          <div>
            <span class="card-tag">自由度 = ${m.dof}</span>
            <h3 style="font-size:1.25rem;margin-bottom:4px;">${escapeHtml(m.name)}</h3>
            <p style="font-size:0.88rem;color:var(--text-muted);margin-bottom:12px;">${escapeHtml(m.subtitle)}</p>

            <div class="dof-stats">
              <div class="dof-stat-box">
                <div class="dof-stat-num">${m.cartesianVars}</div>
                <div class="dof-stat-lbl">直交座標の変数</div>
              </div>
              <div class="dof-stat-box">
                <div class="dof-stat-num">− ${m.constraints}</div>
                <div class="dof-stat-lbl">束縛条件の数</div>
              </div>
              <div class="dof-stat-box">
                <div class="dof-stat-num" style="color:var(--accent-vermilion);">${m.dof}</div>
                <div class="dof-stat-lbl">真の自由度</div>
              </div>
            </div>

            <p style="font-size:0.9rem;margin-bottom:6px;"><strong>束縛条件：</strong>${m.constraintEq}</p>
            <p style="font-size:0.9rem;margin-bottom:6px;"><strong>一般化座標：</strong>${m.genCoords}（${m.transform}）</p>
            <div class="formula-box" style="margin:12px 0;">
              <div class="formula-caption">Lagrangian L = T − V</div>
              <div class="formula-math">${m.lagrangian}</div>
            </div>
            <p style="font-size:0.88rem;">${m.advantage}</p>
          </div>
        </div>
      `;
      renderMath(stage);
    }

    tabWrap.innerHTML = DATA.DOF_MODELS.map(
      (m, i) =>
        `<button type="button" class="tab-btn${i === 0 ? " active" : ""}" data-dof-id="${m.id}">${escapeHtml(m.name)}（自由度 ${m.dof}）</button>`
    ).join("");

    tabWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dof-id]");
      if (btn) renderModel(btn.dataset.dofId);
    });

    renderModel(DATA.DOF_MODELS[0].id);
  }

  /* ------------------------------------------------------------------------
     Chapter 3: Lagrangian Worked Examples
     ------------------------------------------------------------------------ */
  function initLagrangeExamples() {
    const tabWrap = document.getElementById("lagrange-ex-tabs");
    const stage = document.getElementById("lagrange-ex-stage");
    if (!tabWrap || !stage || !DATA) return;

    function renderEx(id) {
      const ex = DATA.LAGRANGE_EXAMPLES.find((x) => x.id === id) || DATA.LAGRANGE_EXAMPLES[0];
      tabWrap.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.lexId === ex.id);
      });

      const stepsHtml = ex.steps
        .map(
          (st, idx) => `
          <div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:12px;">
            <span class="step-num" style="flex-shrink:0;margin-right:0;">${idx + 1}</span>
            <p style="margin:0;font-size:0.93rem;">${st}</p>
          </div>`
        )
        .join("");

      stage.innerHTML = `
        <span class="card-tag vermilion">${escapeHtml(ex.badge)}</span>
        <h3 style="font-size:1.28rem;margin-bottom:10px;">${escapeHtml(ex.title)}</h3>
        <p style="font-size:0.94rem;">${ex.setup}</p>
        <div class="formula-box vermilion">
          <div class="formula-caption">この系のラグランジアン</div>
          <div class="formula-math">${ex.lagrangian}</div>
        </div>
        <div style="margin:18px 0 14px;">${stepsHtml}</div>
        <div class="sim-explain"><strong>解析力学の醍醐味：</strong>${ex.takeaway}</div>
      `;
      renderMath(stage);
    }

    tabWrap.innerHTML = DATA.LAGRANGE_EXAMPLES.map(
      (ex, i) =>
        `<button type="button" class="tab-btn${i === 0 ? " active" : ""}" data-lex-id="${ex.id}">${escapeHtml(ex.title)}</button>`
    ).join("");

    tabWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lex-id]");
      if (btn) renderEx(btn.dataset.lexId);
    });

    renderEx(DATA.LAGRANGE_EXAMPLES[0].id);
  }

  /* ------------------------------------------------------------------------
     Chapter 4: Noether's Theorem Interactive Board
     ------------------------------------------------------------------------ */
  function initNoetherBoard() {
    const listWrap = document.getElementById("noether-list");
    const detailWrap = document.getElementById("noether-detail");
    if (!listWrap || !detailWrap || !DATA) return;

    function renderNoether(id) {
      const item = DATA.NOETHER_ITEMS.find((x) => x.id === id) || DATA.NOETHER_ITEMS[0];
      listWrap.querySelectorAll(".noether-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.noetherId === item.id);
      });

      detailWrap.innerHTML = `
        <span class="card-tag teal">NOETHER CORRESPONDENCE</span>
        <h3 style="font-size:1.32rem;margin-bottom:4px;">${escapeHtml(item.symmetry)} ⟺ ${escapeHtml(item.conservation)}</h3>
        <p class="mono" style="font-size:0.76rem;color:var(--text-muted);margin-bottom:16px;">${escapeHtml(item.english)}</p>
        <p style="font-size:0.93rem;margin-bottom:6px;"><strong>連続変換：</strong>${item.transform}</p>
        <p style="font-size:0.93rem;margin-bottom:14px;"><strong>不変性の条件：</strong>${item.condition}</p>
        <div class="formula-box teal">
          <div class="formula-caption">対応する保存量（ネーター・チャージ）</div>
          <div class="formula-math">${item.charge}</div>
        </div>
        <h4 style="font-size:0.98rem;margin:16px 0 6px;">なぜ保存するのか（導出の骨子）</h4>
        <p style="font-size:0.91rem;">${item.proof}</p>
        <div class="sim-explain" style="margin-top:14px;"><strong>物理的な直感：</strong>${item.intuition}</div>
      `;
      renderMath(detailWrap);
    }

    listWrap.innerHTML = DATA.NOETHER_ITEMS.map(
      (it, i) => `
        <button type="button" class="noether-btn${i === 0 ? " active" : ""}" data-noether-id="${it.id}">
          <span class="noether-btn-sym">${escapeHtml(it.symmetry)}</span>
          <span class="noether-btn-arrow">→ ${escapeHtml(it.conservation)}</span>
        </button>`
    ).join("");

    listWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-noether-id]");
      if (btn) renderNoether(btn.dataset.noetherId);
    });

    renderNoether(DATA.NOETHER_ITEMS[0].id);
  }

  /* ------------------------------------------------------------------------
     Chapter 7: Common Pitfalls
     ------------------------------------------------------------------------ */
  function initPitfalls() {
    const grid = document.getElementById("pitfalls-grid");
    if (!grid || !DATA) return;
    grid.innerHTML = DATA.PITFALLS.map(
      (p) => `
        <article class="pitfall-card">
          <p class="pitfall-myth">${escapeHtml(p.myth)}</p>
          <h4 class="pitfall-truth">${escapeHtml(p.truth)}</h4>
          <p style="font-size:0.88rem;line-height:1.7;">${p.detail}</p>
        </article>`
    ).join("");
    renderMath(grid);
  }

  /* ------------------------------------------------------------------------
     Chapter 8: Quiz & Glossary
     ------------------------------------------------------------------------ */
  function initQuizAndGlossary() {
    const catTabs = document.getElementById("quiz-cat-tabs");
    const quizStage = document.getElementById("quiz-stage");
    if (catTabs && quizStage && DATA) {
      let currentCat = "all";
      let questions = [];
      let index = 0;
      let score = 0;
      let answered = false;

      function startCategory(cat) {
        currentCat = cat;
        questions =
          cat === "all"
            ? DATA.QUIZ_QUESTIONS.slice()
            : DATA.QUIZ_QUESTIONS.filter((q) => q.category === cat);
        index = 0;
        score = 0;
        answered = false;
        catTabs.querySelectorAll(".tab-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.qcat === cat);
        });
        renderQuestion();
      }

      function renderSummary() {
        const total = questions.length;
        const pct = Math.round((score / total) * 100);
        let rank = "解析力学の見習い";
        let comment = "変分法や各章のシミュレーターを動かしてから再挑戦してみましょう！";
        if (pct === 100) {
          rank = "解析力学グランドマスター";
          comment = "全問正解！ラグランジュからハミルトン、そして現代物理への道筋まで完璧な理解です。";
        } else if (pct >= 75) {
          rank = "位相空間の熟練航海士";
          comment = "素晴らしい理解度です！一般化座標・対称性・正準形式の勘所をしっかり掴んでいます。";
        } else if (pct >= 50) {
          rank = "変分原理の探求者";
          comment = "基礎はバッチリです。間違えた分野の章をもう一度振り返ると一気に定着します。";
        }

        quizStage.innerHTML = `
          <div class="quiz-summary">
            <span class="card-tag teal">RESULT · ${escapeHtml(rank)}</span>
            <div class="quiz-score-big">${score} / ${total} 問正解（${pct}%）</div>
            <p style="max-width:540px;margin:8px auto 22px;">${escapeHtml(comment)}</p>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" id="quiz-retry-btn">同じ分野でもう一度挑戦</button>
              <button type="button" class="btn btn-secondary" id="quiz-all-btn">全16問に挑戦する</button>
            </div>
          </div>
        `;
        const retry = document.getElementById("quiz-retry-btn");
        const allBtn = document.getElementById("quiz-all-btn");
        if (retry) retry.addEventListener("click", () => startCategory(currentCat));
        if (allBtn) allBtn.addEventListener("click", () => startCategory("all"));
      }

      function renderQuestion() {
        if (index >= questions.length) {
          renderSummary();
          return;
        }
        answered = false;
        const q = questions[index];
        const pct = Math.round((index / questions.length) * 100);
        const keys = ["A", "B", "C", "D"];

        quizStage.innerHTML = `
          <div class="quiz-meta">
            <span><span class="card-tag" style="margin:0 8px 0 0;">${escapeHtml(q.categoryLabel)}</span>問題 ${index + 1} / ${questions.length}</span>
            <span class="mono">現在のスコア: ${score} 点</span>
          </div>
          <div class="quiz-progress-bar"><div class="quiz-progress-fill" style="width:${pct}%"></div></div>
          <div class="quiz-question">${q.question}</div>
          <div class="quiz-options">
            ${q.options
              .map(
                (opt, i) => `
              <button type="button" class="quiz-opt-btn" data-opt="${i}">
                <span class="quiz-opt-key">${keys[i]}.</span>
                <span>${opt}</span>
              </button>`
              )
              .join("")}
          </div>
          <div id="quiz-feedback-slot"></div>
        `;
        renderMath(quizStage);

        quizStage.querySelectorAll(".quiz-opt-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (answered) return;
            answered = true;
            const chosen = parseInt(btn.dataset.opt, 10);
            const isCorrect = chosen === q.answer;
            if (isCorrect) score += 1;

            quizStage.querySelectorAll(".quiz-opt-btn").forEach((b) => {
              const idx = parseInt(b.dataset.opt, 10);
              b.disabled = true;
              if (idx === q.answer) b.classList.add("correct");
              else if (idx === chosen) b.classList.add("wrong");
            });

            const fbSlot = document.getElementById("quiz-feedback-slot");
            if (fbSlot) {
              fbSlot.innerHTML = `
                <div class="quiz-feedback ${isCorrect ? "is-correct" : "is-wrong"}">
                  <strong>${isCorrect ? "正解！" : "惜しい！"}</strong> ${q.explanation}
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="quiz-next-btn">
                  ${index + 1 < questions.length ? "次の問題へ →" : "結果を見る →"}
                </button>
              `;
              renderMath(fbSlot);
              const nextBtn = document.getElementById("quiz-next-btn");
              if (nextBtn) {
                nextBtn.addEventListener("click", () => {
                  index += 1;
                  renderQuestion();
                });
              }
            }
          });
        });
      }

      catTabs.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-qcat]");
        if (btn) startCategory(btn.dataset.qcat);
      });
      startCategory("all");
    }

    // Glossary
    const glossaryGrid = document.getElementById("glossary-grid");
    const glossaryInput = document.getElementById("glossary-filter-input");
    const glossaryCount = document.getElementById("glossary-count-label");
    if (glossaryGrid && DATA) {
      function renderGlossary(query) {
        const q = (query || "").trim().toLowerCase();
        const filtered = DATA.GLOSSARY_TERMS.filter(
          (item) =>
            !q ||
            item.term.toLowerCase().includes(q) ||
            item.en.toLowerCase().includes(q) ||
            item.cat.toLowerCase().includes(q) ||
            item.def.toLowerCase().includes(q)
        );
        if (glossaryCount) {
          glossaryCount.textContent = `${filtered.length}語を表示中（全${DATA.GLOSSARY_TERMS.length}語）`;
        }
        glossaryGrid.innerHTML = filtered.length
          ? filtered
              .map(
                (t) => `
              <article class="glossary-item">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <h4 class="glossary-term">${escapeHtml(t.term)}</h4>
                  <span class="card-tag" style="margin:0;font-size:0.65rem;padding:2px 6px;">${escapeHtml(t.cat)}</span>
                </div>
                <span class="glossary-en">${escapeHtml(t.en)}</span>
                <p class="glossary-def">${t.def}</p>
              </article>`
              )
              .join("")
          : `<p style="grid-column:1/-1;color:var(--text-muted);padding:16px 0;">該当する用語が見つかりませんでした。</p>`;
        renderMath(glossaryGrid);
      }

      if (glossaryInput) {
        glossaryInput.addEventListener("input", () => renderGlossary(glossaryInput.value));
      }
      renderGlossary("");
    }
  }

  /* ------------------------------------------------------------------------
     Global Search Modal ('/' shortcut)
     ------------------------------------------------------------------------ */
  function initGlobalSearch() {
    const openBtn = document.getElementById("open-search-btn");
    const closeBtn = document.getElementById("close-search-btn");
    const backdrop = document.getElementById("search-modal-backdrop");
    const input = document.getElementById("global-search-input");
    const results = document.getElementById("global-search-results");
    if (!backdrop || !input || !results || !DATA) return;

    const indexItems = [
      ...DATA.SEARCH_SECTIONS,
      ...DATA.GLOSSARY_TERMS.map((g) => ({
        cat: `用語 · ${g.cat}`,
        title: `${g.term}（${g.en}）`,
        desc: g.def.replace(/\$+/g, ""),
        href: "#glossary",
        term: g.term
      }))
    ];

    function openModal() {
      backdrop.hidden = false;
      input.value = "";
      renderResults("");
      window.setTimeout(() => input.focus(), 20);
    }

    function closeModal() {
      backdrop.hidden = true;
    }

    function renderResults(query) {
      const q = (query || "").trim().toLowerCase();
      const matched = indexItems
        .filter(
          (item) =>
            !q ||
            item.title.toLowerCase().includes(q) ||
            item.desc.toLowerCase().includes(q) ||
            item.cat.toLowerCase().includes(q)
        )
        .slice(0, 14);

      results.innerHTML = matched.length
        ? matched
            .map(
              (m) => `
            <a class="search-result-item" href="${m.href}" data-term="${escapeHtml(m.term || "")}">
              <span class="search-result-cat">${escapeHtml(m.cat)}</span>
              <span class="search-result-title">${escapeHtml(m.title)}</span>
              <span class="search-result-desc">${escapeHtml(m.desc.slice(0, 110))}${m.desc.length > 110 ? "…" : ""}</span>
            </a>`
            )
            .join("")
        : `<p style="padding:18px;color:var(--text-muted);font-size:0.9rem;">「${escapeHtml(query)}」に一致する項目は見つかりませんでした。</p>`;
    }

    if (openBtn) openBtn.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });
    input.addEventListener("input", () => renderResults(input.value));

    results.addEventListener("click", (e) => {
      const link = e.target.closest(".search-result-item");
      if (!link) return;
      const term = link.dataset.term;
      closeModal();
      if (term) {
        const gInput = document.getElementById("glossary-filter-input");
        if (gInput) {
          gInput.value = term;
          gInput.dispatchEvent(new Event("input"));
        }
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !backdrop.hidden) {
        closeModal();
        return;
      }
      if (
        e.key === "/" &&
        backdrop.hidden &&
        !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "")
      ) {
        e.preventDefault();
        openModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Visitor Counter (Abacus Global API + Local Personal Visit History)
     ------------------------------------------------------------------------ */
  function initVisitorCounter() {
    const VISITOR_API_BASE = "https://abacus.jasoncameron.dev";
    const VISITOR_NAMESPACE = "pg-darksan.github.io";
    const VISITOR_KEY = "analytical-mechanics-visits";
    const PERSONAL_KEY = "am_atlas_personal_visits_v1";
    const DAY_KEY = "am_atlas_counted_day_v1";
    const CACHE_KEY = "am_atlas_cached_global_v1";

    const headerCountEl = document.getElementById("header-visitor-count");
    const footerCountEl = document.getElementById("footer-visitor-count");
    const personalCountEl = document.getElementById("personal-visit-count");
    const statusDot = document.getElementById("vc-status-dot");
    const statusNote = document.getElementById("vc-status-note");

    // 1) Increment personal browser visit counter
    let personalVisits = 1;
    try {
      const prev = parseInt(window.localStorage.getItem(PERSONAL_KEY) || "0", 10);
      personalVisits = Number.isFinite(prev) && prev >= 0 ? prev + 1 : 1;
      window.localStorage.setItem(PERSONAL_KEY, String(personalVisits));
    } catch (_) {
      personalVisits = 1;
    }
    if (personalCountEl) {
      personalCountEl.textContent = personalVisits.toLocaleString("ja-JP");
    }

    function renderGlobalCount(num, isLive, noteText) {
      const formatted = Number(num).toLocaleString("ja-JP");
      if (headerCountEl) headerCountEl.textContent = formatted;
      if (footerCountEl) footerCountEl.textContent = formatted;
      if (statusDot) statusDot.classList.toggle("is-fallback", !isLive);
      if (statusNote) statusNote.textContent = noteText;
    }

    // 2) Global counter via Abacus API (once per browser per calendar day on live site)
    const now = new Date();
    const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    let lastDay = null;
    let cachedCount = null;
    try {
      lastDay = window.localStorage.getItem(DAY_KEY);
      const rawCache = parseInt(window.localStorage.getItem(CACHE_KEY) || "", 10);
      if (Number.isFinite(rawCache) && rawCache > 0) cachedCount = rawCache;
    } catch (_) {
      lastDay = null;
    }

    const isLocalHost =
      !/^https?:$/.test(window.location.protocol) ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const alreadyCountedToday = lastDay === today;

    function applyFallback() {
      const fallbackVal = cachedCount ? Math.max(cachedCount, personalVisits) : personalVisits;
      renderGlobalCount(
        fallbackVal,
        false,
        isLocalHost ? "ローカル環境（公開後に全体集計）" : "オフライン記録（ローカル表示）"
      );
    }

    if (typeof window.fetch !== "function" || !/^https?:$/.test(window.location.protocol)) {
      applyFallback();
      return;
    }

    function callAbacus(mode) {
      const url = `${VISITOR_API_BASE}/${mode}/${VISITOR_NAMESPACE}/${VISITOR_KEY}`;
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = controller ? window.setTimeout(() => controller.abort(), 7000) : 0;

      return window
        .fetch(url, {
          cache: "no-store",
          credentials: "omit",
          signal: controller ? controller.signal : undefined
        })
        .then((res) => {
          if (res.status === 404 && mode === "get" && !isLocalHost) {
            return callAbacus("hit");
          }
          if (!res.ok) return null;
          return res.json();
        })
        .then((data) => {
          if (!data) {
            applyFallback();
            return;
          }
          const raw = data.value !== undefined ? data.value : data.count;
          const n = Number(raw);
          if (!Number.isFinite(n) || n < 0) {
            applyFallback();
            return;
          }
          const displayNum = Math.max(1, Math.floor(n));
          renderGlobalCount(
            displayNum,
            true,
            isLocalHost ? "全体集計（ローカル閲覧は非加算）" : "全訪問者リアルタイム集計"
          );
          try {
            window.localStorage.setItem(CACHE_KEY, String(displayNum));
            if (mode === "hit" && !alreadyCountedToday) {
              window.localStorage.setItem(DAY_KEY, today);
            }
          } catch (_) {}
        })
        .catch(() => {
          applyFallback();
        })
        .finally(() => {
          if (timer) window.clearTimeout(timer);
        });
    }

    const initialMode = isLocalHost || alreadyCountedToday ? "get" : "hit";
    callAbacus(initialMode);
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNavigation();
    initDofExplorer();
    initLagrangeExamples();
    initNoetherBoard();
    initPitfalls();
    initQuizAndGlossary();
    initGlobalSearch();
    initVisitorCounter();

    if (SIMS) {
      SIMS.initHeroSim();
      SIMS.initActionSim();
      SIMS.initPhaseSpaceSim();
      SIMS.initMechanicsLabs();
    }

    renderMath(document.body);
  });

  window.addEventListener("load", () => {
    renderMath(document.body);
  });
})();

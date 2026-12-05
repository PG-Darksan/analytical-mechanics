/* ==========================================================================
   解析力学アトラス — インタラクティブ物理シミュレーション集
   - 高精度 RK4 / シンプレクティック (Velocity Verlet) 積分
   - HiDPI Canvas 対応・ライト/ダークテーマ自動連動
   ========================================================================== */
window.AM_SIMS = (() => {
  /* ------------------------------------------------------------------------
     Utility: Theme Colors & HiDPI Canvas Sizing
     ------------------------------------------------------------------------ */
  function getPalette() {
    const cs = getComputedStyle(document.documentElement);
    const get = (v, fb) => cs.getPropertyValue(v).trim() || fb;
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      dark,
      bg: get("--bg-surface", dark ? "#18212c" : "#ffffff"),
      canvasBg: get("--bg-canvas", dark ? "#121a23" : "#fcfbf8"),
      text: get("--text-primary", dark ? "#edf2f7" : "#19222d"),
      muted: get("--text-muted", dark ? "#8898ab" : "#667382"),
      grid: dark ? "rgba(226,236,248,0.09)" : "rgba(25,34,45,0.08)",
      axis: dark ? "rgba(226,236,248,0.28)" : "rgba(25,34,45,0.28)",
      primary: get("--accent-primary", dark ? "#67aaf2" : "#1a4b84"),
      vermilion: get("--accent-vermilion", dark ? "#f07b51" : "#cc4821"),
      teal: get("--accent-teal", dark ? "#49c4b2" : "#1d7a6e"),
      amber: get("--accent-amber", dark ? "#e6a847" : "#b2690e")
    };
  }

  function prepCanvas(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  /* ------------------------------------------------------------------------
     Double Pendulum Exact Lagrangian Equations + RK4
     State: [th1, th2, w1, w2]
     ------------------------------------------------------------------------ */
  function dpDerivs(s, p) {
    const [t1, t2, w1, w2] = s;
    const { m1, m2, l1, l2, g } = p;
    const delta = t1 - t2;
    const sinD = Math.sin(delta);
    const cosD = Math.cos(delta);
    const den1 = (2 * m1 + m2 - m2 * Math.cos(2 * delta));

    const a1 =
      (-g * (2 * m1 + m2) * Math.sin(t1) -
        m2 * g * Math.sin(t1 - 2 * t2) -
        2 * sinD * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * cosD)) /
      (l1 * den1);

    const a2 =
      (2 *
        sinD *
        (w1 * w1 * l1 * (m1 + m2) +
          g * (m1 + m2) * Math.cos(t1) +
          w2 * w2 * l2 * m2 * cosD)) /
      (l2 * den1);

    return [w1, w2, a1, a2];
  }

  function rk4Step(s, dt, derivFn, params) {
    const k1 = derivFn(s, params);
    const s2 = s.map((v, i) => v + 0.5 * dt * k1[i]);
    const k2 = derivFn(s2, params);
    const s3 = s.map((v, i) => v + 0.5 * dt * k2[i]);
    const k3 = derivFn(s3, params);
    const s4 = s.map((v, i) => v + dt * k3[i]);
    const k4 = derivFn(s4, params);
    return s.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }

  function dpEnergies(s, p) {
    const [t1, t2, w1, w2] = s;
    const { m1, m2, l1, l2, g } = p;
    const T =
      0.5 * (m1 + m2) * l1 * l1 * w1 * w1 +
      0.5 * m2 * l2 * l2 * w2 * w2 +
      m2 * l1 * l2 * w1 * w2 * Math.cos(t1 - t2);
    const V = -(m1 + m2) * g * l1 * Math.cos(t1) - m2 * g * l2 * Math.cos(t2);
    return { T, V, E: T + V, L: T - V };
  }

  /* ========================================================================
     1. HERO OBSERVATORY (3-mode live physics canvas)
     ======================================================================== */
  function initHeroSim() {
    const canvas = document.getElementById("hero-canvas");
    const readout = document.getElementById("hero-readout");
    const modeBtns = document.querySelectorAll("[data-hero-mode]");
    const toggleBtn = document.getElementById("hero-pause-btn");
    const resetBtn = document.getElementById("hero-reset-btn");
    if (!canvas) return;

    let mode = "double";
    let paused = false;
    let visible = true;
    let time = 0;

    const dpParams = { m1: 1.0, m2: 1.0, l1: 1.0, l2: 1.0, g: 9.81 };
    let dpState = [2.15, 2.55, 0, 0];
    let dpTrail = [];

    // Phase mode particles (pendulum)
    let phaseParticles = [];
    function resetPhaseParticles() {
      phaseParticles = [
        { q: 1.3, p: 0, colorKey: "primary", trail: [] },
        { q: 2.35, p: 0, colorKey: "teal", trail: [] },
        { q: -Math.PI, p: 2.15, colorKey: "vermilion", trail: [] },
        { q: Math.PI, p: -2.25, colorKey: "amber", trail: [] }
      ];
    }

    function resetCurrent() {
      time = 0;
      dpState = [2.15, 2.55, 0, 0];
      dpTrail = [];
      resetPhaseParticles();
    }
    resetCurrent();

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.heroMode;
        modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        resetCurrent();
      });
    });

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        paused = !paused;
        toggleBtn.textContent = paused ? "再開" : "一時停止";
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", resetCurrent);
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          visible = entries[0].isIntersecting;
        },
        { threshold: 0.05 }
      );
      io.observe(canvas);
    }

    function drawHeroDouble(ctx, w, h, pal) {
      if (!paused) {
        const sub = 6;
        const dt = 0.016 / sub;
        for (let i = 0; i < sub; i++) {
          dpState = rk4Step(dpState, dt, dpDerivs, dpParams);
        }
      }
      const ox = w * 0.5;
      const oy = h * 0.36;
      const scale = Math.min(w * 0.24, h * 0.27);
      const x1 = ox + scale * dpParams.l1 * Math.sin(dpState[0]);
      const y1 = oy + scale * dpParams.l1 * Math.cos(dpState[0]);
      const x2 = x1 + scale * dpParams.l2 * Math.sin(dpState[1]);
      const y2 = y1 + scale * dpParams.l2 * Math.cos(dpState[1]);

      if (!paused) {
        dpTrail.push([x2, y2]);
        if (dpTrail.length > 260) dpTrail.shift();
      }

      // Subtle reference circle
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ox, oy, scale * 2, 0, Math.PI * 2);
      ctx.stroke();

      // Trail
      if (dpTrail.length > 2) {
        for (let i = 1; i < dpTrail.length; i++) {
          const alpha = (i / dpTrail.length) * 0.72;
          ctx.strokeStyle = pal.vermilion;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(dpTrail[i - 1][0], dpTrail[i - 1][1]);
          ctx.lineTo(dpTrail[i][0], dpTrail[i][1]);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Rods
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Pivot & Bobs
      ctx.fillStyle = pal.muted;
      ctx.beginPath();
      ctx.arc(ox, oy, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      ctx.arc(x1, y1, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.vermilion;
      ctx.beginPath();
      ctx.arc(x2, y2, 9.5, 0, Math.PI * 2);
      ctx.fill();

      const en = dpEnergies(dpState, dpParams);
      if (readout) {
        readout.textContent = `L = T − V = ${en.L.toFixed(2)} J   |   E = T + V = ${en.E.toFixed(2)} J`;
      }
    }

    function drawHeroAction(ctx, w, h, pal) {
      if (!paused) time += 0.025;
      const padX = 48;
      const padY = 44;
      const plotW = w - padX * 2;
      const plotH = h - padY * 2;
      const T = 2.0;
      const g = 9.8;
      const yMax = 7.2;

      const toX = (t) => padX + (t / T) * plotW;
      const toY = (y) => h - padY - (y / yMax) * plotH;

      // Axes
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padX, h - padY);
      ctx.lineTo(w - padX + 12, h - padY);
      ctx.moveTo(padX, h - padY);
      ctx.lineTo(padX, padY - 12);
      ctx.stroke();

      ctx.fillStyle = pal.muted;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText("t", w - padX + 16, h - padY + 4);
      ctx.fillText("q(t)", padX - 8, padY - 18);

      // Animated trial paths
      const offsets = [-1.9, -1.1, 1.1, 1.9];
      offsets.forEach((a, idx) => {
        const amp = a * (0.65 + 0.35 * Math.sin(time + idx * 0.9));
        ctx.strokeStyle = pal.primary;
        ctx.globalAlpha = 0.28;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const t = (i / 80) * T;
          const y = 0.5 * g * t * (T - t) + amp * Math.sin((Math.PI * t) / T);
          const px = toX(t);
          const py = toY(y);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Sweeping test curve
      const liveA = 1.65 * Math.sin(time * 0.85);
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const t = (i / 90) * T;
        const y = 0.5 * g * t * (T - t) + liveA * Math.sin((Math.PI * t) / T);
        const px = toX(t);
        const py = toY(y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // True stationary trajectory
      ctx.strokeStyle = pal.vermilion;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const t = (i / 90) * T;
        const y = 0.5 * g * t * (T - t);
        const px = toX(t);
        const py = toY(y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Endpoints
      [0, T].forEach((t) => {
        ctx.fillStyle = pal.text;
        ctx.beginPath();
        ctx.arc(toX(t), toY(0), 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      const dS = (Math.PI * Math.PI * liveA * liveA) / (4 * T);
      const sMin = (-g * g * Math.pow(T, 3)) / 24;
      if (readout) {
        readout.textContent = `S_min = ${sMin.toFixed(2)}  |  仮想経路 ΔS = +${dS.toFixed(2)} ≥ 0`;
      }
    }

    function drawHeroPhase(ctx, w, h, pal) {
      const qMax = Math.PI * 1.45;
      const pMax = 2.85;
      const toX = (q) => w * 0.5 + (q / qMax) * (w * 0.44);
      const toY = (p) => h * 0.5 - (p / pMax) * (h * 0.42);

      // Axes
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(20, h * 0.5);
      ctx.lineTo(w - 20, h * 0.5);
      ctx.moveTo(w * 0.5, 16);
      ctx.lineTo(w * 0.5, h - 16);
      ctx.stroke();

      ctx.fillStyle = pal.muted;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText("q (角度)", w - 66, h * 0.5 - 6);
      ctx.fillText("p (運動量)", w * 0.5 + 8, 26);

      // Separatrix p = ±2 cos(q/2)
      ctx.strokeStyle = pal.vermilion;
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      [1, -1].forEach((sgn) => {
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const q = -qMax + (i / 140) * 2 * qMax;
          const p = sgn * 2 * Math.cos(q / 2);
          const x = toX(q);
          const y = toY(p);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Update & draw particles via Velocity Verlet
      const dt = 0.025;
      phaseParticles.forEach((pt) => {
        if (!paused) {
          for (let s = 0; s < 2; s++) {
            const a0 = -Math.sin(pt.q);
            pt.p += 0.5 * dt * a0;
            pt.q += dt * pt.p;
            const a1 = -Math.sin(pt.q);
            pt.p += 0.5 * dt * a1;
          }
          if (pt.q > qMax) {
            pt.q -= 2 * qMax;
            pt.trail = [];
          } else if (pt.q < -qMax) {
            pt.q += 2 * qMax;
            pt.trail = [];
          }
          pt.trail.push([pt.q, pt.p]);
          if (pt.trail.length > 140) pt.trail.shift();
        }
        const col = pal[pt.colorKey];
        if (pt.trail.length > 1) {
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 2;
          ctx.beginPath();
          pt.trail.forEach(([tq, tp], idx) => {
            const x = toX(tq);
            const y = toY(tp);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(toX(pt.q), toY(pt.p), 5, 0, Math.PI * 2);
        ctx.fill();
      });

      if (readout) {
        readout.textContent = "H(q, p) = p²/2 − cos q   |   破線: セパラトリクス (E = +1)";
      }
    }

    function frame() {
      if (visible) {
        const info = prepCanvas(canvas);
        if (info) {
          const { ctx, w, h } = info;
          const pal = getPalette();
          ctx.fillStyle = pal.canvasBg;
          ctx.fillRect(0, 0, w, h);
          if (mode === "double") drawHeroDouble(ctx, w, h, pal);
          else if (mode === "action") drawHeroAction(ctx, w, h, pal);
          else drawHeroPhase(ctx, w, h, pal);
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ========================================================================
     2. CHAPTER 2: PRINCIPLE OF LEAST ACTION SIMULATOR
     Projectile y_true(t) = 1/2 g t (T - t), y(t) = y_true + a1 sin(pi t/T) + a2 sin(2 pi t/T)
     ======================================================================== */
  function initActionSim() {
    const pathCanvas = document.getElementById("action-path-canvas");
    const curveCanvas = document.getElementById("action-curve-canvas");
    const a1Slider = document.getElementById("action-a1");
    const a2Slider = document.getElementById("action-a2");
    const a1Val = document.getElementById("action-a1-val");
    const a2Val = document.getElementById("action-a2-val");
    const snapBtn = document.getElementById("action-snap-btn");
    const randBtn = document.getElementById("action-rand-btn");

    const outT = document.getElementById("action-int-t");
    const outV = document.getElementById("action-int-v");
    const outS = document.getElementById("action-val-s");
    const outDS = document.getElementById("action-val-ds");

    if (!pathCanvas || !curveCanvas || !a1Slider || !a2Slider) return;

    const m = 1.0;
    const g = 9.8;
    const T = 2.0; // seconds

    function computeIntegrals(a1, a2) {
      const N = 240;
      const dt = T / N;
      let intT = 0;
      let intV = 0;
      for (let i = 0; i <= N; i++) {
        const t = i * dt;
        const w = i === 0 || i === N ? 0.5 : 1.0;
        const y =
          0.5 * g * t * (T - t) +
          a1 * Math.sin((Math.PI * t) / T) +
          a2 * Math.sin((2 * Math.PI * t) / T);
        const vy =
          0.5 * g * (T - 2 * t) +
          (a1 * Math.PI / T) * Math.cos((Math.PI * t) / T) +
          (a2 * 2 * Math.PI / T) * Math.cos((2 * Math.PI * t) / T);
        intT += w * 0.5 * m * vy * vy * dt;
        intV += w * m * g * y * dt;
      }
      const S = intT - intV;
      const Smin = -(m * g * g * Math.pow(T, 3)) / 24;
      const dS = Math.max(0, S - Smin);
      return { intT, intV, S, Smin, dS };
    }

    function render() {
      const a1 = parseFloat(a1Slider.value);
      const a2 = parseFloat(a2Slider.value);
      if (a1Val) a1Val.textContent = `${a1 >= 0 ? "+" : ""}${a1.toFixed(2)} m`;
      if (a2Val) a2Val.textContent = `${a2 >= 0 ? "+" : ""}${a2.toFixed(2)} m`;

      const res = computeIntegrals(a1, a2);
      if (outT) outT.textContent = `${res.intT.toFixed(2)} J·s`;
      if (outV) outV.textContent = `${res.intV.toFixed(2)} J·s`;
      if (outS) outS.textContent = `${res.S.toFixed(2)} J·s`;
      if (outDS) {
        outDS.textContent =
          res.dS < 0.005 ? "0.00 (最小！)" : `+${res.dS.toFixed(2)} J·s`;
      }

      const pal = getPalette();

      // --- Left canvas: Trajectory y(t) ---
      const pInfo = prepCanvas(pathCanvas);
      if (pInfo) {
        const { ctx, w, h } = pInfo;
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, w, h);

        const padL = 46;
        const padR = 20;
        const padT = 26;
        const padB = 38;
        const pw = w - padL - padR;
        const ph = h - padT - padB;
        const yMin = -2.5;
        const yMax = 9.0;

        const tx = (t) => padL + (t / T) * pw;
        const ty = (y) => h - padB - ((y - yMin) / (yMax - yMin)) * ph;

        // Horizontal grid
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        for (let y = -2; y <= 8; y += 2) {
          ctx.beginPath();
          ctx.moveTo(padL, ty(y));
          ctx.lineTo(w - padR, ty(y));
          ctx.stroke();
          ctx.fillStyle = pal.muted;
          ctx.font = '10.5px "JetBrains Mono", monospace';
          ctx.fillText(`${y}m`, 8, ty(y) + 3.5);
        }

        // Ground line y = 0
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(padL, ty(0));
        ctx.lineTo(w - padR, ty(0));
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, h - padB);
        ctx.stroke();

        ctx.fillStyle = pal.muted;
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText("時刻 t [s] (0 → 2.0s)", w * 0.5 - 48, h - 10);

        // Variation shading between true and trial path
        ctx.fillStyle = pal.primary;
        ctx.globalAlpha = 0.09;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const t = (i / 100) * T;
          const yTrue = 0.5 * g * t * (T - t);
          if (i === 0) ctx.moveTo(tx(t), ty(yTrue));
          else ctx.lineTo(tx(t), ty(yTrue));
        }
        for (let i = 100; i >= 0; i--) {
          const t = (i / 100) * T;
          const yTrial =
            0.5 * g * t * (T - t) +
            a1 * Math.sin((Math.PI * t) / T) +
            a2 * Math.sin((2 * Math.PI * t) / T);
          ctx.lineTo(tx(t), ty(yTrial));
        }
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        // True parabolic path
        ctx.strokeStyle = pal.vermilion;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const t = (i / 100) * T;
          const y = 0.5 * g * t * (T - t);
          if (i === 0) ctx.moveTo(tx(t), ty(y));
          else ctx.lineTo(tx(t), ty(y));
        }
        ctx.stroke();

        // Trial path
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const t = (i / 100) * T;
          const y =
            0.5 * g * t * (T - t) +
            a1 * Math.sin((Math.PI * t) / T) +
            a2 * Math.sin((2 * Math.PI * t) / T);
          if (i === 0) ctx.moveTo(tx(t), ty(y));
          else ctx.lineTo(tx(t), ty(y));
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Midpoint drag handle on trial path
        const midY = 0.5 * g * (T / 2) * (T / 2) + a1;
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.arc(tx(T / 2), ty(midY), 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Fixed endpoints
        [0, T].forEach((t) => {
          ctx.fillStyle = pal.text;
          ctx.beginPath();
          ctx.arc(tx(t), ty(0), 4.5, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.fillStyle = pal.muted;
        ctx.font = '11px "Noto Sans JP", sans-serif';
        ctx.fillText("ドラッグして仮想軌道を曲げることもできます", padL + 8, padT + 6);
      }

      // --- Right canvas: Action S(a1) parabola ---
      const cInfo = prepCanvas(curveCanvas);
      if (cInfo) {
        const { ctx, w, h } = cInfo;
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, w, h);

        const padL = 48;
        const padR = 18;
        const padT = 28;
        const padB = 38;
        const pw = w - padL - padR;
        const ph = h - padT - padB;
        const aMax = 3.2;
        const sMin = res.Smin; // -32.01
        const sLow = sMin - 5;
        const sHigh = sMin + 42;

        const ax = (a) => padL + ((a + aMax) / (2 * aMax)) * pw;
        const sy = (s) => h - padB - ((s - sLow) / (sHigh - sLow)) * ph;

        // Grid
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ax(0), padT);
        ctx.lineTo(ax(0), h - padB);
        ctx.moveTo(padL, sy(sMin));
        ctx.lineTo(w - padR, sy(sMin));
        ctx.stroke();

        // Axes
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, h - padB);
        ctx.lineTo(w - padR, h - padB);
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, h - padB);
        ctx.stroke();

        // Curve S(a1, a2=0) base
        ctx.strokeStyle = pal.vermilion;
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const a = -aMax + (i / 100) * 2 * aMax;
          const val = sMin + (m * Math.PI * Math.PI * a * a) / (4 * T);
          if (i === 0) ctx.moveTo(ax(a), sy(val));
          else ctx.lineTo(ax(a), sy(val));
        }
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Curve S(a1, current a2)
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const a = -aMax + (i / 100) * 2 * aMax;
          const val = sMin + (m * Math.PI * Math.PI * (a * a + 4 * a2 * a2)) / (4 * T);
          if (i === 0) ctx.moveTo(ax(a), sy(val));
          else ctx.lineTo(ax(a), sy(val));
        }
        ctx.stroke();

        // Minimum marker (stationary point)
        ctx.fillStyle = pal.vermilion;
        ctx.beginPath();
        ctx.arc(ax(0), sy(sMin), 5.5, 0, Math.PI * 2);
        ctx.fill();

        // Current point marker
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.arc(ax(a1), sy(Math.min(sHigh, res.S)), 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Labels
        ctx.fillStyle = pal.muted;
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText("変分振幅 α₁", w * 0.5 - 24, h - 10);
        ctx.fillText("作用 S", 6, padT - 6);
        ctx.fillStyle = pal.vermilion;
        ctx.fillText("停留点 δS=0 (最小)", ax(0) + 8, sy(sMin) + 14);
      }
    }

    // Drag interaction on trajectory canvas to adjust a1 directly
    let dragging = false;
    function updateFromPointer(e) {
      const rect = pathCanvas.getBoundingClientRect();
      const yPx = e.clientY - rect.top;
      const padT = 26;
      const padB = 38;
      const ph = rect.height - padT - padB;
      const yMin = -2.5;
      const yMax = 9.0;
      const yWorld = yMin + ((rect.height - padB - yPx) / ph) * (yMax - yMin);
      const yTrueMid = 0.5 * g * (T / 2) * (T / 2); // 4.9
      const newA1 = Math.max(-3.0, Math.min(3.0, yWorld - yTrueMid));
      a1Slider.value = newA1.toFixed(2);
      render();
    }

    pathCanvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      pathCanvas.setPointerCapture(e.pointerId);
      updateFromPointer(e);
    });
    pathCanvas.addEventListener("pointermove", (e) => {
      if (dragging) updateFromPointer(e);
    });
    pathCanvas.addEventListener("pointerup", () => {
      dragging = false;
    });

    a1Slider.addEventListener("input", render);
    a2Slider.addEventListener("input", render);

    if (snapBtn) {
      snapBtn.addEventListener("click", () => {
        a1Slider.value = "0";
        a2Slider.value = "0";
        render();
      });
    }
    if (randBtn) {
      randBtn.addEventListener("click", () => {
        const r1 = (Math.random() * 5.0 - 2.5).toFixed(2);
        const r2 = (Math.random() * 2.6 - 1.3).toFixed(2);
        a1Slider.value = r1;
        a2Slider.value = r2;
        render();
      });
    }

    window.addEventListener("resize", render);
    window.addEventListener("am-theme-change", render);
    render();
  }

  /* ========================================================================
     3. CHAPTER 5: PHASE SPACE & LIOUVILLE'S THEOREM VISUALIZER
     ======================================================================== */
  function initPhaseSpaceSim() {
    const canvas = document.getElementById("phase-canvas");
    const sysBtns = document.querySelectorAll("[data-phase-sys]");
    const liouvilleChk = document.getElementById("phase-liouville-chk");
    const pauseBtn = document.getElementById("phase-pause-btn");
    const resetBtn = document.getElementById("phase-reset-btn");
    const areaNowEl = document.getElementById("phase-area-now");
    const areaRatioEl = document.getElementById("phase-area-ratio");
    const formulaEl = document.getElementById("phase-system-formula");

    if (!canvas) return;

    let system = "pendulum";
    let showLiouville = true;
    let paused = false;
    let visible = true;

    const systems = {
      harmonic: {
        qMax: 3.2,
        pMax: 3.2,
        force: (q) => -q,
        energy: (q, p) => 0.5 * p * p + 0.5 * q * q,
        formula: "H(q, p) = p²/2 + q²/2   （調和振動子：位相流体は形を変えず剛体回転）",
        patchCenter: [1.35, 0.45],
        patchR: 0.42
      },
      pendulum: {
        qMax: Math.PI * 1.55,
        pMax: 3.1,
        force: (q) => -Math.sin(q),
        energy: (q, p) => 0.5 * p * p - Math.cos(q),
        formula: "H(q, p) = p²/2 − cos q   （単振り子：破線は振動と回転を分けるセパラトリクス）",
        patchCenter: [1.1, 0.55],
        patchR: 0.36
      },
      duffing: {
        qMax: 2.4,
        pMax: 2.1,
        force: (q) => q - q * q * q,
        energy: (q, p) => 0.5 * p * p - 0.5 * q * q + 0.25 * q * q * q * q,
        formula: "H(q, p) = p²/2 − q²/2 + q⁴/4   （二重井戸：8の字ホモクリニック軌道）",
        patchCenter: [0.95, 0.35],
        patchR: 0.28
      }
    };

    let patch = [];
    let initialArea = 0;
    let trajectories = [];

    function polygonArea(pts) {
      let sum = 0;
      const n = pts.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        sum += pts[i].q * pts[j].p - pts[j].q * pts[i].p;
      }
      return Math.abs(sum) * 0.5;
    }

    function resetSim() {
      const cfg = systems[system];
      if (formulaEl) formulaEl.textContent = cfg.formula;

      // Build 72-vertex circular patch for Liouville visualization
      const N = 72;
      patch = [];
      const [cq, cp] = cfg.patchCenter;
      const r = cfg.patchR;
      for (let i = 0; i < N; i++) {
        const ang = (i / N) * Math.PI * 2;
        patch.push({ q: cq + r * Math.cos(ang), p: cp + r * Math.sin(ang) });
      }
      initialArea = polygonArea(patch);

      // Seed 3 trajectories
      if (system === "harmonic") {
        trajectories = [
          { q: 1.0, p: 0, trail: [], color: "primary" },
          { q: 2.1, p: 0, trail: [], color: "vermilion" }
        ];
      } else if (system === "pendulum") {
        trajectories = [
          { q: 1.7, p: 0, trail: [], color: "primary" },
          { q: -Math.PI, p: 2.22, trail: [], color: "vermilion" },
          { q: 2.75, p: 0, trail: [], color: "amber" }
        ];
      } else {
        trajectories = [
          { q: 1.35, p: 0, trail: [], color: "primary" },
          { q: -1.35, p: 0, trail: [], color: "amber" },
          { q: 1.75, p: 0.4, trail: [], color: "vermilion" }
        ];
      }
    }

    function stepVerlet(pt, dt, forceFn) {
      const a0 = forceFn(pt.q);
      pt.p += 0.5 * dt * a0;
      pt.q += dt * pt.p;
      const a1 = forceFn(pt.q);
      pt.p += 0.5 * dt * a1;
    }

    sysBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        system = btn.dataset.phaseSys;
        sysBtns.forEach((b) => b.classList.toggle("active", b === btn));
        resetSim();
      });
    });

    if (liouvilleChk) {
      liouvilleChk.addEventListener("change", () => {
        showLiouville = liouvilleChk.checked;
      });
    }
    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        paused = !paused;
        pauseBtn.textContent = paused ? "再開" : "一時停止";
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", resetSim);
    }

    // Click to add new trajectory
    canvas.addEventListener("click", (e) => {
      const rect = canvas.getBoundingClientRect();
      const cfg = systems[system];
      const nx = (e.clientX - rect.left - rect.width * 0.5) / (rect.width * 0.44);
      const ny = -(e.clientY - rect.top - rect.height * 0.5) / (rect.height * 0.42);
      const q = nx * cfg.qMax;
      const p = ny * cfg.pMax;
      const cols = ["primary", "vermilion", "amber", "teal"];
      trajectories.push({
        q,
        p,
        trail: [],
        color: cols[trajectories.length % cols.length]
      });
      if (trajectories.length > 9) trajectories.shift();
    });

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          visible = entries[0].isIntersecting;
        },
        { threshold: 0.05 }
      );
      io.observe(canvas);
    }

    resetSim();

    function drawFrame() {
      if (visible) {
        const info = prepCanvas(canvas);
        if (info) {
          const { ctx, w, h } = info;
          const pal = getPalette();
          const cfg = systems[system];

          ctx.fillStyle = pal.bg;
          ctx.fillRect(0, 0, w, h);

          const toX = (q) => w * 0.5 + (q / cfg.qMax) * (w * 0.44);
          const toY = (p) => h * 0.5 - (p / cfg.pMax) * (h * 0.42);

          // Vector field arrows (Hamiltonian flow)
          ctx.strokeStyle = pal.grid;
          ctx.lineWidth = 1;
          const cols = 15;
          const rows = 11;
          for (let ix = 0; ix <= cols; ix++) {
            for (let iy = 0; iy <= rows; iy++) {
              const q = -cfg.qMax + (ix / cols) * 2 * cfg.qMax;
              const p = -cfg.pMax + (iy / rows) * 2 * cfg.pMax;
              const dq = p;
              const dp = cfg.force(q);
              const mag = Math.hypot(dq, dp) || 1;
              const len = Math.min(11, 4 + mag * 2.2);
              const vx = (dq / mag) * len;
              const vy = -(dp / mag) * len;
              const sx = toX(q);
              const sy = toY(p);
              ctx.beginPath();
              ctx.moveTo(sx - vx * 0.4, sy - vy * 0.4);
              ctx.lineTo(sx + vx * 0.6, sy + vy * 0.6);
              ctx.stroke();
            }
          }

          // Axes
          ctx.strokeStyle = pal.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(18, h * 0.5);
          ctx.lineTo(w - 18, h * 0.5);
          ctx.moveTo(w * 0.5, 16);
          ctx.lineTo(w * 0.5, h - 16);
          ctx.stroke();

          ctx.fillStyle = pal.muted;
          ctx.font = '11px "JetBrains Mono", monospace';
          ctx.fillText("q (一般化座標)", w - 102, h * 0.5 - 6);
          ctx.fillText("p (一般化運動量)", w * 0.5 + 8, 24);

          // Special separatrix curves
          if (system === "pendulum") {
            ctx.strokeStyle = pal.vermilion;
            ctx.globalAlpha = 0.42;
            ctx.setLineDash([5, 4]);
            ctx.lineWidth = 1.6;
            [1, -1].forEach((sgn) => {
              ctx.beginPath();
              for (let i = 0; i <= 140; i++) {
                const q = -cfg.qMax + (i / 140) * 2 * cfg.qMax;
                const p = sgn * 2 * Math.cos(q / 2);
                if (i === 0) ctx.moveTo(toX(q), toY(p));
                else ctx.lineTo(toX(q), toY(p));
              }
              ctx.stroke();
            });
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
          } else if (system === "duffing") {
            ctx.strokeStyle = pal.vermilion;
            ctx.globalAlpha = 0.45;
            ctx.setLineDash([5, 4]);
            ctx.lineWidth = 1.6;
            [1, -1].forEach((sgn) => {
              ctx.beginPath();
              let started = false;
              for (let i = 0; i <= 160; i++) {
                const q = -Math.SQRT2 + (i / 160) * 2 * Math.SQRT2;
                const inside = q * q - 0.5 * q * q * q * q;
                if (inside >= 0) {
                  const p = sgn * Math.sqrt(inside);
                  if (!started) {
                    ctx.moveTo(toX(q), toY(p));
                    started = true;
                  } else {
                    ctx.lineTo(toX(q), toY(p));
                  }
                }
              }
              ctx.stroke();
            });
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
          }

          // Advance symplectic integrator
          if (!paused) {
            const sub = 4;
            const dt = 0.022 / sub;
            for (let s = 0; s < sub; s++) {
              patch.forEach((pt) => stepVerlet(pt, dt, cfg.force));
              trajectories.forEach((tr) => stepVerlet(tr, dt, cfg.force));
            }
            trajectories.forEach((tr) => {
              if (system === "pendulum") {
                if (tr.q > cfg.qMax) {
                  tr.q -= 2 * cfg.qMax;
                  tr.trail = [];
                } else if (tr.q < -cfg.qMax) {
                  tr.q += 2 * cfg.qMax;
                  tr.trail = [];
                }
              }
              tr.trail.push([tr.q, tr.p]);
              if (tr.trail.length > 220) tr.trail.shift();
            });
          }

          // Draw Liouville fluid patch
          if (showLiouville && patch.length > 2) {
            ctx.fillStyle = pal.teal;
            ctx.globalAlpha = 0.24;
            ctx.beginPath();
            patch.forEach((pt, i) => {
              const x = toX(pt.q);
              const y = toY(pt.p);
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            });
            ctx.closePath();
            ctx.fill();

            ctx.globalAlpha = 0.92;
            ctx.strokeStyle = pal.teal;
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.globalAlpha = 1;

            const areaNow = polygonArea(patch);
            if (areaNowEl) areaNowEl.textContent = areaNow.toFixed(4);
            if (areaRatioEl) {
              const ratio = initialArea > 0 ? (areaNow / initialArea) * 100 : 100;
              areaRatioEl.textContent = `${ratio.toFixed(2)}%`;
            }
          }

          // Draw trajectories
          trajectories.forEach((tr) => {
            const col = pal[tr.color] || pal.primary;
            if (tr.trail.length > 1) {
              ctx.strokeStyle = col;
              ctx.globalAlpha = 0.78;
              ctx.lineWidth = 2;
              ctx.beginPath();
              tr.trail.forEach(([tq, tp], idx) => {
                if (idx === 0) ctx.moveTo(toX(tq), toY(tp));
                else ctx.lineTo(toX(tq), toY(tp));
              });
              ctx.stroke();
              ctx.globalAlpha = 1;
            }
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(toX(tr.q), toY(tr.p), 4.8, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      }
      requestAnimationFrame(drawFrame);
    }
    requestAnimationFrame(drawFrame);
  }

  /* ========================================================================
     4. CHAPTER 6 LABS (Double Pendulum, Kepler Effective Potential, Coupled Oscillators)
     ======================================================================== */
  function initMechanicsLabs() {
    let activeLab = "double";
    let labVisible = true;
    const labSection = document.getElementById("lab");
    const labTabBtns = document.querySelectorAll("[data-lab-tab]");
    const labPanels = document.querySelectorAll("[data-lab-panel]");

    labTabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeLab = btn.dataset.labTab;
        labTabBtns.forEach((b) => b.classList.toggle("active", b === btn));
        labPanels.forEach((p) => {
          p.hidden = p.dataset.labPanel !== activeLab;
        });
      });
    });

    if (labSection && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          labVisible = entries[0].isIntersecting;
        },
        { threshold: 0.03 }
      );
      io.observe(labSection);
    }

    /* ---------------- LAB A: Double Pendulum + Chaos + Energy Graph ---------------- */
    const dpCanvas = document.getElementById("lab-dp-canvas");
    const dpGraph = document.getElementById("lab-dp-graph");
    const dpM2 = document.getElementById("dp-m2");
    const dpTh1 = document.getElementById("dp-th1");
    const dpTh2 = document.getElementById("dp-th2");
    const dpM2Val = document.getElementById("dp-m2-val");
    const dpTh1Val = document.getElementById("dp-th1-val");
    const dpTh2Val = document.getElementById("dp-th2-val");
    const dpChaosChk = document.getElementById("dp-chaos-chk");
    const dpPauseBtn = document.getElementById("dp-pause-btn");
    const dpResetBtn = document.getElementById("dp-reset-btn");
    const dpOutT = document.getElementById("dp-out-t");
    const dpOutV = document.getElementById("dp-out-v");
    const dpOutE = document.getElementById("dp-out-e");
    const dpOutL = document.getElementById("dp-out-l");

    let dpPaused = false;
    let dpParams = { m1: 1.0, m2: 1.0, l1: 1.0, l2: 1.0, g: 9.81 };
    let dpA = [2.2, 2.5, 0, 0];
    let dpB = [2.201, 2.5, 0, 0];
    let trailA = [];
    let trailB = [];
    let energyHist = [];

    function resetDP() {
      dpParams.m2 = dpM2 ? parseFloat(dpM2.value) : 1.0;
      const t1 = ((dpTh1 ? parseFloat(dpTh1.value) : 125) * Math.PI) / 180;
      const t2 = ((dpTh2 ? parseFloat(dpTh2.value) : 145) * Math.PI) / 180;
      if (dpM2Val) dpM2Val.textContent = `${dpParams.m2.toFixed(1)} kg`;
      if (dpTh1Val) dpTh1Val.textContent = `${Math.round((t1 * 180) / Math.PI)}°`;
      if (dpTh2Val) dpTh2Val.textContent = `${Math.round((t2 * 180) / Math.PI)}°`;
      dpA = [t1, t2, 0, 0];
      dpB = [t1 + 0.001, t2, 0, 0];
      trailA = [];
      trailB = [];
      energyHist = [];
    }

    [dpM2, dpTh1, dpTh2].forEach((el) => {
      if (el) el.addEventListener("input", resetDP);
    });
    if (dpPauseBtn) {
      dpPauseBtn.addEventListener("click", () => {
        dpPaused = !dpPaused;
        dpPauseBtn.textContent = dpPaused ? "再開" : "一時停止";
      });
    }
    if (dpResetBtn) dpResetBtn.addEventListener("click", resetDP);
    resetDP();

    function tickDP(pal) {
      if (!dpCanvas || !dpGraph) return;
      const chaosMode = dpChaosChk ? dpChaosChk.checked : true;

      if (!dpPaused) {
        const sub = 8;
        const dt = 0.016 / sub;
        for (let i = 0; i < sub; i++) {
          dpA = rk4Step(dpA, dt, dpDerivs, dpParams);
          if (chaosMode) dpB = rk4Step(dpB, dt, dpDerivs, dpParams);
        }
      }

      const en = dpEnergies(dpA, dpParams);
      if (!dpPaused) {
        energyHist.push(en);
        if (energyHist.length > 220) energyHist.shift();
      }

      if (dpOutT) dpOutT.textContent = `${en.T.toFixed(2)} J`;
      if (dpOutV) dpOutV.textContent = `${en.V.toFixed(2)} J`;
      if (dpOutE) dpOutE.textContent = `${en.E.toFixed(2)} J`;
      if (dpOutL) dpOutL.textContent = `${en.L.toFixed(2)} J`;

      // Draw pendulum canvas
      const pInfo = prepCanvas(dpCanvas);
      if (pInfo) {
        const { ctx, w, h } = pInfo;
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, w, h);

        const ox = w * 0.5;
        const oy = h * 0.36;
        const sc = Math.min(w * 0.22, h * 0.25);

        const pos = (st) => {
          const x1 = ox + sc * dpParams.l1 * Math.sin(st[0]);
          const y1 = oy + sc * dpParams.l1 * Math.cos(st[0]);
          const x2 = x1 + sc * dpParams.l2 * Math.sin(st[1]);
          const y2 = y1 + sc * dpParams.l2 * Math.cos(st[1]);
          return { x1, y1, x2, y2 };
        };

        const pA = pos(dpA);
        if (!dpPaused) {
          trailA.push([pA.x2, pA.y2]);
          if (trailA.length > 260) trailA.shift();
        }

        // Twin pendulum B (butterfly effect)
        if (chaosMode) {
          const pB = pos(dpB);
          if (!dpPaused) {
            trailB.push([pB.x2, pB.y2]);
            if (trailB.length > 260) trailB.shift();
          }
          if (trailB.length > 2) {
            ctx.strokeStyle = pal.teal;
            ctx.globalAlpha = 0.45;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            trailB.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          ctx.strokeStyle = pal.teal;
          ctx.globalAlpha = 0.6;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(pB.x1, pB.y1);
          ctx.lineTo(pB.x2, pB.y2);
          ctx.stroke();
          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(pB.x2, pB.y2, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Trail A
        if (trailA.length > 2) {
          ctx.strokeStyle = pal.vermilion;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          trailA.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Pendulum A
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(pA.x1, pA.y1);
        ctx.lineTo(pA.x2, pA.y2);
        ctx.stroke();

        ctx.fillStyle = pal.muted;
        ctx.beginPath();
        ctx.arc(ox, oy, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.arc(pA.x1, pA.y1, 7.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.vermilion;
        ctx.beginPath();
        ctx.arc(pA.x2, pA.y2, 7 + dpParams.m2 * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Energy / Lagrangian Graph
      const gInfo = prepCanvas(dpGraph);
      if (gInfo) {
        const { ctx, w, h } = gInfo;
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, w, h);

        const padL = 42;
        const padR = 14;
        const padT = 26;
        const padB = 28;
        const pw = w - padL - padR;
        const ph = h - padT - padB;

        const maxRange = 18 * (1 + dpParams.m2) + 12;
        const yMin = -maxRange;
        const yMax = maxRange;
        const toY = (val) => h - padB - ((val - yMin) / (yMax - yMin)) * ph;

        // Zero axis
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, toY(0));
        ctx.lineTo(w - padR, toY(0));
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, h - padB);
        ctx.stroke();

        ctx.fillStyle = pal.muted;
        ctx.font = '10.5px "JetBrains Mono", monospace';
        ctx.fillText("0 J", 10, toY(0) + 3);
        ctx.fillText("エネルギー & ラグランジアン時系列", padL + 6, 16);

        const plotSeries = (key, color, width, dash) => {
          if (energyHist.length < 2) return;
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.setLineDash(dash || []);
          ctx.beginPath();
          energyHist.forEach((item, i) => {
            const x = padL + (i / 219) * pw;
            const y = Math.max(padT, Math.min(h - padB, toY(item[key])));
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.setLineDash([]);
        };

        plotSeries("T", pal.primary, 1.8);
        plotSeries("V", pal.amber, 1.8);
        plotSeries("L", pal.vermilion, 2.0, [4, 3]);
        plotSeries("E", pal.teal, 2.6);
      }
    }

    /* ---------------- LAB B: Kepler Problem & Effective Potential ---------------- */
    const kepOrbitCanvas = document.getElementById("lab-kepler-orbit");
    const kepPotCanvas = document.getElementById("lab-kepler-pot");
    const kepV0Slider = document.getElementById("kepler-v0");
    const kepPowSlider = document.getElementById("kepler-pow");
    const kepV0Val = document.getElementById("kepler-v0-val");
    const kepPowVal = document.getElementById("kepler-pow-val");
    const kepPresets = document.querySelectorAll("[data-kepler-preset]");
    const kepResetBtn = document.getElementById("kepler-reset-btn");
    const kepOutL = document.getElementById("kepler-out-l");
    const kepOutE = document.getElementById("kepler-out-e");
    const kepOutR = document.getElementById("kepler-out-r");
    const kepOutType = document.getElementById("kepler-out-type");

    const mu = 4.0;
    let kep = { x: 2.0, y: 0, vx: 0, vy: 1.15, n: 1.0, trail: [] };

    function resetKepler() {
      const v0 = kepV0Slider ? parseFloat(kepV0Slider.value) : 1.15;
      const n = kepPowSlider ? parseFloat(kepPowSlider.value) : 1.0;
      if (kepV0Val) kepV0Val.textContent = v0.toFixed(2);
      if (kepPowVal) kepPowVal.textContent = n.toFixed(2);
      kep = { x: 2.0, y: 0, vx: 0, vy: v0, n, trail: [[2.0, 0]] };
    }

    [kepV0Slider, kepPowSlider].forEach((el) => {
      if (el) el.addEventListener("input", resetKepler);
    });

    kepPresets.forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.keplerPreset;
        if (p === "circle") {
          kepV0Slider.value = "1.41";
          kepPowSlider.value = "1.00";
        } else if (p === "ellipse") {
          kepV0Slider.value = "1.05";
          kepPowSlider.value = "1.00";
        } else if (p === "precess") {
          kepV0Slider.value = "1.12";
          kepPowSlider.value = "1.12";
        } else if (p === "hyperbola") {
          kepV0Slider.value = "2.15";
          kepPowSlider.value = "1.00";
        }
        resetKepler();
      });
    });
    if (kepResetBtn) kepResetBtn.addEventListener("click", resetKepler);
    resetKepler();

    function kepAccel(x, y, n) {
      const r2 = x * x + y * y;
      const r = Math.max(0.22, Math.sqrt(r2));
      // V(r) = -mu / r^n => F = -dV/dr = -mu * n / r^(n+1)
      const fMag = (-mu * n) / Math.pow(r, n + 2);
      return [fMag * x, fMag * y];
    }

    function tickKepler(pal) {
      if (!kepOrbitCanvas || !kepPotCanvas) return;

      const sub = 6;
      const dt = 0.025 / sub;
      for (let i = 0; i < sub; i++) {
        const [ax0, ay0] = kepAccel(kep.x, kep.y, kep.n);
        kep.vx += 0.5 * dt * ax0;
        kep.vy += 0.5 * dt * ay0;
        kep.x += dt * kep.vx;
        kep.y += dt * kep.vy;
        const [ax1, ay1] = kepAccel(kep.x, kep.y, kep.n);
        kep.vx += 0.5 * dt * ax1;
        kep.vy += 0.5 * dt * ay1;
      }

      const r = Math.hypot(kep.x, kep.y);
      if (r > 9.5) {
        resetKepler();
      } else {
        kep.trail.push([kep.x, kep.y]);
        if (kep.trail.length > 520) kep.trail.shift();
      }

      const angMom = kep.x * kep.vy - kep.y * kep.vx;
      const v2 = kep.vx * kep.vx + kep.vy * kep.vy;
      const V = -mu / Math.pow(Math.max(0.22, r), kep.n);
      const E = 0.5 * v2 + V;

      if (kepOutL) kepOutL.textContent = angMom.toFixed(3);
      if (kepOutE) kepOutE.textContent = E.toFixed(3);
      if (kepOutR) kepOutR.textContent = r.toFixed(2);
      if (kepOutType) {
        if (Math.abs(kep.n - 1.0) > 0.015) kepOutType.textContent = "歳差運動（非閉軌道）";
        else if (E >= 0) kepOutType.textContent = "非束縛（双曲線）";
        else if (Math.abs(v2 - mu / r) < 0.06) kepOutType.textContent = "ほぼ円軌道";
        else kepOutType.textContent = "閉じた楕円軌道";
      }

      // Draw 2D Orbit
      const oInfo = prepCanvas(kepOrbitCanvas);
      if (oInfo) {
        const { ctx, w, h } = oInfo;
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, w, h);

        const cx = w * 0.5;
        const cy = h * 0.5;
        const sc = Math.min(w, h) * 0.14;

        // Polar guide rings
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        [1, 2, 3].forEach((rad) => {
          ctx.beginPath();
          ctx.arc(cx, cy, rad * sc, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Trail
        if (kep.trail.length > 1) {
          ctx.strokeStyle = pal.primary;
          ctx.lineWidth = 2;
          ctx.beginPath();
          kep.trail.forEach(([tx, ty], i) => {
            const px = cx + tx * sc;
            const py = cy - ty * sc;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
        }

        // Radius vector
        const px = cx + kep.x * sc;
        const py = cy - kep.y * sc;
        ctx.strokeStyle = pal.teal;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);

        // Central star
        ctx.fillStyle = pal.amber;
        ctx.beginPath();
        ctx.arc(cx, cy, 9, 0, Math.PI * 2);
        ctx.fill();

        // Planet
        ctx.fillStyle = pal.vermilion;
        ctx.beginPath();
        ctx.arc(px, py, 6.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.muted;
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText(`2D 軌道  V(r) = −μ / r^${kep.n.toFixed(2)}`, 12, 18);
      }

      // Draw Effective Potential V_eff(r) = -mu/r^n + L^2 / (2 r^2)
      const pInfo = prepCanvas(kepPotCanvas);
      if (pInfo) {
        const { ctx, w, h } = pInfo;
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, w, h);

        const padL = 44;
        const padR = 16;
        const padT = 26;
        const padB = 34;
        const pw = w - padL - padR;
        const ph = h - padT - padB;

        const rMin = 0.35;
        const rMax = 4.6;
        const eMin = -3.2;
        const eMax = 2.4;

        const rx = (rv) => padL + ((rv - rMin) / (rMax - rMin)) * pw;
        const ey = (ev) => h - padB - ((ev - eMin) / (eMax - eMin)) * ph;

        // Zero energy line
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(padL, ey(0));
        ctx.lineTo(w - padR, ey(0));
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, h - padB);
        ctx.stroke();

        // V_eff(r) curve
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i <= 180; i++) {
          const rv = rMin + (i / 180) * (rMax - rMin);
          const veff = -mu / Math.pow(rv, kep.n) + (angMom * angMom) / (2 * rv * rv);
          if (veff >= eMin - 0.5 && veff <= eMax + 0.5) {
            const x = rx(rv);
            const y = Math.max(padT, Math.min(h - padB, ey(veff)));
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else {
              ctx.lineTo(x, y);
            }
          }
        }
        ctx.stroke();

        // Total energy horizontal line E
        const clampedE = Math.max(eMin, Math.min(eMax, E));
        ctx.strokeStyle = pal.teal;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(padL, ey(clampedE));
        ctx.lineTo(w - padR, ey(clampedE));
        ctx.stroke();
        ctx.setLineDash([]);

        // Current radius marker on E line & V_eff curve
        if (r >= rMin && r <= rMax) {
          const curVeff = -mu / Math.pow(r, kep.n) + (angMom * angMom) / (2 * r * r);
          ctx.strokeStyle = pal.vermilion;
          ctx.globalAlpha = 0.4;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(rx(r), ey(clampedE));
          ctx.lineTo(rx(r), Math.max(padT, Math.min(h - padB, ey(curVeff))));
          ctx.stroke();
          ctx.globalAlpha = 1;

          ctx.fillStyle = pal.vermilion;
          ctx.beginPath();
          ctx.arc(rx(r), ey(clampedE), 6, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = pal.muted;
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText("有効ポテンシャル V_eff(r) と全エネルギー E", padL + 4, 16);
        ctx.fillText("動径 r", w - 56, h - 10);
        ctx.fillText("0", 24, ey(0) + 4);
      }
    }

    /* ---------------- LAB C: Coupled Oscillators & Normal Coordinates ---------------- */
    const cplPhysCanvas = document.getElementById("lab-coupled-phys");
    const cplWaveCanvas = document.getElementById("lab-coupled-wave");
    const cplKcSlider = document.getElementById("coupled-kc");
    const cplKcVal = document.getElementById("coupled-kc-val");
    const cplPresets = document.querySelectorAll("[data-coupled-preset]");
    const cplOutW1 = document.getElementById("coupled-out-w1");
    const cplOutW2 = document.getElementById("coupled-out-w2");

    const kWall = 2.0;
    let cpl = { x1: 1.0, x2: 0.0, v1: 0, v2: 0, kc: 0.45, hist: [] };

    function setCoupledPreset(mode) {
      const kc = cplKcSlider ? parseFloat(cplKcSlider.value) : 0.45;
      if (cplKcVal) cplKcVal.textContent = kc.toFixed(2);
      cpl.kc = kc;
      cpl.v1 = 0;
      cpl.v2 = 0;
      cpl.hist = [];
      if (mode === "inphase") {
        cpl.x1 = 0.85;
        cpl.x2 = 0.85;
      } else if (mode === "outphase") {
        cpl.x1 = 0.85;
        cpl.x2 = -0.85;
      } else {
        cpl.x1 = 1.0;
        cpl.x2 = 0.0;
      }
    }

    if (cplKcSlider) {
      cplKcSlider.addEventListener("input", () => {
        cpl.kc = parseFloat(cplKcSlider.value);
        if (cplKcVal) cplKcVal.textContent = cpl.kc.toFixed(2);
      });
    }
    cplPresets.forEach((btn) => {
      btn.addEventListener("click", () => setCoupledPreset(btn.dataset.coupledPreset));
    });
    setCoupledPreset("beat");

    function drawSpring(ctx, x1, x2, y, coils, amp, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      const len = x2 - x1;
      const pad = Math.min(12, Math.abs(len) * 0.14);
      const start = x1 + pad;
      const end = x2 - pad;
      const span = end - start;
      ctx.lineTo(start, y);
      for (let i = 1; i <= coils; i++) {
        const px = start + (span * (i - 0.5)) / coils;
        const py = y + (i % 2 === 0 ? amp : -amp);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(end, y);
      ctx.lineTo(x2, y);
      ctx.stroke();
    }

    function tickCoupled(pal) {
      if (!cplPhysCanvas || !cplWaveCanvas) return;

      const sub = 6;
      const dt = 0.032 / sub;
      for (let i = 0; i < sub; i++) {
        const a1 = -kWall * cpl.x1 - cpl.kc * (cpl.x1 - cpl.x2);
        const a2 = -kWall * cpl.x2 - cpl.kc * (cpl.x2 - cpl.x1);
        cpl.v1 += 0.5 * dt * a1;
        cpl.v2 += 0.5 * dt * a2;
        cpl.x1 += dt * cpl.v1;
        cpl.x2 += dt * cpl.v2;
        const a1n = -kWall * cpl.x1 - cpl.kc * (cpl.x1 - cpl.x2);
        const a2n = -kWall * cpl.x2 - cpl.kc * (cpl.x2 - cpl.x1);
        cpl.v1 += 0.5 * dt * a1n;
        cpl.v2 += 0.5 * dt * a2n;
      }

      const qPlus = (cpl.x1 + cpl.x2) / Math.SQRT2;
      const qMinus = (cpl.x1 - cpl.x2) / Math.SQRT2;
      cpl.hist.push({ x1: cpl.x1, x2: cpl.x2, qp: qPlus, qm: qMinus });
      if (cpl.hist.length > 260) cpl.hist.shift();

      if (cplOutW1) cplOutW1.textContent = `${Math.sqrt(kWall).toFixed(2)} rad/s`;
      if (cplOutW2) cplOutW2.textContent = `${Math.sqrt(kWall + 2 * cpl.kc).toFixed(2)} rad/s`;

      // Physical springs view
      const pInfo = prepCanvas(cplPhysCanvas);
      if (pInfo) {
        const { ctx, w, h } = pInfo;
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, w, h);

        const wallL = 24;
        const wallR = w - 24;
        const cy = h * 0.5;
        const eq1 = wallL + (wallR - wallL) * 0.33;
        const eq2 = wallL + (wallR - wallL) * 0.67;
        const ampPx = Math.min(44, (wallR - wallL) * 0.12);

        const m1x = eq1 + cpl.x1 * ampPx;
        const m2x = eq2 + cpl.x2 * ampPx;

        // Walls
        ctx.fillStyle = pal.axis;
        ctx.fillRect(wallL - 8, cy - 48, 8, 96);
        ctx.fillRect(wallR, cy - 48, 8, 96);

        // Equilibrium dashed marks
        ctx.strokeStyle = pal.grid;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(eq1, cy - 58);
        ctx.lineTo(eq1, cy + 58);
        ctx.moveTo(eq2, cy - 58);
        ctx.lineTo(eq2, cy + 58);
        ctx.stroke();
        ctx.setLineDash([]);

        // 3 Springs
        drawSpring(ctx, wallL, m1x - 18, cy, 8, 10, pal.muted);
        drawSpring(ctx, m1x + 18, m2x - 18, cy, 8, 10, pal.teal);
        drawSpring(ctx, m2x + 18, wallR, cy, 8, 10, pal.muted);

        // Mass blocks
        const drawBlock = (cx, label, color) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.roundRect(cx - 18, cy - 22, 36, 44, 6);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = 'bold 13px "JetBrains Mono", monospace';
          ctx.textAlign = "center";
          ctx.fillText(label, cx, cy + 5);
          ctx.textAlign = "left";
        };
        drawBlock(m1x, "m₁", pal.primary);
        drawBlock(m2x, "m₂", pal.vermilion);

        ctx.fillStyle = pal.muted;
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText(`k = ${kWall.toFixed(1)}   結合バネ k_c = ${cpl.kc.toFixed(2)}`, 14, 22);
        ctx.fillText("実空間の連成運動 (x₁, x₂)", 14, h - 14);
      }

      // Waveforms view (top: x1, x2 / bottom: Q+, Q-)
      const wInfo = prepCanvas(cplWaveCanvas);
      if (wInfo) {
        const { ctx, w, h } = wInfo;
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, w, h);

        const padL = 16;
        const padR = 14;
        const pw = w - padL - padR;

        const topMid = h * 0.28;
        const botMid = h * 0.76;
        const scaleY = h * 0.16;

        // Divider
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, h * 0.52);
        ctx.lineTo(w - padR, h * 0.52);
        ctx.moveTo(padL, topMid);
        ctx.lineTo(w - padR, topMid);
        ctx.moveTo(padL, botMid);
        ctx.lineTo(w - padR, botMid);
        ctx.stroke();

        const plot = (key, midY, color) => {
          if (cpl.hist.length < 2) return;
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          cpl.hist.forEach((pt, i) => {
            const x = padL + (i / 259) * pw;
            const y = midY - pt[key] * scaleY;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
        };

        plot("x1", topMid, pal.primary);
        plot("x2", topMid, pal.vermilion);
        plot("qp", botMid, pal.teal);
        plot("qm", botMid, pal.amber);

        ctx.fillStyle = pal.muted;
        ctx.font = '10.5px "JetBrains Mono", monospace';
        ctx.fillText("元の座標 x₁(青), x₂(朱) — 複雑なうなり", padL, 16);
        ctx.fillText("規準座標 Q₊(緑), Q₋(琥珀) — 独立な単振動に分離！", padL, h * 0.52 + 16);
      }
    }

    function labLoop() {
      if (labVisible) {
        const pal = getPalette();
        if (activeLab === "double") tickDP(pal);
        else if (activeLab === "kepler") tickKepler(pal);
        else if (activeLab === "coupled") tickCoupled(pal);
      }
      requestAnimationFrame(labLoop);
    }
    requestAnimationFrame(labLoop);
  }

  return {
    initHeroSim,
    initActionSim,
    initPhaseSpaceSim,
    initMechanicsLabs
  };
})();

/* ==========================================================================
   解析力学アトラス — 解説データ・導出例・クイズ・用語辞典
   ========================================================================== */
window.AM_DATA = (() => {
  /* ------------------------------------------------------------------------
     Chapter 1: Degrees of Freedom & Generalized Coordinates Explorer
     ------------------------------------------------------------------------ */
  const DOF_MODELS = [
    {
      id: "pendulum",
      name: "単振り子",
      subtitle: "長さ一定・平面内の拘束運動",
      cartesianVars: 2,
      cartesianLabel: "$(x, y)$ の2変数",
      constraints: 1,
      constraintEq: "$x^2 + y^2 - \\ell^2 = 0$",
      dof: 1,
      genCoords: "$q_1 = \\theta$",
      transform: "$x = \\ell \\sin\\theta,\\quad y = -\\ell \\cos\\theta$",
      lagrangian: "$$L(\\theta, \\dot{\\theta}) = \\frac{1}{2}m\\ell^2 \\dot{\\theta}^2 + mg\\ell \\cos\\theta$$",
      advantage:
        "ニュートン力学では未知の張力 $T$ を含む $x, y$ の2式を立てて消去する必要がありますが、一般化座標 $\\theta$ なら張力が一切登場せず、1変数だけで運動方程式 $\\ddot{\\theta} = -\\frac{g}{\\ell}\\sin\\theta$ が得られます。",
      svg: `
        <svg viewBox="0 0 320 230" width="320" height="230" role="img" aria-label="単振り子の一般化座標θの図解">
          <line x1="70" y1="30" x2="250" y2="30" stroke="currentColor" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/>
          <line x1="160" y1="30" x2="160" y2="200" stroke="currentColor" stroke-opacity="0.25" stroke-dasharray="5 5" stroke-width="1.5"/>
          <path d="M 160 88 A 58 58 0 0 0 194 78" fill="none" stroke="#cc4821" stroke-width="2.4"/>
          <text x="179" y="106" fill="#cc4821" font-family="serif" font-style="italic" font-size="18" font-weight="700">θ</text>
          <path d="M 90 156 A 145 145 0 0 0 230 156" fill="none" stroke="#1a4b84" stroke-opacity="0.28" stroke-dasharray="4 4" stroke-width="1.6"/>
          <line x1="160" y1="30" x2="232" y2="155" stroke="#1a4b84" stroke-width="3"/>
          <circle cx="160" cy="30" r="4.5" fill="currentColor"/>
          <circle cx="232" cy="155" r="14" fill="#cc4821"/>
          <text x="226" y="160" fill="#ffffff" font-family="serif" font-style="italic" font-size="14" font-weight="700">m</text>
          <text x="206" y="92" fill="#1a4b84" font-family="serif" font-style="italic" font-size="16" font-weight="700">ℓ</text>
          <text x="24" y="212" fill="currentColor" fill-opacity="0.65" font-size="12">束縛: 棒の長さ ℓ = 一定（ホロノミック束縛）</text>
        </svg>
      `
    },
    {
      id: "wedge",
      name: "動く斜面上の質点",
      subtitle: "摩擦なし床の上を滑る斜面（質量M）と質点（質量m）",
      cartesianVars: 4,
      cartesianLabel: "$(X, Y, x, y)$ の4変数",
      constraints: 2,
      constraintEq: "$Y = 0$（床）と $y = (s_0 - s)\\sin\\alpha$（斜面上）",
      dof: 2,
      genCoords: "$q_1 = X,\\; q_2 = s$",
      transform: "$x = X + s\\cos\\alpha,\\quad y = -s\\sin\\alpha$",
      lagrangian: "$$L = \\frac{1}{2}(M+m)\\dot{X}^2 + \\frac{1}{2}m\\dot{s}^2 + m\\dot{X}\\dot{s}\\cos\\alpha + mgs\\sin\\alpha$$",
      advantage:
        "ニュートン力学だと「斜面が受ける垂直抗力」「非慣性系での慣性力」に頭を悩ませますが、床からの座標 $X$ と斜面上の距離 $s$ で $T$ と $V$ を書くだけで、$X$ が循環座標（水平運動量保存！）であることまで一目で分かります。",
      svg: `
        <svg viewBox="0 0 320 230" width="320" height="230" role="img" aria-label="動く斜面上の質点の一般化座標Xとsの図解">
          <line x1="25" y1="185" x2="295" y2="185" stroke="currentColor" stroke-opacity="0.4" stroke-width="2.5"/>
          <polygon points="85,185 245,185 85,78" fill="#1a4b84" fill-opacity="0.14" stroke="#1a4b84" stroke-width="2.4"/>
          <text x="115" y="164" fill="#1a4b84" font-family="serif" font-style="italic" font-size="17" font-weight="700">M</text>
          <text x="206" y="177" fill="currentColor" font-family="serif" font-style="italic" font-size="14">α</text>
          <rect x="148" y="102" width="24" height="18" rx="3" transform="rotate(33.7 160 111)" fill="#cc4821"/>
          <text x="172" y="96" fill="#cc4821" font-family="serif" font-style="italic" font-size="15" font-weight="700">m</text>
          <line x1="88" y1="68" x2="152" y2="110" stroke="#cc4821" stroke-width="2" stroke-dasharray="4 3"/>
          <text x="124" y="80" fill="#cc4821" font-family="serif" font-style="italic" font-size="16" font-weight="700">s</text>
          <line x1="35" y1="205" x2="85" y2="205" stroke="#1d7a6e" stroke-width="2.2"/>
          <polygon points="85,205 77,201 77,209" fill="#1d7a6e"/>
          <text x="53" y="222" fill="#1d7a6e" font-family="serif" font-style="italic" font-size="15" font-weight="700">X</text>
          <text x="145" y="216" fill="currentColor" fill-opacity="0.65" font-size="12">自由度 2：斜面位置 X と滑走距離 s</text>
        </svg>
      `
    },
    {
      id: "double-pendulum",
      name: "二重振り子",
      subtitle: "カオスを生む2自由度の代表系",
      cartesianVars: 4,
      cartesianLabel: "$(x_1, y_1, x_2, y_2)$ の4変数",
      constraints: 2,
      constraintEq: "$x_1^2+y_1^2=\\ell_1^2,\\; (x_2-x_1)^2+(y_2-y_1)^2=\\ell_2^2$",
      dof: 2,
      genCoords: "$q_1 = \\theta_1,\\; q_2 = \\theta_2$",
      transform: "$x_2 = \\ell_1\\sin\\theta_1 + \\ell_2\\sin\\theta_2,\\; y_2 = -\\ell_1\\cos\\theta_1 - \\ell_2\\cos\\theta_2$",
      lagrangian: "$$L = \\frac{1}{2}(m_1+m_2)\\ell_1^2\\dot{\\theta}_1^2 + \\frac{1}{2}m_2\\ell_2^2\\dot{\\theta}_2^2 + m_2\\ell_1\\ell_2\\dot{\\theta}_1\\dot{\\theta}_2\\cos(\\theta_1-\\theta_2) + (m_1+m_2)g\\ell_1\\cos\\theta_1 + m_2g\\ell_2\\cos\\theta_2$$",
      advantage:
        "2本の棒それぞれの張力 $T_1, T_2$ をベクトル分解して連立するのは至難の業ですが、ラグランジアンを書けば機械的な微分だけで正確な非線形運動方程式が導出できます（第6章ラボで動かして実験できます）。",
      svg: `
        <svg viewBox="0 0 320 230" width="320" height="230" role="img" aria-label="二重振り子の一般化座標θ1とθ2の図解">
          <line x1="90" y1="24" x2="230" y2="24" stroke="currentColor" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/>
          <line x1="160" y1="24" x2="160" y2="120" stroke="currentColor" stroke-opacity="0.22" stroke-dasharray="4 4"/>
          <line x1="205" y1="108" x2="205" y2="195" stroke="currentColor" stroke-opacity="0.22" stroke-dasharray="4 4"/>
          <line x1="160" y1="24" x2="205" y2="108" stroke="#1a4b84" stroke-width="3"/>
          <line x1="205" y1="108" x2="148" y2="184" stroke="#1d7a6e" stroke-width="3"/>
          <circle cx="160" cy="24" r="4" fill="currentColor"/>
          <circle cx="205" cy="108" r="11" fill="#1a4b84"/>
          <circle cx="148" cy="184" r="12" fill="#cc4821"/>
          <text x="170" y="75" fill="#1a4b84" font-family="serif" font-style="italic" font-size="15" font-weight="700">θ₁</text>
          <text x="179" y="158" fill="#cc4821" font-family="serif" font-style="italic" font-size="15" font-weight="700">θ₂</text>
          <text x="220" y="112" fill="#1a4b84" font-family="serif" font-style="italic" font-size="14">m₁</text>
          <text x="118" y="189" fill="#cc4821" font-family="serif" font-style="italic" font-size="14">m₂</text>
          <text x="45" y="218" fill="currentColor" fill-opacity="0.65" font-size="12">2つの角度 (θ₁, θ₂) だけで複雑なカオス運動を完全に記述</text>
        </svg>
      `
    },
    {
      id: "spherical",
      name: "球面振り子",
      subtitle: "3次元空間の球面上に束縛された質点",
      cartesianVars: 3,
      cartesianLabel: "$(x, y, z)$ の3変数",
      constraints: 1,
      constraintEq: "$x^2 + y^2 + z^2 - \\ell^2 = 0$",
      dof: 2,
      genCoords: "$q_1 = \\theta,\\; q_2 = \\phi$",
      transform: "$x = \\ell\\sin\\theta\\cos\\phi,\\; y = \\ell\\sin\\theta\\sin\\phi,\\; z = -\\ell\\cos\\theta$",
      lagrangian: "$$L = \\frac{1}{2}m\\ell^2\\left(\\dot{\\theta}^2 + \\sin^2\\theta\\,\\dot{\\phi}^2\\right) + mg\\ell\\cos\\theta$$",
      advantage:
        "3次元運動でも方位角 $\\phi$ がラグランジアンに陽に含まれない（循環座標）ため、鉛直軸まわりの角運動量 $p_\\phi = m\\ell^2\\sin^2\\theta\\,\\dot{\\phi} = \\text{const.}$ が直ちに導かれます。",
      svg: `
        <svg viewBox="0 0 320 230" width="320" height="230" role="img" aria-label="球面振り子の一般化座標θとφの図解">
          <circle cx="160" cy="112" r="78" fill="none" stroke="#1a4b84" stroke-opacity="0.2" stroke-width="1.5"/>
          <ellipse cx="160" cy="150" rx="68" ry="18" fill="#1d7a6e" fill-opacity="0.08" stroke="#1d7a6e" stroke-dasharray="4 3" stroke-width="1.5"/>
          <line x1="160" y1="34" x2="160" y2="200" stroke="currentColor" stroke-opacity="0.25" stroke-dasharray="4 4"/>
          <line x1="160" y1="112" x2="215" y2="158" stroke="#1a4b84" stroke-width="2.8"/>
          <circle cx="160" cy="112" r="4" fill="currentColor"/>
          <circle cx="215" cy="158" r="11" fill="#cc4821"/>
          <text x="172" y="144" fill="#1a4b84" font-family="serif" font-style="italic" font-size="15" font-weight="700">θ</text>
          <text x="122" y="164" fill="#1d7a6e" font-family="serif" font-style="italic" font-size="15" font-weight="700">φ</text>
          <text x="58" y="216" fill="currentColor" fill-opacity="0.65" font-size="12">球面座標 (θ, φ) で 3次元空間の対称性が露わになる</text>
        </svg>
      `
    }
  ];

  /* ------------------------------------------------------------------------
     Chapter 3: Lagrangian Mechanics Worked Examples
     ------------------------------------------------------------------------ */
  const LAGRANGE_EXAMPLES = [
    {
      id: "kepler",
      title: "極座標の中心力場（ケプラー問題）",
      badge: "循環座標と角運動量保存",
      setup: "太陽（原点）の引力を受けて平面内を運動する質量 $m$ の惑星を極座標 $(r, \\theta)$ で記述します。",
      lagrangian: "$$L(r, \\dot{r}, \\dot{\\theta}) = \\frac{1}{2}m\\left(\\dot{r}^2 + r^2\\dot{\\theta}^2\\right) - V(r), \\qquad V(r) = -\\frac{GMm}{r}$$",
      steps: [
        "角度 $\\theta$ について $\\frac{\\partial L}{\\partial \\theta} = 0$（循環座標！）なので、直ちに角運動量保存則 $p_\\theta = \\frac{\\partial L}{\\partial \\dot{\\theta}} = mr^2\\dot{\\theta} = \\ell = \\text{const.}$ が得られます（ケプラーの第2法則：面積速度一定！）。",
        "動径 $r$ のオイラー–ラグランジュ方程式より $m\\ddot{r} - mr\\dot{\\theta}^2 = -\\frac{dV}{dr}$。遠心力項 $mr\\dot{\\theta}^2$ が座標変換の手計算なしに自動で出現します！",
        "$\\dot{\\theta} = \\frac{\\ell}{mr^2}$ を代入すると $m\\ddot{r} = -\\frac{d}{dr}\\left(V(r) + \\frac{\\ell^2}{2mr^2}\\right)$ となり、2次元問題が1次元の「有効ポテンシャル」問題に帰着します。"
      ],
      takeaway: "極座標の加速度公式を丸暗記しなくても、スカラー量 $T = \\frac{1}{2}m(\\dot{r}^2 + r^2\\dot{\\theta}^2)$ を微分するだけで遠心力とコリオリ力に相当する項が自動的に現れます。"
    },
    {
      id: "pendulum-ex",
      title: "単振り子から二重振り子へ",
      badge: "束縛力の完全消去",
      setup: "支点から長さ $\\ell$ の軽い剛体棒で吊るされた単振り子と、その先に2本目の振り子を繋いだ二重振り子。",
      lagrangian: "$$L_{\\text{single}} = \\frac{1}{2}m\\ell^2\\dot{\\theta}^2 + mg\\ell\\cos\\theta$$",
      steps: [
        "一般化運動量は $p_\\theta = \\frac{\\partial L}{\\partial \\dot{\\theta}} = m\\ell^2\\dot{\\theta}$（支点まわりの角運動量）。",
        "一般化力は $Q_\\theta = \\frac{\\partial L}{\\partial \\theta} = -mg\\ell\\sin\\theta$（重力のトルク）。",
        "オイラー–ラグランジュ方程式 $\\frac{d}{dt}(m\\ell^2\\dot{\\theta}) - (-mg\\ell\\sin\\theta) = 0$ より、$\\ddot{\\theta} + \\frac{g}{\\ell}\\sin\\theta = 0$ が即座に完成します。二重振り子でも全く同じ手順で2本の連立方程式が出ます。"
      ],
      takeaway: "「張力 $T$ の向きと大きさ」を一度も考える必要がありません。これがホロノミック束縛に対するラグランジュ力学の圧倒的な強みです。"
    },
    {
      id: "wedge-ex",
      title: "滑らかに動く斜面（くさび）上の質点",
      badge: "連成系・反作用の自動処理",
      setup: "摩擦のない水平な床の上を自由に動く質量 $M$・傾角 $\\alpha$ の斜面の上を、質量 $m$ の質点が滑り落ちる問題。",
      lagrangian: "$$L = \\frac{1}{2}(M+m)\\dot{X}^2 + \\frac{1}{2}m\\dot{s}^2 + m\\dot{X}\\dot{s}\\cos\\alpha + mgs\\sin\\alpha$$",
      steps: [
        "床座標 $X$ は $L$ に陽に含まれないため、$\\frac{d}{dt}\\bigl((M+m)\\dot{X} + m\\dot{s}\\cos\\alpha\\bigr) = 0$（系全体の水平運動量保存）。",
        "斜面に沿った座標 $s$ の方程式より $m\\ddot{s} + m\\ddot{X}\\cos\\alpha = mg\\sin\\alpha$。",
        "2式を連立して $\\ddot{X}$ を消去すると、斜面の加速度 $\\ddot{X} = -\\frac{mg\\sin\\alpha\\cos\\alpha}{M + m\\sin^2\\alpha}$ が垂直抗力 $N$ を一切書かずに求まります！"
      ],
      takeaway: "「斜面が動くから非慣性系だ…」と慣性力を書き足すミスが起きません。静止系での速度の2乗からスカラー $T$ を作れば、見かけの力はすべて自動計算されます。"
    },
    {
      id: "em-particle",
      title: "電磁場中の荷電粒子（ローレンツ力）",
      badge: "速度依存ポテンシャル",
      setup: "スカラーポテンシャル $\\phi(\\mathbf{r}, t)$ とベクトルポテンシャル $\\mathbf{A}(\\mathbf{r}, t)$ の中を動く電荷 $q$・質量 $m$ の粒子。",
      lagrangian: "$$L(\\mathbf{r}, \\dot{\\mathbf{r}}, t) = \\frac{1}{2}m\\dot{\\mathbf{r}}^2 - q\\phi(\\mathbf{r}, t) + q\\dot{\\mathbf{r}}\\cdot\\mathbf{A}(\\mathbf{r}, t)$$",
      steps: [
        "正準運動量（一般化運動量）は $\\mathbf{p} = \\frac{\\partial L}{\\partial \\dot{\\mathbf{r}}} = m\\dot{\\mathbf{r}} + q\\mathbf{A}$ となり、機械的運動量 $m\\mathbf{v}$ に電磁場の項 $q\\mathbf{A}$ が加わります。",
        "オイラー–ラグランジュ方程式の左辺 $\\frac{d}{dt}(m\\dot{x} + qA_x)$ を展開し、右辺 $\\frac{\\partial L}{\\partial x} = -q\\frac{\\partial \\phi}{\\partial x} + q\\dot{\\mathbf{r}}\\cdot\\frac{\\partial \\mathbf{A}}{\\partial x}$ と等置します。",
        "$\\mathbf{E} = -\\nabla\\phi - \\frac{\\partial \\mathbf{A}}{\\partial t}$、$\\mathbf{B} = \\nabla\\times\\mathbf{A}$ を用いて整理すると、見事にローレンツ力の法則 $m\\ddot{\\mathbf{r}} = q(\\mathbf{E} + \\dot{\\mathbf{r}}\\times\\mathbf{B})$ が現れます！"
      ],
      takeaway: "保存力だけでなく、磁場のように速度に依存する力もラグランジュ形式で扱えます。しかも正準運動量 $\\mathbf{p} - q\\mathbf{A}$ はそのまま量子力学の「最小結合（アハラノフ–ボーム効果）」へ直結します。"
    }
  ];

  /* ------------------------------------------------------------------------
     Chapter 4: Noether's Theorem Symmetry <-> Conservation Map
     ------------------------------------------------------------------------ */
  const NOETHER_ITEMS = [
    {
      id: "time",
      symmetry: "時間並進対称性",
      conservation: "エネルギー保存則",
      english: "Time Translation Symmetry → Conservation of Energy",
      transform: "$t \\longrightarrow t + \\varepsilon$",
      condition: "$\\displaystyle \\frac{\\partial L}{\\partial t} = 0$（物理法則が昨日も今日も明日も変わらない）",
      charge: "$$H = \\sum_{i=1}^{n} \\frac{\\partial L}{\\partial \\dot{q}_i}\\dot{q}_i - L = \\text{const.}$$",
      proof:
        "ラグランジアンの時間全微分 $$\\frac{dL}{dt} = \\sum_i \\left(\\frac{\\partial L}{\\partial q_i}\\dot{q}_i + \\frac{\\partial L}{\\partial \\dot{q}_i}\\ddot{q}_i\\right) + \\frac{\\partial L}{\\partial t}$$ にオイラー–ラグランジュ方程式 $\\frac{\\partial L}{\\partial q_i} = \\frac{d}{dt}\\frac{\\partial L}{\\partial \\dot{q}_i}$ を代入すると、$$\\frac{d}{dt}\\left(\\sum_i p_i\\dot{q}_i - L\\right) = -\\frac{\\partial L}{\\partial t}$$ となります。よって $L$ が時刻 $t$ を陽に含まなければ $H$（エネルギー関数）は厳密に保存します。",
      intuition:
        "実験室で「今日落としたリンゴ」と「明日同じ条件で落としたリンゴ」が同じ法則に従うこと—つまり<strong>時間の一様性</strong>こそが、エネルギー保存則の正体です。逆に宇宙膨張のように時空そのものが時間変化すると、グローバルなエネルギー保存則は自明ではなくなります。"
    },
    {
      id: "space",
      symmetry: "空間並進対称性",
      conservation: "運動量保存則",
      english: "Spatial Translation Symmetry → Conservation of Linear Momentum",
      transform: "$\\mathbf{r}_a \\longrightarrow \\mathbf{r}_a + \\boldsymbol{\\varepsilon}$",
      condition: "$\\displaystyle \\sum_a \\frac{\\partial L}{\\partial \\mathbf{r}_a} = \\mathbf{0}$（系全体を平行移動してもポテンシャルが変わらない）",
      charge: "$$\\mathbf{P} = \\sum_a \\frac{\\partial L}{\\partial \\dot{\\mathbf{r}}_a} = \\sum_a m_a \\dot{\\mathbf{r}}_a = \\text{const.}$$",
      proof:
        "相互作用ポテンシャルが粒子間の相対距離 $V(|\\mathbf{r}_a - \\mathbf{r}_b|)$ のみに依存するとき、全粒子を同じベクトル $\\boldsymbol{\\varepsilon}$ だけ動かしても $L$ は不変です。ネーターの定理より、変換の生成方向に対応する全運動量 $\\mathbf{P}$ が保存します。",
      intuition:
        "「東京で行った衝突実験」と「宇宙の彼方で行った同じ衝突実験」が同じ結果になること—すなわち<strong>空間の一様性</strong>が運動量保存則（作用・反作用の法則）を生み出しています。"
    },
    {
      id: "rotation",
      symmetry: "空間回転対称性",
      conservation: "角運動量保存則",
      english: "Rotational Symmetry → Conservation of Angular Momentum",
      transform: "$\\mathbf{r}_a \\longrightarrow \\mathbf{r}_a + \\delta\\boldsymbol{\\phi} \\times \\mathbf{r}_a$",
      condition: "$\\delta L = 0$（系全体をどの向きに回転させても物理法則が変わらない）",
      charge: "$$\\mathbf{L} = \\sum_a \\mathbf{r}_a \\times \\mathbf{p}_a = \\text{const.}$$",
      proof:
        "微小回転 $\\delta \\mathbf{r}_a = \\delta\\boldsymbol{\\phi} \\times \\mathbf{r}_a$ に対するネーター保存量 $$\\sum_a \\mathbf{p}_a \\cdot (\\delta\\boldsymbol{\\phi} \\times \\mathbf{r}_a) = \\delta\\boldsymbol{\\phi} \\cdot \\sum_a (\\mathbf{r}_a \\times \\mathbf{p}_a)$$ が任意の回転軸 $\\delta\\boldsymbol{\\phi}$ について一定となるため、角運動量ベクトル $\\mathbf{L}$ の3成分すべてが保存します。",
      intuition:
        "宇宙には特別な「上」や「北」という絶対的な方角が存在しないこと—<strong>空間の等方性</strong>が、惑星の面積速度一定やフィギュアスケーターのスピン加速（角運動量保存）を支配しています。"
    },
    {
      id: "gauge",
      symmetry: "内部位相（ゲージ）対称性",
      conservation: "電荷保存則",
      english: "U(1) Phase / Gauge Symmetry → Conservation of Electric Charge",
      transform: "$\\psi(\\mathbf{r}, t) \\longrightarrow e^{i\\alpha}\\psi(\\mathbf{r}, t)$",
      condition: "複素場（波動関数）の位相を回しても作用 $S = \\int \\mathcal{L}\\,d^4x$ が不変",
      charge: "$$Q = \\int j^0\\,d^3x = \\text{const.}, \\qquad \\partial_\\mu j^\\mu = 0$$",
      proof:
        "ネーターの定理は質点力学にとどまらず、場の理論のラグランジアン密度 $\\mathcal{L}(\\psi, \\partial_\\mu \\psi)$ にもそのまま適用できます。$U(1)$ 位相回転対称性から連続の式 $\\partial_t \\rho + \\nabla\\cdot\\mathbf{j} = 0$（電荷保存）が、さらに局所ゲージ不変性の要請から電磁場（光子）の存在そのものが導かれます。",
      intuition:
        "素粒子物理学の標準模型では、「まず対称性ありき」でラグランジアンを設計します。ネーターの定理は、古典力学の美しい定理であるだけでなく、現代の素粒子論の羅針盤なのです。"
    }
  ];

  /* ------------------------------------------------------------------------
     Chapter 7: Common Misconceptions & Pitfalls
     ------------------------------------------------------------------------ */
  const PITFALLS = [
    {
      myth: "誤解 1：「最小作用の原理」だから、作用 S は必ず最小値になる",
      truth: "正確には「停留作用の原理（δS = 0）」",
      detail:
        "多くの短い時間区間では作用 $S$ は確かに極小値をとりますが、共役点（焦点）を超える長い軌道（例：球面上の大円を半周以上進む場合や調和振動子の半周期超）では、作用は最小値ではなく「鞍点（極値ではない停留点）」になります。物理法則の本質は1次変分がゼロ（$\\delta S = 0$）であることです。"
    },
    {
      myth: "誤解 2：ラグランジアンはいつでも L = T − V と書ける",
      truth: "L = T − V は「自然系（保存力・非相対論）」の特例",
      detail:
        "電磁場中の荷電粒子では $L = \\frac{1}{2}m\\mathbf{v}^2 - q\\phi + q\\mathbf{v}\\cdot\\mathbf{A}$ となり、特殊相対論の自由粒子では $L = -mc^2\\sqrt{1 - v^2/c^2}$ です。ラグランジアンの本質は「変分 $\\delta\\int L\\,dt = 0$ が正しい運動方程式を与えるスカラー関数」であることです。"
    },
    {
      myth: "誤解 3：ハミルトニアン H は常に全エネルギー T + V に等しい",
      truth: "時間依存する束縛条件があると H ≠ T + V になる",
      detail:
        "たとえば「一定速度で回転する針金の上を滑るビーズ」のように、直交座標と一般化座標の変換に時刻 $t$ が陽に含まれる（レオノミック束縛）場合、ハミルトニアン $H = \\sum p_i\\dot{q}_i - L$ は保存しても、静止系から見た全エネルギー $T + V$ とは一致しません（$H$ は回転系での有効エネルギーになります）。"
    },
    {
      myth: "誤解 4：一般化運動量 p はいつでも「質量 × 速度」である",
      truth: "p_i = ∂L / ∂q̇_i は座標の選び方や場によって姿を変える",
      detail:
        "角度座標 $\\theta$ に対応する一般化運動量 $p_\\theta = mr^2\\dot{\\theta}$ は「角運動量」であり、電磁場中の正準運動量は $\\mathbf{p} = m\\mathbf{v} + q\\mathbf{A}$ とベクトルポテンシャルを含みます。次元すら通常の運動量と異なるのが普通です。"
    },
    {
      myth: "誤解 5：∂L / ∂q̇ の計算で q̇ を q の関数と思って微分してしまう",
      truth: "L(q, q̇, t) の偏微分では q と q̇ は完全に独立な別変数",
      detail:
        "初学者で最も多い計算ミスです。$\\frac{\\partial L}{\\partial q}$ をとるときは $\\dot{q}$ を定数とみなし、$\\frac{\\partial L}{\\partial \\dot{q}}$ をとるときは $q$ を定数とみなします。時間微分 $\\frac{d}{dt}$ を行う段階になって初めて、$q(t)$ と $\\dot{q}(t)$ が時間の関数であることを思い出して連鎖律を適用します。"
    },
    {
      myth: "誤解 6：解析力学を使うと、垂直抗力や張力は二度と求められない",
      truth: "「ラグランジュの未定乗数法」で束縛力もスマートに求まる",
      detail:
        "束縛条件 $f(q) = 0$ をあえて消去せず、$L' = L + \\lambda(t) f(q)$ としてオイラー–ラグランジュ方程式を立てると、未定乗数 $\\lambda(t)$ から束縛力そのもの（例：ジェットコースターがレールから離れる瞬間の垂直抗力 $N = 0$ の点）を精密に計算できます。"
    }
  ];

  /* ------------------------------------------------------------------------
     Chapter 8: 16-Question Multiple Choice Quiz
     ------------------------------------------------------------------------ */
  const QUIZ_QUESTIONS = [
    // Category: lagrange (4)
    {
      id: 1,
      category: "lagrange",
      categoryLabel: "変分・ラグランジュ",
      question: "3次元空間で、長さ一定の軽い棒で繋がれた2つの質点（剛体ダンベル）の自由度はいくつですか？",
      options: ["3", "4", "5", "6"],
      answer: 2,
      explanation:
        "2つの質点は3次元空間で合計 $3 \\times 2 = 6$ 個の直交座標を持ちますが、2質点間の距離が一定というホロノミック束縛が1つあるため、自由度は $6 - 1 = 5$（重心の並進3＋棒の向き2）になります。"
    },
    {
      id: 2,
      category: "lagrange",
      categoryLabel: "変分・ラグランジュ",
      question: "ハミルトンの原理（最小作用の原理）において、現実の軌道が満たす数学的条件はどれですか？",
      options: [
        "すべての時刻で $L = 0$ となる",
        "端点固定のもとで作用の1次変分がゼロ（$\\delta S = \\delta \\int_{t_1}^{t_2} L\\,dt = 0$）",
        "全エネルギーの積分 $\\int (T + V)\\,dt$ が常に最大になる",
        "運動エネルギー $T$ が常にポテンシャル $V$ と等しくなる"
      ],
      answer: 1,
      explanation:
        "両端 $(q(t_1), q(t_2))$ を固定した仮想変分 $\\delta q$ に対して、作用汎関数 $S[q] = \\int_{t_1}^{t_2} L(q, \\dot{q}, t)\\,dt$ が停留（$\\delta S = 0$）になることからオイラー–ラグランジュ方程式が導かれます。"
    },
    {
      id: 3,
      category: "lagrange",
      categoryLabel: "変分・ラグランジュ",
      question: "ラグランジアン $L(q, \\dot{q}, t)$ に全時間微分 $\\frac{d}{dt}F(q, t)$ を加えて $L' = L + \\frac{dF}{dt}$ としたとき、運動方程式はどうなりますか？",
      options: [
        "まったく変わらない（同じ運動方程式を与える）",
        "右辺に新しい外力項 $\\frac{\\partial F}{\\partial q}$ が加わる",
        "エネルギー保存則が破れる",
        "自由度が1つ増える"
      ],
      answer: 0,
      explanation:
        "作用の変化は $\\Delta S = \\int_{t_1}^{t_2} \\frac{dF}{dt}\\,dt = F(q(t_2), t_2) - F(q(t_1), t_1)$ となり端点のみに依存します。変分では端点を固定（$\\delta q(t_1)=\\delta q(t_2)=0$）するため $\\delta(\\Delta S) = 0$ となり、運動方程式は完全に不変です（ラグランジアンのゲージ自由度）。"
    },
    {
      id: 4,
      category: "lagrange",
      categoryLabel: "変分・ラグランジュ",
      question: "ラグランジュの運動方程式を使う際、一般化座標の取り方について正しい記述はどれですか？",
      options: [
        "必ず直交座標 $(x, y, z)$ でなければならない",
        "極座標・曲線座標・回転座標など、独立な座標ならどんな座標でも方程式の形が変わらない（共変性）",
        "速度が光速に近い系には一切応用できない",
        "束縛力をすべて事前に計算して式に入れる必要がある"
      ],
      answer: 1,
      explanation:
        "オイラー–ラグランジュ方程式 $\\frac{d}{dt}\\frac{\\partial L}{\\partial \\dot{q}_i} - \\frac{\\partial L}{\\partial q_i} = 0$ は任意の点変換 $q \\to Q(q, t)$ に対して形を保ちます（座標変換に対する共変性）。これが解析力学最大の強みの1つです。"
    },
    // Category: noether (4)
    {
      id: 5,
      category: "noether",
      categoryLabel: "対称性・ネーター",
      question: "ラグランジアン $L$ が特定の座標 $q_k$ を陽に含まない（$\\frac{\\partial L}{\\partial q_k} = 0$）とき、$q_k$ を何と呼び、何が保存しますか？",
      options: [
        "特異座標と呼び、加速度 $\\ddot{q}_k$ が保存する",
        "循環座標（無視できる座標）と呼び、対応する一般化運動量 $p_k = \\frac{\\partial L}{\\partial \\dot{q}_k}$ が保存する",
        "正準座標と呼び、ポテンシャル $V$ が保存する",
        "束縛座標と呼び、座標 $q_k$ 自体が一定になる"
      ],
      answer: 1,
      explanation:
        "$\\frac{\\partial L}{\\partial q_k} = 0$ をオイラー–ラグランジュ方程式に代入すると $\\frac{d}{dt}\\left(\\frac{\\partial L}{\\partial \\dot{q}_k}\\right) = 0$ となり、$p_k$ が時間不変（保存量）になります。"
    },
    {
      id: 6,
      category: "noether",
      categoryLabel: "対称性・ネーター",
      question: "ネーターの定理において、「空間の回転対称性（空間の等方性）」に対応する保存則はどれですか？",
      options: [
        "エネルギー保存則",
        "運動量保存則",
        "角運動量保存則",
        "質量保存則"
      ],
      answer: 2,
      explanation:
        "時間並進対称性 → エネルギー保存、空間並進対称性 → 運動量保存、空間回転対称性 → 角運動量保存、位相（ゲージ）対称性 → 電荷保存、というのがネーターの定理の4大対応です。"
    },
    {
      id: 7,
      category: "noether",
      categoryLabel: "対称性・ネーター",
      question: "ある物理系で、時間とともに振幅が変化する外力ポテンシャル $V(x, t) = -F_0 x \\cos(\\omega t)$ が働いているとき、成り立つ記述はどれですか？",
      options: [
        "時間並進対称性が破れているため、ハミルトニアン（エネルギー）は保存しない",
        "空間並進対称性があるため、運動量が保存する",
        "オイラー–ラグランジュ方程式が使えなくなる",
        "リウヴィルの定理が破れる"
      ],
      answer: 0,
      explanation:
        "$\\frac{dH}{dt} = -\\frac{\\partial L}{\\partial t} = \\frac{\\partial V}{\\partial t} \\neq 0$ となるため、外部からエネルギーが出入りし $H$ は保存しません。なおオイラー–ラグランジュ方程式もリウヴィルの定理も時間依存ハミルトニアンでそのまま成り立ちます。"
    },
    {
      id: 8,
      category: "noether",
      categoryLabel: "対称性・ネーター",
      question: "中心力場（$V = V(r)$）を極座標 $(r, \\theta)$ で表したとき、ケプラーの第2法則（面積速度一定）を最も簡潔に説明する理由はどれですか？",
      options: [
        "動径 $r$ が循環座標だから",
        "方位角 $\\theta$ が循環座標であり、$p_\\theta = mr^2\\dot{\\theta}$ が保存するから",
        "重力が逆2乗則のときだけ角運動量が保存するから",
        "軌道が必ず楕円になるから"
      ],
      answer: 1,
      explanation:
        "ポテンシャルが $r$ のみの関数であれば（逆2乗則に限らずどんな中心力でも！）$\\theta$ が循環座標となり、$mr^2\\dot{\\theta} = \\text{const.}$ すなわち面積速度 $\\frac{1}{2}r^2\\dot{\\theta}$ が一定になります。"
    },
    // Category: hamilton (4)
    {
      id: 9,
      category: "hamilton",
      categoryLabel: "ハミルトン・位相空間",
      question: "ラグランジアン $L(q, \\dot{q}, t)$ からハミルトニアン $H(q, p, t) = \\sum_i p_i \\dot{q}_i - L$ へ移る数学的変換の名前は何ですか？",
      options: [
        "フーリエ変換",
        "ラプラス変換",
        "ルジャンドル変換",
        "ローレンツ変換"
      ],
      answer: 2,
      explanation:
        "独立変数を速度 $\\dot{q}$ から共役運動量 $p = \\partial L / \\partial \\dot{q}$ へ入れ替える操作を「ルジャンドル変換」と呼びます。熱力学で内部エネルギー $U$ からヘルムホルツ自由エネルギー $F = U - TS$ を作る変換と全く同じ数学構造です。"
    },
    {
      id: 10,
      category: "hamilton",
      categoryLabel: "ハミルトン・位相空間",
      question: "ハミルトンの正準方程式として正しいペアはどれですか？",
      options: [
        "$\\dot{q}_i = \\frac{\\partial H}{\\partial p_i},\\quad \\dot{p}_i = -\\frac{\\partial H}{\\partial q_i}$",
        "$\\dot{q}_i = -\\frac{\\partial H}{\\partial p_i},\\quad \\dot{p}_i = \\frac{\\partial H}{\\partial q_i}$",
        "$\\dot{q}_i = \\frac{\\partial H}{\\partial q_i},\\quad \\dot{p}_i = \\frac{\\partial H}{\\partial p_i}$",
        "$\\ddot{q}_i = -\\frac{\\partial H}{\\partial q_i},\\quad \\ddot{p}_i = \\frac{\\partial H}{\\partial p_i}$"
      ],
      answer: 0,
      explanation:
        "位置の時間変化は $\\dot{q}_i = +\\partial H / \\partial p_i$、運動量の時間変化はマイナス符号がついて $\\dot{p}_i = -\\partial H / \\partial q_i$（$F = -\\nabla V$ の一般化！）となります。"
    },
    {
      id: 11,
      category: "hamilton",
      categoryLabel: "ハミルトン・位相空間",
      question: "リウヴィルの定理（Liouville's Theorem）が主張する位相空間の性質として正しいものはどれですか？",
      options: [
        "時間が経つと位相空間の体積は必ず0に収縮する",
        "ハミルトン流に沿って動く位相空間内の領域の体積（2次元なら面積）は時間とともに保存される",
        "位相空間内の軌道同士は必ずどこかで交差する",
        "運動エネルギーとポテンシャルエネルギーは常に等しくなる"
      ],
      answer: 1,
      explanation:
        "位相流の速度場 $(\\dot{q}, \\dot{p})$ の発散が $\\sum_i \\left(\\frac{\\partial \\dot{q}_i}{\\partial q_i} + \\frac{\\partial \\dot{p}_i}{\\partial p_i}\\right) = \\sum_i \\left(\\frac{\\partial^2 H}{\\partial q_i \\partial p_i} - \\frac{\\partial^2 H}{\\partial p_i \\partial q_i}\\right) = 0$ となるため、位相流体は非圧縮であり体積が厳密に保存されます。"
    },
    {
      id: 12,
      category: "hamilton",
      categoryLabel: "ハミルトン・位相空間",
      question: "大振幅の単振り子の位相空間 $(q, p)$ において、振動運動（閉軌道）と回転運動（開軌道）を隔てる境界曲線を何と呼びますか？",
      options: [
        "サイクロイド",
        "セパラトリクス（分離線）",
        "測地線",
        "カテナリー"
      ],
      answer: 1,
      explanation:
        "振り子がちょうど真上（不安定平衡点 $\\theta = \\pm\\pi$）で静止する臨界エネルギー $E = mg\\ell$ の軌道をセパラトリクスと呼び、位相空間のトポロジーを質的に異なる運動領域へ分割します。"
    },
    // Category: advanced (4)
    {
      id: 13,
      category: "advanced",
      categoryLabel: "発展・現代物理",
      question: "基本ポアソン括弧 $\\{q_i, p_j\\}$ の値として正しいものはどれですか？",
      options: [
        "$0$",
        "$\\delta_{ij}$（クロネッカーのデルタ）",
        "$-\\delta_{ij}$",
        "$i\\hbar\\delta_{ij}$"
      ],
      answer: 1,
      explanation:
        "定義 $\\{f, g\\} = \\sum_k (\\frac{\\partial f}{\\partial q_k}\\frac{\\partial g}{\\partial p_k} - \\frac{\\partial f}{\\partial p_k}\\frac{\\partial g}{\\partial q_k})$ より、$\\{q_i, p_j\\} = \\delta_{ij}$、$\\{q_i, q_j\\} = \\{p_i, p_j\\} = 0$ です。これを量子化すると $[\\hat{q}_i, \\hat{p}_j] = i\\hbar\\delta_{ij}$ になります。"
    },
    {
      id: 14,
      category: "advanced",
      categoryLabel: "発展・現代物理",
      question: "物理量 $f(q, p)$ が時刻 $t$ を陽に含まないとき、$f$ が保存量（運動の定数）であるための必要十分条件はどれですか？",
      options: [
        "$\\{f, H\\} = 0$（ハミルトニアンとのポアソン括弧がゼロ）",
        "$\\{f, H\\} = 1$",
        "$f + H = 0$",
        "$\\frac{\\partial f}{\\partial q} = \\frac{\\partial f}{\\partial p}$"
      ],
      answer: 0,
      explanation:
        "任意の物理量の時間微分は $\\frac{df}{dt} = \\{f, H\\} + \\frac{\\partial f}{\\partial t}$ です。よって $\\frac{\\partial f}{\\partial t} = 0$ のとき、$\\{f, H\\} = 0$ が保存則の条件となります。"
    },
    {
      id: 15,
      category: "advanced",
      categoryLabel: "発展・現代物理",
      question: "中心力ポテンシャル $V(r) \\propto r^k$ のうち、すべての束縛軌道が厳密に閉じた曲線になる（ベルトランの定理）2つの法則はどれですか？",
      options: [
        "万有引力（$r^{-1}$）と 3次元調和振動子（$r^2$）",
        "万有引力（$r^{-1}$）と 逆3乗力（$r^{-2}$）",
        "対数ポテンシャル（$\\ln r$）と 4乗ポテンシャル（$r^4$）",
        "すべてのべき乗ポテンシャルで軌道は閉じる"
      ],
      answer: 0,
      explanation:
        "ベルトランの定理により、任意の初期条件の束縛軌道が歳差運動せずに閉じるのは $V(r) = -k/r$（ケプラー問題）と $V(r) = \\frac{1}{2}kr^2$（等方調和振動子）の2つだけです。第6章のケプラー・ラボで $r^{-n}$ の指数を変えると、$n \\neq 1$ で軌道が花模様に回転（歳差運動）する様子を観察できます！"
    },
    {
      id: 16,
      category: "advanced",
      categoryLabel: "発展・現代物理",
      question: "ファインマンの経路積分において、古典力学の「最小作用の原理」はどのように説明されますか？",
      options: [
        "量子粒子は最初から最小作用の経路しか通れないと仮定している",
        "すべての可能な経路に $e^{iS/\\hbar}$ の振幅を足し合わせると、$\\hbar \\to 0$ 極限で作用が停留する経路の近くだけ位相が揃って強め合う",
        "観測するたびに作用がゼロにリセットされる",
        "最小作用の原理は量子力学では完全に否定される"
      ],
      answer: 1,
      explanation:
        "停留点から離れた経路では作用 $S$ が急激に変化するため位相 $e^{iS/\\hbar}$ が激しく振動して互いに打ち消し合います。一方 $\\delta S = 0$ の近傍では位相が揃って建設的に干渉するため、古典極限で自然に最小作用の経路が浮かび上がるのです。"
    }
  ];

  /* ------------------------------------------------------------------------
     Chapter 8: Glossary (30 Terms)
     ------------------------------------------------------------------------ */
  const GLOSSARY_TERMS = [
    { term: "解析力学", en: "Analytical Mechanics", cat: "基本", def: "エネルギー（スカラー量）と変分原理を軸に、座標系に依存しない普遍的な形で力学を定式化する理論体系。ラグランジュ力学とハミルトン力学の2本柱からなる。" },
    { term: "一般化座標", en: "Generalized Coordinates (q_i)", cat: "基本", def: "束縛条件を自動的に満たすように選んだ、系の配置を一意に決める独立な変数群。長さだけでなく角度や面積なども自由に選べる。" },
    { term: "自由度", en: "Degrees of Freedom", cat: "基本", def: "系の配置を完全に指定するのに必要な独立座標の最小個数。$N$ 個の質点に $k$ 個のホロノミック束縛があれば、3次元空間での自由度は $3N - k$。" },
    { term: "ホロノミック束縛", en: "Holonomic Constraint", cat: "基本", def: "座標と時刻のみの関係式 $f(q_1, \\dots, q_n, t) = 0$ で表せる束縛条件。剛体棒や曲面上の拘束などが該当し、自由度を直接減らせる。" },
    { term: "仮想変位", en: "Virtual Displacement (δr)", cat: "基本", def: "時刻を止めたまま、束縛条件に反しない範囲で思考実験的に与える微小な位置のずれ。実際の時間経過に伴う変位 $d\\mathbf{r}$ と区別される。" },
    { term: "ダランベールの原理", en: "D'Alembert's Principle", cat: "基本", def: "「慣性力 $-m\\ddot{\\mathbf{r}}$ を含めた力と束縛力の釣り合いにおいて、束縛力の仮想仕事はゼロ」という原理。ニュートン力学とラグランジュ力学を繋ぐ橋渡し。" },
    { term: "作用（作用積分）", en: "Action Functional (S)", cat: "ラグランジュ", def: "ラグランジアンを時間積分した汎関数 $S[q] = \\int_{t_1}^{t_2} L(q, \\dot{q}, t)\\,dt$。次元は「エネルギー × 時間」（プランク定数 $\\hbar$ と同じ次元！）。" },
    { term: "最小作用の原理", en: "Principle of Stationary Action", cat: "ラグランジュ", def: "ハミルトンの原理とも呼ばれる。物理系は両端固定の仮想経路のうち、作用 $S$ が停留（$\\delta S = 0$）となる経路を実現するという自然界の指導原理。" },
    { term: "汎関数", en: "Functional", cat: "ラグランジュ", def: "「関数（経路 $q(t)$）」を入力として受け取り、「1つの実数（作用 $S$）」を返す写像。通常の関数が数→数であるのに対し、関数→数へと拡張したもの。" },
    { term: "ラグランジアン", en: "Lagrangian (L)", cat: "ラグランジュ", def: "系の力学をすべて内包するスカラー関数。非相対論的な保存系では $L = T - V$（運動エネルギー引くポテンシャルエネルギー）。" },
    { term: "オイラー–ラグランジュ方程式", en: "Euler–Lagrange Equation", cat: "ラグランジュ", def: "$\\frac{d}{dt}\\left(\\frac{\\partial L}{\\partial \\dot{q}_i}\\right) - \\frac{\\partial L}{\\partial q_i} = 0$。変分原理 $\\delta S = 0$ から導かれる、任意の座標系で不変な運動方程式。" },
    { term: "一般化運動量", en: "Generalized / Canonical Momentum", cat: "ラグランジュ", def: "$p_i = \\frac{\\partial L}{\\partial \\dot{q}_i}$ で定義される運動量の拡張概念。角度座標なら角運動量、電磁場中なら $m\\mathbf{v} + q\\mathbf{A}$ となる。" },
    { term: "循環座標", en: "Cyclic / Ignorable Coordinate", cat: "対称性", def: "ラグランジアン $L$ に陽に現れない座標 $q_k$（$\\partial L / \\partial q_k = 0$）。対応する一般化運動量 $p_k$ が自動的に保存量となる。" },
    { term: "ラグランジュの未定乗数法", en: "Lagrange Multipliers", cat: "ラグランジュ", def: "束縛条件 $f(q) = 0$ に未定乗数 $\\lambda(t)$ を掛けてラグランジアンに加える手法。運動方程式と同時に未知の束縛力（垂直抗力・張力）も求められる。" },
    { term: "配位空間", en: "Configuration Space", cat: "ラグランジュ", def: "一般化座標 $(q_1, \\dots, q_n)$ が張る $n$ 次元空間（多様体）。系の瞬間的な「形（配置）」がこの空間上の1点で表される。" },
    { term: "最速降下曲線", en: "Brachistochrone Curve", cat: "ラグランジュ", def: "重力下で2点間を最も短い時間で滑り落ちる曲線。1696年にヨハン・ベルヌーイが提起し、変分法によって解がサイクロイドであることが示された。" },
    { term: "ネーターの定理", en: "Noether's Theorem", cat: "対称性", def: "作用の連続的対称性1つにつき必ず1つの保存則が存在することを証明した定理（1918年）。エネルギー・運動量・角運動量・電荷の保存則を統一的に説明する。" },
    { term: "ルジャンドル変換", en: "Legendre Transformation", cat: "ハミルトン", def: "変数 $\\dot{q}$ を勾配 $p = \\partial L / \\partial \\dot{q}$ に置き換える双対変換 $H = \\sum p_i\\dot{q}_i - L$。ラグランジュ形式からハミルトン形式へ移行する鍵。" },
    { term: "ハミルトニアン", en: "Hamiltonian (H)", cat: "ハミルトン", def: "座標 $q$ と運動量 $p$ の関数 $H(q, p, t)$。時間依存のない標準的な系では全エネルギー $T + V$ に等しく、位相空間の時間発展を生成する。" },
    { term: "ハミルトンの正準方程式", en: "Hamilton's Canonical Equations", cat: "ハミルトン", def: "$\\dot{q}_i = \\frac{\\partial H}{\\partial p_i},\\; \\dot{p}_i = -\\frac{\\partial H}{\\partial q_i}$。$n$ 本の2階微分方程式を、$2n$ 本の対称な1階微分方程式へと書き換えた基礎方程式。" },
    { term: "位相空間", en: "Phase Space", cat: "ハミルトン", def: "一般化座標 $q_i$ と一般化運動量 $p_i$ をすべて独立な軸にとった $2n$ 次元空間。任意の1点が決まれば未来と過去の軌道が一意に定まる。" },
    { term: "リウヴィルの定理", en: "Liouville's Theorem", cat: "ハミルトン", def: "ハミルトン流に従って時間発展する位相空間内の領域は、形が歪んでもその体積（2次元なら面積）が厳密に一定に保たれるという定理。" },
    { term: "セパラトリクス", en: "Separatrix", cat: "ハミルトン", def: "位相空間上で質的に異なる運動（例：振り子の往復振動と連続回転）の領域を隔てる臨界軌道。不安定平衡点を通る。" },
    { term: "シンプレクティック積分", en: "Symplectic Integrator", cat: "ハミルトン", def: "Velocity Verlet法など、位相空間の面積（シンプレクティック構造）を離散ステップでも厳密に保存する数値計算法。長期計算でもエネルギーがドリフトしにくい。" },
    { term: "有効ポテンシャル", en: "Effective Potential (V_eff)", cat: "ラグランジュ", def: "中心力場で角運動量保存を使って遠心力項をポテンシャルに組み込んだ $V_{\\text{eff}}(r) = V(r) + \\frac{\\ell^2}{2mr^2}$。軌道半径の安定性を1次元で視覚化できる。" },
    { term: "規準座標・基準振動", en: "Normal Coordinates & Modes", cat: "ラグランジュ", def: "連成振動子の運動エネルギーとポテンシャルを同時対角化する特別な座標系。複雑な連成運動が独立な単振動の重ね合わせに分解される。" },
    { term: "ポアソン括弧", en: "Poisson Bracket {f, g}", cat: "現代物理", def: "$\\{f, g\\} = \\sum_i (\\frac{\\partial f}{\\partial q_i}\\frac{\\partial g}{\\partial p_i} - \\frac{\\partial f}{\\partial p_i}\\frac{\\partial g}{\\partial q_i})$。時間発展を $\\dot{f} = \\{f, H\\}$ と書け、量子力学の交換関係へ直結する。" },
    { term: "正準変換", en: "Canonical Transformation", cat: "現代物理", def: "ハミルトンの正準方程式の形（およびポアソン括弧）を保つ位相空間上の変数変換 $(q, p) \\to (Q, P)$。母関数によって生成される。" },
    { term: "ハミルトン–ヤコビ方程式", en: "Hamilton–Jacobi Equation", cat: "現代物理", def: "$H(q, \\frac{\\partial S}{\\partial q}, t) + \\frac{\\partial S}{\\partial t} = 0$。力学を波面の伝播（幾何光学）と等価な1階偏微分方程式で記述し、シュレーディンガー方程式の母体となった。" },
    { term: "経路積分", en: "Path Integral", cat: "現代物理", def: "ファインマンが定式化した量子力学の手法。始点から終点へのすべての経路に $e^{iS/\\hbar}$ を重み付けて総和をとることで、最小作用の原理の量子論的起源を与える。" }
  ];

  /* ------------------------------------------------------------------------
     Global Search Index
     ------------------------------------------------------------------------ */
  const SEARCH_SECTIONS = [
    { cat: "第1章", title: "ニュートン力学から解析力学へ（一般化座標・自由度）", desc: "束縛力の消去、3力学比較表、自由度エクスプローラー", href: "#overview" },
    { cat: "第2章", title: "最小作用の原理と変分法（オイラー–ラグランジュ方程式導出）", desc: "放物運動の経路変分シミュレーター、部分積分による導出、最速降下曲線", href: "#action" },
    { cat: "第3章", title: "ラグランジュ力学（4大王道モデル完全導出）", desc: "ケプラー問題、単振り子・二重振り子、動く斜面、電磁場とローレンツ力", href: "#lagrangian" },
    { cat: "第4章", title: "対称性とネーターの定理（保存則の正体）", desc: "時間・空間・回転・ゲージ対称性とエネルギー・運動量・角運動量・電荷保存", href: "#noether" },
    { cat: "第5章", title: "ハミルトン力学・位相空間・リウヴィルの定理", desc: "ルジャンドル変換、正準方程式、クリックで軌道を描く位相空間ビジュアライザー", href: "#hamiltonian" },
    { cat: "第6章", title: "動く解析力学実験室（3大シミュレーター）", desc: "二重振り子カオス比較、ケプラー有効ポテンシャル＆ベルトランの定理、連成振動子", href: "#lab" },
    { cat: "第7章", title: "ポアソン括弧・正準変換・ハミルトン–ヤコビ・現代物理", desc: "量子力学・経路積分・場の理論への架け橋と、よくある6つの誤解", href: "#advanced" },
    { cat: "第8章", title: "理解度チェック4択クイズ（16問）＆ 用語辞書（30語）", desc: "分野別クイズと検索できる解析力学ミニ辞典", href: "#quiz-glossary" }
  ];

  return {
    DOF_MODELS,
    LAGRANGE_EXAMPLES,
    NOETHER_ITEMS,
    PITFALLS,
    QUIZ_QUESTIONS,
    GLOSSARY_TERMS,
    SEARCH_SECTIONS
  };
})();

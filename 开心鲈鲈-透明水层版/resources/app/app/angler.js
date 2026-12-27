'use strict';

(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VALID_TABS = new Set(['tackle', 'gear', 'challenge', 'stats', 'guide']);
  const TAB_ORDER = ['tackle', 'gear', 'challenge', 'stats', 'guide'];

  const DEFAULT_SPECIES = Object.freeze({
    bass: '大口黑鲈',
    smallmouth: '小口黑鲈',
    salmon: '鲑鱼',
    culter: '翘嘴',
    snakehead: '黑鱼',
    mandarin: '鳜鱼',
  });
  const SPECIES_ORDER = ['bass', 'smallmouth', 'salmon', 'culter', 'snakehead', 'mandarin'];

  const DEFAULT_LURES = Object.freeze({
    'jig-paddle-tail': '铅头钩+T尾',
    'jig-curly-tail': '铅头钩+卷尾',
    minnow: '米诺',
    wacky: '面条虫',
    vib: 'VIB',
    frog: '雷蛙',
    popper: '波爬',
    pencil: '铅笔',
    spoon: '亮片',
    spinner: '旋转亮片',
    chatter: '胡须佬',
    texas: '德州钓组',
    swimbait: '大型泳饵',
  });

  const LURE_CATEGORIES = Object.freeze([
    { id: 'all', label: '全部' },
    { id: 'topwater', label: '水面系' },
    { id: 'hardbait', label: '泳层硬饵' },
    { id: 'metal', label: '金属反应' },
    { id: 'soft', label: '软饵钓组' },
  ]);

  // Exact species favorites & gesture affinities matching angling.js (LURE_SPECIES, LURE_GESTURES).
  const GESTURE_NAMES = Object.freeze({
    steady: '匀收',
    twitch: '抽停',
    hop: '跳底',
    drag: '慢拖',
    shake: '颤抖',
    dash: '快速逃窜',
    drop: '自由落体',
  });

  const LURE_META = Object.freeze({
    'jig-paddle-tail': {
      category: 'soft',
      layer: '全泳层 / 贴底',
      prefs: ['bass', 'mandarin'],
      primaryGestures: ['steady'],
      secondaryGestures: ['drag', 'drop'],
      tip: '按住左键持续匀收让 T 尾摆动，也可贴底慢拖或抬高后松开自由落体。',
      note: '适合大口黑鲈和鳜鱼。想找鳜鱼，可等饵靠近底部再收线。',
    },
    'jig-curly-tail': {
      category: 'soft',
      layer: '中下层',
      prefs: ['smallmouth'],
      primaryGestures: ['hop'],
      secondaryGestures: ['drag', 'drop'],
      tip: '贴近底部时单次短按左键挑起跳底，或间歇按住慢拖、抬起后松开自由落体。',
      note: '小口黑鲈偏好款，慢节奏下卷尾依旧明显摆动。',
    },
    minnow: {
      category: 'hardbait',
      layer: '中上层',
      prefs: ['culter'],
      primaryGestures: ['twitch'],
      secondaryGestures: ['dash', 'steady'],
      tip: '短按左键两次再停顿打出抽停；也可用按住并快速移动制造逃窜，或持续匀收。',
      note: '翘嘴偏好款，停顿间隙最容易吸引追咬。',
    },
    wacky: {
      category: 'soft',
      layer: '缓沉全层',
      prefs: ['snakehead'],
      primaryGestures: ['drop', 'shake'],
      secondaryGestures: ['drag'],
      tip: '抬起后松开左键自由落体，或小幅来回晃动鼠标让虫体微颤，也可低速慢拖。',
      note: '黑鱼偏好款，且是鱼在「养伤中」时唯一还能引咬的拟饵。',
    },
    vib: {
      category: 'metal',
      layer: '中下层',
      prefs: ['salmon', 'mandarin'],
      primaryGestures: ['steady', 'dash'],
      secondaryGestures: ['hop'],
      tip: '持续按住匀收，或按住并朝一个方向快速移动制造逃窜；近底也可短按跳底。',
      note: '鲑鱼和鳜鱼都喜欢。沉到近底再匀收，留意鳜鱼突然出击。',
    },
    frog: {
      category: 'topwater',
      layer: '水面',
      prefs: ['snakehead'],
      primaryGestures: ['twitch', 'drag'],
      secondaryGestures: ['shake'],
      tip: '短按左键两次再停顿做抽停，或间歇慢拖带出水花，停顿时小幅晃鼠标颤抖。',
      note: '黑鱼偏好款，水面防挂造型适合等炸水。',
    },
    popper: {
      category: 'topwater',
      layer: '水面',
      prefs: ['bass'],
      primaryGestures: ['twitch'],
      secondaryGestures: ['shake', 'hop'],
      tip: '短按左键两次再停顿撞水发声，静止时可轻微来回晃鼠标，近底也可试跳底。',
      note: '大口黑鲈偏好款，声响与水花明显。',
    },
    pencil: {
      category: 'topwater',
      layer: '水面',
      prefs: ['culter'],
      primaryGestures: ['twitch', 'shake'],
      secondaryGestures: ['dash'],
      tip: '短按左键两次再停顿打出之字泳姿，穿插小幅晃鼠标颤抖或按住疾移。',
      note: '翘嘴偏好款，修长水面轮廓容易引发追袭。',
    },
    spoon: {
      category: 'metal',
      layer: '中层 / 下层',
      prefs: ['culter', 'salmon'],
      primaryGestures: ['steady', 'drop'],
      secondaryGestures: ['dash'],
      tip: '持续按住匀收展现金属闪光，抬高后松开自由落体翻滚，也可按住疾移。',
      note: '翘嘴与鲑鱼偏好款，远投搜水层很顺畅。',
    },
    spinner: {
      category: 'metal',
      layer: '浅中层',
      prefs: ['salmon', 'smallmouth'],
      primaryGestures: ['steady'],
      secondaryGestures: ['dash', 'drag'],
      tip: '按住左键持续匀收让叶片稳定旋转，间歇按住疾移或放慢间歇拖行。',
      note: '鲑鱼与小口黑鲈偏好款，旋转反光持续诱鱼。',
    },
    chatter: {
      category: 'metal',
      layer: '中层 / 近底',
      prefs: ['bass'],
      primaryGestures: ['steady', 'shake'],
      secondaryGestures: ['hop'],
      tip: '持续按住匀收让前舌片高频震动，配合小幅晃鼠标颤抖，近底可短按跳底。',
      note: '大口黑鲈偏好款，震感与裙摆体量都很醒目。',
    },
    texas: {
      category: 'soft',
      layer: '贴底',
      prefs: ['bass', 'snakehead', 'mandarin'],
      primaryGestures: ['hop', 'drag'],
      secondaryGestures: ['drop'],
      tip: '近底单次短按左键跳底，或间歇按住慢拖，抬起后松开自由落体静待咬口。',
      note: '鳜鱼喜欢近底伏击。把饵抛在它前方，沉底后轻跳一下再停。',
    },
    swimbait: {
      category: 'hardbait',
      layer: '中层',
      prefs: ['bass', 'snakehead'],
      primaryGestures: ['steady', 'dash'],
      secondaryGestures: ['twitch'],
      tip: '持续按住匀收走出多节 S 型泳姿，按住疾移制造逃窜，或短按两次再停顿。',
      note: '大口黑鲈与黑鱼偏好款，体量醒目且泳姿仿真。',
    },
  });

  const DEFAULT_GEAR = Object.freeze({
    rod: 'M',
    reel: 'spin',
    line: 'nylon',
    drag: 50,
    hook: 'single',
  });

  // Qualitative real-world angling trade-offs (no fabricated numeric bonuses).
  const ROD_OPTIONS = Object.freeze([
    { id: 'UL', label: 'UL', sub: '超软', note: '轻巧敏锐，控饵手感细腻，但遇大鱼时腰力余量小、泄力缓冲更吃紧。' },
    { id: 'L', label: 'L', sub: '软', note: '柔顺易弯，小幅轻抽自然，适合细线慢玩；遇重鱼需更依赖泄力卸力。' },
    { id: 'ML', label: 'ML', sub: '中软', note: '兼顾灵敏与柔韧度，过渡手感顺滑，适合中小体型鱼与轻中量拟饵。' },
    { id: 'M', label: 'M', sub: '中', note: '基准硬度，操饵反馈与控鱼余量较均衡，适合日常多数搭配。' },
    { id: 'MH', label: 'MH', sub: '中硬', note: '腰力扎实、刺鱼干脆，控鱼更有把握，但细微操饵手感会减弱。' },
    { id: 'H', label: 'H', sub: '硬', note: '强力稳重、牵制大鱼能力突出，但缓冲偏硬，更需注意控线防过载。' },
  ]);

  const REEL_OPTIONS = Object.freeze([
    { id: 'spin', label: '纺车轮', sub: '容错平稳', note: '基准配置，收放顺滑宽容、上手直观，控线节奏平缓易掌握。' },
    { id: 'lowprofile', label: '水滴轮', sub: '回馈紧凑', note: '收线速度更快、反馈更直接，适合高频抽停，但张力上升也更灵敏。' },
  ]);

  const LINE_OPTIONS = Object.freeze([
    { id: 'nylon', label: '尼龙线', sub: '柔韧缓冲', note: '基准配置，有一定延展性，能吸收部分瞬间冲击；信号传递相对柔和。' },
    { id: 'fluoro', label: '碳线', sub: '耐磨切水', note: '切水性与隐蔽度更好，手感比尼龙更直接，延展缓冲适中。' },
    { id: 'pe', label: 'PE 线', sub: '直接敏锐', note: '几乎无延展，操饵与咬口反馈非常清晰，但缓冲少，更依赖调好泄力。' },
  ]);

  const HOOK_OPTIONS = Object.freeze([
    { id: 'single', label: '单钩', sub: '均衡护鱼', note: '基准配置，着钩集中、鱼体受伤相对较轻，也方便摘钩放流。' },
    { id: 'treble', label: '三本钩', sub: '覆盖面广', note: '多钩尖更容易挂住攻击目标，但会给鱼体带来较重的受伤程度。' },
    { id: 'barbless', label: '无倒刺钩', sub: '轻伤易放', note: '鱼体受伤最轻、放流友好，但搏斗中如果松线或洗鳃更容易脱钩。' },
  ]);

  const CHALLENGE_DEFS = Object.freeze([
    {
      kind: 'slam',
      title: '五鱼大满贯',
      shortTitle: '鱼种集齐',
      summary: '钓齐开赛时上屏的活鱼。五种或六种可挑战对应的大满贯。',
      rule: '以开赛时上屏的活鱼为准。集齐五种或六种可获对应的大满贯。中途移除未钓到的目标会导致挑战失败。',
      needsTarget: false,
      needsLure: false,
    },
    {
      kind: 'casts',
      title: '限10竿钓获',
      summary: '在 10 竿之内钓获指定的上屏目标鱼。',
      rule: '每抛出一竿扣减一次机会；在 10 竿内成功上岸指定鱼种即获胜。',
      needsTarget: true,
      needsLure: false,
    },
    {
      kind: 'timed',
      title: '5分钟称重赛',
      summary: '5 分钟内累计钓获达到目标重量即胜。',
      rule: '开始后倒计时 5 分钟，每次上岸累加体重（克）；提前达到目标重量即刻获胜，时间到仍未达标则结束。',
      needsTarget: false,
      needsLure: false,
    },
    {
      kind: 'streak',
      title: '三连竿挑战',
      summary: '连续 3 竿成功将鱼钓上岸。',
      rule: '空竿、脱钩、断线或主动中断本竿会让连胜归零；连续 3 竿上岸即获胜。',
      needsTarget: false,
      needsLure: false,
    },
    {
      kind: 'lure',
      title: '指定拟饵',
      summary: '使用指定的一款拟饵成功上岸一条鱼。',
      rule: '开始后会自动换上你指定的拟饵并进入路亚模式；用该拟饵成功上岸 1 条即获胜。',
      needsTarget: false,
      needsLure: true,
    },
    {
      kind: 'ul',
      title: 'UL 竿挑大鱼',
      summary: '自动换装 UL 竿，挑战当前上屏鱼种中较大的一条。',
      rule: '开始后会自动把钓竿切换为 UL 硬度（并取消当前这一竿），用轻装钓获目标鱼即获胜。',
      needsTarget: false,
      needsLure: false,
    },
    {
      kind: 'perfect',
      title: '完美控线',
      summary: '单竿搏斗中张力全程留在黄框内并成功上岸。',
      rule: '本竿若偏出黄框不会结束挑战，下一竿仍可继续重试，直到有一竿全程留在黄框内成功上岸。',
      needsTarget: false,
      needsLure: false,
    },
  ]);

  const GUIDE_FLOW = Object.freeze([
    { step: '01', title: '选饵与整备', desc: '先在「挑拟饵」选饵，或到「装备」调整竿硬度、轮、线、泄力与钩型。' },
    { step: '02', title: '点击抛竿', desc: '鱼竿固定在右侧。点水中任意位置，饵落在点击处。点水面上方，饵落在正下方的水线上。' },
    { step: '03', title: '鼠标操饵', desc: '按住左键向固定竿梢下方收线，松开让饵浮停或下沉。按 Esc 可返回巡游。' },
    { step: '04', title: '吞饵刺鱼', desc: '鱼刚凑近试探别急，等它吞饵进入待刺鱼阶段后再甩动鼠标刺鱼。' },
    { step: '05', title: '控线放流', desc: '按住加力、松开减力，把指针稳在黄框内并按鱼种动作反制；上岸留影后点「放流」。' },
  ]);

  const GUIDE_GESTURES = Object.freeze([
    { id: 'steady', name: '匀收', eng: 'steady', desc: '选离竿梢稍远的落点，入水后按住左键超过 0.6 秒平稳收线。' },
    { id: 'twitch', name: '抽停', eng: 'twitch', desc: '短按左键两次（每次约 0.1–0.3 秒）后再停顿片刻，诱鱼在停顿时追咬。' },
    { id: 'hop', name: '跳底', eng: 'hop', desc: '拟饵贴近水底时单次短按左键（不超过 0.38 秒），挑起后再落回底部。' },
    { id: 'drag', name: '慢拖', eng: 'drag', desc: '间歇按住再松开（两次按压间隔约 0.3–1.5 秒），低速轻贴底部拖动。' },
    { id: 'shake', name: '颤抖', eng: 'shake', desc: '小范围快速来回晃动鼠标，让饵轻颤，低活性期很实用。' },
    { id: 'dash', name: '快速逃窜', eng: 'dash', desc: '按住左键并朝一个方向快速移动鼠标，模拟小鱼急窜逃跑。' },
    { id: 'drop', name: '自由落体', eng: 'drop', desc: '长按把拟饵抬高后松开左键，让饵自然下沉，留意下落中的咬口。' },
  ]);

  const GUIDE_COUNTERS = Object.freeze([
    { species: 'bass', move: '跃起洗鳃', desc: '提示「跃起洗鳃」时向下移动鼠标压竿稳住，同时用左键把张力控在黄框内，别只松力干等。' },
    { species: 'smallmouth', move: '连跳横冲 / 突然回头', desc: '连跳时向下移动鼠标压竿控线；突然朝你回头时立刻按住左键吃进余线。' },
    { species: 'salmon', move: '长距冲刺 / 突然回头', desc: '长距冲刺时稳住张力别硬拽（低泄力会自动出线卸力）；突然回头时立刻按住收线。' },
    { species: 'culter', move: '高速回头 / 高速横切', desc: '高速回头频率高，务必立刻按住左键收线防松线脱钩；横切时稳在黄框内。' },
    { species: 'mandarin', move: '下钻回头', desc: '近底伏击，偏好德州钓组。中鱼下钻时，张力过紧就松开左键。看到回头提示，按住左键收紧余线。' },
    { species: 'snakehead', move: '炸水下钻', desc: '爆发力强且张力拉升快，慎防过紧断线；配合合适泄力，及时把指针控回黄框。' },
  ]);

  // -------------------- SVG Artwork Builders (pure DOM, CSP safe) --------------------

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function createLureSvg(id) {
    const svg = svgEl('svg', { viewBox: '0 0 120 56', 'aria-hidden': 'true' });

    const hook = (d) => svgEl('path', { d, fill: 'none', stroke: '#3a494d', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    const treble = (cx, cy, s = 1) => {
      svgEl('path', {
        d: `M ${cx} ${cy} L ${cx} ${cy + 7 * s} M ${cx} ${cy + 5 * s} Q ${cx - 5 * s} ${cy + 10 * s} ${cx - 7 * s} ${cy + 5 * s} M ${cx} ${cy + 5 * s} Q ${cx + 5 * s} ${cy + 10 * s} ${cx + 7 * s} ${cy + 5 * s}`,
        fill: 'none', stroke: '#3a494d', 'stroke-width': 1.5, 'stroke-linecap': 'round',
      }, svg);
    };
    const eye = (cx, cy, r = 2.6, pupil = '#182628') => {
      svgEl('circle', { cx, cy, r, fill: '#f9f5e6', stroke: '#2c3d41', 'stroke-width': 0.8 }, svg);
      svgEl('circle', { cx: cx + 0.6, cy, r: r * 0.55, fill: pupil }, svg);
    };

    switch (id) {
      case 'jig-paddle-tail': {
        // Hook bend & eye
        svgEl('path', { d: 'M 72 19 Q 81 13 88 22', fill: 'none', stroke: '#3a494d', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, svg);
        // Paddle tail + soft body
        svgEl('path', {
          d: 'M 79 25 Q 60 18 36 22 Q 24 24 19 25 L 11 16 Q 9 27 16 39 Q 23 35 28 31 Q 50 36 79 31 Z',
          fill: '#dce8e4', stroke: '#35595e', 'stroke-width': 1.4, 'stroke-linejoin': 'round',
        }, svg);
        svgEl('path', { d: 'M 77 25 Q 56 20 35 23 L 35 27 Q 58 25 77 27 Z', fill: '#125c66', opacity: 0.72 }, svg);
        // Lead jighead
        svgEl('circle', { cx: 83, cy: 27, r: 8, fill: '#b8c3c2', stroke: '#34474b', 'stroke-width': 1.4 }, svg);
        svgEl('circle', { cx: 92, cy: 24, r: 2.2, fill: 'none', stroke: '#34474b', 'stroke-width': 1.3 }, svg);
        eye(85, 25.5, 2.2);
        break;
      }
      case 'jig-curly-tail': {
        svgEl('path', { d: 'M 70 19 Q 79 13 86 22', fill: 'none', stroke: '#3a494d', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, svg);
        // Sweeping curly tail
        svgEl('path', {
          d: 'M 46 28 C 36 42 15 44 10 29 C 7 20 15 12 22 17 C 18 19 15 24 19 30 C 24 37 36 33 41 24 Z',
          fill: '#e3b868', stroke: '#7f5818', 'stroke-width': 1.2,
        }, svg);
        // Ribbed grub body
        svgEl('path', {
          d: 'M 78 24 C 66 20 50 20 42 26 C 50 34 66 34 78 30 Z',
          fill: '#ecc97e', stroke: '#7f5818', 'stroke-width': 1.3,
        }, svg);
        for (const x of [50, 56, 62, 68, 73]) {
          svgEl('path', { d: `M ${x} 21.5 L ${x} 32.2`, stroke: '#b08030', 'stroke-width': 1.1 }, svg);
        }
        svgEl('circle', { cx: 83, cy: 27, r: 7.6, fill: '#9aa8a6', stroke: '#34474b', 'stroke-width': 1.4 }, svg);
        svgEl('circle', { cx: 91.5, cy: 24, r: 2.1, fill: 'none', stroke: '#34474b', 'stroke-width': 1.3 }, svg);
        eye(85, 25.5, 2.2);
        break;
      }
      case 'minnow': {
        // Diving lip
        svgEl('path', { d: 'M 91 27 L 106 36 Q 108 39 102 40 L 85 31 Z', fill: '#d6e7ea', stroke: '#3b5860', 'stroke-width': 1.2, opacity: 0.85 }, svg);
        treble(59, 31, 0.9);
        treble(20, 27, 0.9);
        // Body
        svgEl('path', {
          d: 'M 19 26 C 34 15 74 15 95 25 C 76 34 38 35 19 26 Z',
          fill: '#eef2f1', stroke: '#29454b', 'stroke-width': 1.4,
        }, svg);
        svgEl('path', { d: 'M 22 25 C 37 16 74 16 93 24.5 C 74 23 39 22.5 22 25 Z', fill: '#1a6c75' }, svg);
        svgEl('path', { d: 'M 38 23.5 L 78 23.5', stroke: '#b6d5d6', 'stroke-width': 1.2, opacity: 0.85 }, svg);
        svgEl('path', { d: 'M 75 20 Q 72 26 75 31', fill: 'none', stroke: '#35545a', 'stroke-width': 1.1 }, svg);
        eye(85, 23.5, 2.6);
        break;
      }
      case 'wacky': {
        // Stickbait worm bowed softly
        svgEl('path', {
          d: 'M 18 33 C 33 17 85 15 102 31 C 105 34 100 39 96 36 C 81 23 36 24 23 38 C 19 41 15 36 18 33 Z',
          fill: '#899f6f', stroke: '#3b4e2b', 'stroke-width': 1.35,
        }, svg);
        // Speckles
        for (const [x, y] of [[30, 30], [41, 25], [52, 22], [72, 23], [84, 26], [92, 31]]) {
          svgEl('circle', { cx: x, cy: y, r: 1.05, fill: '#2c3d1e', opacity: 0.6 }, svg);
        }
        // Center O-ring & exposed hook
        svgEl('rect', { x: 58, y: 17.5, width: 4.5, height: 10.5, rx: 1.8, fill: '#2f383a' }, svg);
        svgEl('path', { d: 'M 60.2 17 L 60.2 9 M 60.2 11 C 54 11 53 31 61 32 C 67 32.5 68 27 65 25', fill: 'none', stroke: '#3a494d', 'stroke-width': 1.65, 'stroke-linecap': 'round' }, svg);
        break;
      }
      case 'vib': {
        treble(58, 36, 0.9);
        treble(25, 29, 0.9);
        // Lipless body
        svgEl('path', {
          d: 'M 22 25 C 34 11 69 10 92 22 C 88 33 63 39 36 33 Z',
          fill: '#d9c66c', stroke: '#4d4d24', 'stroke-width': 1.4,
        }, svg);
        svgEl('path', { d: 'M 26 24 C 38 13 68 12 88 21 C 69 20 42 20 26 24 Z', fill: '#5d7c38' }, svg);
        // Back vibration ridges & tow eye
        for (const x of [42, 48, 54, 60, 66]) {
          svgEl('path', { d: `M ${x} 21 L ${x - 3} 30`, stroke: '#8c7e2b', 'stroke-width': 1, opacity: 0.55 }, svg);
        }
        svgEl('circle', { cx: 61, cy: 11.5, r: 2.3, fill: 'none', stroke: '#3a494d', 'stroke-width': 1.4 }, svg);
        eye(78, 22, 2.7, '#8f2e24');
        break;
      }
      case 'frog': {
        // Silicone skirt legs
        svgEl('path', { d: 'M 42 24 C 30 22 18 16 10 19 M 40 28 C 28 29 18 26 9 30 M 40 31 C 28 36 18 39 10 38 M 42 34 C 31 41 21 45 14 46', fill: 'none', stroke: '#4a6b3b', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, svg);
        svgEl('path', { d: 'M 41 26 C 29 25 20 22 12 24 M 41 32 C 29 38 22 40 15 41', fill: 'none', stroke: '#a9be6e', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, svg);
        // Hollow frog body
        svgEl('path', {
          d: 'M 38 28 C 44 16 69 14 88 22 C 95 25 95 33 88 36 C 69 42 46 39 38 28 Z',
          fill: '#5c8442', stroke: '#2c4420', 'stroke-width': 1.4,
        }, svg);
        svgEl('path', { d: 'M 43 32 C 55 37 74 37 88 32 C 77 30 56 30 43 32 Z', fill: '#e8e4c8' }, svg);
        // Weedless upturned hook
        svgEl('path', { d: 'M 64 17 Q 58 12 52 19', fill: 'none', stroke: '#3a494d', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, svg);
        svgEl('circle', { cx: 61, cy: 24, r: 2.3, fill: '#2c4420', opacity: 0.45 }, svg);
        svgEl('circle', { cx: 70, cy: 25, r: 1.9, fill: '#2c4420', opacity: 0.45 }, svg);
        eye(83, 21, 3.1);
        svgEl('circle', { cx: 95, cy: 28, r: 2.2, fill: 'none', stroke: '#3a494d', 'stroke-width': 1.3 }, svg);
        break;
      }
      case 'popper': {
        // Water spray arcs
        svgEl('path', { d: 'M 101 18 Q 108 13 111 19 M 103 27 Q 112 25 113 30', fill: 'none', stroke: '#4a8e98', 'stroke-width': 1.3, 'stroke-linecap': 'round' }, svg);
        // Dressed feather tail
        svgEl('path', { d: 'M 33 27 L 12 20 M 33 28 L 10 28 M 33 29 L 13 36', stroke: '#a9483b', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, svg);
        treble(60, 34, 0.9);
        treble(33, 29, 0.85);
        // Chunky cupped popper body
        svgEl('path', {
          d: 'M 30 27 C 46 18 72 13 94 17 Q 87 28 94 38 C 72 39 46 35 30 27 Z',
          fill: '#f2ead9', stroke: '#344c50', 'stroke-width': 1.4, 'stroke-linejoin': 'round',
        }, svg);
        // Concave cup inside
        svgEl('ellipse', { cx: 93, cy: 27.5, rx: 4.2, ry: 9.8, fill: '#b84b3c', stroke: '#6c2a21', 'stroke-width': 1.2 }, svg);
        svgEl('path', { d: 'M 34 25 C 50 18 71 15 88 18 C 71 21 51 22 34 25 Z', fill: '#125c66' }, svg);
        eye(79, 23, 2.7);
        break;
      }
      case 'pencil': {
        // Walk-the-dog ripple lines
        svgEl('path', { d: 'M 14 40 Q 32 36 48 41 T 84 40', fill: 'none', stroke: '#6ca0a8', 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: 0.7 }, svg);
        treble(58, 30, 0.9);
        treble(23, 33, 0.88);
        // Slender tilted cigar body
        svgEl('path', {
          d: 'M 18 32 C 36 22 72 15 99 17 C 103 18 103 22 98 25 C 76 34 40 38 18 32 Z',
          fill: '#eef3f2', stroke: '#2d474c', 'stroke-width': 1.4,
        }, svg);
        svgEl('path', { d: 'M 23 30 C 42 22 72 16.5 96 18 C 74 22 46 27 23 30 Z', fill: '#1d7580' }, svg);
        eye(89, 20.5, 2.5);
        break;
      }
      case 'spoon': {
        svgEl('circle', { cx: 92, cy: 26, r: 2.8, fill: 'none', stroke: '#3a494d', 'stroke-width': 1.4 }, svg);
        treble(24, 29, 0.95);
        svgEl('path', { d: 'M 28 29 L 36 29', stroke: '#3a494d', 'stroke-width': 1.5 }, svg);
        // Teardrop hammered metal body
        svgEl('path', {
          d: 'M 33 28 C 44 12 72 13 90 26 C 72 39 44 42 33 28 Z',
          fill: '#e6c882', stroke: '#7e5f23', 'stroke-width': 1.4,
        }, svg);
        svgEl('path', { d: 'M 42 23 C 54 17 70 18 81 24', fill: 'none', stroke: '#fff7de', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: 0.9 }, svg);
        svgEl('path', { d: 'M 44 33 C 56 36 68 35 76 31', fill: 'none', stroke: '#b58e3b', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, svg);
        // Subtle hammer dimples
        for (const [x, y] of [[49, 28], [58, 25], [66, 28], [74, 25]]) {
          svgEl('circle', { cx: x, cy: y, r: 1.8, fill: '#d3ae5c', opacity: 0.5 }, svg);
        }
        break;
      }
      case 'spinner': {
        // Inline wire shaft
        svgEl('path', { d: 'M 20 29 L 97 29', stroke: '#3a494d', 'stroke-width': 1.5 }, svg);
        svgEl('circle', { cx: 100, cy: 29, r: 2.8, fill: 'none', stroke: '#3a494d', 'stroke-width': 1.4 }, svg);
        // Spinning willow blade angled off clevis
        svgEl('path', {
          d: 'M 76 28 C 70 12 52 9 43 17 C 53 23 66 25 76 28 Z',
          fill: '#d9e3e4', stroke: '#3f5a5f', 'stroke-width': 1.25,
        }, svg);
        svgEl('path', { d: 'M 67 19 C 60 15 53 15 48 17', fill: 'none', stroke: '#ffffff', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, svg);
        // Brass barrel body & red bead
        for (const x of [52, 46, 40]) {
          svgEl('rect', { x, y: 24.5, width: 4.5, height: 9, rx: 2, fill: '#d5a84e', stroke: '#6c5019', 'stroke-width': 1.1 }, svg);
        }
        svgEl('circle', { cx: 35, cy: 29, r: 3.1, fill: '#b94435', stroke: '#652019', 'stroke-width': 1.1 }, svg);
        treble(20, 29, 0.92);
        break;
      }
      case 'chatter': {
        // Skirt flare
        svgEl('path', { d: 'M 61 23 L 16 17 M 60 27 L 12 27 M 60 31 L 15 38 M 62 35 L 22 44 M 61 29 L 18 33', fill: 'none', stroke: '#2c5c50', 'stroke-width': 2.3, 'stroke-linecap': 'round' }, svg);
        svgEl('path', { d: 'M 58 25 L 20 22 M 58 33 L 24 39', fill: 'none', stroke: '#d6a84b', 'stroke-width': 1.3, 'stroke-linecap': 'round' }, svg);
        // Jighead
        svgEl('circle', { cx: 68, cy: 29, r: 8.5, fill: '#1f5962', stroke: '#103137', 'stroke-width': 1.4 }, svg);
        eye(70, 27, 2.3);
        // Front vibrating hex blade & wire
        svgEl('path', { d: 'M 76 29 L 83 29', stroke: '#3a494d', 'stroke-width': 1.6 }, svg);
        svgEl('path', {
          d: 'M 81 17 L 91 12 L 99 20 L 95 34 L 84 35 L 80 25 Z',
          fill: '#dbe3e3', stroke: '#3a4f52', 'stroke-width': 1.35, 'stroke-linejoin': 'round',
        }, svg);
        svgEl('circle', { cx: 99, cy: 20, r: 2.2, fill: 'none', stroke: '#3a494d', 'stroke-width': 1.3 }, svg);
        break;
      }
      case 'texas': {
        // Line
        svgEl('path', { d: 'M 106 28 L 89 28', stroke: '#526b6f', 'stroke-width': 1.2 }, svg);
        // Conical bullet sinker
        svgEl('path', { d: 'M 94 28 L 80 21.5 Q 77 28 80 34.5 Z', fill: '#4f5d60', stroke: '#222e30', 'stroke-width': 1.3, 'stroke-linejoin': 'round' }, svg);
        // Offset hook
        svgEl('path', { d: 'M 78 28 L 70 28 L 65 36 Q 55 39 50 28', fill: 'none', stroke: '#3a494d', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, svg);
        // Soft worm / craw body
        svgEl('path', {
          d: 'M 75 24 C 58 21 38 22 21 20 C 14 19 10 22 14 25 C 21 28 38 28 50 29 C 38 30 22 33 14 35 C 11 37 16 40 23 38 C 40 34 60 35 75 31 Z',
          fill: '#6c4938', stroke: '#382319', 'stroke-width': 1.3, 'stroke-linejoin': 'round',
        }, svg);
        for (const x of [48, 54, 60, 66]) {
          svgEl('path', { d: `M ${x} 23.5 L ${x} 32.5`, stroke: '#4a3023', 'stroke-width': 1 }, svg);
        }
        break;
      }
      case 'swimbait': {
        // Dorsal & caudal soft fins
        svgEl('path', { d: 'M 54 15 L 44 10 L 38 17 Z', fill: '#b7c7c5', stroke: '#314c50', 'stroke-width': 1.1 }, svg);
        svgEl('path', { d: 'M 22 24 L 8 15 L 12 27 L 7 39 L 22 31 Z', fill: '#c8d6d4', stroke: '#314c50', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, svg);
        treble(73, 35, 0.85);
        treble(43, 33, 0.85);
        // 3 articulated segments
        svgEl('path', { d: 'M 69 16 C 84 16 98 21 105 27 C 98 34 83 37 69 37 Z', fill: '#ebf0ef', stroke: '#2a4549', 'stroke-width': 1.35 }, svg);
        svgEl('path', { d: 'M 43 17 L 66 16 L 66 37 L 43 35 Z', fill: '#ebf0ef', stroke: '#2a4549', 'stroke-width': 1.35 }, svg);
        svgEl('path', { d: 'M 22 22 L 40 17.5 L 40 34.5 L 22 31 Z', fill: '#ebf0ef', stroke: '#2a4549', 'stroke-width': 1.35 }, svg);
        // Hinges & olive-teal back shading
        svgEl('path', { d: 'M 70 17 C 83 17 95 21 103 26.5 C 90 25 79 25 70 25 Z', fill: '#1a666f' }, svg);
        svgEl('path', { d: 'M 44 18 L 65 17 L 65 25 L 44 25 Z', fill: '#22727b' }, svg);
        svgEl('path', { d: 'M 23 22.8 L 39 18.8 L 39 25 L 23 25.5 Z', fill: '#2c7e87' }, svg);
        svgEl('line', { x1: 67.5, y1: 18, x2: 67.5, y2: 35, stroke: '#6c8083', 'stroke-width': 1.4, 'stroke-dasharray': '2 2' }, svg);
        svgEl('line', { x1: 41.5, y1: 19.5, x2: 41.5, y2: 33, stroke: '#6c8083', 'stroke-width': 1.4, 'stroke-dasharray': '2 2' }, svg);
        eye(92, 24.5, 2.7);
        break;
      }
      default: {
        svgEl('ellipse', { cx: 60, cy: 28, rx: 28, ry: 11, fill: '#dce8e6', stroke: '#125c66', 'stroke-width': 1.4 }, svg);
        hook('M 32 28 Q 22 28 20 35');
        eye(78, 25.5, 2.4);
      }
    }
    return svg;
  }

  // Detailed multi-tone editorial field-guide plates for the six species.
  function createFishPlateSvg(speciesId, compact = false) {
    const svg = svgEl('svg', { viewBox: compact ? '0 0 56 26' : '0 0 140 62', 'aria-hidden': 'true' });
    if (compact) {
      const shapes = {
        bass: 'M 4 6.2 Q 9.2 13 4 19.8 Q 10.5 18.8 14.5 16.4 L 18.5 21.2 Q 23.2 21.5 26 18.4 Q 31 19.8 34.5 19.8 L 36.5 22.4 L 39.2 19.3 Q 46 18.8 52.8 15.6 L 46.8 14.1 L 52.6 12.1 Q 47 8.4 39.5 6.8 L 36.8 3.2 L 34.6 5.8 L 32.1 2.8 L 30 5.8 L 27.6 3.5 L 25.5 6.3 Q 21.5 3.6 17.5 5.4 Q 15.6 7.4 14.5 9.6 Q 10.5 7.4 4 6.2 Z M 45 11.1 a 1.25 1.25 0 1 0 2.5 0 a 1.25 1.25 0 1 0 -2.5 0 Z',
        smallmouth: 'M 4.5 6.6 Q 8.6 13 4.5 19.4 Q 11.2 18.5 15.2 16.5 L 19.2 20.8 Q 23.8 20.8 26.2 18.4 Q 32 20.4 36.2 20.2 L 38 22.2 L 40 19.4 Q 45.8 18.2 51.2 14.6 L 47.6 13.7 L 51.4 12.4 Q 45.5 7.4 37.5 5.6 L 34.8 3.3 Q 29.8 3.8 26.2 5.4 Q 21.5 3.8 17.5 6.2 Q 16 7.8 15.2 9.5 Q 11.2 7.5 4.5 6.6 Z M 44 11 a 1.2 1.2 0 1 0 2.4 0 a 1.2 1.2 0 1 0 -2.4 0 Z',
        salmon: 'M 3 5.4 L 9.8 13 L 3 20.6 Q 9.5 18 14.8 15.2 L 18.8 19.2 L 23.8 16.8 Q 31 18.6 35.5 18.2 L 37.2 20.3 L 39 17.8 Q 46 17.4 52.4 14.8 L 48.2 13.7 L 53.4 12.2 Q 47 8.4 37.5 7.2 L 33.2 7.2 L 29.4 3.1 L 25.2 7.6 L 20.2 8.4 Q 18.4 6.6 17.2 8.8 L 14.8 10.6 Q 9.5 8 3 5.4 Z M 46.1 11.3 a 1.15 1.15 0 1 0 2.3 0 a 1.15 1.15 0 1 0 -2.3 0 Z',
        culter: 'M 2.2 4.6 L 10.8 13 L 2.2 21.4 Q 9 18 14.5 15 L 17 19.4 Q 23.5 19.2 29.5 17.2 Q 38 17.6 45.2 15.6 Q 50.5 13.8 54 9.6 L 49.6 10.7 L 52.2 8.8 Q 45.5 9.6 35.5 9.0 L 31.2 9.0 L 28.4 3.2 L 24.4 9.2 Q 18.5 9.8 14.5 10.8 Q 9 8 2.2 4.6 Z M 45.5 11.2 a 1.15 1.15 0 1 0 2.3 0 a 1.15 1.15 0 1 0 -2.3 0 Z',
        mandarin: 'M12 11 Q1 2 2 13 Q1 24 12 15 L15 20 Q20 24 23 19 Q30 22 36 21 L39 24 L41 20 Q47 19 54 15 L48 14 L53 12 Q47 10 41 7 L38 3 L37 6 L35 1 L34 5 L31 1 L30 5 L27 2 L26 6 L23 4 L23 7 Q16 2 14 10 Z M44 12 a1.15 1.15 0 1 0 2.3 0 a1.15 1.15 0 1 0 -2.3 0 Z',
        snakehead: 'M 12.2 9.2 C 5.8 7.2 2.5 9.4 2.5 13 C 2.5 16.6 5.8 18.8 12.2 16.8 L 14.5 19.4 Q 23.5 19.8 32.5 19.2 L 34.8 17.0 Q 41.5 17.2 46.5 16.4 L 53.4 14.7 L 48.2 13.6 L 53.5 12.2 Q 48 9.8 41.5 9.4 L 39.2 6.8 Q 27 6.5 14.8 7.1 Z M 46.7 11.4 a 1.1 1.1 0 1 0 2.2 0 a 1.1 1.1 0 1 0 -2.2 0 Z',
      };
      svgEl('path', { d: shapes[speciesId] || shapes.bass, fill: 'currentColor', 'fill-rule': 'evenodd' }, svg);
      return svg;
    }

    switch (speciesId) {
      case 'bass': {
        // Fins
        svgEl('path', { d: 'M 10 15 Q 24 31 10 47 Q 25 43 34 36 L 34 26 Q 25 19 10 15 Z', fill: '#5b7350', stroke: '#2c3d28', 'stroke-width': 1.2 }, svg);
        svgEl('path', { d: 'M 47 18 L 54 7 L 64 13 L 71 6 L 78 13 L 86 7 L 94 17 Z', fill: '#6c8559', stroke: '#2c3d28', 'stroke-width': 1.1, 'stroke-linejoin': 'round' }, svg);
        svgEl('path', { d: 'M 44 43 L 52 54 L 66 47 Z', fill: '#7c9368', stroke: '#2c3d28', 'stroke-width': 1.1 }, svg);
        svgEl('path', { d: 'M 76 46 L 84 55 L 92 48 Z', fill: '#7c9368', stroke: '#2c3d28', 'stroke-width': 1.1 }, svg);
        // Body
        svgEl('path', { d: 'M 30 30 C 42 15 86 11 124 27 L 112 31 L 126 35 C 96 52 47 50 30 30 Z', fill: '#cfd6ba', stroke: '#2c3d28', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, svg);
        svgEl('path', { d: 'M 34 28 C 46 16 86 12.5 121 26.5 C 92 25 56 26 34 28 Z', fill: '#4c6c46' }, svg);
        // Lateral dark band
        for (const [x, w] of [[42, 7], [53, 8], [65, 9], [78, 8], [89, 7]]) {
          svgEl('rect', { x, y: 27, width: w, height: 6.5, rx: 3, fill: '#2c4228', opacity: 0.72 }, svg);
        }
        svgEl('path', { d: 'M 98 21 Q 94 31 99 42', fill: 'none', stroke: '#344c30', 'stroke-width': 1.3 }, svg);
        svgEl('circle', { cx: 111, cy: 25.5, r: 3.1, fill: '#f0e9cf', stroke: '#263623', 'stroke-width': 1 }, svg);
        svgEl('circle', { cx: 111.7, cy: 25.5, r: 1.7, fill: '#182417' }, svg);
        break;
      }
      case 'smallmouth': {
        svgEl('path', { d: 'M 11 16 Q 22 31 11 46 Q 26 43 34 36 L 34 26 Q 26 19 11 16 Z', fill: '#7f693e', stroke: '#3f341e', 'stroke-width': 1.2 }, svg);
        svgEl('path', { d: 'M 49 17 Q 68 5 92 16 Z', fill: '#8e7748', stroke: '#3f341e', 'stroke-width': 1.1 }, svg);
        svgEl('path', { d: 'M 46 44 L 53 54 L 66 47 Z', fill: '#9f8854', stroke: '#3f341e', 'stroke-width': 1.1 }, svg);
        svgEl('path', { d: 'M 76 46 L 83 54 L 91 47 Z', fill: '#9f8854', stroke: '#3f341e', 'stroke-width': 1.1 }, svg);
        svgEl('path', { d: 'M 31 30 C 44 13 88 11 122 28 L 112 31 L 122 34 C 95 52 46 50 31 30 Z', fill: '#dfd2a9', stroke: '#3f341e', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, svg);
        svgEl('path', { d: 'M 35 28 C 47 15 88 12.5 119 27.5 C 94 25 56 26 35 28 Z', fill: '#736034' }, svg);
        // Vertical bronze bars
        for (const x of [48, 59, 70, 81, 91]) {
          svgEl('path', { d: `M ${x} 21 Q ${x + 2} 31 ${x - 1} 40`, stroke: '#4d3e1e', 'stroke-width': 3.6, 'stroke-linecap': 'round', opacity: 0.42 }, svg);
        }
        svgEl('path', { d: 'M 98 22 Q 95 31 99 41', fill: 'none', stroke: '#4b3c1f', 'stroke-width': 1.3 }, svg);
        svgEl('circle', { cx: 110, cy: 25.5, r: 3.1, fill: '#f2e0be', stroke: '#3a2e17', 'stroke-width': 1 }, svg);
        svgEl('circle', { cx: 110.6, cy: 25.5, r: 1.7, fill: '#7b2a1f' }, svg);
        break;
      }
      case 'salmon': {
        svgEl('path', { d: 'M 9 13 L 26 31 L 9 49 Q 25 41 35 35 L 35 27 Q 25 21 9 13 Z', fill: '#6c8791', stroke: '#2c4148', 'stroke-width': 1.2 }, svg);
        svgEl('path', { d: 'M 63 17 L 72 6 L 83 16 Z', fill: '#7a959f', stroke: '#2c4148', 'stroke-width': 1.1 }, svg);
        svgEl('path', { d: 'M 42 19 Q 45 14 48 19', fill: '#a95d4c', stroke: '#5d3228', 'stroke-width': 1 }, svg);
        svgEl('path', { d: 'M 45 43 L 52 52 L 62 45 Z', fill: '#889ca2', stroke: '#2c4148', 'stroke-width': 1.1 }, svg);
        svgEl('path', { d: 'M 32 31 C 46 15 92 14 126 27 Q 131 30 123 33 L 114 32 L 125 36 C 95 50 48 47 32 31 Z', fill: '#dce2df', stroke: '#2c4148', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, svg);
        svgEl('path', { d: 'M 35 29 C 49 16 92 15.5 123 27 C 98 25 60 27 35 29 Z', fill: '#3f6b77' }, svg);
        // Subtle reddish flank blush
        svgEl('path', { d: 'M 43 32 C 62 28 88 28 106 32 C 88 37 62 37 43 32 Z', fill: '#b85c49', opacity: 0.36 }, svg);
        for (const [x, y] of [[49, 24], [58, 22], [69, 24], [79, 21], [89, 24], [97, 23]]) {
          svgEl('circle', { cx: x, cy: y, r: 1.25, fill: '#243a41', opacity: 0.65 }, svg);
        }
        svgEl('path', { d: 'M 101 22 Q 97 31 102 41', fill: 'none', stroke: '#355059', 'stroke-width': 1.3 }, svg);
        svgEl('circle', { cx: 115, cy: 26, r: 2.9, fill: '#f2f4f0', stroke: '#273a40', 'stroke-width': 1 }, svg);
        svgEl('circle', { cx: 115.6, cy: 26, r: 1.6, fill: '#18262a' }, svg);
        break;
      }
      case 'culter': {
        // Deep forked tail
        svgEl('path', { d: 'M 6 10 L 28 31 L 6 52 Q 22 42 35 35 L 35 28 Q 22 21 6 10 Z', fill: '#94aab0', stroke: '#3b4f54', 'stroke-width': 1.2 }, svg);
        svgEl('path', { d: 'M 62 21 L 71 7 L 80 20 Z', fill: '#a5b9be', stroke: '#3b4f54', 'stroke-width': 1.1 }, svg);
        svgEl('path', { d: 'M 44 41 L 56 50 L 72 42 Z', fill: '#b3c4c8', stroke: '#3b4f54', 'stroke-width': 1.1 }, svg);
        // Slender body with upturned mouth
        svgEl('path', { d: 'M 30 31 C 48 20 88 21 124 26 L 131 19 L 127 28 C 110 42 62 45 30 31 Z', fill: '#eef2f2', stroke: '#3b4f54', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, svg);
        svgEl('path', { d: 'M 34 29 C 52 21 88 22 122 26.5 C 94 27 58 28 34 29 Z', fill: '#6c8b94' }, svg);
        svgEl('path', { d: 'M 40 31 L 106 31', stroke: '#b8cbcf', 'stroke-width': 1.4 }, svg);
        svgEl('path', { d: 'M 103 24 Q 99 32 104 39', fill: 'none', stroke: '#4c6268', 'stroke-width': 1.2 }, svg);
        svgEl('circle', { cx: 115, cy: 26, r: 2.9, fill: '#f6f8f7', stroke: '#2c3d42', 'stroke-width': 1 }, svg);
        svgEl('circle', { cx: 115.6, cy: 26, r: 1.55, fill: '#18262b' }, svg);
        break;
      }
      case 'mandarin': {
        const draw=(d,fill,stroke='#4b432a')=>svgEl('path',{d,fill,stroke,'stroke-width':1.15,'stroke-linejoin':'round'},svg);
        draw('M31 29 Q5 6 6 31 Q5 54 31 36 Z','#cba555');
        draw('M30 27 Q38 5 51 16 L55 9 L60 14 L63 6 L68 13 L71 4 L76 12 L80 4 L84 13 L89 5 L92 15 L97 8 L99 20 Z','#b5a261');
        draw('M30 37 Q39 58 57 45 L86 56 L91 43 Z','#c9a260');
        draw('M26 32 Q49 10 80 14 C106 16 111 25 130 30 L118 34 L133 36 C111 53 62 55 38 39 Z','#d6b36b');
        draw('M29 32 Q68 0 110 24 L99 29 L88 23 L81 31 L77 19 L68 26 L58 21 L48 30 L41 28 Z','#69613c','none');
        for(const [x,y,rx,ry] of [[13,25,2,1.5],[13,33,2,1.5],[14,39,2,1.5],[24,31,2,2],[38,34,4,3],[50,31,6,5],[54,39,3,2],[62,27,5,7],[71,35,6,5],[80,25,6,9],[91,30,5,5],[99,26,4,4],[106,28,5,2],[65,43,3,2],[79,45,2,2]]){
          svgEl('ellipse',{cx:x,cy:y,rx,ry,fill:'#443b28',opacity:.87},svg);
        }
        draw('M98 25 Q107 31 99 42 M107 28 L120 28','none');
        draw('M96 35 Q70 24 77 41 Q85 48 96 35 Z','#ad8039');
        svgEl('circle',{cx:115,cy:28,r:3.45,fill:'#211c13',stroke:'#f5ce71','stroke-width':1.5},svg);
        svgEl('circle',{cx:116,cy:27,r:.85,fill:'#fff'},svg);
        break;
      }
      case 'snakehead': {
        // Rounded paddle tail
        svgEl('path', { d: 'M 26 23 C 11 19 6 25 6 32 C 6 39 11 45 26 40 Z', fill: '#475447', stroke: '#242c24', 'stroke-width': 1.2 }, svg);
        // Long dorsal and anal fins
        svgEl('path', { d: 'M 30 22 Q 62 11 94 18 L 94 23 L 30 24 Z', fill: '#576453', stroke: '#242c24', 'stroke-width': 1.1 }, svg);
        svgEl('path', { d: 'M 34 40 Q 60 50 84 42 L 34 39 Z', fill: '#64705e', stroke: '#242c24', 'stroke-width': 1.1 }, svg);
        // Cylindrical body & low flat head
        svgEl('path', { d: 'M 24 31 C 32 20 82 18 118 24 L 129 29 L 118 36 C 84 44 34 43 24 31 Z', fill: '#a9ae94', stroke: '#242c24', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, svg);
        svgEl('path', { d: 'M 26 29 C 36 21 82 19.5 117 24.5 C 86 25 46 27 26 29 Z', fill: '#3c483a' }, svg);
        // Blotches
        for (const [x, y, rx, ry] of [[42, 30, 5.5, 4], [58, 28, 6.2, 4.3], [74, 29, 5.8, 4], [90, 29, 5.5, 3.8], [50, 35, 4.2, 2.8], [66, 35, 4.4, 2.8], [82, 34, 4, 2.6]]) {
          svgEl('ellipse', { cx: x, cy: y, rx, ry, fill: '#2c3529', opacity: 0.65 }, svg);
        }
        svgEl('path', { d: 'M 103 24 Q 99 30 104 37', fill: 'none', stroke: '#2d372b', 'stroke-width': 1.3 }, svg);
        svgEl('circle', { cx: 117, cy: 26.5, r: 2.7, fill: '#d8d5b2', stroke: '#222b20', 'stroke-width': 1 }, svg);
        svgEl('circle', { cx: 117.5, cy: 26.5, r: 1.5, fill: '#181e16' }, svg);
        break;
      }
      default: {
        svgEl('ellipse', { cx: 70, cy: 31, rx: 44, ry: 14, fill: '#cfd8d6', stroke: '#2f4549', 'stroke-width': 1.4 }, svg);
      }
    }
    return svg;
  }

  function createGearIconSvg(kind, variant) {
    const svg = svgEl('svg', { viewBox: '0 0 48 26', 'aria-hidden': 'true' });
    const stroke = 'currentColor';
    if (kind === 'reel') {
      if (variant === 'spin') {
        svgEl('path', { d: 'M 12 4 L 34 4', stroke, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, svg);
        svgEl('path', { d: 'M 22 4 L 22 10 L 18 14', fill: 'none', stroke, 'stroke-width': 1.7, 'stroke-linecap': 'round' }, svg);
        svgEl('rect', { x: 24, y: 11, width: 10, height: 11, rx: 2, fill: 'none', stroke, 'stroke-width': 1.7 }, svg);
        svgEl('path', { d: 'M 24 14 L 34 14 M 24 18 L 34 18', stroke, 'stroke-width': 1, opacity: 0.65 }, svg);
        svgEl('path', { d: 'M 18 14 L 12 20 M 10 20 L 14 20', stroke, 'stroke-width': 1.7, 'stroke-linecap': 'round' }, svg);
      } else {
        svgEl('path', { d: 'M 10 20 L 38 20', stroke, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, svg);
        svgEl('path', { d: 'M 15 19 C 15 10 21 7 29 7 C 34 7 37 11 37 19 Z', fill: 'none', stroke, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }, svg);
        svgEl('circle', { cx: 24, cy: 13.5, r: 3.4, fill: 'none', stroke, 'stroke-width': 1.5 }, svg);
        svgEl('path', { d: 'M 32 8 L 36 4 M 36 4 L 39 5.5', stroke, 'stroke-width': 1.7, 'stroke-linecap': 'round' }, svg);
      }
    } else if (kind === 'line') {
      svgEl('ellipse', { cx: 20, cy: 13, rx: 9, ry: 8, fill: 'none', stroke, 'stroke-width': 1.6 }, svg);
      svgEl('ellipse', { cx: 20, cy: 13, rx: 4, ry: 3.5, fill: 'none', stroke, 'stroke-width': 1.2 }, svg);
      if (variant === 'nylon') {
        svgEl('path', { d: 'M 29 10 C 34 10 35 16 40 16 C 43 16 44 13 46 13', fill: 'none', stroke, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, svg);
      } else if (variant === 'fluoro') {
        svgEl('path', { d: 'M 29 10 L 45 17', fill: 'none', stroke, 'stroke-width': 1.7, 'stroke-linecap': 'round' }, svg);
        svgEl('path', { d: 'M 35 19 L 44 19', stroke, 'stroke-width': 1, 'stroke-dasharray': '2 2', opacity: 0.6 }, svg);
      } else {
        svgEl('path', { d: 'M 29 12 L 45 12', fill: 'none', stroke, 'stroke-width': 1.8, 'stroke-dasharray': '3 1.5', 'stroke-linecap': 'round' }, svg);
      }
    } else if (kind === 'hook') {
      if (variant === 'single') {
        svgEl('circle', { cx: 18, cy: 5, r: 2.2, fill: 'none', stroke, 'stroke-width': 1.5 }, svg);
        svgEl('path', { d: 'M 18 7.2 L 18 17 C 18 23 28 23 28 16 L 28 12 L 24.5 15', fill: 'none', stroke, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
      } else if (variant === 'treble') {
        svgEl('circle', { cx: 24, cy: 4.5, r: 2.1, fill: 'none', stroke, 'stroke-width': 1.4 }, svg);
        svgEl('path', { d: 'M 24 6.6 L 24 15 M 24 14 C 24 22 14 22 14 14 L 16.5 16.5 M 24 14 C 24 22 34 22 34 14 L 31.5 16.5 M 24 14 L 24 22', fill: 'none', stroke, 'stroke-width': 1.65, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
      } else {
        svgEl('circle', { cx: 18, cy: 5, r: 2.2, fill: 'none', stroke, 'stroke-width': 1.5 }, svg);
        svgEl('path', { d: 'M 18 7.2 L 18 17 C 18 23 28 23 28 16 L 28 12', fill: 'none', stroke, 'stroke-width': 1.8, 'stroke-linecap': 'round' }, svg);
        svgEl('circle', { cx: 28, cy: 11.2, r: 1.2, fill: stroke }, svg);
      }
    }
    return svg;
  }

  function createRodCurveSvg(rodId, drag) {
    const svg = svgEl('svg', { viewBox: '0 0 220 72', 'aria-hidden': 'true' });
    const bendMap = { UL: 46, L: 38, ML: 30, M: 22, MH: 15, H: 10 };
    const bend = bendMap[rodId] ?? 22;
    const tipX = 190 - bend * 0.45;
    const tipY = 18 + bend;

    // Waterline subtle reference
    svgEl('line', { x1: 12, y1: 62, x2: 208, y2: 62, stroke: '#cbd5d2', 'stroke-width': 1, 'stroke-dasharray': '3 3' }, svg);
    // Cork grip + rod blank flexing under load
    svgEl('path', { d: 'M 14 54 L 46 47', stroke: '#a07d4f', 'stroke-width': 5.5, 'stroke-linecap': 'round' }, svg);
    svgEl('path', {
      d: `M 44 47 Q 126 30 ${tipX} ${tipY}`,
      fill: 'none', stroke: '#125c66', 'stroke-width': 2.6, 'stroke-linecap': 'round',
    }, svg);
    // Line dropping down toward drag load
    svgEl('path', {
      d: `M ${tipX} ${tipY} L ${tipX + 6} 62`,
      fill: 'none', stroke: '#9a631d', 'stroke-width': 1.35, 'stroke-dasharray': drag < 35 ? '3 2' : 'none',
    }, svg);
    // Reel silhouette on grip
    svgEl('circle', { cx: 48, cy: 52, r: 4.5, fill: '#fdfcf9', stroke: '#1a2c2f', 'stroke-width': 1.4 }, svg);
    // Labels
    const t1 = svgEl('text', { x: 14, y: 18, fill: '#53666a', 'font-size': 11, 'font-family': 'Microsoft YaHei UI, sans-serif' }, svg);
    t1.textContent = `${rodId} 硬度弧度示意`;
    const t2 = svgEl('text', { x: 206, y: 18, fill: '#9a631d', 'font-size': 11, 'text-anchor': 'end', 'font-family': 'Microsoft YaHei UI, sans-serif' }, svg);
    t2.textContent = `泄力 ${drag}`;
    return svg;
  }

  function createChallengeIconSvg(kind) {
    const svg = svgEl('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    switch (kind) {
      case 'slam':
        svgEl('path', { d: 'M 4 12 L 8 8 L 12 12 L 16 7 L 20 12 L 18 18 H 6 Z' }, svg);
        break;
      case 'casts':
        svgEl('path', { d: 'M 5 19 L 17 6 M 17 6 L 17 12 M 17 6 L 11 6' }, svg);
        svgEl('circle', { cx: 18, cy: 17, r: 3 }, svg);
        break;
      case 'timed':
        svgEl('circle', { cx: 12, cy: 13, r: 7 }, svg);
        svgEl('path', { d: 'M 12 9 V 13 L 15 15 M 9 3 H 15' }, svg);
        break;
      case 'streak':
        svgEl('path', { d: 'M 4 17 L 9 12 L 13 15 L 20 7' }, svg);
        svgEl('path', { d: 'M 15 7 H 20 V 12' }, svg);
        break;
      case 'lure':
        svgEl('ellipse', { cx: 12, cy: 11, rx: 6, ry: 3.5 }, svg);
        svgEl('path', { d: 'M 6 11 L 3 9 V 13 Z M 12 14.5 V 19 Q 12 21 15 20' }, svg);
        break;
      case 'ul':
        svgEl('path', { d: 'M 4 19 Q 10 9 20 6 M 20 6 V 16' }, svg);
        break;
      case 'perfect':
        svgEl('path', { d: 'M 12 3 L 19 7 V 12 C 19 16.5 16 19.5 12 21 C 8 19.5 5 16.5 5 12 V 7 Z' }, svg);
        svgEl('path', { d: 'M 9 12.2 L 11.2 14.5 L 15.5 9.8' }, svg);
        break;
      default:
        svgEl('circle', { cx: 12, cy: 12, r: 7 }, svg);
    }
    return svg;
  }

  function createProgressBarSvg(progress, goal, isLost = false) {
    const ratio = goal > 0 ? Math.max(0, Math.min(1, progress / goal)) : 0;
    const width = Math.round(ratio * 200);
    const svg = svgEl('svg', { viewBox: '0 0 200 7', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    svgEl('rect', { x: 0, y: 0, width: 200, height: 7, rx: 3.5, fill: 'rgba(26,44,47,0.12)' }, svg);
    if (width > 0) {
      svgEl('rect', { x: 0, y: 0, width, height: 7, rx: 3.5, fill: isLost ? '#a93d33' : '#125c66' }, svg);
    }
    return svg;
  }

  function createGestureWaveSvg(id) {
    const svg = svgEl('svg', { viewBox: '0 0 180 30', 'aria-hidden': 'true' });
    svgEl('line', { x1: 6, y1: 15, x2: 174, y2: 15, stroke: '#d6cfc2', 'stroke-width': 1, 'stroke-dasharray': '3 3' }, svg);
    // Explicit curves without reflected T commands so every path stays strictly inside y ∈ [5, 26].
    const paths = {
      steady: 'M 10 15 Q 24 11 38 15 Q 52 19 66 15 Q 80 11 94 15 Q 108 19 122 15 Q 136 11 150 15 Q 160 18 170 15',
      twitch: 'M 10 18 L 22 18 L 26 8 L 32 18 L 36 8 L 42 18 L 76 18 L 80 8 L 86 18 L 90 8 L 96 18 L 130 18 L 134 8 L 140 18 L 144 8 L 150 18 L 170 18',
      hop: 'M 10 24 Q 26 6 42 24 Q 58 6 74 24 Q 90 6 106 24 Q 122 6 138 24 Q 154 6 170 24',
      drag: 'M 10 23 L 45 23 L 52 21 L 88 23 L 95 21 L 130 23 L 138 21 L 170 23',
      shake: 'M 10 15 L 18 10 L 24 20 L 30 10 L 36 20 L 42 10 L 48 20 L 54 15 L 86 15 L 92 10 L 98 20 L 104 10 L 110 20 L 116 10 L 122 20 L 130 15 L 170 15',
      dash: 'M 10 18 L 36 18 L 54 7 L 78 18 L 102 18 L 120 7 L 146 18 L 170 18',
      drop: 'M 10 6 C 45 8 78 15 112 20 C 136 23 154 25 170 25',
    };
    svgEl('path', {
      d: paths[id] || paths.steady,
      fill: 'none', stroke: '#125c66', 'stroke-width': 2.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, svg);
    if (id === 'drop') {
      svgEl('circle', { cx: 170, cy: 25, r: 3, fill: '#9a631d' }, svg);
    } else if (id === 'twitch') {
      svgEl('circle', { cx: 10, cy: 18, r: 2.6, fill: '#9a631d' }, svg);
    } else {
      svgEl('circle', { cx: 10, cy: id === 'hop' || id === 'drag' ? 24 : 15, r: 2.6, fill: '#9a631d' }, svg);
    }
    return svg;
  }

  function createTensionGuideSvg() {
    const svg = svgEl('svg', { viewBox: '0 0 600 94', 'aria-hidden': 'true' });
    // Bar track
    svgEl('rect', { x: 24, y: 30, width: 168, height: 22, rx: 5, fill: '#e8e2d5', stroke: '#cdc4b4', 'stroke-width': 1 }, svg);
    svgEl('rect', { x: 192, y: 30, width: 216, height: 22, fill: '#f3dfb4', stroke: '#c58f36', 'stroke-width': 2 }, svg);
    svgEl('rect', { x: 408, y: 30, width: 168, height: 22, rx: 5, fill: '#efd7d3', stroke: '#cb9992', 'stroke-width': 1 }, svg);
    // Marker inside yellow zone
    svgEl('rect', { x: 296, y: 23, width: 8, height: 36, rx: 3, fill: '#125c66' }, svg);

    const addText = (x, y, text, color, weight = '500', anchor = 'middle', size = 12.5) => {
      const t = svgEl('text', { x, y, fill: color, 'font-size': size, 'font-weight': weight, 'text-anchor': anchor, 'font-family': 'Microsoft YaHei UI, sans-serif' }, svg);
      t.textContent = text;
    };
    addText(108, 19, '松弛区（松开收线）', '#53666a');
    addText(300, 19, '黄框稳定区（持续收线）', '#8a5718', '700');
    addText(492, 19, '过载区（注意泄力）', '#a93d33');
    addText(108, 74, '长时间过松易脱钩', '#76888c', '400', 'middle', 11.5);
    addText(300, 74, '「完美控线」需全程留在此框内', '#125c66', '600', 'middle', 11.5);
    addText(492, 74, '持续过紧易断线', '#a93d33', '400', 'middle', 11.5);
    return svg;
  }

  function createJumpGuideSvg() {
    const svg = svgEl('svg', { viewBox: '0 0 280 76', 'aria-hidden': 'true' });
    svgEl('path', { d: 'M 8 54 Q 40 50 72 54 T 136 54 T 200 54 T 272 54', fill: 'none', stroke: '#79a4ab', 'stroke-width': 1.6 }, svg);
    // Splashing arcs
    svgEl('path', { d: 'M 118 52 Q 140 12 172 38', fill: 'none', stroke: '#9a631d', 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, svg);
    // Small leaping fish silhouette
    svgEl('path', { d: 'M 134 28 C 142 18 158 17 167 24 L 161 28 L 165 32 C 155 34 142 33 134 28 Z', fill: '#125c66' }, svg);
    // Rod angled lower (压竿)
    svgEl('path', { d: 'M 22 46 Q 68 38 110 42', fill: 'none', stroke: '#1a2c2f', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, svg);
    svgEl('path', { d: 'M 66 24 L 66 36 M 62 32 L 66 37 L 70 32', fill: 'none', stroke: '#a93d33', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    const t = svgEl('text', { x: 66, y: 18, fill: '#a93d33', 'font-size': 11, 'font-weight': '600', 'text-anchor': 'middle', 'font-family': 'Microsoft YaHei UI, sans-serif' }, svg);
    t.textContent = '鼠标下移压竿';
    const t2 = svgEl('text', { x: 222, y: 26, fill: '#53666a', 'font-size': 11, 'text-anchor': 'middle', 'font-family': 'Microsoft YaHei UI, sans-serif' }, svg);
    t2.textContent = '跃水洗鳃';
    return svg;
  }

  function createSlackGuideSvg() {
    const svg = svgEl('svg', { viewBox: '0 0 280 76', 'aria-hidden': 'true' });
    svgEl('path', { d: 'M 8 54 Q 40 50 72 54 T 136 54 T 200 54 T 272 54', fill: 'none', stroke: '#79a4ab', 'stroke-width': 1.6 }, svg);
    // Rod + slack curve turning tight
    svgEl('path', { d: 'M 22 48 Q 52 28 84 20', fill: 'none', stroke: '#1a2c2f', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, svg);
    svgEl('path', { d: 'M 84 20 Q 126 52 178 44', fill: 'none', stroke: '#9a631d', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, svg);
    // Fish charging left toward angler
    svgEl('path', { d: 'M 176 42 C 186 35 202 36 212 42 L 204 45 L 210 49 C 198 51 186 48 176 42 Z', fill: '#125c66' }, svg);
    svgEl('path', { d: 'M 170 30 L 146 30 M 151 26 L 145 30 L 151 34', fill: 'none', stroke: '#125c66', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    const t = svgEl('text', { x: 158, y: 20, fill: '#125c66', 'font-size': 11, 'font-weight': '600', 'text-anchor': 'middle', 'font-family': 'Microsoft YaHei UI, sans-serif' }, svg);
    t.textContent = '鱼朝人冲 · 按住收线';
    return svg;
  }

  function createCheckSvg() {
    const svg = svgEl('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    svgEl('path', { d: 'M 3.2 8.4 L 6.6 11.7 L 12.8 4.8' }, svg);
    return svg;
  }

  function createLockSvg() {
    const svg = svgEl('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    svgEl('rect', { x: 3.5, y: 7.2, width: 9, height: 6, rx: 1.4 }, svg);
    svgEl('path', { d: 'M 5.5 7.2 V 5.4 A 2.5 2.5 0 0 1 10.5 5.4 V 7.2' }, svg);
    return svg;
  }

  // -------------------- Formatting Helpers --------------------

  function num(val) {
    return typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : 0;
  }

  function formatInt(val) {
    return Math.round(num(val)).toLocaleString('zh-CN');
  }

  function formatRate(numer, denom) {
    const d = num(denom);
    if (!d) return '—';
    const pct = (num(numer) / d) * 100;
    return `${pct.toFixed(pct >= 100 || pct === 0 ? 0 : 1)}%`;
  }

  function formatDuration(ms) {
    const v = num(ms);
    if (!v) return '—';
    const totalSec = v / 1000;
    if (totalSec < 60) return `${totalSec.toFixed(1)} 秒`;
    const mins = Math.floor(totalSec / 60);
    const secs = Math.floor(totalSec % 60);
    return `${mins} 分 ${String(secs).padStart(2, '0')} 秒`;
  }

  function formatCountdown(endsAt) {
    if (!endsAt || !Number.isFinite(endsAt)) return '';
    const remMs = Math.max(0, endsAt - Date.now());
    const totalSec = Math.ceil(remMs / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  function stripCountdownFromDetail(text) {
    if (!text) return '';
    return String(text).replace(/[，,]\s*剩余(?:约)?\s*[\d分秒:：\s]+$/u, '').trim();
  }

  function formatTimestamp(ms) {
    if (!ms || !Number.isFinite(ms)) return '';
    try {
      const d = new Date(ms);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return `${y}-${m}-${day} ${hh}:${mm}`;
    } catch {
      return '';
    }
  }

  function normalizeGear(raw) {
    const g = raw && typeof raw === 'object' ? raw : {};
    const rod = ROD_OPTIONS.some((o) => o.id === g.rod) ? g.rod : DEFAULT_GEAR.rod;
    const reel = REEL_OPTIONS.some((o) => o.id === g.reel) ? g.reel : DEFAULT_GEAR.reel;
    const line = LINE_OPTIONS.some((o) => o.id === g.line) ? g.line : DEFAULT_GEAR.line;
    const hook = HOOK_OPTIONS.some((o) => o.id === g.hook) ? g.hook : DEFAULT_GEAR.hook;
    const rawDrag = Number(g.drag);
    const drag = Number.isFinite(rawDrag) ? Math.max(0, Math.min(100, Math.round(rawDrag))) : DEFAULT_GEAR.drag;
    return { rod, reel, line, drag, hook };
  }

  function gearsEqual(a, b) {
    return a.rod === b.rod && a.reel === b.reel && a.line === b.line && a.drag === b.drag && a.hook === b.hook;
  }

  function dragToneLabel(drag) {
    if (drag <= 25) return '偏松 · 顺畅护线';
    if (drag <= 65) return '均衡 · 稳健控鱼';
    return '偏紧 · 强力牵制';
  }

  function optionLabel(list, id) {
    return list.find((item) => item.id === id)?.label || id;
  }

  // -------------------- Application State --------------------

  const state = {
    ready: false,
    loadError: '',
    activeTab: 'tackle',
    scrollTops: { tackle: 0, gear: 0, challenge: 0, stats: 0, guide: 0 },

    species: { ...DEFAULT_SPECIES },
    lures: { ...DEFAULT_LURES },
    visibleSpecies: [],
    aliveSpecies: [],
    currentLure: 'jig-paddle-tail',
    mode: 'tease',
    sport: {
      gear: { ...DEFAULT_GEAR },
      stats: {
        casts: 0, bites: 0, hooks: 0, landed: 0, broken: 0, escaped: 0,
        streak: 0, bestStreak: 0, fastestMs: 0, longestMs: 0,
        byLure: {}, bySpecies: {},
      },
      challenge: null,
      achievements: [],
      notice: '',
    },

    // Unsaved interactive drafts preserved across routine onChange & tab switches.
    lureFilter: 'all',
    previewLureId: 'jig-paddle-tail',
    gearDraft: { ...DEFAULT_GEAR },
    gearDirty: false,
    gearDraftVersion: 0,
    challengeDraft: {
      kind: 'slam',
      target: '',
      lure: 'jig-paddle-tail',
    },
    showAllLureStats: false,

    pendingCloseAction: '', // '' | 'lure' | 'start' — guards cross-tab unsaved gear edits
    submitting: false,
    feedback: { text: '', tone: '' },
    lastNoticeSeen: '',
    renderSigs: {
      tackle: '',
      gearControls: '',
      gearSummary: '',
      challengeBanner: '',
      challengeList: '',
      challengeConfig: '',
      stats: '',
    },
    unsubscribe: null,
    countdownTimer: null,
  };

  // -------------------- DOM Refs --------------------

  const el = {
    titlebarStatus: document.getElementById('titlebar-status'),
    endModeBtn: document.getElementById('end-mode-btn'),
    closeBtn: document.getElementById('close-btn'),
    tabBtns: Array.from(document.querySelectorAll('.tab-btn')),
    panels: {
      tackle: document.getElementById('panel-tackle'),
      gear: document.getElementById('panel-gear'),
      challenge: document.getElementById('panel-challenge'),
      stats: document.getElementById('panel-stats'),
      guide: document.getElementById('panel-guide'),
    },
    gearDirtyDot: document.getElementById('gear-dirty-dot'),
    challengeActiveDot: document.getElementById('challenge-active-dot'),
    globalAlert: document.getElementById('global-alert'),
    globalAlertText: document.getElementById('global-alert-text'),
    retryReadBtn: document.getElementById('retry-read-btn'),

    tackleSummary: document.getElementById('tackle-summary'),
    lureFilters: document.getElementById('lure-filters'),
    lureGrid: document.getElementById('lure-grid'),
    lureDetail: document.getElementById('lure-detail'),

    gearStatusBadge: document.getElementById('gear-status-badge'),
    gearControls: document.getElementById('gear-controls'),
    gearSummary: document.getElementById('gear-summary'),

    challengeBanner: document.getElementById('challenge-banner'),
    challengeReachNote: document.getElementById('challenge-reach-note'),
    challengeList: document.getElementById('challenge-list'),
    challengeConfig: document.getElementById('challenge-config'),

    statsOverview: document.getElementById('stats-overview'),
    speciesAtlas: document.getElementById('species-atlas'),
    toggleAllLuresBtn: document.getElementById('toggle-all-lures-btn'),
    lureStatsWrap: document.getElementById('lure-stats-wrap'),
    achievementCount: document.getElementById('achievement-count'),
    achievementList: document.getElementById('achievement-list'),

    guideContent: document.getElementById('guide-content'),
    feedback: document.getElementById('feedback'),
    footerActions: document.getElementById('footer-actions'),
  };

  function setFeedback(text, tone = '') {
    state.feedback = { text, tone };
    renderFeedback();
  }

  function renderFeedback() {
    el.feedback.classList.remove('is-ok', 'is-warn', 'is-error');
    el.feedback.textContent = state.feedback.text;
    if (state.feedback.tone === 'ok') el.feedback.classList.add('is-ok');
    else if (state.feedback.tone === 'warn') el.feedback.classList.add('is-warn');
    else if (state.feedback.tone === 'error') el.feedback.classList.add('is-error');
  }

  function getLureIds() {
    return Object.keys(state.lures);
  }

  function getLureName(id) {
    return state.lures[id] || DEFAULT_LURES[id] || id;
  }

  function getSpeciesName(id) {
    return state.species[id] || DEFAULT_SPECIES[id] || id;
  }

  function getReachableSpecies() {
    const aliveSet = new Set(state.aliveSpecies);
    return state.visibleSpecies.filter((id) => aliveSet.has(id));
  }

  function closeWindow() {
    if (window.angler && typeof window.angler.close === 'function') {
      window.angler.close();
    }
  }

  async function sendCommand(cmd) {
    if (!window.angler || typeof window.angler.send !== 'function') {
      return { ok: false, error: '未连接到主进程接口，请关闭窗口后重试。' };
    }
    try {
      const res = await window.angler.send(cmd);
      if (res && typeof res === 'object' && res.ok === true) return { ok: true };
      const msg = res && typeof res.error === 'string' && res.error.trim()
        ? res.error.trim()
        : '操作未成功，请稍后重试。';
      return { ok: false, error: msg };
    } catch (err) {
      const detail = err && typeof err.message === 'string' ? err.message.trim() : '';
      return { ok: false, error: detail ? `操作失败：${detail}` : '操作失败，请稍后重试。' };
    }
  }

  // -------------------- Snapshot Parsing --------------------

  function applySnapshot(data, source) {
    if (!data || typeof data !== 'object') {
      throw new Error('读取的数据格式异常');
    }

    if (data.species && typeof data.species === 'object') {
      const cleanSpecies = {};
      for (const [k, v] of Object.entries(data.species)) {
        if (k && typeof v === 'string' && v.trim()) cleanSpecies[k] = v.trim();
      }
      if (Object.keys(cleanSpecies).length > 0) state.species = cleanSpecies;
    }

    if (data.lures && typeof data.lures === 'object') {
      const cleanLures = {};
      for (const [k, v] of Object.entries(data.lures)) {
        if (k && typeof v === 'string' && v.trim()) cleanLures[k] = v.trim();
      }
      if (Object.keys(cleanLures).length > 0) state.lures = cleanLures;
    }

    const validSpeciesIds = new Set(Object.keys(state.species));
    const validLureIds = new Set(Object.keys(state.lures));

    state.visibleSpecies = Array.isArray(data.visibleSpecies)
      ? data.visibleSpecies.filter((id) => typeof id === 'string' && validSpeciesIds.has(id))
      : [];

    state.aliveSpecies = Array.isArray(data.aliveSpecies)
      ? data.aliveSpecies.filter((id) => typeof id === 'string' && validSpeciesIds.has(id))
      : [];

    state.currentLure = typeof data.lure === 'string' && validLureIds.has(data.lure)
      ? data.lure
      : (getLureIds()[0] || 'jig-paddle-tail');

    state.mode = typeof data.mode === 'string' ? data.mode : 'tease';

    const rawSport = data.sport && typeof data.sport === 'object' ? data.sport : {};
    const savedGear = normalizeGear(rawSport.gear);
    const rawStats = rawSport.stats && typeof rawSport.stats === 'object' ? rawSport.stats : {};
    state.sport = {
      gear: savedGear,
      stats: {
        casts: num(rawStats.casts),
        bites: num(rawStats.bites),
        hooks: num(rawStats.hooks),
        landed: num(rawStats.landed),
        broken: num(rawStats.broken),
        escaped: num(rawStats.escaped),
        streak: num(rawStats.streak),
        bestStreak: num(rawStats.bestStreak),
        fastestMs: num(rawStats.fastestMs),
        longestMs: num(rawStats.longestMs),
        byLure: rawStats.byLure && typeof rawStats.byLure === 'object' ? rawStats.byLure : {},
        bySpecies: rawStats.bySpecies && typeof rawStats.bySpecies === 'object' ? rawStats.bySpecies : {},
      },
      challenge: rawSport.challenge && typeof rawSport.challenge === 'object' ? rawSport.challenge : null,
      achievements: Array.isArray(rawSport.achievements) ? rawSport.achievements.filter(Boolean) : [],
      notice: typeof rawSport.notice === 'string' ? rawSport.notice.trim() : '',
    };

    // Preserve unsaved selections on routine updates.
    if (source === 'init') {
      state.previewLureId = state.currentLure;
      state.gearDraft = { ...savedGear };
      state.gearDirty = false;
      state.gearDraftVersion += 1;
      state.pendingCloseAction = '';
      state.challengeDraft.lure = state.currentLure;
      const reachable = getReachableSpecies();
      state.challengeDraft.target = reachable[0] || '';
      if (typeof data.tab === 'string' && VALID_TABS.has(data.tab)) {
        state.activeTab = data.tab;
      }
      if (state.sport.notice) {
        state.lastNoticeSeen = state.sport.notice;
      }
    } else {
      if (!validLureIds.has(state.previewLureId)) {
        state.previewLureId = state.currentLure;
      }
      if (!state.gearDirty && !state.submitting) {
        state.gearDraft = { ...savedGear };
      } else {
        state.gearDirty = !gearsEqual(state.gearDraft, savedGear);
      }
      if (!validLureIds.has(state.challengeDraft.lure)) {
        state.challengeDraft.lure = state.currentLure;
      }
      // Only switch tab when the update explicitly sends a valid tab (tray jump).
      if (typeof data.tab === 'string' && VALID_TABS.has(data.tab)) {
        switchTab(data.tab, false);
      }
      if (state.sport.notice && state.sport.notice !== state.lastNoticeSeen) {
        state.lastNoticeSeen = state.sport.notice;
        setFeedback(state.sport.notice, 'ok');
      }
    }

    state.ready = true;
    state.loadError = '';
    syncCountdownTimer();
    renderAll(false);
  }

  function syncCountdownTimer() {
    if (state.countdownTimer) {
      clearInterval(state.countdownTimer);
      state.countdownTimer = null;
    }
    const ch = state.sport.challenge;
    if (ch && ch.kind === 'timed' && ch.status === 'active' && ch.endsAt > 0) {
      state.countdownTimer = setInterval(() => {
        const node = document.getElementById('timed-countdown');
        if (!node) return;
        node.textContent = `剩余 ${formatCountdown(ch.endsAt)}`;
      }, 1000);
    }
  }

  // -------------------- Tab Switching & Scroll Memory --------------------

  function switchTab(nextTab, focusTabBtn = false) {
    if (!VALID_TABS.has(nextTab)) return;
    if (state.activeTab !== nextTab) {
      const currentPanel = el.panels[state.activeTab];
      if (currentPanel) state.scrollTops[state.activeTab] = currentPanel.scrollTop;
      state.activeTab = nextTab;
      if (state.pendingCloseAction) {
        state.pendingCloseAction = '';
        if (state.feedback.tone === 'warn') setFeedback('', '');
      }
    }

    for (const btn of el.tabBtns) {
      const active = btn.dataset.tab === state.activeTab;
      btn.setAttribute('aria-selected', String(active));
      btn.tabIndex = active ? 0 : -1;
      if (active && focusTabBtn) btn.focus();
    }

    for (const tab of TAB_ORDER) {
      const panel = el.panels[tab];
      const isCurrent = tab === state.activeTab;
      panel.hidden = !isCurrent;
      if (isCurrent) {
        panel.scrollTop = state.scrollTops[tab] || 0;
      }
    }

    renderFooter();
  }

  // -------------------- Renderers --------------------

  function renderHeader() {
    if (!state.ready) {
      el.titlebarStatus.hidden = true;
      el.endModeBtn.hidden = true;
    } else {
      el.titlebarStatus.hidden = false;
      const modeText = state.mode === 'lure' ? '路亚中' : state.mode === 'feed' ? '投食中' : '巡游中';
      el.titlebarStatus.textContent = `${modeText} · ${getLureName(state.currentLure)}`;
      el.endModeBtn.hidden = state.mode !== 'lure';
      el.endModeBtn.disabled = state.submitting;
    }

    el.gearDirtyDot.hidden = !state.gearDirty;
    el.challengeActiveDot.hidden = !(state.sport.challenge && state.sport.challenge.status === 'active');

    if (state.loadError) {
      el.globalAlert.hidden = false;
      el.globalAlertText.textContent = state.loadError;
      el.retryReadBtn.hidden = !window.angler || typeof window.angler.read !== 'function';
    } else {
      el.globalAlert.hidden = true;
    }
  }

  function renderTackleTab(force = false) {
    const allIds = getLureIds();
    const activeChallenge = state.sport.challenge;
    const challengeLureId = activeChallenge && activeChallenge.status === 'active' && activeChallenge.lure
      ? activeChallenge.lure
      : '';
    const pid = state.previewLureId;
    const pStat = state.sport.stats.byLure[pid] || {};
    const sig = JSON.stringify([
      state.lureFilter,
      pid,
      state.currentLure,
      challengeLureId,
      allIds.map((id) => [id, state.lures[id]]),
      state.visibleSpecies,
      state.aliveSpecies,
      pStat.casts || 0,
      pStat.landed || 0,
      pStat.hooks || 0,
    ]);
    if (!force && sig === state.renderSigs.tackle) return;
    state.renderSigs.tackle = sig;

    const filteredIds = state.lureFilter === 'all'
      ? allIds
      : allIds.filter((id) => (LURE_META[id]?.category || 'soft') === state.lureFilter);

    el.tackleSummary.textContent = state.lureFilter === 'all'
      ? `共 ${allIds.length} 款拟饵，点击查看偏好与操作手法`
      : `当前分类 ${filteredIds.length} 款`;

    // Category filter pills
    const filterFrag = document.createDocumentFragment();
    for (const cat of LURE_CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-pill';
      btn.textContent = cat.label;
      btn.setAttribute('aria-pressed', String(state.lureFilter === cat.id));
      btn.addEventListener('click', () => {
        state.lureFilter = cat.id;
        renderTackleTab(true);
      });
      filterFrag.appendChild(btn);
    }
    el.lureFilters.replaceChildren(filterFrag);

    // Lure grid
    const gridFrag = document.createDocumentFragment();
    for (const id of filteredIds) {
      const meta = LURE_META[id] || { prefs: [], primaryGestures: [], secondaryGestures: [], layer: '全泳层' };
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lure-slot';
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(state.previewLureId === id));
      btn.dataset.lure = id;

      const well = document.createElement('div');
      well.className = 'lure-tray-well';
      well.appendChild(createLureSvg(id));

      if (id === state.currentLure) {
        const badge = document.createElement('span');
        badge.className = 'lure-slot-badge';
        badge.textContent = '当前';
        well.appendChild(badge);
      }
      if (id === challengeLureId) {
        const badge = document.createElement('span');
        badge.className = 'lure-slot-badge is-challenge';
        badge.textContent = '挑战';
        well.appendChild(badge);
      }

      const info = document.createElement('div');
      info.className = 'lure-slot-info';

      const nameEl = document.createElement('span');
      nameEl.className = 'lure-slot-name';
      nameEl.textContent = getLureName(id);

      const metaEl = document.createElement('span');
      metaEl.className = 'lure-slot-meta';
      const prefText = meta.prefs.length
        ? `偏 ${meta.prefs.map(getSpeciesName).join('、')}`
        : '—';
      metaEl.textContent = id === 'wacky' ? `${prefText} · 养伤可用` : prefText;

      info.append(nameEl, metaEl);
      btn.append(well, info);

      btn.addEventListener('click', () => {
        if (state.previewLureId !== id) {
          state.previewLureId = id;
          state.pendingCloseAction = '';
        }
        renderTackleTab(true);
        renderFooter();
      });
      btn.addEventListener('dblclick', () => {
        if (state.previewLureId !== id) {
          state.previewLureId = id;
          state.pendingCloseAction = '';
        }
        equipPreviewLure();
      });
      gridFrag.appendChild(btn);
    }
    el.lureGrid.replaceChildren(gridFrag);

    // Detail pane for selected/previewed lure
    const pmeta = LURE_META[pid] || {
      category: 'soft', layer: '全泳层', prefs: [],
      primaryGestures: [], secondaryGestures: [],
      tip: '结合左键按压与鼠标移动引鱼追咬。', note: '',
    };
    const detailFrag = document.createDocumentFragment();

    const head = document.createElement('div');
    const hTitle = document.createElement('h3');
    hTitle.className = 'detail-heading';
    hTitle.textContent = getLureName(pid);
    const hSub = document.createElement('p');
    hSub.className = 'detail-sub';
    const catName = LURE_CATEGORIES.find((c) => c.id === pmeta.category)?.label || '拟饵';
    hSub.textContent = `${catName} · ${pmeta.layer}`;
    head.append(hTitle, hSub);

    const stage = document.createElement('div');
    stage.className = 'lure-preview-stage';
    stage.appendChild(createLureSvg(pid));

    const prefBlock = document.createElement('div');
    const prefLabel = document.createElement('p');
    prefLabel.className = 'detail-label';
    prefLabel.textContent = '偏好鱼种';
    const prefList = document.createElement('div');
    prefList.className = 'pref-list';
    const aliveSet = new Set(state.aliveSpecies);
    const visSet = new Set(state.visibleSpecies);
    for (const sid of pmeta.prefs) {
      const pill = document.createElement('span');
      const isAliveVis = aliveSet.has(sid) && visSet.has(sid);
      pill.className = isAliveVis ? 'pref-pill is-alive' : 'pref-pill';
      const dot = document.createElement('span');
      dot.className = 'pref-pill-dot';
      const txt = document.createElement('span');
      txt.textContent = isAliveVis
        ? `${getSpeciesName(sid)}（上屏）`
        : (visSet.has(sid) ? `${getSpeciesName(sid)}（不可咬饵）` : getSpeciesName(sid));
      pill.append(dot, txt);
      prefList.appendChild(pill);
    }
    prefBlock.append(prefLabel, prefList);

    const gestBlock = document.createElement('div');
    const gestLabel = document.createElement('p');
    gestLabel.className = 'detail-label';
    gestLabel.textContent = '契合手法';
    const gestList = document.createElement('div');
    gestList.className = 'gesture-tag-list';
    for (const gid of pmeta.primaryGestures || []) {
      const tag = document.createElement('span');
      tag.className = 'gesture-tag is-primary';
      tag.textContent = `主 · ${GESTURE_NAMES[gid] || gid}`;
      gestList.appendChild(tag);
    }
    for (const gid of pmeta.secondaryGestures || []) {
      const tag = document.createElement('span');
      tag.className = 'gesture-tag';
      tag.textContent = `副 · ${GESTURE_NAMES[gid] || gid}`;
      gestList.appendChild(tag);
    }
    gestBlock.append(gestLabel, gestList);

    const tipBlock = document.createElement('div');
    const tipLabel = document.createElement('p');
    tipLabel.className = 'detail-label';
    tipLabel.textContent = '操作说明';
    const tipBody = document.createElement('p');
    tipBody.className = 'detail-body';
    tipBody.textContent = pmeta.tip;
    tipBlock.append(tipLabel, tipBody);

    const statRow = document.createElement('div');
    statRow.className = 'mini-stats-row';
    for (const [k, v] of [['抛竿', formatInt(pStat.casts)], ['上岸', formatInt(pStat.landed)], ['上岸率', formatRate(pStat.landed, pStat.hooks)]]) {
      const cell = document.createElement('div');
      const val = document.createElement('span');
      val.className = 'mini-stat-val';
      val.textContent = v;
      const key = document.createElement('span');
      key.className = 'mini-stat-key';
      key.textContent = k;
      cell.append(val, key);
      statRow.appendChild(cell);
    }

    detailFrag.append(head, stage, prefBlock, gestBlock, tipBlock);
    if (pmeta.note) {
      const noteP = document.createElement('p');
      noteP.className = 'detail-sub';
      noteP.textContent = pmeta.note;
      detailFrag.appendChild(noteP);
    }
    detailFrag.appendChild(statRow);

    if (challengeLureId && challengeLureId !== pid) {
      const warn = document.createElement('div');
      warn.className = 'detail-callout';
      warn.textContent = `当前挑战指定拟饵为「${getLureName(challengeLureId)}」。换用其他拟饵不会自动清除挑战。`;
      detailFrag.appendChild(warn);
    }

    el.lureDetail.replaceChildren(detailFrag);
  }

  function updateGearStatusBadge() {
    el.gearStatusBadge.className = 'status-tag';
    if (state.gearDirty) {
      el.gearStatusBadge.textContent = '有未保存改动';
      el.gearStatusBadge.classList.add('is-dirty');
    } else if (gearsEqual(state.gearDraft, DEFAULT_GEAR)) {
      el.gearStatusBadge.textContent = '基准配置';
    } else {
      el.gearStatusBadge.textContent = '已保存';
      el.gearStatusBadge.classList.add('is-active');
    }
  }

  function renderGearTab(force = false) {
    const draft = state.gearDraft;
    const saved = state.sport.gear;
    state.gearDirty = !gearsEqual(draft, saved);
    updateGearStatusBadge();

    const sig = JSON.stringify([draft, saved, state.submitting]);
    // Do not tear down the gear controls DOM while the drag slider has focus (preserves active drag/arrow input).
    const activeEl = document.activeElement;
    const sliderFocused = Boolean(activeEl && activeEl.id === 'gear-drag-slider');
    if (!force && sig === state.renderSigs.gearControls) {
      renderGearSummary(false);
      return;
    }
    if (!force && sliderFocused) {
      const sliderNode = document.getElementById('gear-drag-slider');
      const numNode = document.getElementById('gear-drag-num');
      const curNode = document.getElementById('gear-drag-current');
      const minusNode = document.getElementById('gear-drag-minus');
      const plusNode = document.getElementById('gear-drag-plus');
      if (sliderNode && !state.gearDirty) sliderNode.value = String(draft.drag);
      if (numNode && !state.gearDirty) numNode.textContent = String(draft.drag);
      if (curNode) curNode.textContent = dragToneLabel(draft.drag) + (draft.drag !== saved.drag ? '（未保存）' : '');
      if (minusNode) minusNode.disabled = state.submitting || draft.drag <= 0;
      if (plusNode) plusNode.disabled = state.submitting || draft.drag >= 100;
      renderGearSummary(false);
      return;
    }
    state.renderSigs.gearControls = sig;

    const frag = document.createDocumentFragment();

    const makeOptionGroup = (key, title, options, isCardStyle) => {
      const group = document.createElement('div');
      group.className = 'gear-group';
      const head = document.createElement('div');
      head.className = 'gear-group-head';
      const h = document.createElement('h3');
      h.className = 'gear-group-title';
      h.textContent = title;
      const cur = document.createElement('span');
      cur.className = 'gear-group-current';
      const activeOpt = options.find((o) => o.id === draft[key]) || options[0];
      cur.textContent = activeOpt.label + (draft[key] !== saved[key] ? '（未保存）' : '');
      head.append(h, cur);

      const row = document.createElement('div');
      row.className = isCardStyle ? 'gear-option-row is-cards' : 'gear-option-row';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', title);

      for (const opt of options) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gear-btn';
        btn.disabled = state.submitting;
        btn.setAttribute('aria-pressed', String(draft[key] === opt.id));
        if (isCardStyle) {
          const icon = document.createElement('span');
          icon.className = 'gear-btn-icon';
          icon.appendChild(createGearIconSvg(key, opt.id));
          btn.appendChild(icon);
        }
        const label = document.createElement('span');
        label.className = 'gear-btn-label';
        label.textContent = opt.label;
        const sub = document.createElement('span');
        sub.className = 'gear-btn-sub';
        sub.textContent = opt.sub;
        btn.append(label, sub);

        btn.addEventListener('click', () => {
          if (state.submitting) return;
          state.gearDraft[key] = opt.id;
          state.gearDraftVersion += 1;
          state.gearDirty = !gearsEqual(state.gearDraft, state.sport.gear);
          state.pendingCloseAction = '';
          renderHeader();
          renderGearTab(true);
          renderFooter();
        });
        row.appendChild(btn);
      }

      const tradeoff = document.createElement('p');
      tradeoff.className = 'gear-tradeoff';
      tradeoff.textContent = activeOpt.note;

      group.append(head, row, tradeoff);
      return group;
    };

    frag.appendChild(makeOptionGroup('rod', '钓竿硬度', ROD_OPTIONS, false));
    frag.appendChild(makeOptionGroup('reel', '渔轮类型', REEL_OPTIONS, true));
    frag.appendChild(makeOptionGroup('line', '钓线材质', LINE_OPTIONS, true));

    // Drag slider group (0..100 integer)
    const dragGroup = document.createElement('div');
    dragGroup.className = 'gear-group';
    const dHead = document.createElement('div');
    dHead.className = 'gear-group-head';
    const dTitle = document.createElement('h3');
    dTitle.className = 'gear-group-title';
    dTitle.textContent = '泄力设置（0–100）';
    const dCur = document.createElement('span');
    dCur.id = 'gear-drag-current';
    dCur.className = 'gear-group-current';
    dCur.textContent = dragToneLabel(draft.drag) + (draft.drag !== saved.drag ? '（未保存）' : '');
    dHead.append(dTitle, dCur);

    const dRow = document.createElement('div');
    dRow.className = 'drag-row';

    const minusBtn = document.createElement('button');
    minusBtn.id = 'gear-drag-minus';
    minusBtn.type = 'button';
    minusBtn.className = 'step-btn';
    minusBtn.textContent = '−';
    minusBtn.setAttribute('aria-label', '降低泄力 5');
    minusBtn.disabled = state.submitting || draft.drag <= 0;

    const slider = document.createElement('input');
    slider.id = 'gear-drag-slider';
    slider.type = 'range';
    slider.className = 'drag-slider';
    slider.min = '0';
    slider.max = '100';
    slider.step = '1';
    slider.value = String(draft.drag);
    slider.disabled = state.submitting;
    slider.setAttribute('aria-label', '泄力值');

    const plusBtn = document.createElement('button');
    plusBtn.id = 'gear-drag-plus';
    plusBtn.type = 'button';
    plusBtn.className = 'step-btn';
    plusBtn.textContent = '+';
    plusBtn.setAttribute('aria-label', '提高泄力 5');
    plusBtn.disabled = state.submitting || draft.drag >= 100;

    const numOut = document.createElement('span');
    numOut.id = 'gear-drag-num';
    numOut.className = 'drag-num';
    numOut.textContent = String(draft.drag);

    const updateDrag = (next) => {
      if (state.submitting) return;
      const clamped = Math.max(0, Math.min(100, Math.round(next)));
      state.gearDraft.drag = clamped;
      state.gearDraftVersion += 1;
      state.gearDirty = !gearsEqual(state.gearDraft, state.sport.gear);
      state.pendingCloseAction = '';
      state.renderSigs.gearControls = JSON.stringify([state.gearDraft, state.sport.gear, state.submitting]);
      slider.value = String(clamped);
      numOut.textContent = String(clamped);
      minusBtn.disabled = clamped <= 0;
      plusBtn.disabled = clamped >= 100;
      dCur.textContent = dragToneLabel(clamped) + (clamped !== state.sport.gear.drag ? '（未保存）' : '');
      updateGearStatusBadge();
      renderGearSummary(true);
      renderHeader();
      renderFooter();
    };

    minusBtn.addEventListener('click', () => updateDrag(state.gearDraft.drag - 5));
    plusBtn.addEventListener('click', () => updateDrag(state.gearDraft.drag + 5));
    slider.addEventListener('input', () => updateDrag(Number(slider.value)));

    dRow.append(minusBtn, slider, plusBtn, numOut);

    const scaleHints = document.createElement('div');
    scaleHints.className = 'drag-scale-hints';
    for (const label of ['0 顺畅出线', '50 基准均衡', '100 锁紧牵制']) {
      const s = document.createElement('span');
      s.textContent = label;
      scaleHints.appendChild(s);
    }

    const dNote = document.createElement('p');
    dNote.className = 'gear-tradeoff';
    dNote.textContent = '泄力偏低时大鱼发力会顺畅出线，降低断线风险但控鱼偏慢；偏高能更快压住鱼势，但张力波动更陡峭。';

    dragGroup.append(dHead, dRow, scaleHints, dNote);
    frag.appendChild(dragGroup);
    frag.appendChild(makeOptionGroup('hook', '钓钩类型', HOOK_OPTIONS, true));

    el.gearControls.replaceChildren(frag);
    renderGearSummary(true);
  }

  function renderGearSummary(force = false) {
    const draft = state.gearDraft;
    const saved = state.sport.gear;
    const ch = state.sport.challenge;
    const ulActive = Boolean(ch && ch.status === 'active' && ch.kind === 'ul');
    const sig = JSON.stringify([draft, saved, ulActive]);
    if (!force && sig === state.renderSigs.gearSummary) return;
    state.renderSigs.gearSummary = sig;

    const frag = document.createDocumentFragment();

    const h = document.createElement('h3');
    h.className = 'detail-heading';
    h.textContent = '当前搭配预览';

    const diagram = document.createElement('div');
    diagram.className = 'gear-diagram-box';
    diagram.appendChild(createRodCurveSvg(draft.rod, draft.drag));

    const dl = document.createElement('dl');
    dl.className = 'summary-kv-list';
    const rows = [
      ['钓竿硬度', optionLabel(ROD_OPTIONS, draft.rod), draft.rod !== saved.rod],
      ['渔轮', optionLabel(REEL_OPTIONS, draft.reel), draft.reel !== saved.reel],
      ['钓线', optionLabel(LINE_OPTIONS, draft.line), draft.line !== saved.line],
      ['泄力', `${draft.drag}（${dragToneLabel(draft.drag).split(' · ')[0]}）`, draft.drag !== saved.drag],
      ['钓钩', optionLabel(HOOK_OPTIONS, draft.hook), draft.hook !== saved.hook],
    ];
    for (const [k, v, changed] of rows) {
      const wrap = document.createElement('div');
      wrap.className = 'summary-kv';
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      if (changed) dd.classList.add('is-changed');
      wrap.append(dt, dd);
      dl.appendChild(wrap);
    }

    const tip = document.createElement('div');
    tip.className = 'detail-callout';
    tip.textContent = '保存装备会取消当前这一竿，不会清空历史战绩。';

    frag.append(h, diagram, dl, tip);

    if (ulActive && draft.rod !== 'UL') {
      const warn = document.createElement('div');
      warn.className = 'detail-callout';
      warn.textContent = '当前正在进行「UL 竿挑大鱼」挑战，换成非 UL 硬度会让该挑战结束。';
      frag.appendChild(warn);
    }

    el.gearSummary.replaceChildren(frag);
  }

  function renderChallengeBanner(force = false) {
    const ch = state.sport.challenge;
    const isTimedActive = Boolean(ch && ch.kind === 'timed' && ch.status === 'active' && ch.endsAt > 0);
    const displayDetail = ch
      ? (isTimedActive ? stripCountdownFromDetail(ch.detail) : (ch.detail || ''))
      : '';
    const sig = JSON.stringify(ch ? [ch.kind, ch.title, ch.status, ch.goal, ch.progress, displayDetail, isTimedActive, state.submitting] : null);
    if (!force && sig === state.renderSigs.challengeBanner) {
      // Still refresh live countdown text cleanly in place.
      if (isTimedActive) {
        const node = document.getElementById('timed-countdown');
        if (node) node.textContent = `剩余 ${formatCountdown(ch.endsAt)}`;
      }
      return;
    }
    state.renderSigs.challengeBanner = sig;

    if (ch && typeof ch === 'object' && ch.kind) {
      el.challengeBanner.hidden = false;
      el.challengeBanner.className = 'challenge-banner';
      if (ch.status === 'won') el.challengeBanner.classList.add('is-won');
      else if (ch.status === 'lost') el.challengeBanner.classList.add('is-lost');

      const main = document.createElement('div');
      main.className = 'banner-main';
      const top = document.createElement('div');
      top.className = 'banner-top';
      const bTitle = document.createElement('h3');
      bTitle.className = 'banner-title';
      bTitle.textContent = ch.title || CHALLENGE_DEFS.find((d) => d.kind === ch.kind)?.title || ch.kind;
      const badge = document.createElement('span');
      badge.className = 'status-tag';
      if (ch.status === 'active') {
        badge.textContent = '进行中';
        badge.classList.add('is-active');
      } else if (ch.status === 'won') {
        badge.textContent = '已达成';
        badge.classList.add('is-active');
      } else {
        badge.textContent = '未完成';
        badge.classList.add('is-error');
      }
      top.append(bTitle, badge);

      if (isTimedActive) {
        const cd = document.createElement('span');
        cd.id = 'timed-countdown';
        cd.className = 'status-tag is-dirty';
        cd.textContent = `剩余 ${formatCountdown(ch.endsAt)}`;
        top.appendChild(cd);
      }

      const detail = document.createElement('p');
      detail.className = 'banner-detail';
      detail.textContent = displayDetail || (ch.status === 'active' ? '挑战进行中，回到水面继续作钓。' : '可重新选择任意挑战开始。');
      main.append(top, detail);

      const goal = num(ch.goal);
      if (goal > 0) {
        const prog = num(ch.progress);
        const meter = document.createElement('div');
        meter.className = 'banner-meter';
        meter.appendChild(createProgressBarSvg(prog, goal, ch.status === 'lost'));
        const mTxt = document.createElement('span');
        mTxt.className = 'banner-meter-text';
        mTxt.textContent = ch.kind === 'timed'
          ? `${formatInt(prog)} / ${formatInt(goal)} 克`
          : `${formatInt(prog)} / ${formatInt(goal)}`;
        meter.appendChild(mTxt);
        main.appendChild(meter);
      }

      el.challengeBanner.replaceChildren(main);

      if (ch.status === 'active') {
        const stopBtn = document.createElement('button');
        stopBtn.type = 'button';
        stopBtn.className = 'btn btn-danger';
        stopBtn.textContent = '停止挑战';
        stopBtn.disabled = state.submitting;
        stopBtn.addEventListener('click', stopChallenge);
        el.challengeBanner.appendChild(stopBtn);
      }
    } else {
      el.challengeBanner.hidden = true;
      el.challengeBanner.replaceChildren();
    }
  }

  function renderChallengeList(force = false) {
    const ch = state.sport.challenge;
    const reachable = getReachableSpecies();
    const activeKind = ch && ch.status === 'active' ? ch.kind : '';
    const sig = JSON.stringify([state.challengeDraft.kind, activeKind, reachable]);
    if (!force && sig === state.renderSigs.challengeList) return;
    state.renderSigs.challengeList = sig;

    el.challengeReachNote.textContent = reachable.length > 0
      ? `当前可钓：${reachable.map(getSpeciesName).join('、')}（共 ${reachable.length} 种）。未勾选鱼种会暂停成长和饥饿。`
      : '当前上屏没有能咬饵的鱼种。请先在鱼群选择或等鱼恢复后再开启挑战。';

    const listFrag = document.createDocumentFragment();
    for (const def of CHALLENGE_DEFS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'challenge-row';
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(state.challengeDraft.kind === def.kind));

      const icon = document.createElement('span');
      icon.className = 'challenge-icon';
      icon.appendChild(createChallengeIconSvg(def.kind));

      const copy = document.createElement('div');
      copy.className = 'challenge-copy';
      const titleRow = document.createElement('div');
      titleRow.className = 'challenge-row-title';
      const displayTitle = def.kind !== 'slam' ? def.title : reachable.length === 6 ? '六鱼大满贯' : reachable.length === 5 ? def.title : def.shortTitle;
      titleRow.textContent = displayTitle;
      if (activeKind === def.kind) {
        const live = document.createElement('span');
        live.className = 'status-tag is-active';
        live.textContent = '当前';
        titleRow.appendChild(live);
      }
      const desc = document.createElement('div');
      desc.className = 'challenge-row-desc';
      desc.textContent = def.summary;
      copy.append(titleRow, desc);

      btn.append(icon, copy);
      btn.addEventListener('click', () => {
        if (state.challengeDraft.kind !== def.kind) {
          state.challengeDraft.kind = def.kind;
          state.pendingCloseAction = '';
        }
        renderChallengeList(true);
        renderChallengeConfig(true);
        renderFooter();
      });
      listFrag.appendChild(btn);
    }
    el.challengeList.replaceChildren(listFrag);
  }

  function renderChallengeConfig(force = false) {
    const reachable = getReachableSpecies();
    const aliveSet = new Set(state.aliveSpecies);
    const sig = JSON.stringify([
      state.challengeDraft,
      reachable,
      state.visibleSpecies,
      state.aliveSpecies,
      getLureIds().map((id) => [id, state.lures[id]]),
    ]);
    // Do not rebuild the select dropdown while it has focus (preserves native open menu).
    const activeEl = document.activeElement;
    if (!force && activeEl && activeEl.id === 'challenge-lure-select') return;
    if (!force && sig === state.renderSigs.challengeConfig) return;
    state.renderSigs.challengeConfig = sig;

    const curDef = CHALLENGE_DEFS.find((d) => d.kind === state.challengeDraft.kind) || CHALLENGE_DEFS[0];
    const cfgFrag = document.createDocumentFragment();

    const cTitle = document.createElement('h3');
    cTitle.className = 'detail-heading';
    cTitle.textContent = curDef.kind === 'slam' && reachable.length === 6 ? '六鱼大满贯' : curDef.kind === 'slam' && reachable.length < 5
      ? `${curDef.shortTitle}（${reachable.length} 种）`
      : curDef.title;

    const cRule = document.createElement('p');
    cRule.className = 'detail-body';
    cRule.textContent = curDef.rule;
    cfgFrag.append(cTitle, cRule);

    if (curDef.kind === 'slam') {
      const box = document.createElement('div');
      const label = document.createElement('p');
      label.className = 'detail-label';
      label.textContent = reachable.length === 6 ? '目标：全部六种' : reachable.length === 5 ? '目标：本次上屏五种' : `目标：本次上屏可钓 ${reachable.length} 种`;
      const chips = document.createElement('div');
      chips.className = 'reachable-chips';
      if (reachable.length > 0) {
        for (const sid of reachable) {
          const pill = document.createElement('span');
          pill.className = 'pref-pill is-alive';
          pill.textContent = getSpeciesName(sid);
          chips.appendChild(pill);
        }
      } else {
        const pill = document.createElement('span');
        pill.className = 'pref-pill is-warn';
        pill.textContent = '暂无可钓鱼种';
        chips.appendChild(pill);
      }
      box.append(label, chips);
      cfgFrag.appendChild(box);
    }

    if (curDef.needsTarget) {
      const box = document.createElement('div');
      const label = document.createElement('p');
      label.className = 'detail-label';
      label.textContent = '选择目标鱼种（仅可钓）';
      const grid = document.createElement('div');
      grid.className = 'choice-grid';

      const allSpec = Object.keys(state.species);
      const visSet = new Set(state.visibleSpecies);
      for (const sid of allSpec) {
        const isFishable = visSet.has(sid) && aliveSet.has(sid);
        const tBtn = document.createElement('button');
        tBtn.type = 'button';
        tBtn.className = 'target-btn';
        tBtn.disabled = !isFishable;
        tBtn.setAttribute('aria-pressed', String(state.challengeDraft.target === sid));

        const left = document.createElement('span');
        left.className = 'target-btn-left';
        left.appendChild(createFishPlateSvg(sid, true));
        const name = document.createElement('span');
        name.textContent = getSpeciesName(sid);
        left.appendChild(name);

        const st = document.createElement('span');
        st.className = 'target-btn-state';
        st.textContent = isFishable ? '可钓' : (!visSet.has(sid) ? '未上屏' : '不可咬饵');

        tBtn.append(left, st);
        tBtn.addEventListener('click', () => {
          if (!isFishable) return;
          state.challengeDraft.target = sid;
          state.pendingCloseAction = '';
          renderChallengeConfig(true);
          renderFooter();
        });
        grid.appendChild(tBtn);
      }
      box.append(label, grid);
      cfgFrag.appendChild(box);

      if (state.challengeDraft.target && !reachable.includes(state.challengeDraft.target)) {
        const warn = document.createElement('div');
        warn.className = 'detail-callout';
        warn.textContent = `原选目标「${getSpeciesName(state.challengeDraft.target)}」暂不可钓，请重新选择上屏且能咬饵的鱼种。`;
        cfgFrag.appendChild(warn);
      }
    }

    if (curDef.needsLure) {
      const box = document.createElement('div');
      const label = document.createElement('label');
      label.className = 'detail-label';
      label.htmlFor = 'challenge-lure-select';
      label.textContent = '指定拟饵';
      const select = document.createElement('select');
      select.id = 'challenge-lure-select';
      select.className = 'field-select';
      for (const lid of getLureIds()) {
        const opt = document.createElement('option');
        opt.value = lid;
        const meta = LURE_META[lid];
        const prefTxt = meta && meta.prefs.length ? `（偏 ${meta.prefs.map(getSpeciesName).join('/')}）` : '';
        opt.textContent = `${getLureName(lid)}${prefTxt}`;
        opt.selected = lid === state.challengeDraft.lure;
        select.appendChild(opt);
      }
      select.addEventListener('change', () => {
        state.challengeDraft.lure = select.value;
        state.pendingCloseAction = '';
        const preview = document.getElementById('challenge-lure-preview');
        if (preview) preview.replaceChildren(createLureSvg(state.challengeDraft.lure));
        state.renderSigs.challengeConfig = JSON.stringify([
          state.challengeDraft,
          getReachableSpecies(),
          state.visibleSpecies,
          state.aliveSpecies,
          getLureIds().map((id) => [id, state.lures[id]]),
        ]);
        renderFooter();
      });
      box.append(label, select);
      cfgFrag.appendChild(box);

      const preview = document.createElement('div');
      preview.id = 'challenge-lure-preview';
      preview.className = 'lure-tray-well';
      preview.appendChild(createLureSvg(state.challengeDraft.lure));
      cfgFrag.appendChild(preview);
    }

    if (curDef.kind === 'ul') {
      const warn = document.createElement('div');
      warn.className = 'detail-callout';
      warn.textContent = '开始后会自动把钓竿切换为 UL 硬度，并取消当前这一竿。';
      cfgFrag.appendChild(warn);
    }

    const note = document.createElement('p');
    note.className = 'detail-sub';
    note.textContent = '自由作钓或停止挑战不会清空历史战绩；每种限一条，未选鱼暂停成长和饥饿。';
    cfgFrag.appendChild(note);

    el.challengeConfig.replaceChildren(cfgFrag);
  }

  function renderChallengeTab(force = false) {
    const reachable = getReachableSpecies();
    if (!state.challengeDraft.target && reachable.length > 0) {
      state.challengeDraft.target = reachable[0];
    }
    renderChallengeBanner(force);
    renderChallengeList(force);
    renderChallengeConfig(force);
  }

  function renderStatsTab(force = false) {
    const s = state.sport.stats;
    const sig = JSON.stringify([s, state.visibleSpecies, state.aliveSpecies, state.sport.achievements, state.showAllLureStats]);
    if (!force && sig === state.renderSigs.stats) return;
    state.renderSigs.stats = sig;

    // 1. Overview ledger (4×2 grid) with explicit ratio denominators
    const overviewFrag = document.createDocumentFragment();
    const cells = [
      { label: '总竿数', value: formatInt(s.casts), hint: '每抛一竿计 1 次', cls: '' },
      { label: '咬口率', value: formatRate(s.bites, s.casts), hint: `${formatInt(s.bites)} ÷ ${formatInt(s.casts)}（咬口÷总竿数）`, cls: 'is-accent' },
      { label: '中鱼率', value: formatRate(s.hooks, s.bites), hint: `${formatInt(s.hooks)} ÷ ${formatInt(s.bites)}（中鱼÷咬口）`, cls: 'is-accent' },
      { label: '上岸率', value: formatRate(s.landed, s.hooks), hint: `${formatInt(s.landed)} ÷ ${formatInt(s.hooks)}（上岸÷中鱼）`, cls: 'is-accent' },
      { label: '上岸 / 断线 / 脱钩', value: `${formatInt(s.landed)} / ${formatInt(s.broken)} / ${formatInt(s.escaped)}`, hint: '断线与脱钩次数', cls: '' },
      { label: '连胜 / 最高连胜', value: `${formatInt(s.streak)} / ${formatInt(s.bestStreak)}`, hint: '连续成功上岸', cls: '' },
      { label: '最快搏斗', value: formatDuration(s.fastestMs), hint: '上岸最短用时', cls: '' },
      { label: '最长搏斗', value: formatDuration(s.longestMs), hint: '上岸最长用时', cls: '' },
    ];
    for (const c of cells) {
      const cell = document.createElement('div');
      cell.className = 'ledger-cell';
      const l = document.createElement('span');
      l.className = 'ledger-label';
      l.textContent = c.label;
      const v = document.createElement('span');
      v.className = c.cls ? `ledger-value ${c.cls}` : 'ledger-value';
      v.textContent = c.value;
      const h = document.createElement('span');
      h.className = 'ledger-hint';
      h.textContent = c.hint;
      cell.append(l, v, h);
      overviewFrag.appendChild(cell);
    }
    el.statsOverview.replaceChildren(overviewFrag);

    // 2. Five-species trophy atlas
    const atlasFrag = document.createDocumentFragment();
    const visSet = new Set(state.visibleSpecies);
    const aliveSet = new Set(state.aliveSpecies);
    const speciesIds = SPECIES_ORDER.filter((id) => Object.hasOwn(state.species, id))
      .concat(Object.keys(state.species).filter((id) => !SPECIES_ORDER.includes(id)));

    for (const sid of speciesIds) {
      const rec = s.bySpecies[sid] || {};
      const landed = num(rec.landed);
      const maxWeight = num(rec.maxWeight);
      const maxLength = num(rec.maxLength);
      const hasRecord = landed > 0 || maxWeight > 0 || maxLength > 0;

      const card = document.createElement('article');
      card.className = hasRecord ? 'atlas-card' : 'atlas-card is-empty';

      const plate = document.createElement('div');
      plate.className = 'atlas-plate';
      plate.appendChild(createFishPlateSvg(sid, false));

      const dot = document.createElement('span');
      const isAliveVis = visSet.has(sid) && aliveSet.has(sid);
      dot.className = isAliveVis ? 'atlas-state-dot is-alive' : 'atlas-state-dot';
      dot.textContent = isAliveVis ? '上屏' : (visSet.has(sid) ? '待恢复' : '暂停');
      plate.appendChild(dot);

      const body = document.createElement('div');
      body.className = 'atlas-body';
      const nameRow = document.createElement('div');
      nameRow.className = 'atlas-name';
      const nSpan = document.createElement('span');
      nSpan.textContent = getSpeciesName(sid);
      const cSpan = document.createElement('span');
      cSpan.className = 'atlas-count';
      cSpan.textContent = hasRecord ? `${formatInt(landed)} 条` : '待留影';
      nameRow.append(nSpan, cSpan);

      const metrics = document.createElement('div');
      metrics.className = 'atlas-metrics';
      for (const [k, v] of [
        ['最大体重', maxWeight > 0 ? `${formatInt(maxWeight)} 克` : '—'],
        ['最大体长', maxLength > 0 ? `${Number(maxLength.toFixed(1))} 厘米` : '—'],
      ]) {
        const m = document.createElement('div');
        const mk = document.createElement('span');
        mk.className = 'atlas-metric-k';
        mk.textContent = k;
        const mv = document.createElement('span');
        mv.className = 'atlas-metric-v';
        mv.textContent = v;
        m.append(mk, mv);
        metrics.appendChild(m);
      }

      body.append(nameRow, metrics);
      card.append(plate, body);
      atlasFrag.appendChild(card);
    }
    el.speciesAtlas.replaceChildren(atlasFrag);

    // 3. Per-lure breakdown
    const allLureIds = getLureIds();
    const usedIds = allLureIds.filter((id) => {
      const r = s.byLure[id];
      return r && (num(r.casts) > 0 || num(r.bites) > 0 || num(r.hooks) > 0 || num(r.landed) > 0 || num(r.broken) > 0 || num(r.escaped) > 0);
    });
    const showIds = state.showAllLureStats ? allLureIds : usedIds;
    el.toggleAllLuresBtn.textContent = state.showAllLureStats
      ? `仅看已使用（${usedIds.length}）`
      : `显示全部拟饵（${allLureIds.length}）`;

    if (showIds.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      const p = document.createElement('p');
      p.textContent = '尚未有拟饵抛竿记录，选一款拟饵下竿后会在此自动汇总。';
      const goBtn = document.createElement('button');
      goBtn.type = 'button';
      goBtn.className = 'btn btn-secondary';
      goBtn.textContent = '去挑拟饵';
      goBtn.addEventListener('click', () => switchTab('tackle', true));
      empty.append(p, goBtn);
      el.lureStatsWrap.replaceChildren(empty);
    } else {
      const sorted = [...showIds].sort((a, b) => {
        const ra = s.byLure[a] || {};
        const rb = s.byLure[b] || {};
        return (num(rb.landed) - num(ra.landed)) || (num(rb.casts) - num(ra.casts));
      });
      const table = document.createElement('table');
      table.className = 'log-table';
      const thead = document.createElement('thead');
      const hRow = document.createElement('tr');
      for (const h of ['拟饵', '竿数', '咬口', '中鱼', '上岸', '断线', '脱钩', '上岸率（上岸÷中鱼）']) {
        const th = document.createElement('th');
        th.textContent = h;
        hRow.appendChild(th);
      }
      thead.appendChild(hRow);

      const tbody = document.createElement('tbody');
      for (const id of sorted) {
        const r = s.byLure[id] || {};
        const total = num(r.casts) + num(r.bites) + num(r.hooks) + num(r.landed) + num(r.broken) + num(r.escaped);
        const tr = document.createElement('tr');
        if (total === 0) tr.className = 'is-zero';

        const tdName = document.createElement('td');
        const cell = document.createElement('span');
        cell.className = 'lure-cell';
        cell.appendChild(createLureSvg(id));
        const nameTxt = document.createElement('span');
        nameTxt.textContent = getLureName(id);
        cell.appendChild(nameTxt);
        tdName.appendChild(cell);
        tr.appendChild(tdName);

        for (const val of [
          formatInt(r.casts), formatInt(r.bites), formatInt(r.hooks),
          formatInt(r.landed), formatInt(r.broken), formatInt(r.escaped),
          formatRate(r.landed, r.hooks),
        ]) {
          const td = document.createElement('td');
          td.textContent = val;
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      table.append(thead, tbody);
      el.lureStatsWrap.replaceChildren(table);
    }

    // 4. Achievements
    const achs = state.sport.achievements;
    const unlockedCount = achs.filter((a) => num(a.unlockedAt) > 0).length;
    el.achievementCount.textContent = `已解锁 ${unlockedCount} / ${achs.length}`;

    if (achs.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      const p = document.createElement('p');
      p.textContent = '暂无成就条目，进入游戏同步后会显示所有成就与解锁条件。';
      empty.appendChild(p);
      el.achievementList.replaceChildren(empty);
    } else {
      const aFrag = document.createDocumentFragment();
      for (const ach of achs) {
        const unlocked = num(ach.unlockedAt) > 0;
        const item = document.createElement('article');
        item.className = unlocked ? 'ach-item is-unlocked' : 'ach-item';

        const seal = document.createElement('span');
        seal.className = 'ach-seal';
        seal.appendChild(unlocked ? createCheckSvg() : createLockSvg());

        const copy = document.createElement('div');
        copy.className = 'ach-copy';
        const t = document.createElement('h4');
        t.className = 'ach-title';
        t.textContent = ach.title || ach.id || '未命名成就';
        const d = document.createElement('p');
        d.className = 'ach-desc';
        d.textContent = ach.description || '';
        copy.append(t, d);

        if (unlocked) {
          const tm = document.createElement('p');
          tm.className = 'ach-time';
          tm.textContent = `解锁于 ${formatTimestamp(ach.unlockedAt)}`;
          copy.appendChild(tm);
        }

        item.append(seal, copy);
        aFrag.appendChild(item);
      }
      el.achievementList.replaceChildren(aFrag);
    }
  }

  function renderGuideOnce() {
    const frag = document.createDocumentFragment();

    // 1. Base flow
    const b1 = document.createElement('section');
    b1.className = 'guide-block';
    const h1 = document.createElement('h2');
    h1.className = 'section-title';
    h1.textContent = '基础作钓流程';
    const ol = document.createElement('ol');
    ol.className = 'flow-steps';
    for (const s of GUIDE_FLOW) {
      const li = document.createElement('li');
      li.className = 'flow-step';
      const numEl = document.createElement('span');
      numEl.className = 'flow-num';
      numEl.textContent = `步骤 ${s.step}`;
      const titleEl = document.createElement('strong');
      titleEl.className = 'flow-title';
      titleEl.textContent = s.title;
      const descEl = document.createElement('span');
      descEl.className = 'flow-desc';
      descEl.textContent = s.desc;
      li.append(numEl, titleEl, descEl);
      ol.appendChild(li);
    }
    const fishRule = document.createElement('div');
    fishRule.className = 'guide-note-box';
    fishRule.textContent = '鱼群规则保留原版设定：每种限一条，在鱼群选择里取消勾选的鱼会暂停成长与饥饿。养伤期间仅「面条虫」可尝试引咬。';
    b1.append(h1, ol, fishRule);

    // 2. 7 lure gestures
    const b2 = document.createElement('section');
    b2.className = 'guide-block';
    const h2 = document.createElement('h2');
    h2.className = 'section-title';
    h2.textContent = '七种操饵手法';
    const gNote = document.createElement('p');
    gNote.className = 'section-note';
    gNote.textContent = '作钓中用左键按压节奏与鼠标移动触发对应泳姿，契合当前拟饵的手法会浮出提示。';
    const gGrid = document.createElement('div');
    gGrid.className = 'gesture-grid';
    for (const g of GUIDE_GESTURES) {
      const card = document.createElement('article');
      card.className = 'gesture-card';
      const wave = document.createElement('div');
      wave.className = 'gesture-wave';
      wave.appendChild(createGestureWaveSvg(g.id));
      const t = document.createElement('strong');
      t.className = 'gesture-title';
      t.textContent = g.name;
      const d = document.createElement('p');
      d.className = 'gesture-desc';
      d.textContent = g.desc;
      card.append(wave, t, d);
      gGrid.appendChild(card);
    }
    b2.append(h2, gNote, gGrid);

    // 3. Tension control
    const b3 = document.createElement('section');
    b3.className = 'guide-block';
    const h3 = document.createElement('h2');
    h3.className = 'section-title';
    h3.textContent = '控线与张力黄框';
    const tCard = document.createElement('div');
    tCard.className = 'guide-diagram-card';
    tCard.appendChild(createTensionGuideSvg());
    const tDesc = document.createElement('p');
    tDesc.className = 'detail-body';
    tDesc.textContent = '中鱼后，按住增加力量、松开减小力量。把张力指针稳步维持在黄框内收线，既能持续缩短鱼距，又能避免过松脱钩或过紧断线。';
    tCard.appendChild(tDesc);
    b3.append(h3, tCard);

    // 4. Gill shake / jump & slack recovery + 5-species counterplays
    const b4 = document.createElement('section');
    b4.className = 'guide-block';
    const h4 = document.createElement('h2');
    h4.className = 'section-title';
    h4.textContent = '洗鳃压竿与回头收线';
    const pair = document.createElement('div');
    pair.className = 'guide-pair';

    const jumpCard = document.createElement('div');
    jumpCard.className = 'guide-diagram-card';
    const jTitle = document.createElement('h3');
    jTitle.className = 'sub-heading';
    jTitle.textContent = '洗鳃压竿（向下移动鼠标）';
    jumpCard.appendChild(jTitle);
    jumpCard.appendChild(createJumpGuideSvg());
    const jDesc = document.createElement('p');
    jDesc.className = 'detail-body';
    jDesc.textContent = '鱼跃起洗鳃或连跳时，向下移动鼠标压竿稳住鱼势，同时留意左键控力让指针留在黄框内，不要只松开左键干等，否则容易甩脱钩。';
    jumpCard.appendChild(jDesc);

    const slackCard = document.createElement('div');
    slackCard.className = 'guide-diagram-card';
    const sTitle = document.createElement('h3');
    sTitle.className = 'sub-heading';
    sTitle.textContent = '回头收线（立刻按住左键）';
    slackCard.appendChild(sTitle);
    slackCard.appendChild(createSlackGuideSvg());
    const sDesc = document.createElement('p');
    sDesc.className = 'detail-body';
    sDesc.textContent = '鱼突然朝你的方向回头游时，钓线会瞬间变松，务必立刻按住左键吃进余线、稳住张力，防止松线脱钩。';
    slackCard.appendChild(sDesc);

    pair.append(jumpCard, slackCard);
    b4.append(h4, pair);

    // 5. Species-specific counterplays
    const b5 = document.createElement('section');
    b5.className = 'guide-block';
    const h5 = document.createElement('h2');
    h5.className = 'section-title';
    h5.textContent = '六种鱼的应对技巧';
    const cGrid = document.createElement('div');
    cGrid.className = 'counter-grid';
    for (const c of GUIDE_COUNTERS) {
      const card = document.createElement('article');
      card.className = 'counter-card';
      const head = document.createElement('div');
      head.className = 'counter-head';
      head.appendChild(createFishPlateSvg(c.species, true));
      const meta = document.createElement('div');
      const sp = document.createElement('div');
      sp.className = 'counter-species';
      sp.textContent = getSpeciesName(c.species);
      const mv = document.createElement('div');
      mv.className = 'counter-move';
      mv.textContent = c.move;
      meta.append(sp, mv);
      head.appendChild(meta);
      const desc = document.createElement('p');
      desc.className = 'counter-desc';
      desc.textContent = c.desc;
      card.append(head, desc);
      cGrid.appendChild(card);
    }
    b5.append(h5, cGrid);

    frag.append(b1, b2, b3, b4, b5);
    el.guideContent.replaceChildren(frag);
  }

  function renderFooter() {
    const frag = document.createDocumentFragment();
    const tab = state.activeTab;

    if (tab === 'tackle') {
      if (state.pendingCloseAction === 'lure' && state.gearDirty) {
        const goGear = document.createElement('button');
        goGear.type = 'button';
        goGear.className = 'btn btn-secondary';
        goGear.textContent = '去保存装备';
        goGear.addEventListener('click', () => switchTab('gear', true));
        frag.appendChild(goGear);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.disabled = !state.ready || state.submitting;
      btn.textContent = state.submitting
        ? '切换中…'
        : (state.pendingCloseAction === 'lure' && state.gearDirty
          ? '放弃改动并换上'
          : (state.previewLureId === state.currentLure && state.mode === 'lure'
            ? '继续作钓'
            : `换上「${getLureName(state.previewLureId)}」`));
      btn.addEventListener('click', equipPreviewLure);
      frag.appendChild(btn);
    } else if (tab === 'gear') {
      const baseBtn = document.createElement('button');
      baseBtn.type = 'button';
      baseBtn.className = 'btn btn-secondary';
      baseBtn.textContent = '恢复基准';
      baseBtn.disabled = !state.ready || state.submitting || gearsEqual(state.gearDraft, DEFAULT_GEAR);
      baseBtn.addEventListener('click', () => {
        if (state.submitting) return;
        state.gearDraft = { ...DEFAULT_GEAR };
        state.gearDraftVersion += 1;
        state.gearDirty = !gearsEqual(state.gearDraft, state.sport.gear);
        state.pendingCloseAction = '';
        renderHeader();
        renderGearTab(true);
        renderFooter();
        setFeedback(
          state.gearDirty
            ? '已填入基准搭配（M / 纺车 / 尼龙 / 泄力50 / 单钩），点击「保存装备」生效。'
            : '当前已是基准搭配。',
          'warn'
        );
      });
      frag.appendChild(baseBtn);

      if (state.gearDirty) {
        const revertBtn = document.createElement('button');
        revertBtn.type = 'button';
        revertBtn.className = 'btn btn-secondary';
        revertBtn.textContent = '还原已保存';
        revertBtn.disabled = state.submitting;
        revertBtn.addEventListener('click', () => {
          if (state.submitting) return;
          state.gearDraft = { ...state.sport.gear };
          state.gearDraftVersion += 1;
          state.gearDirty = false;
          state.pendingCloseAction = '';
          renderHeader();
          renderGearTab(true);
          renderFooter();
          setFeedback('已还原为当前生效的装备。', '');
        });
        frag.appendChild(revertBtn);
      }

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn btn-primary';
      saveBtn.textContent = state.submitting ? '保存中…' : '保存装备';
      saveBtn.disabled = !state.ready || state.submitting || !state.gearDirty;
      saveBtn.addEventListener('click', saveGear);
      frag.appendChild(saveBtn);
    } else if (tab === 'challenge') {
      const ch = state.sport.challenge;
      if (state.pendingCloseAction === 'start' && state.gearDirty) {
        const goGear = document.createElement('button');
        goGear.type = 'button';
        goGear.className = 'btn btn-secondary';
        goGear.textContent = '去保存装备';
        goGear.addEventListener('click', () => switchTab('gear', true));
        frag.appendChild(goGear);
      } else if (ch && ch.status === 'active') {
        const stopBtn = document.createElement('button');
        stopBtn.type = 'button';
        stopBtn.className = 'btn btn-danger';
        stopBtn.textContent = '停止挑战';
        stopBtn.disabled = state.submitting;
        stopBtn.addEventListener('click', stopChallenge);
        frag.appendChild(stopBtn);
      }

      const curDef = CHALLENGE_DEFS.find((d) => d.kind === state.challengeDraft.kind) || CHALLENGE_DEFS[0];
      const reachable = getReachableSpecies();
      const targetInvalid = curDef.needsTarget && !reachable.includes(state.challengeDraft.target);
      const noReachableFish = reachable.length === 0;

      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'btn btn-primary';
      startBtn.textContent = state.submitting
        ? '开启中…'
        : (state.pendingCloseAction === 'start' && state.gearDirty ? '放弃改动并开始' : '开始挑战');
      startBtn.disabled = !state.ready || state.submitting || noReachableFish || targetInvalid;
      startBtn.addEventListener('click', startChallenge);
      frag.appendChild(startBtn);
    } else {
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'btn btn-secondary';
      closeBtn.textContent = '关闭';
      closeBtn.addEventListener('click', closeWindow);
      frag.appendChild(closeBtn);
    }

    el.footerActions.replaceChildren(frag);
  }

  function renderAll(force = false) {
    renderHeader();
    renderTackleTab(force);
    renderGearTab(force);
    renderChallengeTab(force);
    renderStatsTab(force);
    renderFooter();
    renderFeedback();
  }

  // -------------------- Actions --------------------

  async function equipPreviewLure() {
    if (!state.ready || state.submitting) return;
    const lureId = state.previewLureId;
    if (!Object.hasOwn(state.lures, lureId)) {
      setFeedback('所选拟饵无效，请重新选择。', 'error');
      return;
    }
    if (state.gearDirty && state.pendingCloseAction !== 'lure') {
      state.pendingCloseAction = 'lure';
      renderFooter();
      setFeedback('「装备」页有未保存改动，再点一次将放弃这些改动并关窗；也可先去保存装备。', 'warn');
      return;
    }

    state.pendingCloseAction = '';
    state.submitting = true;
    renderHeader();
    renderFooter();
    setFeedback(`正在换上「${getLureName(lureId)}」…`, '');

    const res = await sendCommand({ type: 'lure', lure: lureId });
    state.submitting = false;
    if (res.ok) {
      closeWindow();
      return;
    }
    renderHeader();
    renderFooter();
    setFeedback(res.error, 'error');
  }

  async function saveGear() {
    if (!state.ready || state.submitting) return;
    const sentVersion = state.gearDraftVersion;
    const payload = normalizeGear(state.gearDraft);
    state.pendingCloseAction = '';
    state.submitting = true;
    renderHeader();
    renderGearTab(true);
    renderFooter();
    setFeedback('正在保存装备…', '');

    const res = await sendCommand({ type: 'gear', gear: payload });
    state.submitting = false;
    if (res.ok) {
      state.sport.gear = { ...payload };
      if (state.gearDraftVersion === sentVersion) {
        state.gearDraft = { ...payload };
        state.gearDirty = false;
        renderAll(false);
        setFeedback('装备已保存。', 'ok');
      } else {
        state.gearDirty = !gearsEqual(state.gearDraft, payload);
        renderAll(false);
        setFeedback('先前改动已保存，新调整尚未保存。', 'warn');
      }
      return;
    }
    renderHeader();
    renderGearTab(true);
    renderFooter();
    setFeedback(res.error, 'error');
  }

  async function startChallenge() {
    if (!state.ready || state.submitting) return;
    const def = CHALLENGE_DEFS.find((d) => d.kind === state.challengeDraft.kind);
    if (!def) {
      setFeedback('请选择有效的挑战项目。', 'error');
      return;
    }
    const reachable = getReachableSpecies();
    if (reachable.length === 0) {
      setFeedback('当前上屏没有能咬饵的鱼种，无法开始挑战。', 'error');
      return;
    }

    const cmd = { type: 'start', kind: def.kind };
    if (def.needsTarget) {
      if (!reachable.includes(state.challengeDraft.target)) {
        setFeedback('所选目标鱼暂不可钓，请重新选择。', 'error');
        return;
      }
      cmd.target = state.challengeDraft.target;
    }
    if (def.needsLure) {
      if (!Object.hasOwn(state.lures, state.challengeDraft.lure)) {
        setFeedback('所选挑战拟饵无效，请重新选择。', 'error');
        return;
      }
      cmd.lure = state.challengeDraft.lure;
    }

    if (state.gearDirty && state.pendingCloseAction !== 'start') {
      state.pendingCloseAction = 'start';
      renderFooter();
      const extra = def.kind === 'ul' ? '（且 UL 挑战会自动把钓竿切为 UL 硬度）' : '';
      setFeedback(`「装备」页有未保存改动${extra}，再点一次将放弃并开始，也可先去保存装备。`, 'warn');
      return;
    }

    state.pendingCloseAction = '';
    state.submitting = true;
    renderHeader();
    renderChallengeBanner(true);
    renderFooter();
    setFeedback('正在开始挑战…', '');

    const res = await sendCommand(cmd);
    state.submitting = false;
    if (res.ok) {
      closeWindow();
      return;
    }
    renderHeader();
    renderChallengeBanner(true);
    renderFooter();
    setFeedback(res.error, 'error');
  }

  async function stopChallenge() {
    if (!state.ready || state.submitting) return;
    state.submitting = true;
    renderHeader();
    renderChallengeBanner(true);
    renderFooter();
    setFeedback('正在停止挑战…', '');

    const res = await sendCommand({ type: 'stop' });
    state.submitting = false;
    if (res.ok) {
      if (state.sport.challenge) state.sport.challenge = null;
      syncCountdownTimer();
      renderAll(false);
      setFeedback('已退出挑战并回到自由作钓，历史战绩已保留。', 'ok');
      return;
    }
    renderHeader();
    renderChallengeBanner(true);
    renderFooter();
    setFeedback(res.error, 'error');
  }

  async function returnToCruise() {
    if (!state.ready || state.submitting) return;
    state.submitting = true;
    renderHeader();
    renderFooter();
    setFeedback('正在返回巡游…', '');

    const res = await sendCommand({ type: 'end' });
    state.submitting = false;
    if (res.ok) {
      state.mode = 'tease';
      renderHeader();
      renderFooter();
      setFeedback('已返回巡游模式。', 'ok');
      return;
    }
    renderHeader();
    renderFooter();
    setFeedback(res.error, 'error');
  }

  // -------------------- Event Wiring --------------------

  el.closeBtn.addEventListener('click', closeWindow);
  el.endModeBtn.addEventListener('click', returnToCruise);
  el.retryReadBtn.addEventListener('click', loadInitial);
  el.toggleAllLuresBtn.addEventListener('click', () => {
    state.showAllLureStats = !state.showAllLureStats;
    renderStatsTab(true);
  });

  for (const btn of el.tabBtns) {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab, false);
    });
    btn.addEventListener('keydown', (event) => {
      const idx = TAB_ORDER.indexOf(btn.dataset.tab);
      if (idx === -1) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        switchTab(TAB_ORDER[(idx + 1) % TAB_ORDER.length], true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        switchTab(TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length], true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        switchTab(TAB_ORDER[0], true);
      } else if (event.key === 'End') {
        event.preventDefault();
        switchTab(TAB_ORDER[TAB_ORDER.length - 1], true);
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeWindow();
    }
  });

  window.addEventListener('beforeunload', () => {
    if (state.countdownTimer) clearInterval(state.countdownTimer);
    if (typeof state.unsubscribe === 'function') {
      try { state.unsubscribe(); } catch { /* ignore */ }
      state.unsubscribe = null;
    }
  });

  // -------------------- Bootstrap --------------------

  async function loadInitial() {
    if (!window.angler || typeof window.angler.read !== 'function') {
      state.ready = false;
      state.loadError = '未能加载路亚中心接口（window.angler.read 不可用），请关闭窗口后重试。';
      renderAll();
      return;
    }

    state.loadError = '';
    setFeedback('正在读取当前钓具与日志…', '');

    try {
      const snapshot = await window.angler.read();
      applySnapshot(snapshot, 'init');
      switchTab(state.activeTab, false);
      setFeedback(state.sport.notice || '', '');
    } catch (err) {
      const detail = err && typeof err.message === 'string' ? err.message.trim() : '';
      state.ready = false;
      state.loadError = detail ? `读取数据失败：${detail}` : '读取路亚中心数据失败，请点击「重新读取」或关闭窗口后重试。';
      renderAll();
      setFeedback(state.loadError, 'error');
    }
  }

  renderGuideOnce();
  loadInitial();

  if (window.angler && typeof window.angler.onChange === 'function') {
    try {
      const unsub = window.angler.onChange((snapshot) => {
        try {
          applySnapshot(snapshot, 'change');
        } catch (err) {
          const detail = err && typeof err.message === 'string' ? err.message.trim() : '';
          setFeedback(detail ? `同步更新失败：${detail}` : '同步更新数据格式无效。', 'error');
        }
      });
      if (typeof unsub === 'function') state.unsubscribe = unsub;
    } catch {
      // Non-fatal: window still works with manual read snapshots.
    }
  }
})();

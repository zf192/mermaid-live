/* ============================================================
   界面风格预设（扁平 2.0 / flat elevation）
   与 handstyles.js 完全不同：这里的每一套都作用于「整个页面」
   —— 顶栏、面板、按钮、编辑器、弹窗、圆角、阴影。

   设计原则（扁平 2.0）：
   1. 不画线。所有元素的边界由「底色层次 + 柔和投影」承担，
      hairline 统一置为 0，不允许出现 1px 描边。
   2. 阴影只有两级：控件级（贴地 1–3px）与面板级（大而淡）。
      暗色主题用「顶部内高光 + 深投影」表达高度，而非描边。
   3. 圆角与色块负责气质，阴影负责结构。
   ============================================================ */
(function () {
  'use strict';

  const SANS = '"Inter","HarmonyOS Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';
  const MONO = 'ui-monospace,"SF Mono","JetBrains Mono","Cascadia Code",Consolas,"Liberation Mono",monospace';

  /* 把一份紧凑的调色板展开成完整的 CSS 变量表 */
  function build(o) {
    const dark = o.mode === 'dark';
    const accentHover = o.accentHover ||
      'color-mix(in srgb, ' + o.accent + ' 86%, ' + (dark ? '#ffffff' : '#000000') + ')';
    const sc = o.shade || (dark ? '0,0,0' : '17,19,26');

    /* 控件级边界：接触阴影 + 极浅环境光；暗色改为顶部内高光 */
    const edge = o.edge || (dark
      ? 'inset 0 1px 0 rgba(255,255,255,.06), 0 1px 2px rgba(0,0,0,.5), 0 2px 6px -3px rgba(0,0,0,.5)'
      : '0 1px 2px rgba(' + sc + ',.07), 0 1px 1px rgba(' + sc + ',.04)');
    const edgeH = o.edgeHover || (dark
      ? 'inset 0 1px 0 rgba(255,255,255,.10), 0 2px 6px rgba(0,0,0,.55), 0 5px 14px -6px rgba(0,0,0,.55)'
      : '0 1px 3px rgba(' + sc + ',.10), 0 4px 10px -3px rgba(' + sc + ',.09)');

    /* 面板级边界：大而淡，几乎看不出边界，只感到「浮起」 */
    const edgeLg = o.edgeLg || (dark
      ? 'inset 0 1px 0 rgba(255,255,255,.045), 0 12px 30px -16px rgba(0,0,0,.9), 0 26px 60px -34px rgba(0,0,0,.9)'
      : '0 1px 2px rgba(' + sc + ',.045), 0 10px 24px -14px rgba(' + sc + ',.15), 0 24px 56px -34px rgba(' + sc + ',.16)');

    const vars = {
      'bg': o.bg,
      'bg-elev': o.topbar || o.panel,
      'panel': o.panel,
      'panel-2': o.panel2,
      'stage': o.stage,
      /* 保留色值，仅用于极少数分隔（分隔条手柄等），不再用于元素描边 */
      'border': o.border,
      'border-soft': o.borderSoft,
      'text': o.text,
      'text-dim': o.textDim,
      'muted': o.muted,
      'accent': o.accent,
      'accent-2': o.accent2,
      'accent-fg': o.accentFg,
      'dot': o.dot,
      'topbar-bg': o.topbar,
      'blur': '0px',
      'r-sm': o.r[0] + 'px',
      'r-md': o.r[1] + 'px',
      'r-lg': o.r[2] + 'px',
      'r-xl': o.r[3] + 'px',
      'pill': (o.pill == null ? 999 : o.pill) + 'px',

      /* —— 关键改动：彻底取消描边，边界全部交给阴影 —— */
      'bw': '0px',
      'hairline': '0 solid transparent',
      'hairline-soft': '0 solid transparent',
      'edge': edge,
      'edge-h': edgeH,
      'control-bg': 'color-mix(in srgb, var(--text) 6%, var(--panel))',
      'control-bg-hover': 'color-mix(in srgb, var(--text) 10%, var(--panel))',

      'shadow': o.shadow || edgeLg,
      'zoom-shadow': o.zoomShadow || edgeLg,
      'pane-shadow': edgeLg,
      'modal-shadow': o.modalShadow || (dark
        ? 'inset 0 1px 0 rgba(255,255,255,.05), 0 30px 80px -24px rgba(0,0,0,.95)'
        : '0 2px 8px rgba(' + sc + ',.05), 0 24px 64px -24px rgba(' + sc + ',.34)'),
      'topbar-shadow': o.topbarShadow || (dark
        ? '0 1px 0 rgba(255,255,255,.04)'
        : '0 1px 3px rgba(' + sc + ',.05)'),
      'card-on-shadow': o.cardOnShadow || ('0 2px 9px -2px color-mix(in srgb, var(--accent) 45%, transparent), '
        + (dark ? 'inset 0 1px 0 rgba(255,255,255,.07)' : '0 1px 2px rgba(' + sc + ',.05)')),
      'glow': 'none',
      'primary-bg': o.accent,
      'primary-bg-hover': accentHover,
      'primary-fg': o.accentFg,
      'primary-border': o.accent,
      'primary-glow': o.primaryGlow || (dark
        ? '0 1px 2px rgba(0,0,0,.45), 0 8px 20px -10px color-mix(in srgb, var(--accent) 60%, transparent)'
        : '0 1px 2px rgba(' + sc + ',.12), 0 8px 18px -9px color-mix(in srgb, var(--accent) 62%, transparent)')
    };
    if (o.font) vars['font-ui'] = o.font;

    return Object.assign({}, o, { vars: vars });
  }

  const STYLES = [
    build({
      id: 'minimal',
      name: '极简白',
      note: '白底 + 靛蓝，悬浮卡片',
      mode: 'light',
      bg: '#f4f4f6', panel: '#ffffff', panel2: '#fafafb', stage: '#ffffff',
      border: '#e4e4e8', borderSoft: '#eeeef1',
      text: '#14151a', textDim: '#55565f', muted: '#8a8b94',
      accent: '#5b5bd6', accent2: '#8b5cf6', accentFg: '#ffffff',
      topbar: '#ffffff', dot: 'rgba(18,18,26,.07)',
      r: [8, 10, 14, 18],
      shade: '18,20,32'
    }),
    build({
      id: 'ink',
      name: '墨黑',
      note: '纯黑单色，靠高光分层',
      mode: 'dark',
      bg: '#000000', panel: '#131313', panel2: '#0b0b0b', stage: '#131313',
      border: '#242424', borderSoft: '#171717',
      text: '#f0f0f0', textDim: '#a8a8a8', muted: '#757575',
      accent: '#ffffff', accent2: '#b4b4b4', accentFg: '#0a0a0a',
      topbar: '#050505', dot: 'rgba(255,255,255,.08)',
      r: [6, 8, 12, 15]
    }),
    build({
      id: 'ocean',
      name: '深海蓝',
      note: '午夜蓝 + 电光蓝',
      mode: 'dark',
      bg: '#070d19', panel: '#111c30', panel2: '#0b1526', stage: '#0d1727',
      border: '#1e2d47', borderSoft: '#16233a',
      text: '#e9effc', textDim: '#a8b7d1', muted: '#6d82a1',
      accent: '#3b82f6', accent2: '#22d3ee', accentFg: '#ffffff',
      topbar: '#070d19', dot: 'rgba(148,180,255,.10)',
      r: [10, 12, 15, 18]
    }),
    build({
      id: 'mint',
      name: '薄荷绿',
      note: '浅绿留白，清爽无压',
      mode: 'light',
      bg: '#eff8f4', panel: '#ffffff', panel2: '#f7fdfa', stage: '#ffffff',
      border: '#d8ece2', borderSoft: '#e8f6ef',
      text: '#0f2a21', textDim: '#3f6558', muted: '#7d9b90',
      accent: '#0e9f76', accent2: '#22c55e', accentFg: '#ffffff',
      topbar: '#ffffff', dot: 'rgba(14,80,60,.08)',
      r: [10, 12, 16, 20],
      shade: '10,60,45'
    }),
    build({
      id: 'coral',
      name: '珊瑚橙',
      note: '暖白 + 珊瑚红，圆润',
      mode: 'light',
      bg: '#fdf4f1', panel: '#ffffff', panel2: '#fffaf9', stage: '#ffffff',
      border: '#f2ddd6', borderSoft: '#f9eae5',
      text: '#291511', textDim: '#6b4a41', muted: '#a3837a',
      accent: '#ec5b3f', accent2: '#f59e0b', accentFg: '#ffffff',
      topbar: '#ffffff', dot: 'rgba(120,50,30,.07)',
      r: [12, 14, 18, 22],
      shade: '110,55,35'
    }),
    build({
      id: 'swiss',
      name: '瑞士灰',
      note: '直角黑白，纸张叠层',
      mode: 'light',
      bg: '#ededed', panel: '#ffffff', panel2: '#f6f6f6', stage: '#ffffff',
      border: '#d4d4d4', borderSoft: '#e4e4e4',
      text: '#0a0a0a', textDim: '#3d3d3d', muted: '#7a7a7a',
      accent: '#111111', accent2: '#111111', accentFg: '#ffffff',
      topbar: '#ffffff', dot: 'rgba(0,0,0,.11)',
      r: [0, 0, 0, 0], pill: 0,
      edge: '0 1px 2px rgba(0,0,0,.09), 0 2px 6px -2px rgba(0,0,0,.07)',
      edgeHover: '0 2px 4px rgba(0,0,0,.11), 0 5px 12px -4px rgba(0,0,0,.10)',
      edgeLg: '0 1px 2px rgba(0,0,0,.05), 0 12px 26px -16px rgba(0,0,0,.22)',
      cardOnShadow: '0 3px 10px -2px rgba(0,0,0,.35), 0 1px 2px rgba(0,0,0,.18)'
    }),
    build({
      id: 'violet',
      name: '星夜紫',
      note: '深紫夜 + 霓虹紫',
      mode: 'dark',
      bg: '#0b0814', panel: '#181227', panel2: '#110d1c', stage: '#140f21',
      border: '#2b2141', borderSoft: '#211a33',
      text: '#f0eafb', textDim: '#b3a7cd', muted: '#7e709d',
      accent: '#a855f7', accent2: '#f472b6', accentFg: '#ffffff',
      topbar: '#0b0814', dot: 'rgba(196,181,253,.10)',
      r: [11, 13, 16, 19]
    }),
    build({
      id: 'geek',
      name: '极客蓝',
      note: '浅灰 + GitHub 蓝',
      mode: 'light',
      bg: '#f2f5f8', panel: '#ffffff', panel2: '#f6f8fa', stage: '#ffffff',
      border: '#d0d7de', borderSoft: '#e4e9ee',
      text: '#1f2328', textDim: '#4b535c', muted: '#7d8590',
      accent: '#0969da', accent2: '#1a7f37', accentFg: '#ffffff',
      topbar: '#ffffff', dot: 'rgba(31,35,40,.08)',
      r: [7, 8, 10, 14],
      shade: '31,35,40'
    }),
    build({
      id: 'sand',
      name: '沙丘',
      note: '米色纸感 + 赭石棕',
      mode: 'light',
      bg: '#f8f4ea', panel: '#fffdf8', panel2: '#f8f4ea', stage: '#fffdf8',
      border: '#e7dfcf', borderSoft: '#f1ebde',
      text: '#241f18', textDim: '#5c5240', muted: '#93856c',
      accent: '#b45309', accent2: '#ca8a04', accentFg: '#ffffff',
      topbar: '#fffdf8', dot: 'rgba(90,70,40,.09)',
      r: [10, 12, 16, 20],
      shade: '80,62,35'
    }),
    build({
      id: 'terminal',
      name: '终端绿',
      note: '近黑绿 + 荧光绿，等宽字',
      mode: 'dark',
      bg: '#040b07', panel: '#0e2016', panel2: '#091710', stage: '#0c1b12',
      border: '#1b3326', borderSoft: '#14271c',
      text: '#d9f6e4', textDim: '#8fc7a8', muted: '#5d8a70',
      accent: '#22c55e', accent2: '#4ade80', accentFg: '#04160c',
      topbar: '#040b07', dot: 'rgba(74,222,128,.10)',
      r: [3, 4, 6, 8],
      font: MONO
    })
  ];

  window.UI_STYLES = STYLES;
})();

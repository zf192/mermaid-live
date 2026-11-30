/* ============================================================
   手绘风格预设
   每种风格 = 纯色底 + 墨色 + 字体 + 手抖种子 + 连线走向
   供 mermaid 的 look:'handDrawn' 使用
   ============================================================ */
(function () {
  'use strict';

  function tint(color, alpha) {
    if (typeof color !== 'string' || color[0] !== '#') return color;
    let h = color.slice(1);
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  const FONT = {
    chalk: '"Ink Free","Segoe Print","KaiTi","楷体",cursive',
    print: '"Segoe Print","Bradley Hand","Ink Free","KaiTi",cursive',
    kai: '"KaiTi","楷体","STKaiti","Segoe Print",serif',
    comic: '"Comic Sans MS","Ink Free","YouYuan","幼圆",cursive',
    tech: '"Segoe Print","Consolas","KaiTi",monospace'
  };

  const STYLES = [
    {
      id: 'chalk',
      name: '粉笔黑板',
      note: '墨绿板面 · 白色粉笔',
      bg: '#22322c', ink: '#f2f6f2', fill: '#2b3d35', fill2: '#354a3f',
      border: '#e8efe9', line: '#cfe0d4', accent: '#ffd166', accent2: '#f4a6c0',
      clusterBkg: 'rgba(255,255,255,0.045)', clusterBorder: 'rgba(255,255,255,0.22)',
      font: FONT.chalk, seed: 7, fs: '16px', curve: 'basis', taskInk: '#22322c',
      pal: ['#e8efe9', '#ffd166', '#8fd3c1', '#f4a6c0', '#a9c7ff', '#f2b880', '#c3b1e1', '#9fd0a8'],
      pieInk: '#1b2a24'
    },
    {
      id: 'blueprint',
      name: '蓝图手稿',
      note: '工程蓝底 · 青色描边',
      bg: '#0f3358', ink: '#eaf5ff', fill: '#134063', fill2: '#17507a',
      border: '#9fd0f5', line: '#7fc4ee', accent: '#ffd166', accent2: '#7ee0c0',
      clusterBkg: 'rgba(159,208,245,0.07)', clusterBorder: 'rgba(159,208,245,0.34)',
      font: FONT.tech, seed: 23, fs: '14px', curve: 'linear', taskInk: '#0b2540',
      pal: ['#9fd0f5', '#ffd166', '#7ee0c0', '#ff9f9f', '#c3b6ff', '#8fb8ff', '#f0c987', '#9be3ef'],
      pieInk: '#0b2540'
    },
    {
      id: 'kraft',
      name: '牛皮纸笔记',
      note: '棕褐纸色 · 棕色钢笔',
      bg: '#d7bd97', ink: '#3d2b17', fill: '#e6d0aa', fill2: '#dcc39b',
      border: '#5b4326', line: '#6b4f2c', accent: '#b45309', accent2: '#8a5a3b',
      clusterBkg: 'rgba(91,67,38,0.07)', clusterBorder: 'rgba(91,67,38,0.34)',
      font: FONT.kai, seed: 41, fs: '15px', curve: 'basis', taskInk: '#f6ecd8',
      pal: ['#8c5b2e', '#b8794a', '#c2410c', '#6b7f3a', '#a9862f', '#7d5a8a', '#3f6f6a', '#a44a3f'],
      pieInk: '#f6ecd8'
    },
    {
      id: 'pencil',
      name: '铅笔草图',
      note: '白纸 · 石墨灰线',
      bg: '#f5f4ef', ink: '#2f3237', fill: '#fbfaf6', fill2: '#eeede6',
      border: '#8a8a86', line: '#8b8d92', accent: '#d97706', accent2: '#6b7280',
      clusterBkg: 'rgba(47,50,55,0.035)', clusterBorder: 'rgba(47,50,55,0.22)',
      font: FONT.print, seed: 13, fs: '15px', curve: 'basis', taskInk: '#fbfaf6',
      pal: ['#9ca3af', '#d97706', '#78716c', '#a8a29e', '#cbd0d6', '#6b7280', '#b9bcc2', '#d6d3d1'],
      pieInk: '#2f3237'
    },
    {
      id: 'marker',
      name: '马克笔',
      note: '暖白底 · 荧光撞色',
      bg: '#fffdf4', ink: '#111827', fill: '#ffe680', fill2: '#a5e8ff',
      border: '#1f2937', line: '#1f2937', accent: '#ff5c8a', accent2: '#22a6c4',
      clusterBkg: 'rgba(255,92,138,0.06)', clusterBorder: 'rgba(31,41,55,0.30)',
      font: FONT.comic, seed: 88, fs: '17px', curve: 'basis', taskInk: '#111827',
      pal: ['#ffe680', '#a5e8ff', '#ffb3c7', '#c9f2b3', '#ffd0a8', '#d9c7ff', '#9ff0e0', '#ff9fb0'],
      pieInk: '#111827'
    },
    {
      id: 'sticky',
      name: '便利贴',
      note: '亮黄便签 · 圆珠笔',
      bg: '#fff2a8', ink: '#3d3000', fill: '#ffdc4f', fill2: '#ffcf8a',
      border: '#8a6500', line: '#7a5b00', accent: '#e85a86', accent2: '#2f9e8f',
      clusterBkg: 'rgba(138,101,0,0.10)', clusterBorder: 'rgba(138,101,0,0.42)',
      font: FONT.comic, seed: 5, fs: '16px', curve: 'basis', taskInk: '#4a3c00',
      pal: ['#ffd93d', '#ffb84d', '#ff8fa3', '#8fd6a8', '#8fc7e8', '#c9a7eb', '#f4a261', '#a8d5ba'],
      pieInk: '#4a3c00'
    },
    {
      id: 'watercolor',
      name: '水彩晕染',
      note: '米白底 · 粉彩晕染',
      bg: '#fdfcf8', ink: '#2f2b3a', fill: '#f6c9d6', fill2: '#c9e4f4',
      border: '#6f7aa8', line: '#6f7aa8', accent: '#6f9ed4', accent2: '#cf7d99',
      clusterBkg: 'rgba(111,122,168,0.09)', clusterBorder: 'rgba(111,122,168,0.42)',
      font: FONT.kai, seed: 64, fs: '16px', curve: 'basis', taskInk: '#ffffff',
      pal: ['#f7b7c5', '#a9d3e8', '#b8e0c8', '#f7d6a8', '#d3bfe8', '#f2c1d1', '#9fd8d0', '#e8e2b8'],
      pieInk: '#3b3a44'
    },
    {
      id: 'neon',
      name: '霓虹夜光',
      note: '近黑板面 · 霓虹描边',
      bg: '#080a14', ink: '#d8fffb', fill: '#101527', fill2: '#1a1230',
      border: '#39f5d0', line: '#ff5cf0', accent: '#39f5d0', accent2: '#ff5cf0',
      clusterBkg: 'rgba(57,245,208,0.06)', clusterBorder: 'rgba(57,245,208,0.30)',
      font: FONT.print, seed: 31, fs: '15px', curve: 'basis', taskInk: '#05070f',
      pal: ['#39f5d0', '#ff5cf0', '#ffe566', '#7aa2ff', '#7bffb2', '#ff8a5c', '#c0a0ff', '#5ce1ff'],
      pieInk: '#05070f'
    },
    {
      id: 'crayon',
      name: '蜡笔童趣',
      note: '奶油底 · 粗蜡笔线条',
      bg: '#fdf7e6', ink: '#4a2c15', fill: '#ffd9a0', fill2: '#bfe3f5',
      border: '#e07a2f', line: '#d1603a', accent: '#e05252', accent2: '#3f8ecb',
      clusterBkg: 'rgba(224,122,47,0.07)', clusterBorder: 'rgba(224,122,47,0.30)',
      font: FONT.comic, seed: 77, fs: '17px', curve: 'basis', taskInk: '#3a2413',
      pal: ['#ff9f45', '#5aa9e6', '#7ecb8f', '#f2748c', '#ffd166', '#a78bfa', '#4dd0c1', '#f4a261'],
      pieInk: '#3a2413'
    },
    {
      id: 'graph',
      name: '工程方格',
      note: '冷白底 · 蓝色制图笔',
      bg: '#fbfcfe', ink: '#1b2a3a', fill: '#ffffff', fill2: '#eef4fb',
      border: '#2f5d8a', line: '#2f5d8a', accent: '#e05252', accent2: '#2f8a6f',
      clusterBkg: 'rgba(47,93,138,0.05)', clusterBorder: 'rgba(47,93,138,0.28)',
      font: FONT.tech, seed: 19, fs: '14px', curve: 'linear', taskInk: '#ffffff',
      pal: ['#4a7fb5', '#e05252', '#6aa84f', '#e0a33a', '#7a6bb5', '#3aa6a0', '#c96b9b', '#8a8f99'],
      pieInk: '#ffffff'
    },
    {
      id: 'charcoal',
      name: '炭笔素描',
      note: '灰画纸 · 炭条粗粝',
      bg: '#dcd8cf', ink: '#1f1f1f', fill: '#f2efe7', fill2: '#e2ded3',
      border: '#2e2b27', line: '#3d3a35', accent: '#8c2f2f', accent2: '#3f5c78',
      clusterBkg: 'rgba(46,43,39,0.07)', clusterBorder: 'rgba(46,43,39,0.38)',
      font: FONT.print, seed: 137, fs: '16px', curve: 'basis', taskInk: '#f4f1ea',
      pal: ['#4a4640', '#8c2f2f', '#5c6b7a', '#7a6a55', '#3f5c78', '#6b4a4a', '#8a8578', '#2f2f2f'],
      pieInk: '#f4f1ea'
    },
    {
      id: 'whiteboard',
      name: '白板笔',
      note: '纯白板面 · 黑红蓝三色笔',
      bg: '#ffffff', ink: '#12171c', fill: '#ffffff', fill2: '#eef2f6',
      border: '#12171c', line: '#39424d', accent: '#e5484d', accent2: '#1f6feb',
      clusterBkg: 'rgba(18,23,28,0.03)', clusterBorder: 'rgba(18,23,28,0.26)',
      font: FONT.print, seed: 61, fs: '16px', curve: 'linear', taskInk: '#ffffff',
      pal: ['#12171c', '#e5484d', '#1f6feb', '#0f9d58', '#f4b400', '#8e44ad', '#e07b39', '#5f6b7a'],
      pieInk: '#ffffff'
    },
    {
      id: 'ballpoint',
      name: '圆珠笔速写',
      note: '冷白纸 · 蓝黑墨细线',
      bg: '#f4f7fb', ink: '#1e3a5f', fill: '#e6eef8', fill2: '#d8e5f4',
      border: '#2c5282', line: '#2c5282', accent: '#b23b3b', accent2: '#2c7a7b',
      clusterBkg: 'rgba(44,82,130,0.05)', clusterBorder: 'rgba(44,82,130,0.26)',
      font: FONT.print, seed: 97, fs: '14px', curve: 'basis', taskInk: '#ffffff',
      pal: ['#2c5282', '#b23b3b', '#2c7a7b', '#6b46c1', '#b7791f', '#2b6cb0', '#4a5568', '#9b2c2c'],
      pieInk: '#ffffff'
    },
    {
      id: 'highlighter',
      name: '荧光记号笔',
      note: '浅灰底 · 荧光块高亮',
      bg: '#f2f3f5', ink: '#1f2429', fill: '#fdf08a', fill2: '#b6f0ea',
      border: '#2b3138', line: '#3d454d', accent: '#ffd43b', accent2: '#20c997',
      clusterBkg: 'rgba(31,36,41,0.06)', clusterBorder: 'rgba(31,36,41,0.34)',
      font: FONT.comic, seed: 151, fs: '16px', curve: 'basis', taskInk: '#1f2429',
      pal: ['#ffe066', '#7ee8dc', '#ffb3c1', '#c8f08a', '#a5c8ff', '#ffc48c', '#d9b8ff', '#9df0b8'],
      pieInk: '#1f2429'
    },
    {
      id: 'inkwash',
      name: '水墨宣纸',
      note: '宣纸底 · 淡墨朱砂',
      bg: '#f7f3e8', ink: '#1a1a1a', fill: '#e3ddd0', fill2: '#ccd7d1',
      border: '#2a2a2a', line: '#3d3d3d', accent: '#a52a2a', accent2: '#4a6b5f',
      clusterBkg: 'rgba(26,26,26,0.045)', clusterBorder: 'rgba(26,26,26,0.3)',
      font: FONT.kai, seed: 173, fs: '16px', curve: 'basis', taskInk: '#f7f3e8',
      pal: ['#2a2a2a', '#a52a2a', '#4a6b5f', '#6b6b6b', '#8a7a5c', '#3f4a52', '#9a6a5a', '#bfb6a4'],
      pieInk: '#f7f3e8'
    }

  ];

  window.HAND_STYLES = STYLES;

  /* 把风格转成 mermaid themeVariables */
  window.handVars = function (s) {
    const g = i => s.pal[i % s.pal.length];
    const line = s.line;
    return {
      fontFamily: s.font,
      fontSize: s.fs,
      background: s.bg,

      primaryColor: s.fill,
      primaryBorderColor: s.border,
      primaryTextColor: s.ink,
      secondaryColor: s.fill2 || s.fill,
      tertiaryColor: s.bg,
      mainBkg: s.fill,
      nodeBorder: s.border,
      nodeTextColor: s.ink,
      textColor: s.ink,
      titleColor: s.ink,
      lineColor: line,
      defaultLinkColor: line,
      clusterBkg: s.clusterBkg,
      clusterBorder: s.clusterBorder,
      edgeLabelBackground: s.bg,

      actorBkg: s.fill,
      actorBorder: s.border,
      actorTextColor: s.ink,
      actorLineColor: s.border,
      signalColor: line,
      signalTextColor: s.ink,
      labelBoxBkgColor: s.fill,
      labelBoxBorderColor: s.border,
      labelTextColor: s.ink,
      loopTextColor: s.ink,
      noteBkgColor: tint(g(1), 0.28),
      noteTextColor: s.ink,
      noteBorderColor: s.border,
      activationBkgColor: s.fill2 || s.fill,
      activationBorderColor: s.border,
      sequenceNumberColor: s.bg,

      attributeBackgroundColorOdd: s.fill,
      attributeBackgroundColorEven: s.fill2 || s.bg,

      sectionBkgColor: s.clusterBkg,
      altSectionBkgColor: 'transparent',
      sectionBkgColor2: s.clusterBkg,
      taskBkgColor: s.accent,
      taskBorderColor: s.border,
      taskTextColor: s.taskInk,
      taskTextDarkColor: s.ink,
      taskTextLightColor: s.taskInk,
      taskTextOutsideColor: s.ink,
      activeTaskBkgColor: s.accent2 || s.accent,
      activeTaskBorderColor: s.border,
      doneTaskBkgColor: s.fill2 || s.fill,
      doneTaskBorderColor: s.border,
      critBkgColor: g(2),
      critBorderColor: s.border,
      gridColor: tint(line, 0.3),
      todayLineColor: s.accent2 || s.accent,

      pie1: g(0), pie2: g(1), pie3: g(2), pie4: g(3),
      pie5: g(4), pie6: g(5), pie7: g(6), pie8: g(7),
      pieTitleTextColor: s.ink,
      pieSectionTextColor: s.pieInk,
      pieLegendTextColor: s.ink,
      pieStrokeColor: s.bg,
      pieOuterStrokeColor: s.border,

      quadrant1Fill: tint(g(0), 0.18),
      quadrant2Fill: tint(g(2), 0.18),
      quadrant3Fill: tint(line, 0.07),
      quadrant4Fill: tint(g(1), 0.16),
      quadrant1TextFill: s.ink,
      quadrant2TextFill: s.ink,
      quadrant3TextFill: s.ink,
      quadrant4TextFill: s.ink,
      quadrantPointFill: s.accent2 || s.accent,
      quadrantPointTextFill: s.ink,
      quadrantXAxisTextFill: tint(s.ink, 0.8),
      quadrantYAxisTextFill: tint(s.ink, 0.8),
      quadrantTitleFill: s.ink,
      quadrantInternalBorderStrokeFill: tint(line, 0.35),
      quadrantExternalBorderStrokeFill: tint(line, 0.6),

      git0: g(0), git1: g(1), git2: g(2), git3: g(3),
      git4: g(4), git5: g(5), git6: g(6), git7: g(7)
    };
  };
})();

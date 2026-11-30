/* ============================================================
   Mermaid Live — 应用逻辑
   ============================================================ */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const LS_KEY = 'mermaid-live-clone:v1';
  const SAMPLES = window.SAMPLES || [];
  const HAND_STYLES = window.HAND_STYLES || [];
  const UI_STYLES = window.UI_STYLES || [];

  /* 界面风格会写到 <html> 上的变量名（切换回原版时逐个清除） */
  const UI_VARS = [
    'bg', 'bg-elev', 'panel', 'panel-2', 'stage', 'border', 'border-soft',
    'text', 'text-dim', 'muted', 'accent', 'accent-2', 'accent-fg', 'dot',
    'topbar-bg', 'blur', 'r-sm', 'r-md', 'r-lg', 'r-xl', 'pill', 'bw',
    'hairline', 'hairline-soft', 'edge', 'edge-h',
    'control-bg', 'control-bg-hover', 'modal-shadow', 'topbar-shadow',
    'card-on-shadow', 'shadow', 'pane-shadow', 'zoom-shadow', 'glow',
    'primary-bg', 'primary-bg-hover', 'primary-fg', 'primary-border',
    'primary-glow', 'font-ui'
  ];

  const DEFAULT_CONFIG = `{
  "flowchart": { "curve": "basis", "nodeSpacing": 46 },
  "sequence": { "wrap": true },
  "gantt": { "barHeight": 22 }
}`;

  /* ---------------- 状态 ---------------- */
  const state = {
    code: SAMPLES.length ? SAMPLES[0].code : 'flowchart LR\n  A --> B',
    configText: DEFAULT_CONFIG,
    userConfig: {},
    mmTheme: 'dark',
    look: 'classic',
    handStyle: 'none',
    ui: 'classic',
    page: 'dark',
    zoom: 1,
    tx: 0,
    ty: 0,
    autoFit: true,
    split: 46,
    errLine: 0,
    lastSvg: ''
  };

  /* ---------------- DOM ---------------- */
  const el = {
    html: document.documentElement,
    app: $('#app'),
    main: $('#main'),
    stage: $('#stage'),
    stageInner: $('#stageInner'),
    diagramWrap: $('#diagramWrap'),
    diagram: $('#diagram'),
    typeBadge: $('#typeBadge'),
    renderTime: $('#renderTime'),
    zoomVal: $('#zoomVal'),
    loading: $('#stageLoading'),
    errBar: $('#errorBar'),
    errLoc: $('#errLoc'),
    errBody: $('#errBody'),
    footType: $('#footType'),
    footStats: $('#footStats'),
    footSaved: $('#footSaved'),
    splitter: $('#splitter'),
    exportMenu: $('#exportMenu'),
    exportWrap: $('#exportWrap'),
    btnExport: $('#btnExport'),
    toasts: $('#toasts')
  };

  /* ============================================================
     工具
     ============================================================ */
  function debounce(fn, wait) {
    let t = 0;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function deepMerge(base, extra) {
    const out = { ...base };
    for (const k of Object.keys(extra || {})) {
      if (isPlainObject(extra[k]) && isPlainObject(out[k])) out[k] = deepMerge(out[k], extra[k]);
      else out[k] = extra[k];
    }
    return out;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>]/g, c => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;'));
  }

  function toast(msg, kind) {
    const node = document.createElement('div');
    node.className = 'toast' + (kind === 'err' ? ' err' : '');
    node.innerHTML = '<span class="dot"></span><span></span>';
    node.lastElementChild.textContent = msg;
    el.toasts.appendChild(node);
    setTimeout(() => {
      node.classList.add('out');
      setTimeout(() => node.remove(), 220);
    }, 2100);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* ============================================================
     语法高亮
     ============================================================ */
  const KEYWORDS = new Set((
    'graph flowchart sequenceDiagram classDiagram stateDiagram stateDiagram-v2 erDiagram ' +
    'gantt pie journey gitGraph mindmap timeline quadrantChart sankey-beta xychart-beta ' +
    'block-beta packet-beta architecture-beta requirementDiagram subgraph end direction ' +
    'participant actor as note Note over loop alt else opt par and rect activate deactivate ' +
    'autonumber title section class classDef click style linkStyle state accTitle accDescr ' +
    'dateFormat axisFormat excludes todayMarker tickInterval weekday commit branch checkout ' +
    'merge cherry-pick reset id type order start stop scale left right of critical break box ' +
    'end_note rect rgb rgba NOTE'
  ).split(/\s+/).filter(Boolean));

  const ARROWS = [
    '<<-->>', '<|--|>', '-->>', '<<->>', '<-->', '<|--', '--|>', '<|..', '..|>',
    '..>>', '..>', '-.->', '==>', '--x', '--o', 'o--', 'x--', '*--', '--*',
    '->>', '<<-', '---', '-->', '==', '--', '~~', '..', '-.', '->', '<-'
  ].sort((a, b) => b.length - a.length);

  const ARROW_SRC = ARROWS.map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');

  const RE = {
    comment: /%%[^\n]*/y,
    dq: /"(?:[^"\\\n]|\\.)*"/y,
    sq: /'[^'\n]*'/y,
    hex: /#[0-9A-Fa-f]{3,8}\b/y,
    arrow: new RegExp('(?:' + ARROW_SRC + ')', 'y'),
    num: /\d+(?:\.\d+)?/y,
    id: /[A-Za-z_][A-Za-z0-9_-]*/y,
    punct: /[\[\]{}()|:;,=<>*&/]/y,
    jsonKey: /"(?:[^"\\]|\\.)*"(?=\s*:)/y
  };

  function sticky(re, str, i) {
    re.lastIndex = i;
    const m = re.exec(str);
    return m && m.index === i ? m[0] : null;
  }

  function highlightMermaid(src) {
    let out = '';
    let i = 0;
    const n = src.length;
    while (i < n) {
      let tok, cls = null;
      if ((tok = sticky(RE.comment, src, i))) cls = 'c';
      else if ((tok = sticky(RE.dq, src, i))) cls = 's';
      else if ((tok = sticky(RE.sq, src, i))) cls = 's';
      else if ((tok = sticky(RE.hex, src, i))) cls = 'n';
      else if ((tok = sticky(RE.arrow, src, i))) cls = 'a';
      else if ((tok = sticky(RE.num, src, i))) cls = 'n';
      else if ((tok = sticky(RE.id, src, i))) {
        cls = KEYWORDS.has(tok) ? 'k' : null;
      } else if ((tok = sticky(RE.punct, src, i))) cls = 'p';

      if (!tok) {
        const ch = src[i];
        out += ch === '\n' ? '\n' : escapeHtml(ch);
        i += 1;
        continue;
      }
      out += cls ? '<span class="tk-' + cls + '">' + escapeHtml(tok) + '</span>' : escapeHtml(tok);
      i += tok.length;
    }
    return out;
  }

  function highlightJson(src) {
    let out = '';
    let i = 0;
    const n = src.length;
    while (i < n) {
      let tok, cls = null;
      if ((tok = sticky(RE.jsonKey, src, i))) cls = 'k';
      else if ((tok = sticky(RE.dq, src, i))) cls = 's';
      else if ((tok = sticky(RE.num, src, i))) cls = 'n';
      else if ((tok = sticky(/true|false|null/y, src, i))) cls = 'a';
      else if ((tok = sticky(/[{}\[\],:]/y, src, i))) cls = 'p';

      if (!tok) {
        const ch = src[i];
        out += ch === '\n' ? '\n' : escapeHtml(ch);
        i += 1;
        continue;
      }
      out += cls ? '<span class="tk-' + cls + '">' + escapeHtml(tok) + '</span>' : escapeHtml(tok);
      i += tok.length;
    }
    return out;
  }

  /* ============================================================
     编辑器工厂
     ============================================================ */
  function createEditor(host, opts) {
    const body = document.createElement('div');
    body.className = 'editor-body';

    const gutter = document.createElement('div');
    gutter.className = 'gutter';
    const gutterInner = document.createElement('div');
    gutterInner.className = 'gutter-inner';
    gutter.appendChild(gutterInner);

    const scroll = document.createElement('div');
    scroll.className = 'editor-scroll';

    const pre = document.createElement('pre');
    pre.className = 'highlight';
    pre.setAttribute('aria-hidden', 'true');
    const codeEl = document.createElement('code');
    pre.appendChild(codeEl);

    const ta = document.createElement('textarea');
    ta.spellcheck = false;
    ta.setAttribute('wrap', 'off');
    ta.setAttribute('autocapitalize', 'off');
    ta.setAttribute('autocomplete', 'off');
    ta.setAttribute('autocorrect', 'off');
    ta.setAttribute('aria-label', opts.label || '代码');

    scroll.appendChild(pre);
    scroll.appendChild(ta);
    body.appendChild(gutter);
    body.appendChild(scroll);
    host.appendChild(body);

    const hl = opts.highlight || highlightMermaid;
    const LINE = 22;

    function paint() {
      const value = ta.value;
      const lines = value.split('\n');
      let gHtml = '';
      for (let k = 0; k < lines.length; k++) gHtml += '<div class="gl">' + (k + 1) + '</div>';
      gutterInner.innerHTML = gHtml;
      codeEl.innerHTML = hl(value) + '\n';
      if (state.errLine && host === codeHost) markError(state.errLine);
    }

    function syncScroll() {
      pre.scrollTop = ta.scrollTop;
      pre.scrollLeft = ta.scrollLeft;
      gutterInner.style.transform = 'translateY(' + -ta.scrollTop + 'px)';
    }

    function markError(line) {
      if (host !== codeHost) return;
      const node = gutterInner.children[line - 1];
      if (node) node.classList.add('err');
    }

    function onChange() {
      paint();
      syncScroll();
      if (opts.onChange) opts.onChange(ta.value);
    }

    ta.addEventListener('scroll', syncScroll, { passive: true });
    ta.addEventListener('input', onChange);

    ta.addEventListener('keydown', e => {
      /* Tab 缩进 */
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = ta.selectionStart;
        const en = ta.selectionEnd;
        const v = ta.value;
        if (s !== en && v.slice(s, en).includes('\n')) {
          const lineStart = v.lastIndexOf('\n', s - 1) + 1;
          const block = v.slice(lineStart, en);
          const next = e.shiftKey
            ? block.replace(/^ {1,2}/gm, '')
            : block.replace(/^/gm, '  ');
          ta.setRangeText(next, lineStart, en, 'select');
        } else if (e.shiftKey) {
          const lineStart = v.lastIndexOf('\n', s - 1) + 1;
          if (v.slice(lineStart, lineStart + 2) === '  ') {
            ta.setRangeText('', lineStart, lineStart + 2, 'end');
            ta.selectionStart = ta.selectionEnd = Math.max(lineStart, s - 2);
          }
        } else {
          ta.setRangeText('  ', s, en, 'end');
        }
        onChange();
        return;
      }

      /* 回车自动缩进 */
      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        const s = ta.selectionStart;
        if (s === ta.selectionEnd) {
          const v = ta.value;
          const lineStart = v.lastIndexOf('\n', s - 1) + 1;
          const indent = (v.slice(lineStart, s).match(/^[ \t]*/) || [''])[0];
          if (indent) {
            e.preventDefault();
            ta.setRangeText('\n' + indent, s, s, 'end');
            onChange();
          }
        }
        return;
      }

      /* Ctrl + / 注释 */
      if (e.key === '/' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        const s = ta.selectionStart;
        const en = ta.selectionEnd;
        const v = ta.value;
        const lineStart = v.lastIndexOf('\n', s - 1) + 1;
        const lineEnd = v.indexOf('\n', en) === -1 ? v.length : v.indexOf('\n', en);
        const block = v.slice(lineStart, lineEnd);
        const allCommented = block.split('\n').every(l => !l.trim() || l.trimStart().startsWith('%%'));
        const next = block.split('\n').map(l => {
          if (!l.trim()) return l;
          return allCommented ? l.replace(/^(\s*)%%\s?/, '$1') : l.replace(/^(\s*)/, '$1%% ');
        }).join('\n');
        ta.setRangeText(next, lineStart, lineEnd, 'select');
        onChange();
      }
    });

    ta.value = opts.value || '';
    paint();

    const api = {
      input: ta,
      get value() { return ta.value; },
      setValue(v, silent) {
        ta.value = v;
        ta.scrollTop = 0;
        paint();
        syncScroll();
        if (!silent && opts.onChange) opts.onChange(v);
      },
      focus() { ta.focus(); },
      refresh: paint,
      scrollToLine(line) {
        ta.scrollTop = Math.max(0, (line - 2) * LINE);
        ta.selectionStart = ta.selectionEnd = ta.value.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0);
        syncScroll();
      },
      markError
    };
    return api;
  }

  /* ============================================================
     渲染
     ============================================================ */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let renderToken = 0;
  let idSeq = 0;

  /* 暗色主题下的图表变量：让甘特 / 象限 / 饼图在深色底上保持可读 */
  const DARK_VARS = {
    edgeLabelBackground: '#0f1218',
    clusterBkg: 'rgba(255,255,255,0.035)',
    clusterBorder: 'rgba(255,255,255,0.14)',

    /* 甘特图 */
    sectionBkgColor: 'rgba(255,255,255,0.045)',
    altSectionBkgColor: 'rgba(255,255,255,0.015)',
    sectionBkgColor2: 'rgba(255,255,255,0.025)',
    taskBkgColor: '#4f7cff',
    taskBorderColor: '#7f9dff',
    taskTextColor: '#ffffff',
    taskTextDarkColor: '#ffffff',
    taskTextLightColor: '#ffffff',
    taskTextOutsideColor: '#c9d3e3',
    activeTaskBkgColor: '#ff3d71',
    activeTaskBorderColor: '#ff6b93',
    doneTaskBkgColor: '#2a3a52',
    doneTaskBorderColor: '#3f5473',
    critBkgColor: '#a855f7',
    critBorderColor: '#c084fc',
    gridColor: 'rgba(255,255,255,0.09)',
    todayLineColor: '#ff3d71',
    excludeBkgColor: 'rgba(255,255,255,0.045)',

    /* 四象限 */
    quadrant1Fill: 'rgba(255,61,113,0.13)',
    quadrant2Fill: 'rgba(168,85,247,0.13)',
    quadrant3Fill: 'rgba(255,255,255,0.035)',
    quadrant4Fill: 'rgba(56,189,248,0.10)',
    quadrant1TextFill: '#e7ecf4',
    quadrant2TextFill: '#e7ecf4',
    quadrant3TextFill: '#93a1b5',
    quadrant4TextFill: '#e7ecf4',
    quadrantPointFill: '#ff3d71',
    quadrantPointTextFill: '#e7ecf4',
    quadrantXAxisTextFill: '#a3adbd',
    quadrantYAxisTextFill: '#a3adbd',
    quadrantTitleFill: '#e7ecf4',
    quadrantInternalBorderStrokeFill: 'rgba(255,255,255,0.12)',
    quadrantExternalBorderStrokeFill: 'rgba(255,255,255,0.22)',

    /* 饼图 */
    pie1: '#ff3d71',
    pie2: '#a855f7',
    pie3: '#38bdf8',
    pie4: '#f59e0b',
    pie5: '#34d399',
    pie6: '#f472b6',
    pie7: '#60a5fa',
    pie8: '#fbbf24',
    pieTitleTextColor: '#e7ecf4',
    pieSectionTextColor: '#0b0d12',
    pieLegendTextColor: '#c9d3e3',
    pieStrokeColor: '#0f1218',
    pieOuterStrokeColor: 'rgba(255,255,255,0.18)',

    /* 时序图 */
    actorBkg: '#1b2230',
    actorBorder: '#3b4658',
    actorTextColor: '#e7ecf4',
    actorLineColor: '#3b4658',
    signalColor: '#9fb0c7',
    signalTextColor: '#c9d3e3',
    labelBoxBkgColor: '#1b2230',
    labelBoxBorderColor: '#3b4658',
    labelTextColor: '#e7ecf4',
    loopTextColor: '#c9d3e3',
    noteBkgColor: 'rgba(255,176,32,0.16)',
    noteTextColor: '#f2dcae',
    noteBorderColor: 'rgba(255,176,32,0.45)'
  };

  function parseUserConfig() {
    const text = state.configText.trim();
    if (!text) return {};
    const obj = JSON.parse(text);
    if (!isPlainObject(obj)) throw new Error('配置必须是一个 JSON 对象');
    return obj;
  }

  function buildConfig(forExport) {
    const fontFamily = '"Inter","PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';
    const hs = getHandStyle();
    const base = {
      startOnLoad: false,
      securityLevel: 'loose',
      theme: hs ? 'base' : state.mmTheme,
      look: hs ? 'handDrawn' : state.look,
      themeVariables: hs ? window.handVars(hs) : {
        fontFamily,
        fontSize: '15px',
        background: bgColor(),
        ...(state.mmTheme === 'dark' ? DARK_VARS : { edgeLabelBackground: '#ffffff' })
      },
      flowchart: { useMaxWidth: false, htmlLabels: true, curve: 'basis', padding: 14, nodeSpacing: 46, rankSpacing: 52, diagramPadding: 16 },
      sequence: { useMaxWidth: false, wrap: true, diagramMarginX: 24, diagramMarginY: 10, actorMargin: 58, boxMargin: 10, mirrorActors: false },
      class: { useMaxWidth: false, htmlLabels: true, padding: 12 },
      state: { useMaxWidth: false, padding: 10 },
      er: { useMaxWidth: false, entityPadding: 14, minEntityWidth: 96 },
      gantt: { useMaxWidth: false, barHeight: 30, barGap: 8, topPadding: 56, gridLineStartPadding: 40, leftPadding: 110, fontSize: 19, sectionFontSize: 17 },
      journey: { useMaxWidth: false, diagramMarginX: 30, diagramMarginY: 20 },
      pie: { useMaxWidth: false, textPosition: 0.62 },
      gitGraph: { useMaxWidth: false, showBranches: true, rotateCommitLabel: true },
      mindmap: { useMaxWidth: false, padding: 12 },
      timeline: { useMaxWidth: false, padding: 12 },
      quadrantChart: { useMaxWidth: false, chartWidth: 620, chartHeight: 420 },
      sankey: { useMaxWidth: false, showValues: true }
    };

    let merged;
    try {
      merged = deepMerge(base, state.userConfig);
    } catch (e) {
      merged = base;
    }

    merged.theme = hs ? 'base' : state.mmTheme;
    merged.look = hs ? 'handDrawn' : state.look;
    merged.startOnLoad = false;
    if (hs) {
      merged.handDrawnSeed = hs.seed;
      merged.fontFamily = hs.font;
      merged.flowchart = { ...merged.flowchart, curve: hs.curve || 'basis' };
    }

    if (forExport) {
      merged.flowchart = { ...merged.flowchart, htmlLabels: false };
      merged.class = { ...merged.class, htmlLabels: false };
      merged.htmlLabels = false;
      merged.securityLevel = 'strict';
    }
    return merged;
  }

  function detectType(code) {
    try {
      if (typeof mermaid.detectType === 'function') {
        return String(mermaid.detectType(code)).replace(/-v2$/, '');
      }
    } catch (e) { /* ignore */ }
    const first = code.split('\n').map(l => l.trim()).find(l => l && !l.startsWith('%%'));
    if (!first) return 'empty';
    const w = first.split(/\s+/)[0].toLowerCase();
    const map = {
      graph: 'flowchart', flowchart: 'flowchart', sequencediagram: 'sequence',
      classdiagram: 'class', statediagram: 'state', statediagramv2: 'state',
      erdiagram: 'er', gantt: 'gantt', pie: 'pie', journey: 'journey',
      gitgraph: 'gitGraph', mindmap: 'mindmap', timeline: 'timeline',
      quadrantchart: 'quadrantChart', 'sankey-beta': 'sankey'
    };
    return map[w] || w.replace(/-v2$/, '');
  }

  function normalizeSvg(svg) {
    if (!svg) return;
    svg.style.maxWidth = 'none';
    svg.style.background = 'transparent';
    const vb = svg.viewBox && svg.viewBox.baseVal;
    const w = parseFloat(svg.getAttribute('width')) || (vb && vb.width) || svg.offsetWidth;
    const h = parseFloat(svg.getAttribute('height')) || (vb && vb.height) || svg.offsetHeight;
    if (w) svg.setAttribute('width', Math.ceil(w));
    if (h) svg.setAttribute('height', Math.ceil(h));
  }

  function showEmpty(title, sub) {
    hideEmpty();
    const node = document.createElement('div');
    node.className = 'stage-empty';
    node.id = 'stageEmpty';
    node.innerHTML = '<strong></strong><span></span>';
    node.firstElementChild.textContent = title;
    node.lastElementChild.textContent = sub;
    el.stageInner.appendChild(node);
  }

  function hideEmpty() {
    const node = document.getElementById('stageEmpty');
    if (node) node.remove();
  }

  function setLoading(on) {
    el.loading.hidden = !on;
  }

  function showError(err) {
    const raw = (err && (err.str || err.message)) || String(err);
    const m = raw.match(/line\s+(\d+)/i);
    state.errLine = m ? parseInt(m[1], 10) : 0;
    el.errLoc.textContent = state.errLine ? '第 ' + state.errLine + ' 行' : '';
    el.errBody.textContent = raw.replace(/^\s*Error:\s*/i, '').trim().slice(0, 900);
    el.errBar.hidden = false;
    if (state.errLine) editorCode.markError(state.errLine);
  }

  function clearError() {
    if (!el.errBar.hidden) el.errBar.hidden = true;
    state.errLine = 0;
  }

  function updateMeta(code) {
    const lines = code.split('\n').length;
    el.footStats.textContent = lines + ' 行 · ' + code.length + ' 字符';
    const t = detectType(code);
    el.footType.textContent = t;
    el.typeBadge.textContent = t;
  }

  async function doRender() {
    const code = state.code;
    updateMeta(code);

    if (!code.trim()) {
      el.diagram.innerHTML = '';
      showEmpty('开始编写图表', '左侧输入 Mermaid 语法，这里实时预览');
      clearError();
      el.renderTime.textContent = '';
      el.typeBadge.textContent = 'empty';
      return;
    }

    const token = ++renderToken;
    setLoading(true);

    /* 清掉上一次可能残留的临时节点 */
    $$('body > div[id^="dmmd"], body > svg[id^="dmmd"]').forEach(n => n.remove());

    const id = 'mmd-' + (++idSeq) + '-' + Date.now().toString(36);
    const bust = /^\s*sankey/i.test(code) ? '' : '\n%%' + id;

    try {
      mermaid.initialize(buildConfig(false));
      const t0 = performance.now();
      const { svg } = await mermaid.render(id, code + bust);
      const ms = Math.round(performance.now() - t0);
      if (token !== renderToken) return;

      el.diagram.innerHTML = svg;
      const node = el.diagram.querySelector('svg');
      normalizeSvg(node);
      el.diagram.classList.remove('stale');
      el.diagram.style.setProperty('--diagram-bg', bgColor());
      hideEmpty();
      state.lastSvg = svg;
      el.renderTime.textContent = ms + ' ms';
      clearError();

      requestAnimationFrame(() => {
        if (state.autoFit) fit();
        else applyTransform();
      });
    } catch (err) {
      if (token !== renderToken) return;
      showError(err);
      el.diagram.classList.add('stale');
      el.renderTime.textContent = '渲染失败';
      if (!el.diagram.querySelector('svg')) showEmpty('暂时无法渲染', '修正左侧语法后会自动更新');
    } finally {
      if (token === renderToken) setLoading(false);
    }
  }

  const scheduleRender = debounce(doRender, 240);

  /* ============================================================
     缩放 / 平移
     ============================================================ */
  function applyTransform() {
    el.diagramWrap.style.transform =
      'translate3d(' + state.tx + 'px,' + state.ty + 'px,0) scale(' + state.zoom + ')';
    el.zoomVal.textContent = Math.round(state.zoom * 100) + '%';
    el.stage.style.setProperty('--gx', state.tx + 'px');
    el.stage.style.setProperty('--gy', state.ty + 'px');
  }

  function svgSize(svg) {
    const vb = svg.viewBox && svg.viewBox.baseVal;
    if (vb && vb.width && vb.height) return { w: vb.width, h: vb.height };
    const attrW = parseFloat(svg.getAttribute('width'));
    const attrH = parseFloat(svg.getAttribute('height'));
    if (attrW && attrH) return { w: attrW, h: attrH };
    const rect = svg.getBoundingClientRect();
    const k = state.zoom || 1;
    return { w: rect.width / k || 600, h: rect.height / k || 420 };
  }

  function fit() {
    const svg = el.diagram.querySelector('svg');
    if (!svg) return;
    const size = svgSize(svg);
    const w = size.w;
    const h = size.h;
    const vw = el.stage.clientWidth;
    const vh = el.stage.clientHeight;
    if (!vw || !vh) return;
    const pad = clamp(Math.min(vw, vh) * 0.09, 24, 64);
    let z = Math.min((vw - pad) / w, (vh - pad) / h);
    z = clamp(z, 0.04, 1);
    state.zoom = z;
    state.tx = (vw - w * z) / 2;
    state.ty = (vh - h * z) / 2;
    state.autoFit = true;
    applyTransform();
  }

  function zoomAt(factor, cx, cy) {
    const next = clamp(state.zoom * factor, 0.04, 8);
    const k = next / state.zoom;
    state.tx = cx - (cx - state.tx) * k;
    state.ty = cy - (cy - state.ty) * k;
    state.zoom = next;
    state.autoFit = false;
    applyTransform();
  }

  function zoomCenter(factor) {
    zoomAt(factor, el.stage.clientWidth / 2, el.stage.clientHeight / 2);
  }

  (function bindPanZoom() {
    const stage = el.stage;
    const pointers = new Map();
    let drag = null;
    let pinch = null;

    stage.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('.zoom-bar')) return;
      stage.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stage.classList.add('grabbing');
      if (pointers.size === 1) {
        drag = { x: e.clientX, y: e.clientY };
      } else if (pointers.size === 2) {
        drag = null;
        const [a, b] = Array.from(pointers.values());
        pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) };
      }
    });

    stage.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pinch && pointers.size >= 2) {
        const [a, b] = Array.from(pointers.values());
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const rect = stage.getBoundingClientRect();
        if (pinch.dist > 0) zoomAt(d / pinch.dist, (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top);
        pinch.dist = d;
        return;
      }

      if (drag) {
        state.tx += e.clientX - drag.x;
        state.ty += e.clientY - drag.y;
        drag = { x: e.clientX, y: e.clientY };
        state.autoFit = false;
        applyTransform();
      }
    });

    function endPointer(e) {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        drag = null;
        pinch = null;
        stage.classList.remove('grabbing');
      } else if (pointers.size === 1) {
        pinch = null;
        const p = Array.from(pointers.values())[0];
        drag = { x: p.x, y: p.y };
      }
    }
    stage.addEventListener('pointerup', endPointer);
    stage.addEventListener('pointercancel', endPointer);

    stage.addEventListener('wheel', e => {
      e.preventDefault();
      const rect = stage.getBoundingClientRect();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 380 : 1;
      const dy = e.deltaY * unit;
      zoomAt(Math.exp(-dy * 0.0018), e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    stage.addEventListener('dblclick', e => {
      if (e.target.closest('.zoom-bar')) return;
      fit();
    });
  })();

  /* ============================================================
     导出
     ============================================================ */
  function getHandStyle() {
    if (!state.handStyle || state.handStyle === 'none') return null;
    return HAND_STYLES.find(s => s.id === state.handStyle) || null;
  }

  /* 预览区真实底色：手绘纸底 / 界面风格的 stage 色 */
  function bgColor() {
    const hs = getHandStyle();
    if (hs) return hs.bg;
    const c = getComputedStyle(el.stage).backgroundColor;
    if (c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)') return c;
    return state.mmTheme === 'dark' ? '#0f1218' : '#ffffff';
  }

  async function buildExportSvg() {
    if (!state.code.trim()) throw new Error('没有可导出的内容');
    const holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-99999px;top:0;width:0;height:0;overflow:hidden;opacity:0';
    document.body.appendChild(holder);
    try {
      mermaid.initialize(buildConfig(true));
      const id = 'exp-' + Date.now().toString(36);
      const { svg } = await mermaid.render(id, state.code);
      holder.innerHTML = svg;
      const root = holder.querySelector('svg');
      if (!root) throw new Error('导出失败：未生成图形');

      const vb = root.viewBox && root.viewBox.baseVal;
      const w = (vb && vb.width) || root.offsetWidth || 800;
      const h = (vb && vb.height) || root.offsetHeight || 600;

      root.setAttribute('width', Math.ceil(w));
      root.setAttribute('height', Math.ceil(h));
      root.removeAttribute('style');
      root.setAttribute('xmlns', SVG_NS);
      root.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

      const bg = document.createElementNS(SVG_NS, 'rect');
      bg.setAttribute('x', vb ? vb.x : 0);
      bg.setAttribute('y', vb ? vb.y : 0);
      bg.setAttribute('width', w);
      bg.setAttribute('height', h);
      bg.setAttribute('fill', bgColor());
      root.insertBefore(bg, root.firstChild);

      const str = new XMLSerializer().serializeToString(root);
      return { str, w, h };
    } finally {
      holder.remove();
      /* 恢复实时渲染配置 */
      mermaid.initialize(buildConfig(false));
    }
  }

  function filename(ext) {
    const t = detectType(state.code).replace(/[^\w-]/g, '') || 'diagram';
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `mermaid-${t}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.${ext}`;
  }

  async function exportSvg() {
    try {
      const { str } = await buildExportSvg();
      download(new Blob([str], { type: 'image/svg+xml;charset=utf-8' }), filename('svg'));
      toast('已导出 SVG 矢量图');
    } catch (e) {
      toast('导出失败：' + (e.message || e), 'err');
    }
  }

  async function exportPng(scale) {
    try {
      const { str, w, h } = await buildExportSvg();
      if (w * scale > 12000 || h * scale > 12000) {
        toast('图形过大，请改用 SVG 导出', 'err');
        return;
      }
      const img = new Image();
      img.decoding = 'sync';
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(str);
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = () => rej(new Error('图片编码失败'));
        img.src = url;
      });

      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(w * scale);
      canvas.height = Math.ceil(h * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = bgColor();
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
      if (!blob) throw new Error('画布为空');
      download(blob, filename('png'));
      toast('已导出 PNG（' + scale + '×）');
    } catch (e) {
      toast('导出失败：' + (e.message || e), 'err');
    }
  }

  function exportMmd() {
    download(new Blob([state.code], { type: 'text/plain;charset=utf-8' }), filename('mmd'));
    toast('已导出 .mmd 源码');
  }

  async function copySvgCode() {
    try {
      const { str } = await buildExportSvg();
      const ok = await copyText(str);
      toast(ok ? 'SVG 代码已复制' : '复制失败，请手动选择', ok ? '' : 'err');
    } catch (e) {
      toast('导出失败：' + (e.message || e), 'err');
    }
  }

  /* ============================================================
     分享 / 持久化
     ============================================================ */
  function b64urlEncode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64urlDecode(str) {
    const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function shareUrl() {
    const payload = {
      v: 1,
      c: state.code,
      g: state.configText,
      t: state.mmTheme,
      l: state.look,
      h: state.handStyle,
      u: state.ui,
      p: state.page
    };
    const base = location.href.split('#')[0];
    return base + '#s=' + b64urlEncode(JSON.stringify(payload));
  }

  async function share() {
    const url = shareUrl();
    const ok = await copyText(url);
    toast(ok ? '分享链接已复制到剪贴板' : '复制失败：' + url, ok ? '' : 'err');
    try { history.replaceState(null, '', url); } catch (_) { /* file:// 下可能被限制 */ }
  }

  function persist() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        c: state.code,
        g: state.configText,
        t: state.mmTheme,
        l: state.look,
        h: state.handStyle,
        u: state.ui,
        p: state.page,
        s: state.split
      }));
      el.footSaved.classList.add('flash');
      setTimeout(() => el.footSaved.classList.remove('flash'), 900);
    } catch (e) { /* 忽略配额错误 */ }
  }

  const persistSoon = debounce(persist, 700);

  function restore() {
    /* 1. 分享链接优先 */
    if (location.hash.startsWith('#s=')) {
      try {
        const data = JSON.parse(b64urlDecode(location.hash.slice(3)));
        if (data.c) state.code = data.c;
        if (typeof data.g === 'string') state.configText = data.g;
        if (data.t) state.mmTheme = data.t;
        if (data.l) state.look = data.l;
        if (data.h) state.handStyle = data.h;
        else if (data.l === 'handDrawn') state.handStyle = 'pencil';
        if (data.u) state.ui = data.u;
        if (data.p) state.page = data.p;
        return 'link';
      } catch (e) {
        toast('分享链接解析失败，已载入本地内容', 'err');
      }
    }
    /* 2. 本地草稿 */
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (data.c) state.code = data.c;
      if (typeof data.g === 'string') state.configText = data.g;
      if (data.t) state.mmTheme = data.t;
      if (data.l) state.look = data.l;
      if (data.h) state.handStyle = data.h;
      else if (data.l === 'handDrawn') state.handStyle = 'pencil';
      if (data.u) state.ui = data.u;
      if (data.p) state.page = data.p;
      if (data.s) state.split = data.s;
      return 'local';
    } catch (e) {
      return false;
    }
  }

  /* ============================================================
     界面绑定
     ============================================================ */
  let editorCode, editorConfig;
  const codeHost = $('#codeEditor');
  const configHost = $('#configEditor');

  function applyPageTheme(theme) {
    state.page = theme;
    el.html.setAttribute('data-theme', theme);
    el.html.style.colorScheme = theme;
  }

  function applyMermaidTheme(theme) {
    state.mmTheme = theme;
    $('#selTheme').value = theme;
  }

  const stylePanel = $('#stylePanel');
  const uiPanel = $('#uiPanel');

  function syncStyleButton() {
    const hs = getHandStyle();
    const btn = $('#btnStyle');
    btn.classList.toggle('on', !!hs);
    $('#styleLbl').textContent = hs ? hs.name : '手绘';
    btn.title = hs ? '当前手绘风格：' + hs.name : '手绘风格库（15 种）';
    const wrap = $('#selTheme').closest('.select-wrap');
    if (wrap) wrap.title = hs ? '手绘风格已接管配色，切换配色会退出手绘' : '图表配色主题';
  }

  function applyPaper() {
    const hs = getHandStyle();
    if (hs) el.stage.dataset.paper = hs.id;
    else delete el.stage.dataset.paper;
  }

  /* ============================================================
     界面风格（整站扁平主题）
     ============================================================ */
  function getUI() {
    return UI_STYLES.find(t => t.id === state.ui) || null;
  }

  /* 卡片缩略图：一张微缩的编辑界面 */
  function uiSwatch(t) {
    const rp = Math.min(t.r[1], 9);
    const pill = t.pill === 0 ? 1.5 : 4;
    const box = Math.min(t.r[2], 6);
    const a = t.accent;
    const m = t.muted;
    const fid = 'sh-' + t.id;
    /* 扁平 2.0 缩略图：不画描边，面板与按钮的边界交给真实投影 */
    const S = ' filter="url(#' + fid + ')"';
    return '<svg viewBox="0 0 96 56" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><filter id="' + fid + '" x="-40%" y="-40%" width="180%" height="180%">' +
        '<feDropShadow dx="0" dy="1.1" stdDeviation="1.05" flood-color="#000" flood-opacity=".32"/>' +
      '</filter></defs>' +
      '<rect width="96" height="56" fill="' + t.bg + '"/>' +
      '<rect width="96" height="11" fill="' + t.topbar + '"/>' +
      '<rect y="11" width="96" height="1.8" fill="#000" opacity=".10"/>' +
      '<rect x="4" y="3.7" width="3.4" height="3.4" rx="1" fill="' + a + '"/>' +
      '<rect x="9.6" y="4.5" width="13" height="1.9" rx=".95" fill="' + m + '" opacity=".6"/>' +
      '<rect x="63" y="3.3" width="11" height="4.5" rx="' + pill + '" fill="' + a + '"' + S + '/>' +
      '<rect x="76.5" y="3.3" width="6.5" height="4.5" rx="' + pill + '" fill="' + t.panel + '"' + S + '/>' +
      '<rect x="86" y="3.3" width="6" height="4.5" rx="' + pill + '" fill="' + t.panel + '"' + S + '/>' +
      '<rect x="3" y="15" width="42" height="38" rx="' + rp + '" fill="' + t.panel + '"' + S + '/>' +
      '<rect x="6" y="18" width="11" height="2.6" rx="1.3" fill="' + a + '" opacity=".22"/>' +
      '<rect x="19" y="18" width="7" height="2.6" rx="1.3" fill="' + m + '" opacity=".18"/>' +
      '<rect x="8.5" y="25" width="24" height="1.6" rx=".8" fill="' + m + '" opacity=".55"/>' +
      '<rect x="8.5" y="29" width="17" height="1.6" rx=".8" fill="' + a + '" opacity=".75"/>' +
      '<rect x="8.5" y="33" width="27" height="1.6" rx=".8" fill="' + m + '" opacity=".5"/>' +
      '<rect x="8.5" y="37" width="13" height="1.6" rx=".8" fill="' + m + '" opacity=".32"/>' +
      '<rect x="8.5" y="41" width="21" height="1.6" rx=".8" fill="' + a + '" opacity=".45"/>' +
      '<rect x="8.5" y="46" width="9" height="1.6" rx=".8" fill="' + m + '" opacity=".25"/>' +
      '<rect x="48" y="15" width="45" height="38" rx="' + rp + '" fill="' + t.stage + '"' + S + '/>' +
      '<rect x="54" y="22" width="14" height="8" rx="' + box + '" fill="' + a + '" fill-opacity=".2"/>' +
      '<rect x="54" y="38" width="14" height="8" rx="' + box + '" fill="' + a + '" fill-opacity=".2"/>' +
      '<path d="M61 30v8" stroke="' + a + '" stroke-width=".9" opacity=".55"/>' +
      '<path d="M68 42h3.5" stroke="' + a + '" stroke-width=".9" opacity=".4"/>' +
      '<rect x="74" y="33" width="15" height="1.8" rx=".9" fill="' + m + '" opacity=".42"/>' +
      '<rect x="74" y="37" width="10" height="1.8" rx=".9" fill="' + m + '" opacity=".3"/>' +
      '<rect x="74" y="41" width="13" height="1.8" rx=".9" fill="' + m + '" opacity=".22"/>' +
      '</svg>';
  }



  function applyUITheme(id) {
    const t = UI_STYLES.find(x => x.id === id) || null;
    state.ui = t ? t.id : 'classic';
    const style = el.html.style;
    UI_VARS.forEach(n => style.removeProperty('--' + n));
    if (t) {
      el.html.dataset.ui = t.id;
      el.html.dataset.uiMode = t.mode;
      for (const n of UI_VARS) {
        const v = t.vars[n];
        if (v != null) style.setProperty('--' + n, v);
      }
    } else {
      delete el.html.dataset.ui;
      delete el.html.dataset.uiMode;
    }
    syncUIButton();
    renderUIGrid();
  }

  function syncUIButton() {
    const t = getUI();
    const btn = $('#btnUI');
    if (!btn) return;
    btn.classList.toggle('on', !!t);
    $('#uiLbl').textContent = t ? t.name : 'UI风格';
    btn.title = t ? '当前界面风格：' + t.name + ' · ' + t.note : '界面风格库（10 套现代扁平主题）';
  }

  function renderUIGrid() {
    const grid = $('#uiGrid');
    if (!grid) return;
    grid.innerHTML = UI_STYLES.map(t => (
      '<button class="style-card ui-card' + (state.ui === t.id ? ' on' : '') +
      '" data-id="' + t.id + '" title="' + escapeHtml(t.note) + '">' +
      '<span class="ui-prev">' + uiSwatch(t) + '</span>' +
      '<strong>' + escapeHtml(t.name) + '</strong>' +
      '</button>'
    )).join('');
  }

  function setUITheme(id) {
    applyUITheme(id);
    /* 界面明暗决定图表默认配色，手绘风格自带配色时不干预 */
    if (state.handStyle === 'none') {
      const t = getUI();
      applyMermaidTheme(t ? (t.mode === 'dark' ? 'dark' : 'default')
                          : (state.page === 'dark' ? 'dark' : 'default'));
    }
    state.autoFit = true;
    doRender();
    persistSoon();
  }

  function openUIPanel(on) {
    uiPanel.hidden = !on;
    $('#btnUI').setAttribute('aria-expanded', String(!!on));
    if (on) {
      openStylePanel(false);
      renderUIGrid();
    }
  }

  /* 卡片缩略图：纸底 + 两个手抖方框 + 箭头 */
  function styleSwatch(s) {
    const fill2 = s.fill2 || s.fill;
    return '<svg viewBox="0 0 72 40" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect width="72" height="40" fill="' + s.bg + '"/>' +
      '<path d="M7 12.5q9-1.8 18 0 1.6 9-.6 13.5-8.4 1.4-17 0Q6 19 7 12.5z" fill="' + s.fill +
        '" stroke="' + s.border + '" stroke-width="1.3"/>' +
      '<path d="M27 19.6c5-2 8 2 13 .2" fill="none" stroke="' + s.line +
        '" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M37.6 17.1 41.4 19.8 37.6 22.4" fill="none" stroke="' + s.line +
        '" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M46 10.6q8-1.6 16 0 1.4 10-.4 15.4-7.6 1.4-15 0Q45 18 46 10.6z" fill="' + fill2 +
        '" stroke="' + s.border + '" stroke-width="1.3"/>' +
      '</svg>';
  }

  function renderStyleGrid() {
    const grid = $('#styleGrid');
    if (!grid) return;
    grid.innerHTML = HAND_STYLES.map(s => (
      '<button class="style-card' + (state.handStyle === s.id ? ' on' : '') +
      '" data-id="' + s.id + '" title="' + escapeHtml(s.note) + '">' +
      '<span class="sc-prev">' + styleSwatch(s) + '</span>' +
      '<strong>' + escapeHtml(s.name) + '</strong>' +
      '</button>'
    )).join('');
  }

  function setHandStyle(id) {
    state.handStyle = id && id !== 'none' ? id : 'none';
    state.look = state.handStyle === 'none' ? 'classic' : 'handDrawn';
    applyPaper();
    syncStyleButton();
    renderStyleGrid();
    state.autoFit = true;
    doRender();
    persistSoon();
  }

  function openStylePanel(on) {
    stylePanel.hidden = !on;
    $('#btnStyle').setAttribute('aria-expanded', String(!!on));
    if (on) {
      uiPanel.hidden = true;
      $('#btnUI').setAttribute('aria-expanded', 'false');
      renderStyleGrid();
    }
  }

  function setCode(code) {
    state.code = code;
    editorCode.setValue(code, true);
    state.autoFit = true;
    doRender();
    persistSoon();
  }

  function onCodeChange(value) {
    state.code = value;
    updateMeta(value);
    scheduleRender();
    persistSoon();
  }

  function setConfigHint(msg) {
    let hint = configHost.querySelector('.config-hint');
    if (!msg) { if (hint) hint.remove(); return; }
    if (!hint) {
      hint = document.createElement('div');
      hint.className = 'config-hint';
      hint.innerHTML = '<b>JSON</b><span></span>';
      configHost.appendChild(hint);
    }
    hint.lastElementChild.textContent = msg + ' · 已沿用上一次有效配置';
  }

  const applyConfig = debounce(() => {
    try {
      state.userConfig = parseUserConfig();
      setConfigHint('');
      doRender();
      persistSoon();
    } catch (e) {
      setConfigHint(e.message);
    }
  }, 420);

  function onConfigChange(value) {
    state.configText = value;
    applyConfig();
    persistSoon();
  }

  /* ---- 标签切换 ---- */
  $$('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const name = tab.dataset.tab;
      $$('.tab').forEach(t => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
      });
      codeHost.classList.toggle('hidden', name !== 'code');
      configHost.classList.toggle('hidden', name !== 'config');
      if (name === 'config') editorConfig.refresh();
      else editorCode.refresh();
    });
  });

  /* ---- 配色 / 风格 ---- */
  $('#selTheme').addEventListener('change', e => {
    if (state.handStyle !== 'none') {
      state.handStyle = 'none';
      state.look = 'classic';
      applyPaper();
      syncStyleButton();
      renderStyleGrid();
      toast('已退出手绘风格，改用配色主题');
    }
    applyMermaidTheme(e.target.value);
    doRender();
    persistSoon();
  });

  $('#btnStyle').addEventListener('click', e => {
    e.stopPropagation();
    openStylePanel(stylePanel.hidden);
  });

  $('#styleGrid').addEventListener('click', e => {
    const card = e.target.closest('.style-card');
    if (!card) return;
    const s = HAND_STYLES.find(x => x.id === card.dataset.id);
    setHandStyle(card.dataset.id);
    openStylePanel(false);
    if (s) toast('手绘风格：' + s.name + ' · ' + s.note);
  });

  $('#styleReset').addEventListener('click', () => {
    setHandStyle('none');
    openStylePanel(false);
    toast('已恢复经典线框');
  });

  /* ---- 界面风格 ---- */
  $('#btnUI').addEventListener('click', e => {
    e.stopPropagation();
    openUIPanel(uiPanel.hidden);
  });

  $('#uiGrid').addEventListener('click', e => {
    const card = e.target.closest('.ui-card');
    if (!card) return;
    const t = UI_STYLES.find(x => x.id === card.dataset.id);
    setUITheme(card.dataset.id);
    openUIPanel(false);
    if (t) toast('界面风格：' + t.name + ' · ' + t.note);
  });

  $('#uiReset').addEventListener('click', () => {
    setUITheme('classic');
    openUIPanel(false);
    toast('已恢复原版界面');
  });

  document.addEventListener('click', e => {
    if (!stylePanel.hidden && !e.target.closest('#styleWrap')) openStylePanel(false);
    if (!uiPanel.hidden && !e.target.closest('#uiWrap')) openUIPanel(false);
  });

  $('#btnPageTheme').addEventListener('click', () => {
    if (getUI()) {
      applyUITheme('classic');
      toast('已退出界面风格，改用明暗模式');
    }
    const next = state.page === 'dark' ? 'light' : 'dark';
    applyPageTheme(next);
    /* 界面与图表配色联动（手绘风格自带配色，不覆盖） */
    if (state.handStyle === 'none') {
      if (next === 'light' && state.mmTheme === 'dark') applyMermaidTheme('default');
      if (next === 'dark' && state.mmTheme === 'default') applyMermaidTheme('dark');
    }
    doRender();
    persistSoon();
  });

  /* ---- 缩放控件 ---- */
  $('#zoomIn').addEventListener('click', () => zoomCenter(1.2));
  $('#zoomOut').addEventListener('click', () => zoomCenter(1 / 1.2));
  $('#zoomFit').addEventListener('click', fit);
  el.zoomVal.addEventListener('click', () => {
    state.zoom = 1;
    state.autoFit = false;
    const svg = el.diagram.querySelector('svg');
    if (svg) {
      const size = svgSize(svg);
      state.tx = (el.stage.clientWidth - size.w) / 2;
      state.ty = (el.stage.clientHeight - size.h) / 2;
    }
    applyTransform();
  });
  $('#zoomFull').addEventListener('click', () => {
    el.main.classList.toggle('preview-full');
    setTimeout(() => (state.autoFit ? fit() : applyTransform()), 60);
  });

  /* ---- 导出菜单 ---- */
  el.btnExport.addEventListener('click', e => {
    e.stopPropagation();
    const open = el.exportMenu.classList.toggle('open');
    el.btnExport.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', e => {
    if (!el.exportWrap.contains(e.target)) {
      el.exportMenu.classList.remove('open');
      el.btnExport.setAttribute('aria-expanded', 'false');
    }
  });
  el.exportMenu.addEventListener('click', e => {
    const item = e.target.closest('.menu-item');
    if (!item) return;
    el.exportMenu.classList.remove('open');
    const act = item.dataset.act;
    if (act === 'png2') exportPng(2);
    else if (act === 'png3') exportPng(3);
    else if (act === 'svg') exportSvg();
    else if (act === 'mmd') exportMmd();
    else if (act === 'svgcopy') copySvgCode();
  });

  $('#btnShare').addEventListener('click', share);
  $('#btnCopyCode').addEventListener('click', async () => {
    const ok = await copyText(state.code);
    toast(ok ? '代码已复制' : '复制失败', ok ? '' : 'err');
  });

  $('#btnFormat').addEventListener('click', () => {
    const next = state.code
      .split('\n')
      .map(l => l.replace(/[ \t]+$/, ''))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (next === state.code) { toast('格式已经很干净'); return; }
    setCode(next);
    toast('已清理多余空行与行尾空格');
  });

  $('#errClose').addEventListener('click', () => { el.errBar.hidden = true; });

  /* ---- 示例库 ---- */
  function openSamples() {
    const grid = $('#sampleGrid');
    if (!grid.childElementCount) {
      grid.innerHTML = SAMPLES.map((s, i) => (
        '<button class="sample-card" data-idx="' + i + '">' +
        '<div class="sc-top"><span class="sc-dot"></span><strong>' + escapeHtml(s.name) + '</strong>' +
        '<span class="sc-tag">' + escapeHtml(s.tag) + '</span></div>' +
        '<p>' + escapeHtml(s.desc) + '</p></button>'
      )).join('');
      const sub = $('#samplesModal .modal-head p');
      if (sub) sub.textContent = SAMPLES.length + ' 种图表示例，点击即载入编辑器';
    }
    $('#samplesModal').hidden = false;
  }

  $('#btnSamples').addEventListener('click', openSamples);
  $('#sampleGrid').addEventListener('click', e => {
    const card = e.target.closest('.sample-card');
    if (!card) return;
    const s = SAMPLES[Number(card.dataset.idx)];
    if (!s) return;
    setCode(s.code);
    $('#samplesModal').hidden = true;
    editorCode.focus();
    toast('已载入：' + s.name);
  });

  $('#btnHelp').addEventListener('click', () => { $('#helpModal').hidden = false; });

  /* 弹窗关闭 */
  $$('.modal-mask').forEach(mask => {
    mask.addEventListener('click', e => {
      if (e.target === mask || e.target.closest('[data-close]')) mask.hidden = true;
    });
  });

  /* ---- 分栏拖拽 ---- */
  (function bindSplitter() {
    let dragging = false;

    function move(clientX) {
      const rect = el.main.getBoundingClientRect();
      const pct = clamp(((clientX - rect.left) / rect.width) * 100, 22, 78);
      state.split = pct;
      el.main.style.setProperty('--split', pct + '%');
    }

    el.splitter.addEventListener('pointerdown', e => {
      dragging = true;
      el.splitter.classList.add('dragging');
      el.splitter.setPointerCapture(e.pointerId);
      document.body.style.cursor = 'col-resize';
      e.preventDefault();
    });
    el.splitter.addEventListener('pointermove', e => { if (dragging) move(e.clientX); });
    el.splitter.addEventListener('pointerup', e => {
      if (!dragging) return;
      dragging = false;
      el.splitter.classList.remove('dragging');
      document.body.style.cursor = '';
      try { el.splitter.releasePointerCapture(e.pointerId); } catch (_) {}
      persistSoon();
    });
    el.splitter.addEventListener('dblclick', () => {
      state.split = 46;
      el.main.style.setProperty('--split', '46%');
      persistSoon();
    });
    el.splitter.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const delta = e.key === 'ArrowLeft' ? -2 : 2;
      state.split = clamp(state.split + delta, 22, 78);
      el.main.style.setProperty('--split', state.split + '%');
      persistSoon();
    });
  })();

  /* ---- 快捷键 ---- */
  document.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    const inEditor = !!e.target.closest('textarea');

    if (mod && e.key === 'Enter') {
      e.preventDefault();
      doRender();
      return;
    }
    if (mod && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      exportSvg();
      return;
    }
    if (mod && e.shiftKey && (e.key === 'c' || e.key === 'C')) {
      e.preventDefault();
      share();
      return;
    }
    if (mod && e.key === 'j') {
      e.preventDefault();
      $('#btnPageTheme').click();
      return;
    }
    if (mod && (e.key === '=' || e.key === '+')) {
      e.preventDefault();
      zoomCenter(1.2);
      return;
    }
    if (mod && e.key === '-') {
      e.preventDefault();
      zoomCenter(1 / 1.2);
      return;
    }
    if (mod && e.key === '0') {
      e.preventDefault();
      fit();
      return;
    }
    if (!inEditor && !mod && (e.key === 'f' || e.key === 'F')) {
      $('#zoomFull').click();
      return;
    }
    if (e.key === 'Escape') {
      if (!stylePanel.hidden) { openStylePanel(false); return; }
      if (!uiPanel.hidden) { openUIPanel(false); return; }
      if (!el.main.classList.contains('preview-full')) return;
      el.main.classList.remove('preview-full');
      setTimeout(() => (state.autoFit ? fit() : applyTransform()), 60);
    }
  });

  /* ---- 拖拽文件 ---- */
  ['dragenter', 'dragover'].forEach(t => {
    window.addEventListener(t, e => { e.preventDefault(); });
  });
  window.addEventListener('drop', e => {
    e.preventDefault();
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCode(String(reader.result));
      toast('已打开：' + file.name);
    };
    reader.readAsText(file);
  });

  /* ---- 容器尺寸变化：贴合时自动重算 ---- */
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => {
      if (state.autoFit) requestAnimationFrame(fit);
    });
    ro.observe(el.stage);
  }

  /* ---- 窗口尺寸变化 ---- */
  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      if (state.autoFit) fit();
      else applyTransform();
    });
  });

  /* ============================================================
     启动
     ============================================================ */
  function boot() {
    const hadState = restore();

    applyPageTheme(state.page);
    applyMermaidTheme(state.mmTheme);
    applyUITheme(state.ui);
    applyPaper();
    syncStyleButton();
    renderStyleGrid();
    el.main.style.setProperty('--split', state.split + '%');

    editorCode = createEditor(codeHost, {
      value: state.code,
      label: 'Mermaid 图表代码',
      highlight: highlightMermaid,
      onChange: onCodeChange
    });

    editorConfig = createEditor(configHost, {
      value: state.configText,
      label: 'Mermaid 配置',
      highlight: highlightJson,
      onChange: onConfigChange
    });

    try {
      state.userConfig = parseUserConfig();
    } catch (e) {
      state.userConfig = {};
    }

    updateMeta(state.code);
    el.footSaved.textContent = hadState === 'link' ? '已载入分享内容'
      : hadState === 'local' ? '已恢复上次编辑' : '已自动保存';
    applyTransform();
    doRender();

    /* 让首屏有一次贴合窗口的机会（字体加载完成后） */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (state.autoFit) fit(); });
    }

    console.log('%c Mermaid Live ', 'background:#ff3d71;color:#fff;border-radius:4px', '本地版 · mermaid ' + (mermaid.version || ''));
  }

  if (window.mermaid) {
    boot();
  } else {
    document.body.innerHTML = '<div style="padding:40px;font-family:system-ui;color:#e5e7eb">' +
      '<h3>Mermaid 未加载</h3><p style="color:#8b95a5">请确认 vendor/mermaid.min.js 存在。</p></div>';
  }
})();

// Chopin Études — Futuristic Minimalist 4-View Practice Studio
// Supports Op. 25, No. 11 ("Winter Wind") and Op. 10, No. 1 (C Major)

import {
  PIECES,
  DEFAULT_PIECE_ID,
  formatMeasureRange,
  findExcerptIndexForMeasure,
} from './pieces.js';
import { KernScore } from './kernSlicer.js';
import { MetronomeEngine } from './metronome.js';
import { PracticeStore } from './storage.js?v=4';

const ui = {
  pieceId: DEFAULT_PIECE_ID,
  view: 'home',        // 'home' | 'hero' | 'mindmap' | 'selector' | 'practice'
  scopeMode: 'single', // 'single' | 'combined'
  handMode: 'both',    // 'both' | 'rh' | 'lh'
  exIdx: 0,
  openChapter: null,
  sortWeakest: false,
  vrvToolkit: null,
  kernCache: new Map(), // pieceId -> KernScore
};

function getPiece() {
  return PIECES[ui.pieceId];
}

const store = new PracticeStore(getPiece());

const views = {
  home: document.getElementById('view-home'),
  mindmap: document.getElementById('view-mindmap'),
  selector: document.getElementById('view-selector'),
  practice: document.getElementById('view-practice'),
};

const el = {
  // Home
  navStudioBtn: document.getElementById('navStudioBtn'),
  homeTopEnterBtn: document.getElementById('homeTopEnterBtn'),
  homeEnterBtn: document.getElementById('homeEnterBtn'),

  // Practice Map (Unified Studio Hub)
  pieceSwitcher: document.getElementById('pieceSwitcher'),
  goalBpmInput: document.getElementById('goalBpmInput'),
  resetGoalBtn: document.getElementById('resetGoalBtn'),
  resetBtn: document.getElementById('resetBtn'),
  cloudSyncBtn: document.getElementById('cloudSyncBtn'),
  cloudDot: document.getElementById('cloudDot'),
  cloudStatusText: document.getElementById('cloudStatusText'),
  cloudModal: document.getElementById('cloudModal'),
  cloudModalClose: document.getElementById('cloudModalClose'),
  cloudUrlInput: document.getElementById('cloudUrlInput'),
  cloudKeyInput: document.getElementById('cloudKeyInput'),
  cloudSyncKeyInput: document.getElementById('cloudSyncKeyInput'),
  cloudModalStatus: document.getElementById('cloudModalStatus'),
  cloudConnectBtn: document.getElementById('cloudConnectBtn'),
  cloudDisconnectBtn: document.getElementById('cloudDisconnectBtn'),

  mindmapBackBtn: document.getElementById('mindmapBackBtn'),
  mmLeftBranchLabel: document.getElementById('mmLeftBranchLabel'),
  mmCoreTitle: document.getElementById('mmCoreTitle'),
  mmCoreSub: document.getElementById('mmCoreSub'),
  mindmapStage: document.getElementById('mindmapStage'),
  mindmapSvg: document.getElementById('mindmapSvg'),
  mmCoreNode: document.getElementById('mmCoreNode'),
  mmCoreRingFill: document.getElementById('mmCoreRingFill'),
  mmCorePct: document.getElementById('mmCorePct'),

  // Selector
  selectorBackBtn: document.getElementById('selectorBackBtn'),
  selectorTitle: document.getElementById('selectorTitle'),
  selectorModePct: document.getElementById('selectorModePct'),
  jumpMeasureInput: document.getElementById('jumpMeasureInput'),
  sortWeakestBtn: document.getElementById('sortWeakestBtn'),
  upnextKicker: document.getElementById('upnextKicker'),
  upnextTitle: document.getElementById('upnextTitle'),
  upnextLabel: document.getElementById('upnextLabel'),
  upnextMeta: document.getElementById('upnextMeta'),
  upnextBtn: document.getElementById('upnextBtn'),
  chapterList: document.getElementById('chapterList'),

  // Practice Focus
  practiceBackBtn: document.getElementById('practiceBackBtn'),
  practiceMindmapBtn: document.getElementById('practiceMindmapBtn'),
  prevBtn: document.getElementById('prevBtn'),
  nextBtn: document.getElementById('nextBtn'),
  activeExcerptTitle: document.getElementById('activeExcerptTitle'),
  activeModeChip: document.getElementById('activeModeChip'),
  activeSeamChip: document.getElementById('activeSeamChip'),
  activeExcerptSubtitle: document.getElementById('activeExcerptSubtitle'),
  scoreStage: document.getElementById('scoreStage'),
  scoreLoading: document.getElementById('scoreLoading'),
  scoreSvgHost: document.getElementById('scoreSvgHost'),
  measureCards: document.getElementById('measureCards'),

  // Metronome
  metroPlayBtn: document.getElementById('metroPlayBtn'),
  metroPlayIcon: document.getElementById('metroPlayIcon'),
  beatDots: document.getElementById('beatDots'),
  metroBpmInput: document.getElementById('metroBpmInput'),
  metroSlider: document.getElementById('metroSlider'),
  metroPctLabel: document.getElementById('metroPctLabel'),
  subdivPills: document.getElementById('subdivPills'),
  logTempoBtn: document.getElementById('logTempoBtn'),
  logBtnBpm: document.getElementById('logBtnBpm'),
  bumpLogBtn: document.getElementById('bumpLogBtn'),

  toast: document.getElementById('toast'),
};

// Metronome
let beatClearTimeout = null;
const metronome = new MetronomeEngine({
  onTick: ({ beatNum, isBeat, isDownbeat }) => {
    if (!isBeat) return;
    const dots = el.beatDots.querySelectorAll('.beat-dot');
    dots.forEach((d, idx) => {
      d.classList.toggle('lit', idx === beatNum);
      d.classList.toggle('downbeat', idx === beatNum && isDownbeat);
    });
    clearTimeout(beatClearTimeout);
    beatClearTimeout = setTimeout(() => {
      dots.forEach((d) => d.classList.remove('lit', 'downbeat'));
    }, Math.min(180, (60000 / metronome.bpm) * 0.55));
  },
  onStateChange: (playing) => {
    el.metroPlayBtn.classList.toggle('playing', playing);
    el.metroPlayIcon.textContent = playing ? '■' : '▶';
    if (!playing) {
      el.beatDots.querySelectorAll('.beat-dot').forEach((d) => d.classList.remove('lit', 'downbeat'));
    }
  },
});

// Toast
let toastTimer = null;
function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2300);
}

// Helpers
function getActiveList() {
  const piece = getPiece();
  return ui.scopeMode === 'combined' ? piece.combinedExcerpts : piece.singleExcerpts;
}

function getActiveItem() {
  const list = getActiveList();
  ui.exIdx = Math.max(0, Math.min(list.length - 1, ui.exIdx));
  return list[ui.exIdx];
}

function handDisplayName(handMode) {
  if (handMode === 'rh') return 'Right Hand';
  if (handMode === 'lh') return 'Left Hand';
  return 'Both Hands';
}

function getLevelClass(bpm, goal) {
  if (!bpm || bpm <= 0) return '';
  const pct = (bpm / goal) * 100;
  if (pct >= 100) return 'lvl-goal';
  if (pct >= 85) return 'lvl-high';
  if (pct >= 60) return 'lvl-mid';
  return 'lvl-low';
}

async function ensureKernLoaded(pieceId) {
  if (ui.kernCache.has(pieceId)) return ui.kernCache.get(pieceId);
  const piece = PIECES[pieceId];
  const resp = await fetch(piece.kernPath);
  if (!resp.ok) throw new Error(`Failed to load ${piece.kernPath} (${resp.status})`);
  const score = new KernScore(await resp.text());
  ui.kernCache.set(pieceId, score);
  return score;
}

async function selectPiece(pieceId) {
  if (!PIECES[pieceId] || ui.pieceId === pieceId) return;
  if (metronome.isPlaying) metronome.stop();
  ui.pieceId = pieceId;
  ui.exIdx = 0;
  ui.openChapter = null;
  ui.sortWeakest = false;

  const piece = getPiece();
  store.setPiece(piece);
  setMetronomeBpm(store.state.lastMetronomeBpm || Math.round(piece.scoreTempo * 0.5));

  el.pieceSwitcher.querySelectorAll('.piece-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.piece === pieceId);
  });

  renderHomeStats();
  if (ui.view === 'mindmap') {
    renderMindMap();
    requestAnimationFrame(() => drawMindMapLines());
  }
  // Preload Kern score in background
  ensureKernLoaded(pieceId).catch((err) => console.error(err));
}

// --- View Switching ---
function navigateTo(viewName) {
  if (ui.view === 'practice' && viewName !== 'practice' && metronome.isPlaying) {
    metronome.stop();
  }
  ui.view = viewName;
  Object.entries(views).forEach(([name, node]) => {
    node.classList.toggle('active', name === viewName);
  });

  if (viewName === 'home') {
    renderHomeStats();
  } else if (viewName === 'mindmap') {
    renderMindMap();
    requestAnimationFrame(() => drawMindMapLines());
  } else if (viewName === 'selector') {
    renderSelector();
  } else if (viewName === 'practice') {
    renderPracticeMeta();
    requestAnimationFrame(() => renderScore());
  }
}

// --- Verovio WASM Engine ---
function initVerovio() {
  return new Promise((resolve, reject) => {
    let resolved = false;
    let hooked = false;
    const finish = () => {
      if (resolved) return;
      try {
        const tk = new window.verovio.toolkit();
        const ver = typeof tk.getVersion === 'function' ? tk.getVersion() : '';
        if (ver && ver.length > 0) {
          resolved = true;
          resolve(tk);
        }
      } catch {
        // WASM runtime not ready yet
      }
    };

    const startTime = Date.now();
    const poll = () => {
      if (resolved) return;
      if (window.verovio && window.verovio.module && window.verovio.toolkit) {
        if (!hooked) {
          hooked = true;
          const mod = window.verovio.module;
          const prev = mod.onRuntimeInitialized;
          mod.onRuntimeInitialized = () => {
            if (typeof prev === 'function') prev();
            finish();
          };
        }
        finish();
        if (resolved) return;
      }
      if (Date.now() - startTime > 25000) {
        reject(new Error('Verovio WASM timed out loading.'));
        return;
      }
      setTimeout(poll, 120);
    };
    poll();
  });
}

async function renderScore() {
  if (!ui.vrvToolkit) return;
  const piece = getPiece();
  const item = getActiveItem();

  el.scoreLoading.classList.remove('hidden');
  el.scoreLoading.innerHTML = '<div class="spinner"></div><span>Engraving sheet music…</span>';

  try {
    const kernScore = await ensureKernLoaded(piece.id);
    const kernText = kernScore.slice(item.start, item.end, ui.handMode);

    const stageW = Math.max(720, (el.scoreStage.clientWidth || 1200) - 48);
    const measureCount = item.end - item.start + 1;
    const scale = measureCount === 1 ? 74 : measureCount === 2 ? 64 : measureCount <= 4 ? 50 : 42;
    const pageWidth = Math.round((stageW * 100) / scale);

    ui.vrvToolkit.setOptions({
      inputFrom: 'auto',
      pageWidth,
      pageHeight: 2400,
      pageMarginTop: 28,
      pageMarginBottom: 28,
      pageMarginLeft: 48,
      pageMarginRight: 32,
      scale,
      adjustPageHeight: true,
      adjustPageWidth: true,
      svgViewBox: true,
      breaks: measureCount <= 3 ? 'none' : 'auto',
      spacingSystem: 10,
      spacingStaff: 9,
      footer: 'none',
      header: 'none',
      barLineWidth: 0.28,
    });

    const loaded = ui.vrvToolkit.loadData(kernText);
    const svg = ui.vrvToolkit.renderToSVG(1);
    if (!loaded || !svg || !svg.includes('<svg')) {
      const log = typeof ui.vrvToolkit.getLog === 'function' ? ui.vrvToolkit.getLog() : '';
      throw new Error(`Empty SVG returned from Verovio ${log ? `(${log.slice(0, 140)})` : ''}`);
    }
    el.scoreSvgHost.innerHTML = svg;
    const svgEl = el.scoreSvgHost.querySelector('svg');
    if (svgEl) {
      svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svgEl.removeAttribute('width');
      svgEl.removeAttribute('height');
    }
    el.scoreLoading.classList.add('hidden');
  } catch (err) {
    console.error('Verovio render error:', err);
    el.scoreLoading.classList.remove('hidden');
    el.scoreLoading.innerHTML = `<span style="color:#991b1b;">Unable to engrave ${formatMeasureRange(item.start, item.end)}: ${err.message}</span>`;
  }
}

// --- VIEW 0: HOME PIECE LIVE PROGRESS + KINETIC STAFF ANIMATION + 3D TILT ---
function renderHomeStats() {
  const el25 = document.getElementById('homePctOp25');
  const el10 = document.getElementById('homePctOp10');
  if (!el25 || !el10) return;
  const s25 = new PracticeStore(PIECES['chopin-op25-no11']).getSummary();
  const s10 = new PracticeStore(PIECES['chopin-op10-no1']).getSummary();
  el25.textContent = `${Math.round(s25.totalPct)}%`;
  el10.textContent = `${Math.round(s10.totalPct)}%`;
}

function initHomeAnimations() {
  const staffCard = document.getElementById('visualStaffCard');
  const spotlight = document.getElementById('cardSpotlight');
  const playhead = document.getElementById('demoPlayhead');
  const barHl = document.getElementById('demoBarHl');
  const bar1 = document.getElementById('demoBar1');
  const bar2 = document.getElementById('demoBar2');
  const phaseLabel = document.getElementById('demoPhaseLabel');
  const bpmLabel = document.getElementById('demoBpmLabel');
  const progFill = document.getElementById('demoProgFill');
  const progTxt = document.getElementById('demoProgTxt');
  const beats = document.querySelectorAll('#demoBeats .demo-beat');

  // 1. Subtle 3D perspective tilt + cursor spotlight on staff showcase card
  if (staffCard) {
    staffCard.addEventListener('mousemove', (e) => {
      const r = staffCard.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const rotY = (x - 0.5) * 10;
      const rotX = (0.5 - y) * 8;
      staffCard.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-2px)`;
      if (spotlight) {
        spotlight.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        spotlight.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      }
    });
    staffCard.addEventListener('mouseleave', () => {
      staffCard.style.transform = 'rotateX(0deg) rotateY(0deg) translateY(0)';
    });
  }

  // 2. Live animated musical staff loop:
  // Phase 0: Bar 1 isolated (88 BPM) -> Phase 1: Bar 2 isolated (112 BPM) -> Phase 2: Combined Pair (138 BPM, 100%)
  if (!playhead || !barHl) return;
  const noteXs = [44, 72, 100, 128, 156, 212, 240, 268, 296, 324];
  const phases = [
    { label: 'BAR 1 · ISOLATED', bpm: 88,  pct: 64,  hlX: 14,  hlW: 168, dim1: false, dim2: true,  notes: [0, 1, 2, 3, 4] },
    { label: 'BAR 2 · ISOLATED', bpm: 112, pct: 81,  hlX: 186, hlW: 156, dim1: true,  dim2: false, notes: [5, 6, 7, 8, 9] },
    { label: 'PAIRED · FLUIDITY', bpm: 138, pct: 100, hlX: 14,  hlW: 328, dim1: false, dim2: false, notes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
  ];

  let phaseIdx = 0;
  let stepInPhase = 0;

  setInterval(() => {
    if (ui.view !== 'home') return;
    const p = phases[phaseIdx];
    const noteIdx = p.notes[stepInPhase];
    const x = noteXs[noteIdx];

    // Update phase visuals on first beat of phase
    if (stepInPhase === 0) {
      phaseLabel.textContent = p.label;
      bpmLabel.textContent = `♩ = ${p.bpm}`;
      progFill.style.width = `${p.pct}%`;
      progTxt.textContent = `${p.pct}% of target`;
      barHl.setAttribute('x', p.hlX);
      barHl.setAttribute('width', p.hlW);
      bar1.classList.toggle('dimmed', p.dim1);
      bar2.classList.toggle('dimmed', p.dim2);
    }

    // Move playhead & pulse active notehead + halo
    playhead.setAttribute('x1', x);
    playhead.setAttribute('x2', x);

    document.querySelectorAll('.note-head, .note-halo').forEach((n) => {
      n.classList.toggle('lit', Number(n.dataset.note) === noteIdx);
    });

    // Pulse beat dots
    const beatIdx = stepInPhase % 4;
    beats.forEach((b, i) => b.classList.toggle('active', i === beatIdx));

    stepInPhase++;
    if (stepInPhase >= p.notes.length) {
      stepInPhase = 0;
      phaseIdx = (phaseIdx + 1) % phases.length;
    }
  }, 340);
}

// --- VIEW 1: PRACTICE MAP (UNIFIED STUDIO HUB) ---
function renderMindMap() {
  const piece = getPiece();
  const sum = store.getSummary();
  el.mmCoreTitle.textContent = piece.shortLabel;
  el.mmCoreSub.textContent = `${piece.subtitle.replace(/^in\s+/i, '')} · ${piece.tempoMarking}`;
  el.mmLeftBranchLabel.textContent = 'HANDS TOGETHER';

  if (document.activeElement !== el.goalBpmInput) {
    el.goalBpmInput.value = sum.goal;
  }
  el.resetGoalBtn.hidden = !store.state.isCustomGoal;

  const circ = 2 * Math.PI * 61; // 383.27
  const totalPct = Math.max(0, Math.min(100, sum.totalPct));
  el.mmCoreRingFill.style.strokeDashoffset = (circ * (1 - totalPct / 100)).toFixed(2);
  el.mmCorePct.textContent = `${Math.round(totalPct)}%`;

  const exCount = piece.singleExcerpts.length;
  document.getElementById('sub-single-both').textContent = `${exCount} Excerpts · Grand Staff`;
  document.getElementById('sub-single-rh').textContent = `${exCount} Excerpts · Treble`;
  document.getElementById('sub-single-lh').textContent = `${exCount} Excerpts · Bass`;
  document.getElementById('sub-combined-both').textContent = `${piece.combinedExcerpts.length} Combined Pairs · Transitions`;

  const singleMap = [
    { key: 'both', stat: sum.both },
    { key: 'rh',   stat: sum.rh },
    { key: 'lh',   stat: sum.lh },
  ];
  for (const { key, stat } of singleMap) {
    document.getElementById(`pct-single-${key}`).textContent = `${Math.round(stat.pct)}%`;
    document.getElementById(`bar-single-${key}`).style.width = `${stat.pct.toFixed(1)}%`;
    document.getElementById(`meta-single-${key}`).textContent = `${stat.practiced} / ${piece.totalMeasures} measures · avg ${stat.avgBpm} BPM`;
  }

  document.getElementById('pct-combined-both').textContent = `${Math.round(sum.fluidity.pct)}%`;
  document.getElementById('bar-combined-both').style.width = `${sum.fluidity.pct.toFixed(1)}%`;
  document.getElementById('meta-combined-both').textContent = `${sum.fluidity.practiced} / ${sum.fluidity.total} fluidity links`;
}

function drawMindMapLines() {
  if (ui.view !== 'mindmap') return;
  const stageRect = el.mindmapStage.getBoundingClientRect();
  const coreRect = el.mmCoreNode.getBoundingClientRect();
  if (stageRect.width < 100 || coreRect.width < 20) return;

  const cy = coreRect.top + coreRect.height / 2 - stageRect.top;

  el.mindmapSvg.setAttribute('viewBox', `0 0 ${stageRect.width} ${stageRect.height}`);
  el.mindmapSvg.innerHTML = '';

  const nodes = el.mindmapStage.querySelectorAll('.mm-node');
  nodes.forEach((node, idx) => {
    const r = node.getBoundingClientRect();
    const isLeft = r.left + r.width / 2 < coreRect.left + coreRect.width / 2;
    const x1 = isLeft ? coreRect.left - stageRect.left + 8 : coreRect.right - stageRect.left - 8;
    const y1 = cy;
    const x2 = isLeft ? r.right - stageRect.left : r.left - stageRect.left;
    const y2 = r.top + r.height / 2 - stageRect.top;
    const midX = (x1 + x2) / 2;
    const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

    const basePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    basePath.setAttribute('d', d);
    basePath.setAttribute('class', 'mm-curve');
    basePath.dataset.targetId = node.id;
    el.mindmapSvg.appendChild(basePath);

    const flowPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    flowPath.setAttribute('d', d);
    flowPath.setAttribute('class', 'mm-curve-flow');
    flowPath.style.animationDelay = `${idx * 0.65}s`;
    flowPath.dataset.targetId = node.id;
    el.mindmapSvg.appendChild(flowPath);
  });
}

// --- VIEW 3: CALM CHAPTER-BASED SELECTOR ---
function getItemBpm(item) {
  return ui.scopeMode === 'combined'
    ? store.getFluidityBpm(item.id, ui.handMode)
    : store.getExcerptMinBpm(item, ui.handMode);
}

function renderSelector() {
  const piece = getPiece();
  const goal = store.getGoalBpm();
  const handName = handDisplayName(ui.handMode);
  const scopeLabel = ui.scopeMode === 'combined' ? 'Fluidity Links' : piece.excerptUnitLabel;
  el.selectorTitle.textContent = `${piece.shortLabel} · ${handName} · ${scopeLabel}`;
  el.jumpMeasureInput.max = piece.totalMeasures;

  const sum = store.getSummary();
  const modePct = ui.scopeMode === 'combined' ? sum.fluidity.pct : sum[ui.handMode].pct;
  el.selectorModePct.textContent = `${Math.round(modePct)}%`;
  el.sortWeakestBtn.classList.toggle('active', ui.sortWeakest);

  const list = getActiveList();
  const itemsWithBpm = list.map((item) => ({ item, bpm: getItemBpm(item) }));

  // Pick "Up Next" recommendation: first item below goal (or lowest BPM in Focus Weakest mode)
  let upNext = itemsWithBpm.find((x) => x.bpm < goal) || itemsWithBpm[0];
  if (ui.sortWeakest) {
    upNext = [...itemsWithBpm].sort((a, b) => a.bpm - b.bpm || a.item.index - b.item.index)[0];
  }

  el.upnextKicker.textContent = ui.sortWeakest ? 'WEAKEST SPOT' : 'UP NEXT';
  el.upnextTitle.textContent = formatMeasureRange(upNext.item.start, upNext.item.end);
  el.upnextLabel.textContent = upNext.item.label;
  el.upnextMeta.textContent = upNext.bpm > 0
    ? `Current: ${upNext.bpm} BPM (${Math.round((upNext.bpm / goal) * 100)}%) · Target ♩ = ${goal} BPM`
    : `Not practiced yet · Target ♩ = ${goal} BPM`;
  el.upnextBtn.onclick = () => {
    ui.exIdx = upNext.item.index;
    navigateTo('practice');
  };

  el.chapterList.innerHTML = '';

  // Helper to build a compact tile button
  const makeTile = ({ item, bpm }) => {
    const pct = Math.min(100, Math.round((bpm / goal) * 100));
    const tile = document.createElement('button');
    tile.className = `ex-tile${bpm >= goal ? ' at-goal' : ''}`;
    tile.title = `${formatMeasureRange(item.start, item.end)} — ${item.label}`;
    tile.innerHTML = `
      <div class="ex-tile-top">
        <span class="ex-tile-num">${formatMeasureRange(item.start, item.end)}</span>
        <span class="ex-tile-bpm ${bpm >= goal ? 'at-goal' : bpm > 0 ? 'has-bpm' : ''}">${bpm > 0 ? bpm : '—'}</span>
      </div>
      <div class="ex-tile-bar">
        <div class="ex-tile-fill ${bpm >= goal ? 'at-goal' : ''}" style="width:${pct}%"></div>
      </div>
    `;
    tile.addEventListener('click', () => {
      ui.exIdx = item.index;
      navigateTo('practice');
    });
    return tile;
  };

  if (ui.sortWeakest) {
    // Calm focused view: show only the 12 lowest-tempo excerpts needing attention
    const weakest = [...itemsWithBpm]
      .sort((a, b) => a.bpm - b.bpm || a.item.index - b.item.index)
      .slice(0, 14);
    const card = document.createElement('div');
    card.className = 'chapter-card open';
    card.innerHTML = `
      <div class="chapter-head" style="cursor:default">
        <div class="chapter-info">
          <span class="chapter-name">Priority Focus · Slowest Excerpts</span>
          <span class="chapter-range">Showing top ${weakest.length} needing work</span>
        </div>
      </div>
      <div class="chapter-body">
        <div class="chapter-body-inner">
          <div class="tile-grid"></div>
        </div>
      </div>
    `;
    const grid = card.querySelector('.tile-grid');
    weakest.forEach((entry) => grid.appendChild(makeTile(entry)));
    el.chapterList.appendChild(card);
    return;
  }

  // Group into musical chapters (only 1 chapter open at a time, smooth CSS height transition)
  const defaultChapter = ui.openChapter || upNext.item.section.split(' → ')[0];

  for (const sec of piece.sections) {
    const secItems = itemsWithBpm.filter(({ item }) => item.section.split(' → ')[0] === sec.value);
    if (secItems.length === 0) continue;

    const secPct = (secItems.reduce((acc, x) => acc + Math.min(1, x.bpm / goal), 0) / secItems.length) * 100;
    const isOpen = defaultChapter === sec.value;

    const card = document.createElement('div');
    card.className = `chapter-card${isOpen ? ' open' : ''}`;
    card.dataset.section = sec.value;
    const descTxt = sec.label.includes('—') ? sec.label.split('—')[1].trim() : sec.label;

    card.innerHTML = `
      <button class="chapter-head" type="button" aria-expanded="${isOpen}">
        <div class="chapter-info">
          <span class="chapter-name">${sec.value}</span>
          <span class="chapter-range">${descTxt} · ${secItems.length} ${secItems.length === 1 ? 'excerpt' : 'excerpts'}</span>
        </div>
        <div class="chapter-right">
          <div class="chapter-bar-wrap">
            <div class="chapter-bar-fill ${secPct >= 99.5 ? 'at-goal' : ''}" style="width:${secPct.toFixed(1)}%"></div>
          </div>
          <span class="chapter-pct">${Math.round(secPct)}%</span>
          <span class="chapter-chevron">▾</span>
        </div>
      </button>
      <div class="chapter-body">
        <div class="chapter-body-inner">
          <div class="tile-grid"></div>
        </div>
      </div>
    `;

    const grid = card.querySelector('.tile-grid');
    secItems.forEach((entry) => grid.appendChild(makeTile(entry)));

    card.querySelector('.chapter-head').addEventListener('click', () => {
      const willOpen = !card.classList.contains('open');
      el.chapterList.querySelectorAll('.chapter-card.open').forEach((other) => {
        if (other !== card) {
          other.classList.remove('open');
          other.querySelector('.chapter-head')?.setAttribute('aria-expanded', 'false');
        }
      });
      card.classList.toggle('open', willOpen);
      card.querySelector('.chapter-head')?.setAttribute('aria-expanded', String(willOpen));
      ui.openChapter = willOpen ? sec.value : '__none__';
    });

    el.chapterList.appendChild(card);
  }
}

// --- VIEW 4: ZEN PRACTICE FOCUS ---
function renderPracticeMeta() {
  const piece = getPiece();
  const list = getActiveList();
  const item = getActiveItem();
  const goal = store.getGoalBpm();
  const handName = handDisplayName(ui.handMode);
  const rangeLabel = formatMeasureRange(item.start, item.end);

  el.prevBtn.disabled = ui.exIdx <= 0;
  el.nextBtn.disabled = ui.exIdx >= list.length - 1;

  el.activeExcerptTitle.textContent = rangeLabel;
  el.activeModeChip.textContent = ui.scopeMode === 'combined' ? `${handName} · Fluidity` : handName;

  if (ui.scopeMode === 'combined') {
    el.activeSeamChip.hidden = false;
    el.activeSeamChip.textContent = `Seam m.${item.seamAfter} → m.${item.seamBefore}`;
    el.activeExcerptSubtitle.textContent = `${piece.shortLabel} · Combined Consecutive Excerpts · ${ui.exIdx + 1} / ${piece.combinedExcerpts.length}`;
  } else {
    el.activeSeamChip.hidden = true;
    el.activeExcerptSubtitle.textContent = `${piece.shortLabel} · ${item.label} · ${ui.exIdx + 1} / ${piece.singleExcerpts.length}`;
  }

  // Single sleek tempo pill for the entire excerpt
  el.measureCards.innerHTML = '';

  const curBpm = ui.scopeMode === 'combined'
    ? store.getFluidityBpm(item.id, ui.handMode)
    : store.getExcerptMinBpm(item, ui.handMode);
  const curPct = curBpm ? Math.round((curBpm / goal) * 100) : 0;

  const pill = document.createElement('div');
  pill.className = `m-pill${ui.scopeMode === 'combined' ? ' seam-pill' : ''}${curBpm >= goal ? ' at-goal' : ''}`;

  pill.innerHTML = `
    <span class="m-pill-name">Best</span>
    <input type="number" class="m-pill-input" min="0" max="260" placeholder="—" value="${curBpm || ''}" aria-label="${rangeLabel} BPM" />
    <span class="m-pill-unit">BPM</span>
    ${curBpm ? `<span class="m-pill-pct">${curPct}%</span>` : ''}
  `;

  const inp = pill.querySelector('input');
  inp.addEventListener('change', () => {
    if (ui.scopeMode === 'combined') {
      store.recordFluidityBpm(item, ui.handMode, inp.value);
      showToast(`Saved Fluidity ${rangeLabel} (${handName}): ${inp.value || 0} BPM`);
    } else {
      store.recordExcerptBpm(item, ui.handMode, inp.value);
      showToast(`Saved ${rangeLabel} (${handName}): ${inp.value || 0} BPM`);
    }
  });
  el.measureCards.appendChild(pill);

  updateMetronomeLabels();
}

// --- Metronome UI ---
function setMetronomeBpm(bpm) {
  metronome.setBpm(bpm);
  el.metroBpmInput.value = metronome.bpm;
  el.metroSlider.value = Math.max(36, Math.min(210, metronome.bpm));
  store.state.lastMetronomeBpm = metronome.bpm;
  updateMetronomeLabels();
}

function updateMetronomeLabels() {
  const goal = store.getGoalBpm();
  const pct = Math.round((metronome.bpm / goal) * 100);
  el.metroPctLabel.textContent = `${pct}%`;
  el.logBtnBpm.textContent = metronome.bpm;
}

function logCurrentMetronome({ bumpAfter = false } = {}) {
  const item = getActiveItem();
  const bpm = metronome.bpm;
  const handName = handDisplayName(ui.handMode);
  const rangeLabel = formatMeasureRange(item.start, item.end);

  if (ui.scopeMode === 'combined') {
    store.recordFluidityBpm(item, ui.handMode, bpm);
    showToast(`Logged Fluidity ${rangeLabel} (${handName}) · ${bpm} BPM`);
  } else {
    store.recordExcerptBpm(item, ui.handMode, bpm);
    showToast(`Logged ${rangeLabel} (${handName}) · ${bpm} BPM`);
  }
  if (bumpAfter) {
    setMetronomeBpm(bpm + 4);
  }
}

// --- Bind Events ---
function bindEvents() {
  // Home <-> Practice Map navigation
  el.navStudioBtn.addEventListener('click', () => navigateTo('mindmap'));
  el.homeTopEnterBtn.addEventListener('click', () => navigateTo('mindmap'));
  el.homeEnterBtn.addEventListener('click', () => navigateTo('mindmap'));

  document.querySelectorAll('[data-open-piece]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectPiece(btn.dataset.openPiece);
      navigateTo('mindmap');
    });
  });

  // Piece switcher on Practice Map
  el.pieceSwitcher.addEventListener('click', (e) => {
    const btn = e.target.closest('.piece-pill');
    if (!btn) return;
    selectPiece(btn.dataset.piece);
  });

  // Practice Map back & node clicks
  el.mindmapBackBtn.addEventListener('click', () => navigateTo('home'));

  const mmLayout = el.mindmapStage.querySelector('.mindmap-layout');
  document.querySelectorAll('.mm-node').forEach((node) => {
    node.addEventListener('mouseenter', () => {
      if (mmLayout) mmLayout.classList.add('has-hover');
      el.mindmapSvg.querySelectorAll(`[data-target-id="${node.id}"]`).forEach((c) => c.classList.add('lit'));
    });
    node.addEventListener('mouseleave', () => {
      if (mmLayout) mmLayout.classList.remove('has-hover');
      el.mindmapSvg.querySelectorAll(`[data-target-id="${node.id}"]`).forEach((c) => c.classList.remove('lit'));
    });
    node.addEventListener('click', () => {
      ui.scopeMode = node.dataset.scope;
      ui.handMode = node.dataset.hand;
      ui.exIdx = 0;
      ui.openChapter = null;
      navigateTo('selector');
    });
  });

  // Selector navigation & jump-to-measure
  el.selectorBackBtn.addEventListener('click', () => navigateTo('mindmap'));
  el.jumpMeasureInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const m = parseInt(el.jumpMeasureInput.value, 10);
    const piece = getPiece();
    if (!m || m < 1 || m > piece.totalMeasures) {
      showToast(`Enter a measure between 1 and ${piece.totalMeasures}`);
      return;
    }
    const list = getActiveList();
    const idx = list.findIndex((it) => m >= it.start && m <= it.end);
    if (idx >= 0) {
      ui.exIdx = idx;
      el.jumpMeasureInput.value = '';
      navigateTo('practice');
    }
  });
  el.sortWeakestBtn.addEventListener('click', () => {
    ui.sortWeakest = !ui.sortWeakest;
    renderSelector();
  });

  // Practice navigation
  el.practiceBackBtn.addEventListener('click', () => navigateTo('selector'));
  el.practiceMindmapBtn.addEventListener('click', () => navigateTo('mindmap'));

  el.prevBtn.addEventListener('click', () => {
    if (ui.exIdx > 0) {
      ui.exIdx--;
      renderPracticeMeta();
      renderScore();
    }
  });

  el.nextBtn.addEventListener('click', () => {
    if (ui.exIdx < getActiveList().length - 1) {
      ui.exIdx++;
      renderPracticeMeta();
      renderScore();
    }
  });

  // Goal Tempo
  el.goalBpmInput.addEventListener('change', () => {
    store.setGoalBpm(el.goalBpmInput.value);
    showToast(`Target tempo set to ♩ = ${store.getGoalBpm()} BPM`);
  });

  el.resetGoalBtn.addEventListener('click', () => {
    store.resetGoalToScore();
    showToast(`Target tempo reset to ${getPiece().scoreTempo} BPM`);
  });

  // Metronome
  el.metroPlayBtn.addEventListener('click', () => metronome.toggle());
  el.metroSlider.addEventListener('input', (e) => setMetronomeBpm(Number(e.target.value)));
  el.metroBpmInput.addEventListener('change', (e) => setMetronomeBpm(Number(e.target.value)));

  document.querySelectorAll('.nudge-btn').forEach((btn) => {
    btn.addEventListener('click', () => setMetronomeBpm(metronome.bpm + Number(btn.dataset.delta)));
  });

  document.querySelectorAll('.pct-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      setMetronomeBpm(Math.round(store.getGoalBpm() * Number(btn.dataset.pct)));
    });
  });

  el.subdivPills.addEventListener('click', (e) => {
    const pill = e.target.closest('.sub-pill');
    if (!pill) return;
    metronome.setSubdivision(Number(pill.dataset.sub));
    el.subdivPills.querySelectorAll('.sub-pill').forEach((p) => p.classList.toggle('active', p === pill));
  });

  el.logTempoBtn.addEventListener('click', () => logCurrentMetronome({ bumpAfter: false }));
  el.bumpLogBtn.addEventListener('click', () => logCurrentMetronome({ bumpAfter: true }));

  // Reset
  el.resetBtn.addEventListener('click', () => {
    const piece = getPiece();
    if (confirm(`Reset all practice progress for ${piece.shortLabel}?`)) {
      store.resetAll();
      showToast(`${piece.shortLabel} progress reset`);
    }
  });

  // Cloud Sync UI
  const updateCloudPill = (status, errMsg = '') => {
    el.cloudDot.className = `cloud-dot ${status}`;
    if (status === 'synced') el.cloudStatusText.textContent = 'Cloud Synced';
    else if (status === 'syncing') el.cloudStatusText.textContent = 'Syncing…';
    else if (status === 'error') el.cloudStatusText.textContent = 'Sync Error';
    else if (status === 'idle') el.cloudStatusText.textContent = 'Cloud Ready';
    else el.cloudStatusText.textContent = 'Cloud Sync';
    if (errMsg) el.cloudSyncBtn.title = `Sync error: ${errMsg}`;
  };

  store.cloud.onStatusChange(updateCloudPill);
  updateCloudPill(store.cloud.status);

  el.cloudSyncBtn.addEventListener('click', () => {
    el.cloudUrlInput.value = store.cloud.config.supabaseUrl || '';
    el.cloudKeyInput.value = store.cloud.config.supabaseKey || '';
    el.cloudSyncKeyInput.value = store.cloud.config.syncKey || '';
    el.cloudDisconnectBtn.hidden = !store.cloud.isConfigured();
    el.cloudModalStatus.textContent = '';
    el.cloudModalStatus.className = 'modal-status';
    el.cloudModal.hidden = false;
  });

  el.cloudModalClose.addEventListener('click', () => { el.cloudModal.hidden = true; });
  el.cloudModal.addEventListener('click', (e) => {
    if (e.target === el.cloudModal) el.cloudModal.hidden = true;
  });

  el.cloudConnectBtn.addEventListener('click', async () => {
    const supabaseUrl = el.cloudUrlInput.value.trim();
    const supabaseKey = el.cloudKeyInput.value.trim();
    const syncKey = el.cloudSyncKeyInput.value.trim();
    if (!supabaseUrl || !supabaseKey || !syncKey) {
      el.cloudModalStatus.textContent = 'Please fill in all three fields.';
      el.cloudModalStatus.className = 'modal-status error';
      return;
    }
    store.cloud.setConfig({ supabaseUrl, supabaseKey, syncKey });
    el.cloudModalStatus.textContent = 'Connecting to Supabase…';
    el.cloudModalStatus.className = 'modal-status';
    try {
      await store.syncFromCloud();
      el.cloudModalStatus.textContent = 'Connected & synced!';
      el.cloudModalStatus.className = 'modal-status ok';
      showToast('Cloud Sync connected!');
      setTimeout(() => { el.cloudModal.hidden = true; }, 650);
    } catch (err) {
      el.cloudModalStatus.textContent = `Connection failed: ${err.message}`;
      el.cloudModalStatus.className = 'modal-status error';
    }
  });

  el.cloudDisconnectBtn.addEventListener('click', () => {
    store.cloud.disconnect();
    el.cloudModal.hidden = true;
    showToast('Disconnected from Cloud Sync');
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

    if (e.key === 'Escape') {
      if (ui.view === 'practice') navigateTo('selector');
      else if (ui.view === 'selector') navigateTo('mindmap');
      else if (ui.view === 'mindmap') navigateTo('home');
      return;
    }

    if (ui.view === 'practice') {
      if (e.code === 'Space') {
        e.preventDefault();
        metronome.toggle();
      } else if (e.key === 'ArrowLeft') {
        el.prevBtn.click();
      } else if (e.key === 'ArrowRight') {
        el.nextBtn.click();
      } else if (e.key.toLowerCase() === 'l') {
        logCurrentMetronome({ bumpAfter: false });
      }
    }
  });

  // Resize handler
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (ui.view === 'mindmap') drawMindMapLines();
      if (ui.view === 'practice') renderScore();
    }, 150);
  });

  // Re-render active view when progress changes
  store.subscribe(() => {
    renderHomeStats();
    if (ui.view === 'mindmap') renderMindMap();
    else if (ui.view === 'selector') renderSelector();
    else if (ui.view === 'practice') renderPracticeMeta();
  });
}

// --- Bootstrap ---
async function boot() {
  bindEvents();
  const piece = getPiece();
  setMetronomeBpm(store.state.lastMetronomeBpm || Math.round(piece.scoreTempo * 0.5));
  renderHomeStats();
  initHomeAnimations();
  renderMindMap();

  if (store.cloud.isConfigured()) {
    store.syncFromCloud().catch((err) => console.warn('Initial cloud sync failed:', err));
  }

  try {
    const [, tk] = await Promise.all([
      ensureKernLoaded(piece.id),
      initVerovio(),
    ]);
    ui.vrvToolkit = tk;
    if (ui.view === 'practice') {
      renderScore();
    }
  } catch (err) {
    console.error('Notation engine init error:', err);
    el.scoreLoading.innerHTML = `<span style="color:#991b1b;">Error loading notation engine: ${err.message}</span>`;
  }
}

boot();

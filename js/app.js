// Chopin Études — Futuristic Minimalist 4-View Practice Studio
// Supports Op. 25, No. 11 ("Winter Wind") and Op. 10, No. 1 (C Major)

import {
  PIECES,
  DEFAULT_PIECE_ID,
  formatMeasureRange,
  findExcerptIndexForMeasure,
} from './pieces.js?v=34';
import { KernScore } from './kernSlicer.js?v=2';
import { MeiScore } from './meiSlicer.js?v=1';
import { MetronomeEngine } from './metronome.js?v=2';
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
  meiCache: new Map(),  // pieceId -> MeiScore
  manifestCache: new Map(), // pieceId -> Map(measureNum -> {file, width, height, splitY})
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
  mmCoreKicker: document.getElementById('mmCoreKicker'),
  mmCoreTitle: document.getElementById('mmCoreTitle'),
  mmCoreSub: document.getElementById('mmCoreSub'),
  mindmapStage: document.getElementById('mindmapStage'),
  orreryStage: document.getElementById('orreryStage'),
  orreryTicks: document.getElementById('orreryTicks'),
  orreryTelemetry: document.getElementById('orreryTelemetry'),
  orrProgBoth: document.getElementById('orrProgBoth'),
  orrProgFl: document.getElementById('orrProgFl'),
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
  if (piece.renderMode !== 'kern') return null;
  const resp = await fetch(piece.kernPath);
  if (!resp.ok) throw new Error(`Failed to load ${piece.kernPath} (${resp.status})`);
  const score = new KernScore(await resp.text());
  ui.kernCache.set(pieceId, score);
  return score;
}

async function ensureMeiLoaded(pieceId) {
  if (ui.meiCache.has(pieceId)) return ui.meiCache.get(pieceId);
  const piece = PIECES[pieceId];
  if (piece.renderMode !== 'mei') return null;
  const resp = await fetch(piece.meiPath);
  if (!resp.ok) throw new Error(`Failed to load ${piece.meiPath} (${resp.status})`);
  const score = new MeiScore(await resp.text());
  ui.meiCache.set(pieceId, score);
  return score;
}

async function ensureManifestLoaded(pieceId) {
  if (ui.manifestCache.has(pieceId)) return ui.manifestCache.get(pieceId);
  const piece = PIECES[pieceId];
  const resp = await fetch(`${piece.imageBasePath}/manifest.json`);
  if (!resp.ok) throw new Error(`Failed to load ${piece.imageBasePath}/manifest.json (${resp.status})`);
  const json = await resp.json();
  const map = new Map();
  for (const m of json.measures || []) {
    map.set(m.measure, m);
  }
  ui.manifestCache.set(pieceId, map);
  return map;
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
  // Preload score asset in background
  if (piece.renderMode === 'image') {
    ensureManifestLoaded(pieceId).catch((err) => console.error(err));
  } else if (piece.renderMode === 'mei') {
    ensureMeiLoaded(pieceId).catch((err) => console.error(err));
  } else {
    ensureKernLoaded(pieceId).catch((err) => console.error(err));
  }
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
  const piece = getPiece();
  const item = getActiveItem();

  // Image-backed engraved PDF excerpts (e.g., Tchaikovsky Pas de Deux)
  if (piece.renderMode === 'image') {
    el.scoreLoading.classList.remove('hidden');
    el.scoreLoading.innerHTML = '<div class="spinner"></div><span>Loading engraved excerpt…</span>';
    try {
      const manifest = await ensureManifestLoaded(piece.id);
      const wrap = document.createElement('div');
      wrap.className = item.end > item.start ? 'pdf-excerpt-pair' : 'pdf-excerpt-single';

      const loadPromises = [];
      for (let m = item.start; m <= item.end; m++) {
        const meta = manifest.get(m);
        if (!meta) continue;
        const frame = document.createElement('div');
        frame.className = 'pdf-excerpt-frame';

        const img = document.createElement('img');
        img.className = 'pdf-excerpt-img';
        img.alt = `${piece.shortLabel} m. ${m}`;
        img.src = `${piece.imageBasePath}/${meta.file}`;
        loadPromises.push(new Promise((res) => { img.onload = res; img.onerror = res; }));
        frame.appendChild(img);

        // Clean frosted hand-isolation mask for Right Hand Only / Left Hand Only
        if (ui.handMode === 'rh') {
          const veil = document.createElement('div');
          veil.className = 'hand-veil veil-lh';
          veil.style.top = `${((meta.splitY || 0.52) * 100).toFixed(1)}%`;
          frame.appendChild(veil);
        } else if (ui.handMode === 'lh') {
          const veil = document.createElement('div');
          veil.className = 'hand-veil veil-rh';
          veil.style.height = `${((meta.splitY || 0.52) * 100).toFixed(1)}%`;
          frame.appendChild(veil);
        }

        wrap.appendChild(frame);
      }

      el.scoreSvgHost.innerHTML = '';
      el.scoreSvgHost.appendChild(wrap);
      await Promise.all(loadPromises);
      el.scoreLoading.classList.add('hidden');
    } catch (err) {
      console.error('Image score render error:', err);
      el.scoreLoading.classList.remove('hidden');
      el.scoreLoading.innerHTML = `<span style="color:#991b1b;">Unable to load ${formatMeasureRange(item.start, item.end)}: ${err.message}</span>`;
    }
    return;
  }

  if (!ui.vrvToolkit) return;

  el.scoreLoading.classList.remove('hidden');
  el.scoreLoading.innerHTML = '<div class="spinner"></div><span>Engraving sheet music…</span>';

  try {
    let scoreData = '';
    if (piece.renderMode === 'mei') {
      const meiScore = await ensureMeiLoaded(piece.id);
      scoreData = meiScore.slice(item.start, item.end, ui.handMode);
    } else {
      const kernScore = await ensureKernLoaded(piece.id);
      scoreData = kernScore.slice(item.start, item.end, ui.handMode);
    }

    const stageW = Math.max(720, (el.scoreStage.clientWidth || 1200) - 48);
    const measureCount = item.end - item.start + 1;
    const scale = measureCount === 1 ? 74 : measureCount === 2 ? 64 : measureCount <= 4 ? 50 : 42;
    const pageWidth = Math.round((stageW * 100) / scale);

    ui.vrvToolkit.setOptions({
      inputFrom: piece.renderMode === 'mei' ? 'mei' : 'auto',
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

    const loaded = ui.vrvToolkit.loadData(scoreData);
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

// --- VIEW 0: HOME PIECE LIVE PROGRESS + 3D TILT ---
function renderHomeStats() {
  const s25 = new PracticeStore(PIECES['chopin-op25-no11']).getSummary();
  const s10 = new PracticeStore(PIECES['chopin-op10-no1']).getSummary();
  const sPas = new PracticeStore(PIECES['tchaikovsky-pas-de-deux']).getSummary();
  const sElise = new PracticeStore(PIECES['beethoven-fur-elise']).getSummary();
  const p25 = `${Math.round(s25.totalPct)}%`;
  const p10 = `${Math.round(s10.totalPct)}%`;
  const pPas = `${Math.round(sPas.totalPct)}%`;
  const pElise = `${Math.round(sElise.totalPct)}%`;
  ['homePctOp25', 'swissPctOp25'].forEach((id) => {
    const node = document.getElementById(id);
    if (node) node.textContent = p25;
  });
  ['homePctOp10', 'swissPctOp10'].forEach((id) => {
    const node = document.getElementById(id);
    if (node) node.textContent = p10;
  });
  ['homePctPas', 'swissPctPas'].forEach((id) => {
    const node = document.getElementById(id);
    if (node) node.textContent = pPas;
  });
  ['homePctElise', 'swissPctElise'].forEach((id) => {
    const node = document.getElementById(id);
    if (node) node.textContent = pElise;
  });
}

function initHomeAnimations() {
  const staffCard = document.getElementById('visualStaffCard');
  const spotlight = document.getElementById('cardSpotlight');
  const splitStage = document.getElementById('splitBarsStage');
  const ph1 = document.getElementById('demoPlayhead1');
  const ph2 = document.getElementById('demoPlayhead2');
  const phaseLabel = document.getElementById('demoPhaseLabel');
  const bpmLabel = document.getElementById('demoBpmLabel');
  const progFill = document.getElementById('demoProgFill');
  const progTxt = document.getElementById('demoProgTxt');
  const beats = document.querySelectorAll('#demoBeats .demo-beat');
  const segBtns = document.querySelectorAll('#theaterSeg .t-seg-btn');

  // 1. Subtle 3D perspective tilt + cursor spotlight on floating showcase card
  if (staffCard) {
    staffCard.addEventListener('mousemove', (e) => {
      const r = staffCard.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const rotY = (x - 0.5) * 7;
      const rotX = (0.5 - y) * 5;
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

  // 2. Interactive Split-Bar Showcase Loop (User-clickable + Auto-cycling)
  if (!splitStage || !ph1 || !ph2) return;
  const localXs = [34, 64, 94, 124, 154];
  const phases = [
    {
      caption: 'Isolate one bar until it sits cleanly under the fingers.',
      bpm: 88,
      pct: 64,
      notes: [0, 1, 2, 3, 4],
    },
    {
      caption: 'Drill the next bar on its own so weak spots have nowhere to hide.',
      bpm: 112,
      pct: 81,
      notes: [5, 6, 7, 8, 9],
    },
    {
      caption: 'Snap consecutive excerpts together to master the seam at full speed.',
      bpm: 138,
      pct: 100,
      notes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    },
  ];

  let phaseIdx = 0;
  let stepInPhase = 0;

  const applyPhaseVisuals = (idx) => {
    const p = phases[idx];
    splitStage.dataset.phase = String(idx);
    segBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.phase) === idx));
    phaseLabel.textContent = p.caption;
    bpmLabel.textContent = `♩ = ${p.bpm}`;
    progFill.style.width = `${p.pct}%`;
    progTxt.textContent = `${p.pct}%`;
  };

  segBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      phaseIdx = Number(btn.dataset.phase);
      stepInPhase = 0;
      applyPhaseVisuals(phaseIdx);
    });
  });

  applyPhaseVisuals(0);

  setInterval(() => {
    if (ui.view !== 'home') return;
    const p = phases[phaseIdx];
    if (stepInPhase === 0) applyPhaseVisuals(phaseIdx);

    const noteIdx = p.notes[stepInPhase];
    const isBar1 = noteIdx < 5;
    const x = localXs[noteIdx % 5];

    if (isBar1) {
      ph1.setAttribute('x1', x);
      ph1.setAttribute('x2', x);
      ph1.style.opacity = '1';
      ph2.style.opacity = '0';
    } else {
      ph2.setAttribute('x1', x);
      ph2.setAttribute('x2', x);
      ph2.style.opacity = '1';
      ph1.style.opacity = '0';
    }

    document.querySelectorAll('.note-head, .note-halo').forEach((n) => {
      n.classList.toggle('lit', Number(n.dataset.note) === noteIdx);
    });

    const beatIdx = stepInPhase % 4;
    beats.forEach((b, i) => b.classList.toggle('active', i === beatIdx));

    stepInPhase++;
    if (stepInPhase >= p.notes.length) {
      stepInPhase = 0;
      phaseIdx = (phaseIdx + 1) % phases.length;
    }
  }, 360);
}

// --- VIEW 1: LIVING ORRERY PRACTICE MAP ---
let orreryMetaCache = {};

function initOrreryBezel() {
  if (!el.orreryTicks || el.orreryTicks.childElementCount > 0) return;
  for (let i = 0; i < 120; i++) {
    const a = (i * 3) * (Math.PI / 180);
    const major = i % 10 === 0;
    const r1 = major ? 243 : 248;
    const r2 = 254;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', (320 + r1 * Math.cos(a)).toFixed(1));
    line.setAttribute('y1', (270 + r1 * Math.sin(a)).toFixed(1));
    line.setAttribute('x2', (320 + r2 * Math.cos(a)).toFixed(1));
    line.setAttribute('y2', (270 + r2 * Math.sin(a)).toFixed(1));
    line.setAttribute('stroke', major ? 'rgba(14,16,21,0.22)' : 'rgba(14,16,21,0.09)');
    line.setAttribute('stroke-width', major ? '1.2' : '0.8');
    el.orreryTicks.appendChild(line);
  }
}

function setSvgRing(ringEl, radius, pct) {
  if (!ringEl) return;
  const c = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, pct));
  ringEl.style.strokeDasharray = c.toFixed(2);
  ringEl.style.strokeDashoffset = (c * (1 - clamped / 100)).toFixed(2);
}

function renderMindMap() {
  initOrreryBezel();
  const piece = getPiece();
  const sum = store.getSummary();
  const pieceSub = `${piece.subtitle.replace(/^in\s+/i, '')} · ${piece.tempoMarking}`;

  const composerKicker = (piece.composer || 'Frédéric Chopin').toUpperCase();
  if (el.mmCoreKicker) el.mmCoreKicker.textContent = composerKicker;
  el.mmCoreTitle.textContent = piece.shortLabel;
  el.mmCoreSub.textContent = pieceSub;

  if (document.activeElement !== el.goalBpmInput) {
    el.goalBpmInput.value = sum.goal;
  }
  el.resetGoalBtn.hidden = !store.state.isCustomGoal;

  const totalPct = Math.max(0, Math.min(100, sum.totalPct));
  setSvgRing(el.mmCoreRingFill, 71, totalPct);
  el.mmCorePct.textContent = `${Math.round(totalPct)}%`;

  // Live progress arcs directly along the concentric orbital tracks
  setSvgRing(el.orrProgBoth, 178, sum.both.pct);
  setSvgRing(el.orrProgFl, 236, sum.fluidity.pct);

  const exCount = piece.singleExcerpts.length;
  const flCount = piece.combinedExcerpts.length;

  document.getElementById('sub-single-both').textContent = `${exCount} excerpts`;
  document.getElementById('sub-single-rh').textContent = `${exCount} bars`;
  document.getElementById('sub-single-lh').textContent = `${exCount} bars`;
  document.getElementById('sub-combined-both').textContent = `${flCount} seams`;

  const modules = [
    { id: 'node-single-both', key: 'single-both', kicker: '40% WEIGHT', title: 'Both Hands', stat: sum.both, telemetry: `Both Hands · ${sum.both.practiced} / ${piece.totalMeasures} measures practiced · avg ${sum.both.avgBpm} BPM` },
    { id: 'node-single-rh',   key: 'single-rh',   kicker: '15% WEIGHT', title: 'Right Hand', stat: sum.rh,   telemetry: `Right Hand · ${sum.rh.practiced} / ${piece.totalMeasures} measures practiced · avg ${sum.rh.avgBpm} BPM` },
    { id: 'node-single-lh',   key: 'single-lh',   kicker: '15% WEIGHT', title: 'Left Hand',  stat: sum.lh,   telemetry: `Left Hand · ${sum.lh.practiced} / ${piece.totalMeasures} measures practiced · avg ${sum.lh.avgBpm} BPM` },
    { id: 'node-combined-both', key: 'combined-both', kicker: '30% WEIGHT', title: 'Fluidity', stat: sum.fluidity, telemetry: `Fluidity Links · ${sum.fluidity.practiced} / ${sum.fluidity.total} consecutive pairs practiced` },
  ];

  orreryMetaCache = {
    defaultKicker: composerKicker,
    defaultTitle: piece.shortLabel,
    defaultSub: pieceSub,
    defaultPct: `${Math.round(totalPct)}%`,
    defaultTelemetry: 'Hover to pause orbit · Select any module to practice',
    byId: {},
  };

  for (const m of modules) {
    const pctRounded = Math.round(m.stat.pct);
    document.getElementById(`pct-${m.key}`).textContent = `${pctRounded}%`;
    setSvgRing(document.getElementById(`ring-${m.key}`), 14, m.stat.pct);
    orreryMetaCache.byId[m.id] = {
      kicker: m.kicker,
      title: m.title,
      sub: m.id === 'node-combined-both' ? `${sum.fluidity.practiced} / ${sum.fluidity.total} seams` : `${m.stat.practiced} / ${piece.totalMeasures} bars · ${m.stat.avgBpm} BPM`,
      pct: `${pctRounded}%`,
      telemetry: m.telemetry,
    };
  }

  if (el.orreryTelemetry) {
    el.orreryTelemetry.textContent = orreryMetaCache.defaultTelemetry;
  }
}

function drawMindMapLines() {
  // Orbital geometry is self-contained inside #orrerySvg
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
  const handSwitch = document.getElementById('practiceHandSwitch');

  if (ui.scopeMode === 'combined') {
    if (handSwitch) handSwitch.hidden = true;
    el.activeModeChip.hidden = false;
    el.activeModeChip.textContent = `${handName} · Fluidity`;
    el.activeSeamChip.hidden = false;
    el.activeSeamChip.textContent = `Seam m.${item.seamAfter} → m.${item.seamBefore}`;
    el.activeExcerptSubtitle.textContent = `${piece.shortLabel} · Combined Consecutive Excerpts · ${ui.exIdx + 1} / ${piece.combinedExcerpts.length}`;
  } else {
    if (handSwitch) {
      handSwitch.hidden = false;
      handSwitch.querySelectorAll('.phs-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.hand === ui.handMode);
      });
    }
    el.activeModeChip.hidden = true;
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
  if (el.navStudioBtn) el.navStudioBtn.addEventListener('click', () => navigateTo('mindmap'));
  const studioOverviewBtn = document.getElementById('studioOverviewBtn');
  if (studioOverviewBtn) studioOverviewBtn.addEventListener('click', () => navigateTo('home'));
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
    const btn = e.target.closest('.piece-pill[data-piece]');
    if (!btn) return;
    selectPiece(btn.dataset.piece);
  });

  // Practice Map back & Living Orrery planet interactions
  el.mindmapBackBtn.addEventListener('click', () => navigateTo('home'));

  document.querySelectorAll('.mm-node').forEach((node) => {
    node.addEventListener('mouseenter', () => {
      el.orreryStage?.classList.add('has-hover');
      node.classList.add('is-hovered');
      const track = node.dataset.track ? document.getElementById(node.dataset.track) : null;
      if (track) track.classList.add('lit');
      const info = orreryMetaCache.byId?.[node.id];
      if (info) {
        if (el.mmCoreKicker) el.mmCoreKicker.textContent = info.kicker;
        el.mmCoreTitle.textContent = info.title;
        el.mmCoreSub.textContent = info.sub;
        el.mmCorePct.textContent = info.pct;
        if (el.orreryTelemetry) el.orreryTelemetry.textContent = info.telemetry;
      }
    });
    node.addEventListener('mouseleave', () => {
      el.orreryStage?.classList.remove('has-hover');
      node.classList.remove('is-hovered');
      const track = node.dataset.track ? document.getElementById(node.dataset.track) : null;
      if (track) track.classList.remove('lit');
      if (orreryMetaCache.defaultTitle) {
        if (el.mmCoreKicker) el.mmCoreKicker.textContent = orreryMetaCache.defaultKicker;
        el.mmCoreTitle.textContent = orreryMetaCache.defaultTitle;
        el.mmCoreSub.textContent = orreryMetaCache.defaultSub;
        el.mmCorePct.textContent = orreryMetaCache.defaultPct;
        if (el.orreryTelemetry) el.orreryTelemetry.textContent = orreryMetaCache.defaultTelemetry;
      }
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

  const handSwitch = document.getElementById('practiceHandSwitch');
  if (handSwitch) {
    handSwitch.addEventListener('click', (e) => {
      const btn = e.target.closest('.phs-btn');
      if (!btn || ui.scopeMode === 'combined') return;
      const nextHand = btn.dataset.hand;
      if (!nextHand || nextHand === ui.handMode) return;
      ui.handMode = nextHand;
      renderPracticeMeta();
      renderScore();
    });
  }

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
    if (!navigator.onLine) {
      el.cloudDot.className = 'cloud-dot idle';
      el.cloudStatusText.textContent = 'Offline · Saved Locally';
      el.cloudSyncBtn.title = 'Working offline. Your progress is saved locally and will sync when you reconnect.';
      return;
    }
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

  window.addEventListener('offline', () => {
    updateCloudPill(store.cloud.status);
    showToast('Offline mode · Progress saves locally');
  });

  window.addEventListener('online', () => {
    updateCloudPill(store.cloud.status);
    if (store.cloud.isConfigured()) {
      store.syncFromCloud()
        .then(() => showToast('Back online · Progress synced'))
        .catch(() => {});
    }
  });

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

  if (store.cloud.isConfigured() && navigator.onLine) {
    store.syncFromCloud().catch((err) => console.warn('Initial cloud sync failed:', err));
  }

  // Register offline Service Worker (PWA)
  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service worker registration failed:', err);
      });
    });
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

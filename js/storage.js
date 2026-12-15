// Multi-Piece Persistent Progress & Tempo Store
// Tracks per-excerpt BPM (stored across underlying measures) for Both Hands, RH, and LH,
// plus Both Hands Fluidity Link BPM for all combined consecutive excerpts.
// Total Mastery Weighting: Both Hands Excerpts 40% · Both Hands Fluidity 30% · RH 15% · LH 15%

import { getMeasuresInRange } from './pieces.js';
import { CloudSyncClient } from './cloudSync.js?v=4';

function createInitialState(piece) {
  return {
    goalBpm: piece.scoreTempo || 120,
    isCustomGoal: piece.scoreTempo === null,
    measures: {
      both: {},
      rh: {},
      lh: {},
    },
    fluidity: {
      both: {},
      rh: {},
      lh: {},
    },
    history: [],
    lastMetronomeBpm: Math.round((piece.scoreTempo || 120) * 0.5),
    updatedAt: 0,
  };
}

export class PracticeStore {
  constructor(piece) {
    this.piece = piece;
    this.listeners = new Set();
    this.cloud = new CloudSyncClient();
    this._pushTimer = null;
    this.state = this._load();
  }

  setPiece(piece) {
    this.piece = piece;
    this.state = this._load();
    this.listeners.forEach((fn) => fn(this.state));
    if (this.cloud.isConfigured()) {
      this.syncFromCloud().catch(() => {});
    }
  }

  _load() {
    try {
      const raw = localStorage.getItem(this.piece.storageKey);
      if (!raw) return createInitialState(this.piece);
      const parsed = JSON.parse(raw);
      const base = createInitialState(this.piece);
      return {
        ...base,
        ...parsed,
        measures: { ...base.measures, ...(parsed.measures || {}) },
        fluidity: { ...base.fluidity, ...(parsed.fluidity || {}) },
        history: Array.isArray(parsed.history) ? parsed.history : [],
      };
    } catch {
      return createInitialState(this.piece);
    }
  }

  _save({ skipCloud = false } = {}) {
    if (!skipCloud) {
      this.state.updatedAt = Date.now();
    }
    try {
      localStorage.setItem(this.piece.storageKey, JSON.stringify(this.state));
    } catch (err) {
      console.warn('Could not persist local cache:', err);
    }
    this.listeners.forEach((fn) => fn(this.state));

    if (!skipCloud && this.cloud.isConfigured()) {
      clearTimeout(this._pushTimer);
      const pieceId = this.piece.id;
      const snapshot = JSON.parse(JSON.stringify(this.state));
      this._pushTimer = setTimeout(() => {
        this.cloud.push(pieceId, snapshot).catch((err) => {
          console.warn('Cloud push failed:', err);
        });
      }, 350);
    }
  }

  async syncFromCloud() {
    if (!this.cloud.isConfigured()) return false;
    const remote = await this.cloud.pull(this.piece.id);
    if (remote && remote.data) {
      const remoteTs = remote.data.updatedAt || (remote.updatedAt ? Date.parse(remote.updatedAt) : 0);
      const localTs = this.state.updatedAt || 0;
      const hasLocalData =
        Object.keys(this.state.measures.both || {}).length > 0 ||
        Object.keys(this.state.measures.rh || {}).length > 0 ||
        Object.keys(this.state.measures.lh || {}).length > 0;

      if (remoteTs >= localTs || !hasLocalData) {
        const base = createInitialState(this.piece);
        this.state = {
          ...base,
          ...remote.data,
          measures: { ...base.measures, ...(remote.data.measures || {}) },
          fluidity: { ...base.fluidity, ...(remote.data.fluidity || {}) },
        };
        this._save({ skipCloud: true });
      } else {
        // Local is newer -> push local up to cloud
        await this.cloud.push(this.piece.id, this.state);
      }
      return true;
    } else {
      // Nothing in cloud yet -> seed cloud with current state
      await this.cloud.push(this.piece.id, this.state);
      return true;
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getGoalBpm() {
    return this.state.goalBpm;
  }

  setGoalBpm(bpm) {
    const val = Math.max(30, Math.min(260, Math.round(Number(bpm) || this.piece.scoreTempo || 120)));
    this.state.goalBpm = val;
    this.state.isCustomGoal = val !== this.piece.scoreTempo;
    this._save();
  }

  resetGoalToScore() {
    if (this.piece.scoreTempo) {
      this.state.goalBpm = this.piece.scoreTempo;
      this.state.isCustomGoal = false;
      this._save();
    }
  }

  getMeasureBpm(measureNum, handMode = 'both') {
    return this.state.measures[handMode]?.[String(measureNum)] || 0;
  }

  recordExcerptBpm(excerpt, handMode, bpm) {
    const val = Math.max(0, Math.min(260, Math.round(Number(bpm) || 0)));
    if (!this.state.measures[handMode]) this.state.measures[handMode] = {};
    for (let m = excerpt.start; m <= excerpt.end; m++) {
      if (val === 0) {
        delete this.state.measures[handMode][String(m)];
      } else {
        this.state.measures[handMode][String(m)] = val;
      }
    }
    this._save();
  }

  getFluidityBpm(linkId, handMode = 'both') {
    return this.state.fluidity[handMode]?.[linkId] || 0;
  }

  recordFluidityBpm(link, handMode, bpm) {
    const val = Math.max(0, Math.min(260, Math.round(Number(bpm) || 0)));
    if (!this.state.fluidity[handMode]) this.state.fluidity[handMode] = {};
    if (val === 0) {
      delete this.state.fluidity[handMode][link.id];
    } else {
      this.state.fluidity[handMode][link.id] = val;
      if (!this.state.measures[handMode]) this.state.measures[handMode] = {};
      for (let m = link.start; m <= link.end; m++) {
        const cur = this.state.measures[handMode][String(m)] || 0;
        if (val > cur) {
          this.state.measures[handMode][String(m)] = val;
        }
      }
    }
    this._save();
  }

  getExcerptMinBpm(excerpt, handMode = 'both') {
    const ms = getMeasuresInRange(excerpt.start, excerpt.end);
    return Math.min(...ms.map((m) => this.getMeasureBpm(m, handMode)));
  }

  getSummary() {
    const goal = this.state.goalBpm;
    const totalM = this.piece.totalMeasures;
    const combined = this.piece.combinedExcerpts;

    const handPct = (mode) => {
      let sum = 0;
      let practiced = 0;
      let atGoal = 0;
      for (let m = 1; m <= totalM; m++) {
        const bpm = this.getMeasureBpm(m, mode);
        if (bpm > 0) practiced++;
        if (bpm >= goal) atGoal++;
        sum += Math.min(1, bpm / goal);
      }
      return {
        pct: (sum / totalM) * 100,
        practiced,
        atGoal,
        avgBpm: Math.round((sum / totalM) * goal),
      };
    };

    const rh = handPct('rh');
    const lh = handPct('lh');
    const both = handPct('both');

    let flSum = 0;
    let flPracticed = 0;
    let flAtGoal = 0;
    for (const link of combined) {
      const bBoth = this.getFluidityBpm(link.id, 'both');
      if (bBoth > 0) flPracticed++;
      if (bBoth >= goal) flAtGoal++;
      flSum += Math.min(1, bBoth / goal);
    }
    const fluidity = {
      pct: (flSum / combined.length) * 100,
      practiced: flPracticed,
      atGoal: flAtGoal,
      total: combined.length,
    };

    // Exact weighting: Both Hands Excerpts 40% · Both Hands Fluidity 30% · RH 15% · LH 15%
    const totalPct =
      both.pct * 0.40 +
      fluidity.pct * 0.30 +
      rh.pct * 0.15 +
      lh.pct * 0.15;

    return { goal, totalPct, rh, lh, both, fluidity };
  }

  exportJson() {
    return JSON.stringify(this.state, null, 2);
  }

  importJson(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object' || !parsed.measures) {
      throw new Error('Invalid practice progress file');
    }
    this.state = { ...createInitialState(this.piece), ...parsed };
    this._save();
  }

  resetAll() {
    this.state = createInitialState(this.piece);
    this._save();
  }
}

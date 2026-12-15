// Precision Web Audio API Metronome Engine
// Uses a lookahead scheduler tied to AudioContext.currentTime for zero-drift timing.

export class MetronomeEngine {
  constructor({ onTick, onStateChange } = {}) {
    this.audioCtx = null;
    this.isPlaying = false;
    this.bpm = 88;
    this.beatsPerBar = 4;
    this.subdivision = 1; // 1 = quarter, 2 = eighth, 4 = sixteenth
    this.volume = 0.75;

    this.currentSubBeat = 0;
    this.nextNoteTime = 0;
    this.timerId = null;
    this.lookaheadMs = 25;
    this.scheduleAheadSec = 0.1;

    this.onTick = onTick || (() => {});
    this.onStateChange = onStateChange || (() => {});
    this.tapTimes = [];
  }

  _ensureAudio() {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  setBpm(bpm) {
    this.bpm = Math.max(30, Math.min(240, Math.round(bpm)));
  }

  setSubdivision(sub) {
    this.subdivision = [1, 2, 4].includes(sub) ? sub : 1;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
  }

  start() {
    if (this.isPlaying) return;
    this._ensureAudio();
    this.isPlaying = true;
    this.currentSubBeat = 0;
    this.nextNoteTime = this.audioCtx.currentTime + 0.05;
    this.timerId = setInterval(() => this._scheduler(), this.lookaheadMs);
    this.onStateChange(true);
  }

  stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.onStateChange(false);
  }

  toggle() {
    if (this.isPlaying) this.stop();
    else this.start();
  }

  tap() {
    const now = performance.now();
    // Reset if gap > 2.2s
    if (this.tapTimes.length > 0 && now - this.tapTimes[this.tapTimes.length - 1] > 2200) {
      this.tapTimes = [];
    }
    this.tapTimes.push(now);
    if (this.tapTimes.length > 6) this.tapTimes.shift();
    if (this.tapTimes.length < 2) return null;

    let totalDiff = 0;
    for (let i = 1; i < this.tapTimes.length; i++) {
      totalDiff += this.tapTimes[i] - this.tapTimes[i - 1];
    }
    const avgMs = totalDiff / (this.tapTimes.length - 1);
    const calculatedBpm = Math.max(30, Math.min(240, Math.round(60000 / avgMs)));
    this.setBpm(calculatedBpm);
    return calculatedBpm;
  }

  _scheduler() {
    while (this.nextNoteTime < this.audioCtx.currentTime + this.scheduleAheadSec) {
      this._scheduleClick(this.currentSubBeat, this.nextNoteTime);
      this._advanceNote();
    }
  }

  _advanceNote() {
    const secondsPerBeat = 60.0 / this.bpm;
    this.nextNoteTime += secondsPerBeat / this.subdivision;
    this.currentSubBeat = (this.currentSubBeat + 1) % (this.beatsPerBar * this.subdivision);
  }

  _scheduleClick(subBeatIdx, time) {
    const isBeat = subBeatIdx % this.subdivision === 0;
    const beatNum = Math.floor(subBeatIdx / this.subdivision); // 0..3
    const isDownbeat = subBeatIdx === 0;

    // Synthesize a warm, crisp wooden-block / concert metronome click
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    let freq = 760;
    let peak = 0.28 * this.volume;
    let decay = 0.028;

    if (isDownbeat) {
      freq = 1320;
      peak = 0.95 * this.volume;
      decay = 0.045;
    } else if (isBeat) {
      freq = 960;
      peak = 0.62 * this.volume;
      decay = 0.035;
    }

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, time + decay);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(Math.max(0.002, peak), time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + decay);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start(time);
    osc.stop(time + decay + 0.01);

    // Schedule visual beat callback synced to audio time
    const delayMs = Math.max(0, (time - this.audioCtx.currentTime) * 1000);
    setTimeout(() => {
      if (this.isPlaying) {
        this.onTick({ beatNum, subBeatIdx, isBeat, isDownbeat });
      }
    }, delayMs);
  }
}

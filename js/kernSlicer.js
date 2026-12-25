// Generic Humdrum **kern parser & slicer for Chopin Études (4-spine and 5-spine NIFC editions)
// Automatically detects spine roles (LH kern, optional LH fing, RH kern, RH fing, dynam),
// tracks clef, 8va, AND open spine-split (*^ / *v) state across measure boundaries,
// and supports Both Hands, RH Only, and LH Only modes.

export class KernScore {
  constructor(rawText) {
    this.rawText = rawText;
    this.meta = {
      composer: 'Frédéric Chopin',
      title: 'Étude',
      tempo: 138,
      keySig: '*k[]',
      keyName: '*C:',
      meter: '*M4/4',
      metSign: '*met(c)',
    };
    this.baseSpines = []; // array of role names: 'lh', 'lhfing', 'rh', 'rhfing', 'dynam'
    this.measures = new Map(); // measureNum -> { lines, startLhClef, startRhClef, start8va, startRoles }
    this.rdfLines = [];
    this._parse(rawText);
  }

  _parse(text) {
    const lines = text.replace(/\r\n/g, '\n').split('\n');
    let currentMeasure = null;
    let currentLines = [];

    let lhClef = '*clefF4';
    let rhClef = '*clefG2';
    let in8va = false;
    let mStartLhClef = lhClef;
    let mStartRhClef = rhClef;
    let mStart8va = in8va;
    let mStartRoles = [];

    // Active column roles (dynamically updated on *^ and *v)
    let activeRoles = [];

    for (const line of lines) {
      if (line.startsWith('!!!RDF')) {
        this.rdfLines.push(line);
        continue;
      }
      if (line.startsWith('**')) {
        const toks = line.split('\t');
        let kernCount = 0;
        this.baseSpines = toks.map((t) => {
          if (t === '**kern') {
            kernCount++;
            return kernCount === 1 ? 'lh' : 'rh';
          }
          if (t === '**fing') {
            return kernCount === 1 ? 'lhfing' : 'rhfing';
          }
          if (t === '**dynam') return 'dynam';
          return 'other';
        });
        activeRoles = [...this.baseSpines];
        continue;
      }

      if (currentMeasure === null) {
        if (line.startsWith('*MM')) {
          const mm = line.match(/\*MM(\d+)/);
          if (mm) this.meta.tempo = parseInt(mm[1], 10);
        }
        if (line.startsWith('*k[')) {
          this.meta.keySig = line.split('\t')[0];
        }
        if (line.startsWith('*M') && !line.startsWith('*MM')) {
          this.meta.meter = line.split('\t')[0];
        }
        if (line.startsWith('*met(')) {
          this.meta.metSign = line.split('\t')[0];
        }
        if (/^\*[a-gA-G][#-]?:/.test(line)) {
          this.meta.keyName = line.split('\t')[0];
        }
      }

      const barMatch = line.match(/^=(\d+)/);
      if (barMatch) {
        if (currentMeasure !== null) {
          this.measures.set(currentMeasure, {
            lines: currentLines,
            startLhClef: mStartLhClef,
            startRhClef: mStartRhClef,
            start8va: mStart8va,
            startRoles: mStartRoles,
          });
        }
        currentMeasure = parseInt(barMatch[1], 10);
        mStartLhClef = lhClef;
        mStartRhClef = rhClef;
        mStart8va = in8va;
        mStartRoles = [...activeRoles];
        currentLines = [line];
        continue;
      }

      if (line.startsWith('==') || line.startsWith('*-')) {
        if (currentMeasure !== null) {
          this.measures.set(currentMeasure, {
            lines: currentLines,
            startLhClef: mStartLhClef,
            startRhClef: mStartRhClef,
            start8va: mStart8va,
            startRoles: mStartRoles,
          });
          currentMeasure = null;
          currentLines = [];
        }
        continue;
      }

      if (currentMeasure !== null) {
        if (line.startsWith('*') && !line.startsWith('**')) {
          const cols = line.split('\t');
          for (let i = 0; i < cols.length && i < activeRoles.length; i++) {
            const role = activeRoles[i];
            const tok = cols[i];
            if (role === 'lh' && tok.startsWith('*clef')) lhClef = tok;
            if (role === 'rh' && tok.startsWith('*clef')) rhClef = tok;
            if (role === 'rh' && tok === '*8va') in8va = true;
            if (role === 'rh' && tok === '*X8va') in8va = false;
          }
          activeRoles = this._updateRoles(activeRoles, cols);
        }
        currentLines.push(line);
      }
    }
  }

  _updateRoles(roles, cols) {
    if (!cols.some((c) => c === '*^' || c === '*v')) return roles;
    const next = [];
    let i = 0;
    while (i < roles.length && i < cols.length) {
      if (cols[i] === '*^') {
        next.push(roles[i], roles[i]);
        i++;
      } else if (cols[i] === '*v') {
        const r = roles[i];
        next.push(r);
        while (i < cols.length && cols[i] === '*v') i++;
      } else {
        next.push(roles[i]);
        i++;
      }
    }
    return next;
  }

  _cleanEditorialLine(line) {
    if (line.startsWith('!!LO:LB')) return null;
    if (line.includes(':problem')) return null;
    if (line.includes('*coll8ba') || line.includes('*Xcoll8ba')) return null;
    return line;
  }

  // Compute expected output roles for a given source roles array in grand-staff mode
  _toGrandOutRoles(srcRoles, rhOnly) {
    if (!rhOnly) return [...srcRoles];
    // Collapse all 'lh' spines into a single leading 'lh' spine
    return ['lh', ...srcRoles.filter((r) => r !== 'lh')];
  }

  // Emit *^ split lines until curRoles has the same per-role counts as targetRoles
  _emitSplitsToMatch(out, curRoles, targetRoles) {
    const countRole = (arr, r) => arr.filter((x) => x === r).length;
    let cur = [...curRoles];
    let guard = 0;
    while (cur.length < targetRoles.length && guard++ < 8) {
      const manip = cur.map((r) => '*');
      let didSplit = false;
      const seen = new Set();
      for (let i = 0; i < cur.length; i++) {
        const r = cur[i];
        if (seen.has(r)) continue;
        seen.add(r);
        if (countRole(cur, r) < countRole(targetRoles, r)) {
          manip[i] = '*^';
          didSplit = true;
        }
      }
      if (!didSplit) break;
      out.push(manip.join('\t'));
      cur = this._updateRoles(cur, manip);
    }
    return cur;
  }

  // Emit *v merge lines until curRoles collapses back to 1 column per base role
  _emitMergesToBase(out, curRoles, baseRoles) {
    let cur = [...curRoles];
    let guard = 0;
    while (cur.length > baseRoles.length && guard++ < 8) {
      const manip = cur.map(() => '*');
      let didMerge = false;
      let i = 0;
      while (i < cur.length) {
        let j = i + 1;
        while (j < cur.length && cur[j] === cur[i]) j++;
        if (j - i > 1) {
          for (let k = i; k < j; k++) manip[k] = '*v';
          didMerge = true;
        }
        i = j;
      }
      if (!didMerge) break;
      out.push(manip.join('\t'));
      cur = this._updateRoles(cur, manip);
    }
    return cur;
  }

  slice(start, end, handMode = 'both') {
    if (handMode === 'lh') return this._sliceLeftHand(start, end);
    return this._sliceGrandStaff(start, end, handMode === 'rh');
  }

  _buildBaseHeader(startLhClef, startRhClef, includeTempo) {
    const out = [];
    out.push('!!!system-decoration: {(s1,s2)}');
    const roleExcl = { lh: '**kern', lhfing: '**fing', rh: '**kern', rhfing: '**fing', dynam: '**dynam', other: '**text' };
    out.push(this.baseSpines.map((r) => roleExcl[r]).join('\t'));
    out.push(this.baseSpines.map((r) => (r === 'lh' || r === 'rh' || r === 'dynam' ? '*part1' : '*')).join('\t'));
    out.push(this.baseSpines.map((r) => (r === 'lh' ? '*staff2' : r === 'rh' ? '*staff1' : '*')).join('\t'));
    out.push(this.baseSpines.map((r) => (r === 'lh' ? startLhClef : r === 'rh' ? startRhClef : '*')).join('\t'));
    out.push(this.baseSpines.map((r) => (r === 'lh' || r === 'rh' ? this.meta.keySig : '*')).join('\t'));
    out.push(this.baseSpines.map((r) => (r === 'lh' || r === 'rh' ? this.meta.keyName : '*')).join('\t'));
    out.push(this.baseSpines.map((r) => (r === 'lh' || r === 'rh' ? this.meta.meter : '*')).join('\t'));
    out.push(this.baseSpines.map((r) => (r === 'lh' || r === 'rh' ? this.meta.metSign : '*')).join('\t'));
    if (includeTempo) {
      out.push(this.baseSpines.map((r) => (r === 'lh' || r === 'rh' ? `*MM${this.meta.tempo}` : '*')).join('\t'));
    }
    return out;
  }

  _sliceGrandStaff(start, end, rhOnly) {
    const firstM = this.measures.get(start);
    const startLhClef = firstM ? firstM.startLhClef : '*clefF4';
    const startRhClef = firstM ? firstM.startRhClef : '*clefG2';
    const out = this._buildBaseHeader(startLhClef, startRhClef, start === 1);

    let outRoles = [...this.baseSpines];
    if (firstM && firstM.startRoles) {
      const targetStartOut = this._toGrandOutRoles(firstM.startRoles, rhOnly);
      outRoles = this._emitSplitsToMatch(out, outRoles, targetStartOut);
    }

    let active8va = false;
    let activePed = false;

    for (let m = start; m <= end; m++) {
      const mData = this.measures.get(m);
      if (!mData) continue;

      let roles = mData.startRoles ? [...mData.startRoles] : [...this.baseSpines];
      let firstDataInMeasure = true;

      for (const raw0 of mData.lines) {
        const rawLine = this._cleanEditorialLine(raw0);
        if (rawLine === null || rawLine.startsWith('!!')) continue;

        const cols = rawLine.split('\t');

        if (rawLine.startsWith('=')) {
          out.push(outRoles.map(() => `=${m}`).join('\t'));
          if (m === start && firstM && firstM.start8va && !active8va) {
            out.push(outRoles.map((r) => (r === 'rh' ? '*8va' : '*')).join('\t'));
            active8va = true;
          }
          continue;
        }

        if (rawLine.startsWith('*')) {
          const hasManip = cols.some((c) => c === '*^' || c === '*v');
          if (hasManip) {
            const nextRoles = this._updateRoles(roles, cols);
            if (rhOnly) {
              const nonLhManip = cols.some((c, idx) => roles[idx] !== 'lh' && (c === '*^' || c === '*v'));
              if (nonLhManip) {
                const filtered = ['*'];
                for (let i = 0; i < cols.length; i++) {
                  if (roles[i] === 'lh') continue;
                  filtered.push(cols[i]);
                }
                out.push(filtered.join('\t'));
                outRoles = this._updateRoles(outRoles, filtered);
              }
              roles = nextRoles;
            } else {
              roles = nextRoles;
              outRoles = this._updateRoles(outRoles, cols);
              out.push(rawLine);
            }
            continue;
          }

          // Tandem interpretations (clef, 8va, ped, Xtuplet, etc.)
          let skipLine = false;
          const outCols = [...cols];
          for (let i = 0; i < cols.length && i < roles.length; i++) {
            const role = roles[i];
            const tok = cols[i];
            if (role === 'rh' && tok === '*8va') active8va = true;
            if (role === 'rh' && tok === '*X8va') {
              if (!active8va) outCols[i] = '*';
              else active8va = false;
            }
            if (tok === '*ped') {
              if (rhOnly) outCols[i] = '*';
              else activePed = true;
            }
            if (tok === '*Xped') {
              if (rhOnly || !activePed) outCols[i] = '*';
              else activePed = false;
            }
          }
          if (outCols.every((c) => c === '*')) skipLine = true;
          if (!skipLine) {
            if (rhOnly) {
              let lhClefTok = '*';
              const rest = [];
              for (let i = 0; i < outCols.length && i < roles.length; i++) {
                if (roles[i] === 'lh') {
                  if (outCols[i].startsWith('*clef')) lhClefTok = outCols[i];
                } else {
                  rest.push(outCols[i]);
                }
              }
              if (lhClefTok !== '*' || rest.some((c) => c !== '*')) {
                out.push([lhClefTok, ...rest].join('\t'));
              }
            } else {
              out.push(outCols.join('\t'));
            }
          }
          continue;
        }

        if (rawLine.startsWith('!')) {
          if (rhOnly) {
            const rest = [];
            for (let i = 0; i < cols.length && i < roles.length; i++) {
              if (roles[i] !== 'lh') rest.push(cols[i]);
            }
            out.push(['!', ...rest].join('\t'));
          } else {
            out.push(rawLine);
          }
          continue;
        }

        // Data line
        const outCols = cols.map((tok, i) => {
          const role = roles[i];
          if (role === 'lh') {
            let t = tok;
            if (m === start && firstDataInMeasure) t = t.replace(/\]/g, '');
            if (m === end) t = t.replace(/\[/g, '');
            return t;
          }
          return tok;
        });

        if (rhOnly) {
          const rest = [];
          for (let i = 0; i < outCols.length && i < roles.length; i++) {
            if (roles[i] === 'lh') continue;
            if (roles[i] === 'lhfing') {
              rest.push('.');
            } else {
              rest.push(outCols[i]);
            }
          }
          const lhOut = firstDataInMeasure ? '1ryy' : '.';
          firstDataInMeasure = false;
          out.push([lhOut, ...rest].join('\t'));
        } else {
          firstDataInMeasure = false;
          out.push(outCols.join('\t'));
        }
      }
    }

    // Close any open spine splits cleanly before ending the excerpt
    outRoles = this._emitMergesToBase(out, outRoles, this.baseSpines);

    if (active8va) {
      out.push(outRoles.map((r) => (r === 'rh' ? '*X8va' : '*')).join('\t'));
    }
    if (activePed) {
      out.push(outRoles.map((r) => (r === 'lh' ? '*Xped' : '*')).join('\t'));
    }

    out.push(outRoles.map(() => '==').join('\t'));
    out.push(outRoles.map(() => '*-').join('\t'));
    for (const r of this.rdfLines) out.push(r);
    return out.join('\n');
  }

  _sliceLeftHand(start, end) {
    const firstM = this.measures.get(start);
    const startLhClef = firstM ? firstM.startLhClef : '*clefF4';
    const hasLhFing = this.baseSpines.includes('lhfing');

    const lhBase = hasLhFing ? ['lh', 'lhfing', 'dynam'] : ['lh', 'dynam'];
    const roleExcl = { lh: '**kern', lhfing: '**fing', dynam: '**dynam' };

    const out = [];
    out.push(lhBase.map((r) => roleExcl[r]).join('\t'));
    out.push(lhBase.map((r) => (r === 'lhfing' ? '*' : '*part1')).join('\t'));
    out.push(lhBase.map((r) => (r === 'lh' ? startLhClef : '*')).join('\t'));
    out.push(lhBase.map((r) => (r === 'lh' ? this.meta.keySig : '*')).join('\t'));
    out.push(lhBase.map((r) => (r === 'lh' ? this.meta.keyName : '*')).join('\t'));
    out.push(lhBase.map((r) => (r === 'lh' ? this.meta.meter : '*')).join('\t'));
    out.push(lhBase.map((r) => (r === 'lh' ? this.meta.metSign : '*')).join('\t'));
    if (start === 1) {
      out.push(lhBase.map((r) => (r === 'lh' ? `*MM${this.meta.tempo}` : '*')).join('\t'));
    }

    let outRoles = [...lhBase];
    if (firstM && firstM.startRoles) {
      const lhCount = firstM.startRoles.filter((r) => r === 'lh').length;
      const targetStart = [
        ...Array(Math.max(1, lhCount)).fill('lh'),
        ...(hasLhFing ? ['lhfing', 'dynam'] : ['dynam']),
      ];
      outRoles = this._emitSplitsToMatch(out, outRoles, targetStart);
    }

    let activePed = false;

    for (let m = start; m <= end; m++) {
      const mData = this.measures.get(m);
      if (!mData) continue;

      let roles = mData.startRoles ? [...mData.startRoles] : [...this.baseSpines];
      let firstDataInMeasure = true;

      for (const raw0 of mData.lines) {
        const rawLine = this._cleanEditorialLine(raw0);
        if (rawLine === null || rawLine.startsWith('!!')) continue;

        const cols = rawLine.split('\t');

        if (rawLine.startsWith('=')) {
          out.push(outRoles.map(() => `=${m}`).join('\t'));
          continue;
        }

        if (rawLine.startsWith('*')) {
          const hasManip = cols.some((c) => c === '*^' || c === '*v');
          if (hasManip) {
            const lhHasManip = cols.some((c, i) => roles[i] === 'lh' && (c === '*^' || c === '*v'));
            if (lhHasManip) {
              const lhParts = cols.filter((_, i) => roles[i] === 'lh');
              const pad = hasLhFing ? ['*', '*'] : ['*'];
              const manipRow = [...lhParts, ...pad];
              out.push(manipRow.join('\t'));
              outRoles = this._updateRoles(outRoles, manipRow);
            }
            roles = this._updateRoles(roles, cols);
            continue;
          }

          // Preserve LH clefs, *cue/*Xcue, and pedal marks
          const lhParts = cols.filter((_, i) => roles[i] === 'lh');
          const hasPed = cols.includes('*ped');
          const hasXped = cols.includes('*Xped');
          const lhHasSpecial = lhParts.some((c) => c.startsWith('*clef') || c === '*cue' || c === '*Xcue');

          if (lhHasSpecial) {
            const pad = hasLhFing ? ['*', '*'] : ['*'];
            out.push([...lhParts, ...pad].join('\t'));
          } else if (hasPed) {
            activePed = true;
            const pedRow = lhParts.map((_, idx) => (idx === 0 ? '*ped' : '*'));
            const pad = hasLhFing ? ['*', '*'] : ['*'];
            out.push([...pedRow, ...pad].join('\t'));
          } else if (hasXped && activePed) {
            activePed = false;
            const pedRow = lhParts.map((_, idx) => (idx === 0 ? '*Xped' : '*'));
            const pad = hasLhFing ? ['*', '*'] : ['*'];
            out.push([...pedRow, ...pad].join('\t'));
          }
          continue;
        }

        if (rawLine.startsWith('!')) continue;

        // Data line: only emit if LH actually has a note/rest
        let lhParts = cols.filter((_, i) => roles[i] === 'lh');
        if (!lhParts.some((t) => t !== '.')) continue;

        if (m === start && firstDataInMeasure) {
          lhParts = lhParts.map((t) => t.replace(/\]/g, ''));
        }
        if (m === end) {
          lhParts = lhParts.map((t) => t.replace(/\[/g, ''));
        }
        firstDataInMeasure = false;

        const lhfingTok = hasLhFing ? (cols.find((_, i) => roles[i] === 'lhfing') || '.') : null;
        const dynTok = cols.find((_, i) => roles[i] === 'dynam') || '.';

        const row = hasLhFing ? [...lhParts, lhfingTok, dynTok] : [...lhParts, dynTok];
        out.push(row.join('\t'));
      }
    }

    // Close any open LH spine splits before ending the excerpt
    outRoles = this._emitMergesToBase(out, outRoles, lhBase);

    if (activePed) {
      out.push(outRoles.map((r) => (r === 'lh' ? '*Xped' : '*')).join('\t'));
    }

    out.push(outRoles.map(() => '==').join('\t'));
    out.push(outRoles.map(() => '*-').join('\t'));
    for (const r of this.rdfLines) out.push(r);
    return out.join('\n');
  }
}

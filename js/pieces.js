// Multi-Piece Registry for Chopin Études Practice Studio
// Supports Op. 10, No. 1 (C Major) and Op. 25, No. 11 ("Winter Wind", A Minor)

function buildCombinedExcerpts(singleExcerpts) {
  return singleExcerpts.slice(0, -1).map((ex, i) => {
    const next = singleExcerpts[i + 1];
    return {
      id: `link-${i + 1}`,
      index: i,
      start: ex.start,
      end: next.end,
      seamAfter: ex.end,
      seamBefore: next.start,
      firstExcerptId: ex.id,
      secondExcerptId: next.id,
      section: ex.section === next.section ? ex.section : `${ex.section} → ${next.section}`,
      label: `Seam m.${ex.end} → m.${next.start}`,
    };
  });
}

// --- Op. 10, No. 1 (C Major) — Rounded Ternary Form (A – B – Retransition – A′ – Coda) ---
const OP10_NO1_SINGLE = [
  { id: 'ex-1',  index: 0,  start: 1,  end: 2,  section: 'Section A',    label: 'C major opening' },
  { id: 'ex-2',  index: 1,  start: 3,  end: 4,  section: 'Section A',    label: 'F / F#dim7' },
  { id: 'ex-3',  index: 2,  start: 5,  end: 6,  section: 'Section A',    label: 'G – G# – A sequence' },
  { id: 'ex-4',  index: 3,  start: 7,  end: 8,  section: 'Section A',    label: 'G7 dominant wave' },
  { id: 'ex-5',  index: 4,  start: 9,  end: 10, section: 'Section A',    label: 'C major second period' },
  { id: 'ex-6',  index: 5,  start: 11, end: 12, section: 'Section A',    label: 'A7 → Dm transition' },
  { id: 'ex-7',  index: 6,  start: 13, end: 14, section: 'Section A',    label: 'D minor wave' },
  { id: 'ex-8',  index: 7,  start: 15, end: 16, section: 'Section A',    label: 'C / G pedal' },
  { id: 'ex-9',  index: 8,  start: 17, end: 18, section: 'Section A',    label: 'A minor → D7' },
  { id: 'ex-10', index: 9,  start: 19, end: 20, section: 'Section A',    label: 'D7 → G major' },
  { id: 'ex-11', index: 10, start: 21, end: 22, section: 'Section A',    label: 'G major → E7' },
  { id: 'ex-12', index: 11, start: 23, end: 24, section: 'Section A',    label: 'A minor → D7' },
  { id: 'ex-13', index: 12, start: 25, end: 26, section: 'Section A',    label: 'Cadence in G major (V)' },
  { id: 'ex-14', index: 13, start: 27, end: 28, section: 'Section B',    label: 'G7 modulation' },
  { id: 'ex-15', index: 14, start: 29, end: 30, section: 'Section B',    label: 'C7 → F minor (Eb)' },
  { id: 'ex-16', index: 15, start: 31, end: 32, section: 'Section B',    label: 'F minor → Bb7' },
  { id: 'ex-17', index: 16, start: 33, end: 34, section: 'Section B',    label: 'Eb7 / Ab crescendo' },
  { id: 'ex-18', index: 17, start: 35, end: 36, section: 'Section B',    label: 'F#dim7 → G#dim7' },
  { id: 'ex-19', index: 18, start: 37, end: 38, section: 'Section B',    label: 'E7 → A minor' },
  { id: 'ex-20', index: 19, start: 39, end: 40, section: 'Section B',    label: 'A minor → D7' },
  { id: 'ex-21', index: 20, start: 41, end: 42, section: 'Retransition', label: 'Sequential crescendo I' },
  { id: 'ex-22', index: 21, start: 43, end: 44, section: 'Retransition', label: 'Sequential crescendo II' },
  { id: 'ex-23', index: 22, start: 45, end: 46, section: 'Retransition', label: 'Forte dominant descent' },
  { id: 'ex-24', index: 23, start: 47, end: 48, section: 'Retransition', label: 'Dominant G pedal preparation' },
  { id: 'ex-25', index: 24, start: 49, end: 50, section: 'Section A′',   label: 'C major return' },
  { id: 'ex-26', index: 25, start: 51, end: 52, section: 'Section A′',   label: 'F / F#dim7' },
  { id: 'ex-27', index: 26, start: 53, end: 54, section: 'Section A′',   label: 'G – G# – A sequence' },
  { id: 'ex-28', index: 27, start: 55, end: 56, section: 'Section A′',   label: 'G7 dominant wave' },
  { id: 'ex-29', index: 28, start: 57, end: 58, section: 'Section A′',   label: 'C major second period' },
  { id: 'ex-30', index: 29, start: 59, end: 60, section: 'Section A′',   label: 'A7 → Bb7 shift' },
  { id: 'ex-31', index: 30, start: 61, end: 62, section: 'Section A′',   label: 'D minor wave' },
  { id: 'ex-32', index: 31, start: 63, end: 64, section: 'Section A′',   label: 'F#dim7 → G7' },
  { id: 'ex-33', index: 32, start: 65, end: 66, section: 'Section A′',   label: 'E7 → A minor' },
  { id: 'ex-34', index: 33, start: 67, end: 68, section: 'Section A′',   label: 'D7 → G7' },
  { id: 'ex-35', index: 34, start: 69, end: 70, section: 'Section A′',   label: 'Crescendo wave' },
  { id: 'ex-36', index: 35, start: 71, end: 72, section: 'Section A′',   label: 'Pre-coda descent' },
  { id: 'ex-37', index: 36, start: 73, end: 74, section: 'Coda',         label: 'Coda — tonic C pedal I' },
  { id: 'ex-38', index: 37, start: 75, end: 76, section: 'Coda',         label: 'Coda — tonic C pedal II' },
  { id: 'ex-39', index: 38, start: 77, end: 79, section: 'Coda',         label: 'Final arpeggio & fermata' },
];

// --- Op. 25, No. 11 ("Winter Wind", A Minor) — Introduction – Ternary Form (A – B – B′ – Retransition – A′ – Coda) ---
// Conservative 1-bar excerpts throughout the dense Allegro con brio (24 sextuplets/bar),
// pairing only the sparse Lento intro (mm. 1-2, 3-4) and final cadential bars (mm. 93-94, 95-96).
function buildOp25No11Excerpts() {
  const list = [];
  const push = (start, end, section, label) => {
    const idx = list.length;
    list.push({ id: `ex-${idx + 1}`, index: idx, start, end, section, label });
  };

  // Sparse Lento Introduction
  push(1, 2, 'Introduction', 'Lento — solo lament motif');
  push(3, 4, 'Introduction', 'Lento — harmonized pp response');

  // Musicological formal divisions of Op. 25, No. 11
  const sectionFor = (m) => {
    if (m <= 22) return 'Section A';
    if (m <= 40) return 'Section B';
    if (m <= 60) return 'Section B′';
    if (m <= 68) return 'Retransition';
    if (m <= 82) return 'Section A′';
    return 'Coda';
  };

  const specialLabels = {
    5:  'Allegro con brio — storm entry',
    6:  'A minor chromatic cascade',
    7:  'LH theme continuation',
    8:  'Dominant E7 turnaround',
    9:  'Theme repeat — A minor',
    10: 'Chromatic descent',
    11: 'High 8va surge (LH treble)',
    12: 'Cadential fall to C major',
    13: 'C major theme entry',
    14: 'C major cascade',
    15: 'Modulatory shift',
    16: 'Dominant bridge',
    17: 'A minor 8va peak',
    18: 'Chromatic plunge',
    19: '8va storm crest',
    20: 'Chromatic resolution',
    21: 'LH treble clef lift',
    22: 'Exposition close',
    23: 'Development — new harmonic wave',
    31: '8va climax turn',
    37: 'High chromatic ascent',
    40: 'LH treble crossover',
    41: 'Counterpoint transition',
    42: 'LH treble echo',
    45: '8va chromatic crest',
    53: 'Pre-recapitulation surge',
    60: 'Dominant tension peak',
    61: 'LH treble shift',
    64: 'Rapid clef jump',
    68: 'Dominant preparation (8va)',
    69: 'Recapitulation — ff storm return',
    75: 'High 8va surge (LH treble)',
    81: 'Coda buildup — 8va crest',
    83: 'Coda — relentless chromatic drive',
    85: 'LH treble clef ascent',
    87: 'Plunge back to bass',
    89: 'Final 8va storm crest',
    92: 'ff chromatic triplet descent',
  };

  for (let m = 5; m <= 92; m++) {
    const sec = sectionFor(m);
    const lbl = specialLabels[m] || `${sec} · bar ${m}`;
    push(m, m, sec, lbl);
  }

  // Final thunderous chords & 4-octave A melodic minor scale
  push(93, 94, 'Coda', 'fff theme chords');
  push(95, 96, 'Coda', '4-octave A minor scale & finish');

  return list;
}

const OP25_NO11_SINGLE = buildOp25No11Excerpts();

// Tchaikovsky — The Nutcracker, Act II, No. 14 Pas de Deux (Taneyev Piano Reduction, 74 measures)
// Conservative 1-bar excerpts across all 74 measures (74 single + 73 fluidity pairs)
function buildPasDeDeuxExcerpts() {
  const list = [];
  const push = (start, end, section, label) => {
    const id = `m${start}-${end}`;
    list.push({ id, index: list.length, start, end, section, label });
  };

  const sectionFor = (m) => {
    if (m <= 2)  return 'Introduction';
    if (m <= 24) return 'Section A';
    if (m <= 33) return 'Section B';
    if (m <= 45) return 'Development';
    if (m <= 57) return 'Section A′';
    return 'Coda';
  };

  const specialLabels = {
    1:  'Andante maestoso · G major harp arpeggios',
    2:  'Harp arpeggio continuation',
    3:  'Main descending-scale theme preparation',
    4:  'ff ben marcato la melodia',
    10: 'Main theme lyric continuation',
    12: 'Triplet chordal surge',
    14: 'ff high octave statement',
    20: 'Theme return over harp arpeggios',
    25: 'poco stringendo transition',
    26: 'Poco più mosso (♩ = 76) · p espress.',
    30: 'cantabile bass melody',
    34: 'Incalzando · chromatic drive',
    39: 'animando · rising chordal climax',
    42: 'ritenuto · accented descending octaves',
    46: 'Tempo I · f grand harp restatement',
    47: 'marcato · ff full-chord theme',
    51: 'poco stringendo · rapid octave ascent',
    55: 'Tempo I · fff sf climactic chords',
    58: 'Coda · harp flourishes & ff echoes',
    66: 'Chromatic triplet build to fff',
    68: 'Extended treble trill over bass arpeggios',
    70: 'High trill ascent',
    74: 'Final G major chords & fermata',
  };

  for (let m = 1; m <= 74; m++) {
    const sec = sectionFor(m);
    push(m, m, sec, specialLabels[m] || `${sec} · bar ${m}`);
  }
  return list;
}

const PAS_DE_DEUX_SINGLE = buildPasDeDeuxExcerpts();

// Beethoven — Bagatelle No. 25 in A Minor, WoO 59 ("Für Elise", Breitkopf & Härtel, 103 measures)
// Rondo Form (A – B – A′ – C – A″):
// 2-bar excerpts in lyrical 3/8 Refrain passages; 1-bar excerpts in the 32nd-note Episode B runs
// and dramatic Episode C chords, triplet arpeggios, and chromatic descent.
function buildFurEliseExcerpts() {
  const list = [];
  const push = (start, end, section, label) => {
    const idx = list.length;
    list.push({ id: `ex-${idx + 1}`, index: idx, start, end, section, label });
  };

  // Refrain A (mm. 1–22, with anacrusis m. 0 included in mm. 1–2)
  push(1, 2,   'Refrain A', 'Poco moto · opening E–D# motif');
  push(3, 4,   'Refrain A', 'A minor arpeggio & E major cadence');
  push(5, 6,   'Refrain A', 'Response to C major harmony');
  push(7, 8,   'Refrain A', 'Cadence in A minor (1st & 2nd endings)');
  push(9, 10,  'Refrain A', 'C major contrasting phrase');
  push(11, 12, 'Refrain A', 'G major to E octave leap');
  push(13, 14, 'Refrain A', 'Octave echo & chromatic lead-in');
  push(15, 16, 'Refrain A', 'Main theme return');
  push(17, 18, 'Refrain A', 'E major turn & A minor answer');
  push(19, 20, 'Refrain A', 'Second phrase peak');
  push(21, 22, 'Refrain A', 'Refrain A close (1st & 2nd endings)');

  // Episode B — F Major & 32nd-Note Flourishes (mm. 23–37)
  push(23, 24, 'Episode B', 'F major lyrical cantabile');
  push(25, 26, 'Episode B', 'C major gentle suspension');
  push(27, 28, 'Episode B', 'F major cadence to G7');
  push(29, 29, 'Episode B', '32nd-note turn into C major');
  push(30, 30, 'Episode B', 'Rapid 32nd-note arpeggio & G pedal');
  push(31, 31, 'Episode B', 'High C6 descending 32nd-note cascade');
  push(32, 32, 'Episode B', 'Second 32nd-note arpeggio surge');
  push(33, 33, 'Episode B', 'High C6 cascade to F');
  push(34, 34, 'Episode B', 'Chromatic 16th-note descent');
  push(35, 37, 'Episode B', 'Retransition · E–D# oscillation');

  // Refrain A′ (mm. 38–58)
  push(38, 39, 'Refrain A′', 'Main theme return in A minor');
  push(40, 41, 'Refrain A′', 'E major turn');
  push(42, 43, 'Refrain A′', 'Second phrase continuation');
  push(44, 45, 'Refrain A′', 'A minor cadence to C major');
  push(46, 47, 'Refrain A′', 'C major middle phrase');
  push(48, 49, 'Refrain A′', 'G major to E octave leap');
  push(50, 51, 'Refrain A′', 'Octave echo & E–D# lead-in');
  push(52, 53, 'Refrain A′', 'Theme restatement');
  push(54, 55, 'Refrain A′', 'A minor arpeggio & response');
  push(56, 58, 'Refrain A′', 'Closing phrase into Episode C');

  // Episode C — Dramatic A Minor / D Minor & Arpeggio Cadenza (mm. 59–81)
  const epCLabels = {
    59: 'Persistent LH A pedal entry',
    60: 'Diminished harmony over A pedal',
    61: 'Rising chordal tension',
    62: 'Dramatic A minor chord peak',
    63: 'Chromatic resolution over A pedal',
    64: 'Modulatory turn to D minor',
    65: 'D minor dark bass pedal',
    66: 'D minor harmonic surge',
    67: 'Chromatic dominant build',
    68: 'Tension peak over bass pedal',
    69: 'Return to A pedal',
    70: 'Syncopated upper-register chords',
    71: 'Descending chordal sequence',
    72: 'A minor dramatic swell',
    73: 'Diminished seventh climax',
    74: 'B-pedal pre-cadential drive',
    75: 'C major / A minor resolution',
    76: 'Dominant E7 dramatic pause',
    77: 'pp ascending A minor triplet arpeggio I',
    78: 'Ascending A minor triplet arpeggio II',
    79: 'High A minor arpeggio crest',
    80: 'Top A5–C6 triplet peak',
    81: 'Descending chromatic scale into Refrain',
  };
  for (let m = 59; m <= 81; m++) {
    push(m, m, 'Episode C', epCLabels[m] || `Episode C · bar ${m}`);
  }

  // Refrain A″ (mm. 82–103)
  push(82, 83,   'Refrain A″', 'Final theme return in A minor');
  push(84, 85,   'Refrain A″', 'E major turn');
  push(86, 87,   'Refrain A″', 'Second phrase continuation');
  push(88, 89,   'Refrain A″', 'A minor cadence to C major');
  push(90, 91,   'Refrain A″', 'C major middle phrase');
  push(92, 93,   'Refrain A″', 'G major to E octave leap');
  push(94, 95,   'Refrain A″', 'Octave echo & chromatic lead-in');
  push(96, 97,   'Refrain A″', 'Final theme statement');
  push(98, 99,   'Refrain A″', 'E major turn & quiet answer');
  push(100, 101, 'Refrain A″', 'Closing phrase descent');
  push(102, 103, 'Refrain A″', 'Final A minor cadence');

  return list;
}

const FUR_ELISE_SINGLE = buildFurEliseExcerpts();

export const PIECES = {
  'chopin-op25-no11': {
    id: 'chopin-op25-no11',
    storageKey: 'chopin_op25_no11_practice_v1',
    shortLabel: 'Op. 25, No. 11',
    title: 'Op. 25, No. 11',
    subtitle: 'in A Minor · "Winter Wind"',
    composer: 'Frédéric Chopin',
    tempoMarking: 'Allegro con brio',
    scoreTempo: 138, // half = 69 -> quarter = 138 BPM
    totalMeasures: 96,
    renderMode: 'kern',
    kernPath: 'data/op25_no11.krn',
    excerptUnitLabel: '1-Bar Excerpts',
    branchTitleLeft: 'SINGLE EXCERPTS · CONSERVATIVE PHRASES',
    sections: [
      { value: 'Introduction', label: 'Introduction — Lento (mm. 1–4)' },
      { value: 'Section A',    label: 'Section A — Main Theme in A Minor (mm. 5–22)' },
      { value: 'Section B',    label: 'Section B — Modulatory Episode (mm. 23–40)' },
      { value: 'Section B′',   label: 'Section B′ — LH Sextuplet Counterpoint (mm. 41–60)' },
      { value: 'Retransition', label: 'Retransition — Dominant Surge (mm. 61–68)' },
      { value: 'Section A′',   label: 'Section A′ — Return in A Minor (mm. 69–82)' },
      { value: 'Coda',         label: 'Coda (mm. 83–96)' },
    ],
    singleExcerpts: OP25_NO11_SINGLE,
    combinedExcerpts: buildCombinedExcerpts(OP25_NO11_SINGLE),
  },
  'chopin-op10-no1': {
    id: 'chopin-op10-no1',
    storageKey: 'chopin_op10_no1_practice_v1',
    shortLabel: 'Op. 10, No. 1',
    title: 'Op. 10, No. 1',
    subtitle: 'in C Major',
    composer: 'Frédéric Chopin',
    tempoMarking: 'Allegro',
    scoreTempo: 176,
    totalMeasures: 79,
    renderMode: 'kern',
    kernPath: 'data/op10_no1.krn',
    excerptUnitLabel: '2-Measure Excerpts',
    branchTitleLeft: 'SINGLE EXCERPTS · 2-BAR PHRASES',
    sections: [
      { value: 'Section A',    label: 'Section A — Opening Periods to V (mm. 1–26)' },
      { value: 'Section B',    label: 'Section B — Sequential Modulations (mm. 27–40)' },
      { value: 'Retransition', label: 'Retransition — Dominant Preparation (mm. 41–48)' },
      { value: 'Section A′',   label: 'Section A′ — Tonic Return (mm. 49–72)' },
      { value: 'Coda',         label: 'Coda (mm. 73–79)' },
    ],
    singleExcerpts: OP10_NO1_SINGLE,
    combinedExcerpts: buildCombinedExcerpts(OP10_NO1_SINGLE),
  },
  'tchaikovsky-pas-de-deux': {
    id: 'tchaikovsky-pas-de-deux',
    storageKey: 'tchaikovsky_pas_de_deux_practice_v1',
    shortLabel: 'Pas de Deux',
    title: 'Pas de Deux',
    subtitle: 'in G Major · The Nutcracker, No. 14',
    composer: 'Pyotr Ilyich Tchaikovsky',
    tempoMarking: 'Andante maestoso',
    scoreTempo: 69,
    totalMeasures: 74,
    renderMode: 'image',
    imageBasePath: 'data/pas_de_deux',
    excerptUnitLabel: '1-Bar Excerpts',
    branchTitleLeft: 'SINGLE EXCERPTS · 1-BAR PHRASES',
    sections: [
      { value: 'Introduction', label: 'Introduction — Harp Arpeggios (mm. 1–2)' },
      { value: 'Section A',    label: 'Section A — Main Descending-Scale Theme (mm. 3–24)' },
      { value: 'Section B',    label: 'Section B — Poco più mosso Lyrical Episode (mm. 25–33)' },
      { value: 'Development',  label: 'Development — Incalzando & Climax (mm. 34–45)' },
      { value: 'Section A′',   label: 'Section A′ — Tempo I Grand Restatements (mm. 46–57)' },
      { value: 'Coda',         label: 'Coda — Chromatic Ascent & Extended Trills (mm. 58–74)' },
    ],
    singleExcerpts: PAS_DE_DEUX_SINGLE,
    combinedExcerpts: buildCombinedExcerpts(PAS_DE_DEUX_SINGLE),
  },
  'beethoven-fur-elise': {
    id: 'beethoven-fur-elise',
    storageKey: 'beethoven_fur_elise_practice_v1',
    shortLabel: 'Für Elise',
    title: 'Für Elise',
    subtitle: 'in A Minor · Bagatelle No. 25, WoO 59',
    composer: 'Ludwig van Beethoven',
    tempoMarking: 'Poco moto',
    scoreTempo: 126, // 3/8 eighth-note pulse (♪ = 126, ~42 dotted-quarter bars/min)
    totalMeasures: 103,
    renderMode: 'mei',
    meiPath: 'data/fur_elise.mei',
    excerptUnitLabel: 'Phrase & 1-Bar Excerpts',
    branchTitleLeft: 'SINGLE EXCERPTS · PHRASE & 1-BAR DRILLS',
    sections: [
      { value: 'Refrain A',  label: 'Refrain A — Poco moto in A Minor (mm. 1–22)' },
      { value: 'Episode B',  label: 'Episode B — F Major & 32nd-Note Flourishes (mm. 23–37)' },
      { value: 'Refrain A′', label: 'Refrain A′ — Main Theme Return (mm. 38–58)' },
      { value: 'Episode C',  label: 'Episode C — Dramatic Pedal, Arpeggios & Chromatic Scale (mm. 59–81)' },
      { value: 'Refrain A″', label: 'Refrain A″ — Final Return & Cadence (mm. 82–103)' },
    ],
    singleExcerpts: FUR_ELISE_SINGLE,
    combinedExcerpts: buildCombinedExcerpts(FUR_ELISE_SINGLE),
  },
};

export const DEFAULT_PIECE_ID = 'chopin-op25-no11';

export function formatMeasureRange(start, end) {
  return start === end ? `m. ${start}` : `mm. ${start}–${end}`;
}

export function getMeasuresInRange(start, end) {
  const arr = [];
  for (let m = start; m <= end; m++) arr.push(m);
  return arr;
}

export function findExcerptIndexForMeasure(piece, measureNum) {
  return piece.singleExcerpts.findIndex((ex) => measureNum >= ex.start && measureNum <= ex.end);
}

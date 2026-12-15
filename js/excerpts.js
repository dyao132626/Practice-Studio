// Chopin Étude Op. 10 No. 1 — Musical Excerpt Definitions (79 measures)
// 38 single practice excerpts + 37 combined consecutive fluidity excerpts

export const PIECE_META = {
  id: 'chopin-op10-no1',
  title: 'Étude in C Major',
  opus: 'Op. 10, No. 1',
  composer: 'Frédéric Chopin',
  tempoMarking: 'Allegro',
  scoreTempo: 176, // Printed metronome mark in score (quarter = 176); set to null if a piece has no printed tempo
  totalMeasures: 79,
};

export const SINGLE_EXCERPTS = [
  { id: 'ex-1',  index: 0,  start: 1,  end: 2,  section: 'Exposition',    label: 'C major opening' },
  { id: 'ex-2',  index: 1,  start: 3,  end: 4,  section: 'Exposition',    label: 'F / F#dim7' },
  { id: 'ex-3',  index: 2,  start: 5,  end: 6,  section: 'Exposition',    label: 'G – G# – A sequence' },
  { id: 'ex-4',  index: 3,  start: 7,  end: 8,  section: 'Exposition',    label: 'G7 dominant wave' },
  { id: 'ex-5',  index: 4,  start: 9,  end: 10, section: 'Exposition',    label: 'C major reprise' },
  { id: 'ex-6',  index: 5,  start: 11, end: 12, section: 'Exposition',    label: 'A7 → Dm transition' },
  { id: 'ex-7',  index: 6,  start: 13, end: 14, section: 'Exposition',    label: 'D minor wave' },
  { id: 'ex-8',  index: 7,  start: 15, end: 16, section: 'Exposition',    label: 'C / G pedal' },
  { id: 'ex-9',  index: 8,  start: 17, end: 18, section: 'Exposition',    label: 'A minor → D7' },
  { id: 'ex-10', index: 9,  start: 19, end: 20, section: 'Exposition',    label: 'D7 → G major' },
  { id: 'ex-11', index: 10, start: 21, end: 22, section: 'Exposition',    label: 'G major → E7' },
  { id: 'ex-12', index: 11, start: 23, end: 24, section: 'Exposition',    label: 'A minor → D7' },
  { id: 'ex-13', index: 12, start: 25, end: 26, section: 'Exposition',    label: 'G major cadence' },
  { id: 'ex-14', index: 13, start: 27, end: 28, section: 'Development',   label: 'G7 modulation' },
  { id: 'ex-15', index: 14, start: 29, end: 30, section: 'Development',   label: 'C7 → F minor (Eb)' },
  { id: 'ex-16', index: 15, start: 31, end: 32, section: 'Development',   label: 'F minor → Bb7' },
  { id: 'ex-17', index: 16, start: 33, end: 34, section: 'Development',   label: 'Eb7 / Ab crescendo' },
  { id: 'ex-18', index: 17, start: 35, end: 36, section: 'Development',   label: 'F#dim7 → G#dim7' },
  { id: 'ex-19', index: 18, start: 37, end: 38, section: 'Development',   label: 'E7 → A minor' },
  { id: 'ex-20', index: 19, start: 39, end: 40, section: 'Development',   label: 'A minor → D7' },
  { id: 'ex-21', index: 20, start: 41, end: 44, section: 'Climax',        label: '4-bar sequential crescendo' },
  { id: 'ex-22', index: 21, start: 45, end: 46, section: 'Climax',        label: 'Forte climax descent' },
  { id: 'ex-23', index: 22, start: 47, end: 48, section: 'Climax',        label: 'Dominant preparation' },
  { id: 'ex-24', index: 23, start: 49, end: 50, section: 'Recapitulation', label: 'C major recapitulation' },
  { id: 'ex-25', index: 24, start: 51, end: 52, section: 'Recapitulation', label: 'F / F#dim7' },
  { id: 'ex-26', index: 25, start: 53, end: 54, section: 'Recapitulation', label: 'G – G# – A sequence' },
  { id: 'ex-27', index: 26, start: 55, end: 56, section: 'Recapitulation', label: 'G7 dominant wave' },
  { id: 'ex-28', index: 27, start: 57, end: 58, section: 'Recapitulation', label: 'C major reprise' },
  { id: 'ex-29', index: 28, start: 59, end: 60, section: 'Recapitulation', label: 'A7 → Bb7 shift' },
  { id: 'ex-30', index: 29, start: 61, end: 62, section: 'Recapitulation', label: 'D minor wave' },
  { id: 'ex-31', index: 30, start: 63, end: 64, section: 'Recapitulation', label: 'F#dim7 → G7' },
  { id: 'ex-32', index: 31, start: 65, end: 66, section: 'Recapitulation', label: 'E7 → A minor' },
  { id: 'ex-33', index: 32, start: 67, end: 68, section: 'Recapitulation', label: 'D7 → G7' },
  { id: 'ex-34', index: 33, start: 69, end: 70, section: 'Recapitulation', label: 'Crescendo wave' },
  { id: 'ex-35', index: 34, start: 71, end: 72, section: 'Recapitulation', label: 'Pre-coda descent' },
  { id: 'ex-36', index: 35, start: 73, end: 74, section: 'Coda',          label: 'Coda — C pedal I' },
  { id: 'ex-37', index: 36, start: 75, end: 76, section: 'Coda',          label: 'Coda — C pedal II' },
  { id: 'ex-38', index: 37, start: 77, end: 79, section: 'Coda',          label: 'Final arpeggio & fermata' },
];

// 37 combined consecutive excerpts for practicing fluidity across seams
export const COMBINED_EXCERPTS = SINGLE_EXCERPTS.slice(0, -1).map((ex, i) => {
  const next = SINGLE_EXCERPTS[i + 1];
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

export function getMeasuresInRange(start, end) {
  const arr = [];
  for (let m = start; m <= end; m++) arr.push(m);
  return arr;
}

export function findExcerptIndexForMeasure(measureNum) {
  return SINGLE_EXCERPTS.findIndex((ex) => measureNum >= ex.start && measureNum <= ex.end);
}

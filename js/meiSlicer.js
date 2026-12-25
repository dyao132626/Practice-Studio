// Clean MEI XML Slicer for Verovio WASM
// Extracts any measure range (startMeasure..endMeasure) from an MEI piano score,
// automatically preserving the active RH/LH clefs at the slice boundary,
// prepending the anacrusis (m. 0) when starting at m. 1, preserving volta endings,
// and cleanly isolating Right Hand ('rh'), Left Hand ('lh'), or Both Hands ('both').

const MEI_NS = 'http://www.music-encoding.org/ns/mei';
const XML_NS = 'http://www.w3.org/XML/1998/namespace';

function getXmlId(el) {
  return el.getAttributeNS(XML_NS, 'id') || el.getAttribute('xml:id') || el.getAttribute('id') || '';
}

export class MeiScore {
  constructor(meiText) {
    const parser = new DOMParser();
    this.doc = parser.parseFromString(meiText, 'application/xml');
    if (this.doc.querySelector('parsererror')) {
      throw new Error('Invalid MEI XML file');
    }

    this.scoreDef = this.doc.getElementsByTagNameNS(MEI_NS, 'scoreDef')[0];
    this.entries = []; // { measureNum, node, endingAttrs, startClefs: { '1': {shape, line}, '2': {shape, line} } }

    // Initial clefs from scoreDef
    const curClefs = {
      '1': { shape: 'G', line: '2' },
      '2': { shape: 'F', line: '4' },
    };
    const staffDefs = this.scoreDef ? Array.from(this.scoreDef.getElementsByTagNameNS(MEI_NS, 'staffDef')) : [];
    for (const sd of staffDefs) {
      const sn = sd.getAttribute('n');
      if (sn && sd.getAttribute('clef.shape')) {
        curClefs[sn] = {
          shape: sd.getAttribute('clef.shape'),
          line: sd.getAttribute('clef.line') || (sd.getAttribute('clef.shape') === 'G' ? '2' : '4'),
        };
      }
    }

    // Walk all measures in document order, tracking active clefs before each measure
    const allMeasures = Array.from(this.doc.getElementsByTagNameNS(MEI_NS, 'measure'));
    for (const m of allMeasures) {
      const nAttr = m.getAttribute('n');
      const mNum = parseInt(nAttr, 10);
      if (Number.isNaN(mNum)) continue;

      const parent = m.parentElement;
      const isEnding = parent && parent.localName === 'ending';
      const endingAttrs = isEnding
        ? { n: parent.getAttribute('n') || '', lendsym: parent.getAttribute('lendsym') || '' }
        : null;

      this.entries.push({
        measureNum: mNum,
        node: m,
        endingAttrs,
        startClefs: {
          '1': { ...curClefs['1'] },
          '2': { ...curClefs['2'] },
        },
      });

      // Update running clef state from any inline <clef> inside this measure
      const staffs = Array.from(m.getElementsByTagNameNS(MEI_NS, 'staff'));
      for (const st of staffs) {
        const sn = st.getAttribute('n');
        if (!sn) continue;
        const inlineClefs = Array.from(st.getElementsByTagNameNS(MEI_NS, 'clef'));
        for (const c of inlineClefs) {
          const shape = c.getAttribute('shape');
          const line = c.getAttribute('line');
          if (shape) {
            curClefs[sn] = { shape, line: line || (shape === 'G' ? '2' : '4') };
          }
        }
      }
    }
  }

  slice(startMeasure, endMeasure, handMode = 'both') {
    const includePickup = startMeasure === 1;
    const selected = this.entries.filter(
      (e) =>
        (includePickup && e.measureNum === 0) ||
        (e.measureNum >= startMeasure && e.measureNum <= endMeasure)
    );
    if (selected.length === 0) {
      throw new Error(`No measures found for range ${startMeasure}-${endMeasure}`);
    }

    const firstClefs = selected[0].startClefs;
    const keepStaff = handMode === 'rh' ? '1' : handMode === 'lh' ? '2' : null;

    // Build a fresh minimal MEI document
    const outDoc = document.implementation.createDocument(MEI_NS, 'mei', null);
    const meiRoot = outDoc.documentElement;
    meiRoot.setAttribute('meiversion', '4.0.0');

    const meiHead = outDoc.createElementNS(MEI_NS, 'meiHead');
    const fileDesc = outDoc.createElementNS(MEI_NS, 'fileDesc');
    const titleStmt = outDoc.createElementNS(MEI_NS, 'titleStmt');
    const title = outDoc.createElementNS(MEI_NS, 'title');
    titleStmt.appendChild(title);
    fileDesc.appendChild(titleStmt);
    const pubStmt = outDoc.createElementNS(MEI_NS, 'pubStmt');
    fileDesc.appendChild(pubStmt);
    meiHead.appendChild(fileDesc);
    meiRoot.appendChild(meiHead);

    const music = outDoc.createElementNS(MEI_NS, 'music');
    const body = outDoc.createElementNS(MEI_NS, 'body');
    const mdiv = outDoc.createElementNS(MEI_NS, 'mdiv');
    const score = outDoc.createElementNS(MEI_NS, 'score');

    // Clone & adapt scoreDef
    const clonedScoreDef = outDoc.importNode(this.scoreDef, true);
    const staffDefs = Array.from(clonedScoreDef.getElementsByTagNameNS(MEI_NS, 'staffDef'));
    for (const sd of staffDefs) {
      const sn = sd.getAttribute('n');
      if (keepStaff && sn !== keepStaff) {
        sd.parentElement.removeChild(sd);
        continue;
      }
      if (sn && firstClefs[sn]) {
        sd.setAttribute('clef.shape', firstClefs[sn].shape);
        sd.setAttribute('clef.line', firstClefs[sn].line);
      }
    }
    // For single-hand mode, remove brace symbol so a single staff renders cleanly
    if (keepStaff) {
      const staffGrps = Array.from(clonedScoreDef.getElementsByTagNameNS(MEI_NS, 'staffGrp'));
      for (const sg of staffGrps) {
        if (sg.getAttribute('symbol') === 'brace') {
          sg.removeAttribute('symbol');
        }
      }
    }
    score.appendChild(clonedScoreDef);

    const section = outDoc.createElementNS(MEI_NS, 'section');

    // First pass: clone selected measures and collect all surviving xml:ids
    const clonedMeasures = [];
    const survivingIds = new Set();

    for (const entry of selected) {
      const mClone = outDoc.importNode(entry.node, true);

      // Remove unwanted staff in RH/LH isolation mode
      if (keepStaff) {
        const staffs = Array.from(mClone.getElementsByTagNameNS(MEI_NS, 'staff'));
        for (const st of staffs) {
          if (st.getAttribute('n') !== keepStaff) {
            st.parentElement.removeChild(st);
          }
        }
      }

      // Collect all surviving xml:ids inside remaining staffs
      const remainingStaffs = Array.from(mClone.getElementsByTagNameNS(MEI_NS, 'staff'));
      for (const st of remainingStaffs) {
        const id = getXmlId(st);
        if (id) survivingIds.add(id);
        for (const desc of st.getElementsByTagName('*')) {
          const did = getXmlId(desc);
          if (did) survivingIds.add(did);
        }
      }

      clonedMeasures.push({ entry, mClone });
    }

    // Second pass: prune control events referencing removed staffs or out-of-slice ids
    const CONTROL_TAGS = new Set([
      'slur', 'tie', 'hairpin', 'dynam', 'pedal', 'fermata', 'tempo', 'dir', 'octave', 'trill', 'arpeg',
    ]);

    for (const { entry, mClone } of clonedMeasures) {
      const children = Array.from(mClone.children);
      for (const ch of children) {
        if (!CONTROL_TAGS.has(ch.localName)) continue;

        if (keepStaff) {
          const stAttr = ch.getAttribute('staff');
          if (stAttr && !stAttr.split(/\s+/).includes(keepStaff)) {
            mClone.removeChild(ch);
            continue;
          }
        }

        const startId = (ch.getAttribute('startid') || '').replace(/^#/, '');
        const endId = (ch.getAttribute('endid') || '').replace(/^#/, '');
        if (startId && !survivingIds.has(startId)) {
          mClone.removeChild(ch);
          continue;
        }
        if (endId && !survivingIds.has(endId)) {
          // For slurs/ties/hairpins crossing slice boundary, drop cleanly
          mClone.removeChild(ch);
          continue;
        }
      }

      if (entry.endingAttrs) {
        const endingEl = outDoc.createElementNS(MEI_NS, 'ending');
        if (entry.endingAttrs.n) endingEl.setAttribute('n', entry.endingAttrs.n);
        if (entry.endingAttrs.lendsym) endingEl.setAttribute('lendsym', entry.endingAttrs.lendsym);
        endingEl.appendChild(mClone);
        section.appendChild(endingEl);
      } else {
        section.appendChild(mClone);
      }
    }

    score.appendChild(section);
    mdiv.appendChild(score);
    body.appendChild(mdiv);
    music.appendChild(body);
    meiRoot.appendChild(music);

    return new XMLSerializer().serializeToString(outDoc);
  }
}

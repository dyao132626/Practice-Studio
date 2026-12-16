# Chopin Études Practice Studio — Project Handoff

## 1. Overview & Deployment
- **App Folder:** `/Users/david/Desktop/Music Project/op10-no1-practice`
- **Live Site (GitHub Pages):** `https://dyao132626.github.io/Practice-Studio/`
- **GitHub Repo:** `https://github.com/dyao132626/Practice-Studio.git` (`main` branch, root `/`)
- **Stack:** Zero-build static web app (HTML5, CSS3, ES6 Modules) + Verovio WASM (Humdrum-enabled) + Web Audio API metronome + Supabase PostgREST cloud sync.
- **Standalone PDF Artifact:** `/Users/david/Desktop/Music Project/Chopin_Op10_No1_Practice_Excerpts.pdf` (38-page landscape PDF cropped from the Ekier Urtext PDF).

## 2. Included Pieces & Excerpt Philosophy
All digital scores are verified Fryderyk Chopin Institute (NIFC) Humdrum `.krn` files from `pl-wnifc/humdrum-chopin-first-editions`.

### Chopin — Étude Op. 25, No. 11 ("Winter Wind", A Minor)
- **Score:** `data/op25_no11.krn` (96 measures, 5 spines: `lh, lhfing, rh, rhfing, dynam`)
- **Score Target Tempo:** `♩ = 138` (*Allegro con brio*, `𝅗𝅥 = 69`)
- **Excerpts:** 92 conservative single excerpts (`mm. 1–2`, `mm. 3–4` Lento intro; **1 bar each** for `m. 5`–`m. 92`; `mm. 93–94`, `mm. 95–96`) + 91 Combined Fluidity Links (Both Hands only).
- **Scholarly Formal Sections:**
  - `Introduction` — Lento (`mm. 1–4`)
  - `Section A` — Main Theme in A Minor (`mm. 5–22`)
  - `Section B` — Modulatory Episode (`mm. 23–40`)
  - `Section B′` — LH Sextuplet Counterpoint (`mm. 41–60`)
  - `Retransition` — Dominant Surge (`mm. 61–68`)
  - `Section A′` — Return in A Minor (`mm. 69–82`)
  - `Coda` (`mm. 83–96`)

### Chopin — Étude Op. 10, No. 1 (C Major)
- **Score:** `data/op10_no1.krn` (79 measures, 4 spines: `lh, rh, rhfing, dynam`)
- **Score Target Tempo:** `♩ = 176` (*Allegro*)
- **Excerpts:** 38 single excerpts (mostly 2-bar ascending/descending pairs, plus 4-bar `mm. 41–44` and 3-bar `mm. 77–79`) + 37 Combined Fluidity Links (Both Hands only).
- **Scholarly Formal Sections:**
  - `Section A` — Opening Periods to V (`mm. 1–26`)
  - `Section B` — Sequential Modulations (`mm. 27–40`)
  - `Retransition` — Dominant Preparation (`mm. 41–48`)
  - `Section A′` — Tonic Return (`mm. 49–72`)
  - `Coda` (`mm. 73–79`)

## 3. Core Architecture
- `index.html` — 4-view SPA:
  1. **Home (`#view-home`):** Architectural split layout ("One bar at a time."), kinetic 3-phase animated SVG musical staff with 3D perspective tilt & spotlight, two live clickable piece cards, horizontal spec strip.
  2. **Practice Map (`#view-mindmap`):** Unified Studio Hub with topbar Piece Switcher, `● Cloud Synced` status pill, editable Target BPM, Reset button, breathing central orb with rotating orbit + gradient mastery ring, flowing SVG Bézier connectors to 4 mode cards (Both Hands, Right Hand Only, Left Hand Only, Both Hands · Fluidity).
  3. **Chapter Selector (`#view-selector`):** "Up Next" spotlight card, "Go to m." quick jump, "Focus Weakest" mode, and collapsible musical chapters (only 1 expanded at a time) with compact measure tiles.
  4. **Zen Practice Focus (`#view-practice`):** Minimal topbar (`← Measures`, `Practice Map`, `← mm. X →`), full-canvas engraved Verovio SVG scaled to `85%` (no zoom controls), floating bottom dock with **one tempo input per excerpt** + precision Web Audio metronome (`Space`, `L`, `Clean! +4 & Log`, quarter/eighth/sixteenth subdivisions, no Tap button).
- `js/pieces.js` — Piece registry, excerpt definitions, scholarly section labels.
- `js/kernSlicer.js` — Piece-agnostic Humdrum `.krn` slicer supporting 4- and 5-spine files, preserving mid-piece LH clef switches (`*clefG2`/`*clefF4`) and `*8va` spans, with `both`, `rh` (invisible `1ryy` LH rests preserving bass clef for cross-staff pickups), and `lh` (single bass staff + pedal) isolation.
- `js/metronome.js` — Web Audio API lookahead scheduler.
- `js/storage.js` — Progress engine with exact mastery weighting:
  - **Both Hands Excerpts:** `40%`
  - **Both Hands Fluidity:** `30%`
  - **Right Hand Excerpts:** `15%`
  - **Left Hand Excerpts:** `15%`
- `js/cloudSync.js` & `js/cloudConfig.js` — Supabase PostgREST sync (`practice_progress` table, `supabase_setup.sql`). Uses `apikey` header for new `sb_publishable_...` keys (only sends `Authorization: Bearer` for legacy `eyJ...` JWT keys).

## 4. Critical Technical & Design Invariants
1. **Verovio WASM:** Must use `https://verovio-script.humdrum.org/scripts/verovio-toolkit-wasm.js` (the standard `verovio.org` build omits Humdrum support). Wait for `onRuntimeInitialized` + non-empty `getVersion()`. Use `inputFrom: 'auto'`, `adjustPageWidth: true`, `svgViewBox: true`, `pageMarginLeft: 48` (prevents clipping the piano brace).
2. **Cache Busting for GitHub Pages:** Whenever editing CSS or JS, increment `?v=N` across `index.html` (`styles.css?v=N`, `app.js?v=N`), `js/app.js` (`storage.js?v=N`), `js/storage.js` (`cloudSync.js?v=N`), and `js/cloudSync.js` (`cloudConfig.js?v=N`).
3. **Design & Copy:** Airy white gallery minimalism with animated pastel corner auras and orbiting wireframe circles; plain, direct human copy with **no em dashes**.
4. **UI Constraints:** Call it **Practice Map** (not Mind Map); Fluidity is **Both Hands only**; **1 tempo per excerpt** (not per measure); **no Tap button**, **no zoom controls**, **no manual Import/Export buttons**.
5. **Deploying Updates:**
   ```bash
   cd "/Users/david/Desktop/Music Project/op10-no1-practice"
   git add .
   git commit -m "Describe change"
   git push
   ```

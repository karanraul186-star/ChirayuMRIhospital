# Project Analytics — Chirayu Hospital VR (`v1.7.0`)

Quantitative codebase, asset, architecture, audio, and quality-assurance analysis of `Chirayu_Hospital_Complete_Updated_v7 (3)`. All figures below were measured directly from the workspace files on disk.

---

## 1. Executive Summary

| Metric | Value | Notes |
| :--- | :--- | :--- |
| **Package Name / Version** | `chirayu-hospital-vr` `v1.7.0` | `Hospital_VR/package.json` |
| **Target Runtime** | Node.js `>= 20`, WebGL2, WebXR | Zero npm runtime dependencies |
| **Total Non-`.git` Files** | `140` files (`160.63 MB`) | `139` in `Hospital_VR/`, `1` in `Chirayu Hospital/` (`.gitattributes`) |
| **Application JS (`dist/*.js`)** | `46` ES modules (`3,090` lines, `287.4 KB`) | Excludes `dist/vendor/` |
| **Vendored Three.js** | Revision `180` (`2.06 MB`, `6` files) | `three.core.js`, `three.module.js`, addons & license |
| **3D Models & Split Geometry** | `150.71 MB` (`93.8%` of repo) | `hospital.part0–6` (`110.88 MB`) + 4 `.glb` files (`39.83 MB`) |
| **Voice Audio Library** | `53` `.mp3` files (`3.06 MB`) | `43` active lines in `voice-manifest.js` (`86` manifest keys) |
| **Automated Test Suite** | `8` `.mjs` / `.html` checks + `1` audit doc | `3/3` zero-dep Node unit tests passing locally |

---

## 2. Storage & File Type Distribution

Measured across all `139` files inside `Hospital_VR/` (`160.63 MB`):

| Extension | File Count | Total Size (MB) | Share of Project | Primary Contents |
| :--- | :---: | :---: | :---: | :--- |
| `.part0`–`.part6` | 7 | 110.88 | 69.0% | Chunked main hospital GLB (`6 × 16.00 MB` + `14.88 MB`) |
| `.glb` | 4 | 39.83 | 24.8% | `brain-anatomy.glb`, `mri-exploded.glb`, `waiting-sofas.glb`, `table.glb` |
| `.png` | 2 | 4.10 | 2.6% | `brain-wall-chart.png` (`2.87 MB`), `mri-patient-preparation.png` (`1.23 MB`) |
| `.mp3` | 53 | 3.06 | 1.9% | Pre-rendered dialogue audio across 6 role buckets |
| `.js` | 51 | 2.34 | 1.5% | `46` app modules (`287.4 KB`) + `5` vendored Three.js JS files (`~2.06 MB`) |
| `.jpg` | 2 | 0.35 | 0.2% | Reference MRI slices (`brain-t1-10.jpg`, `brain-t1-21.jpg`) |
| `.mjs` | 8 | 0.02 | <0.1% | `server.mjs` + `7` test scripts in `tools/` |
| `.html` | 3 | 0.02 | <0.1% | `dist/index.html` + `2` regression/review fixtures in `tools/` |
| `.json` / `.css` / `.txt` / `.md` / `.bat` | 9 | 0.03 | <0.1% | Config, manifests, styling, docs, Windows launcher |

### 3D Asset Inventory (`Hospital_VR/dist/assets/`)

| Asset | Size (MB) | Purpose |
| :--- | :---: | :--- |
| `hospital.part0`–`hospital.part6` (`hospital.json`) | 110.88 | Main hospital building, reception, waiting room, consultation & MRI rooms (`116,267,252` bytes) |
| `brain-anatomy.glb` | 21.10 | Interactive 3D brain model for the MRI-room corner table report |
| `mri-exploded.glb` | 15.97 | Disassemblable MRI scanner with 14 annotated hardware parts |
| `waiting-sofas.glb` | 2.74 | Facing waiting-room sofas providing 6 usable seats |
| `table.glb` | 0.02 | `MRI_Corner_Table` supporting the 3D brain report |

> **Engineering Insight:** Chunking the `110.88 MB` hospital GLB into seven `≤ 16 MB` parts (`hospital.part0`–`part6`) allows static hosts with per-file size limits (such as GitHub/CDN tiers) to serve the asset while `app.js` streams progress (`0–95%`) using `ReadableStream` before parsing via `GLTFLoader.parseAsync`.

---

## 3. Codebase Architecture & Module Metrics

`Hospital_VR/dist/` contains **46 ES modules** (`3,090` lines, `287.4 KB`). Several modules were compactly formatted/minified during iterative releases (e.g., `app.js` is `114` lines at `27.8 KB`; `reception.js` is `207` lines at `28.5 KB`), while `brain-report.js` (`807` lines, `39.0 KB`) and `narrator.js` (`309` lines, `10.7 KB`) remain expanded.

### Largest Modules by Byte Size

| Module | Bytes | Lines | Responsibility |
| :--- | :---: | :---: | :--- |
| `brain-report.js` | 39,025 | 807 | Table-mounted 3D brain report, 8 categories, 15 anatomy descriptions, slicing frame, ray/mouse/XR input |
| `reception.js` | 28,519 | 207 | Reception & doctor dialogue state machine, `WaitingArea_WallDisplay`, 2048px canvas UI mesh, DOM fallback |
| `app.js` | 27,828 | 114 | Scene initialization, chunked GLB loader, lighting, doors, collision, PC/XR locomotion, render loop |
| `mri-controller.js` | 15,944 | 66 | Coordinates MRI prep checklist, 3-screen bank, audio, effects, and narration |
| `voice-manifest.js` | 13,883 | 90 | Lookup table mapping dialogue strings to bundled `.mp3` assets |
| `mri-workstation.js` | 12,851 | 102 | *Legacy/Unreferenced* single-workstation MRI UI (`createMRIWorkstation`) |
| `mri-three-screens.js` | 12,787 | 102 | Active 3-screen control-room canvas renderer (`2048×1152` per screen) & region hit testing |
| `character-ui.js` | 11,743 | 146 | Shared spatial UI painter, keyboard layout, character bounds & furniture-aware panel placement |
| `narrator.js` | 10,665 | 309 | Speech synthesis (`Doctor` male preference), bundled MP3 playback, `/api/tts` fallback, Web Audio chimes |
| `mri-part-labels.js` | 8,538 | 84 | Instanced 1–14 numbered marker atlas & selected-part info panel for exploded MRI |

### Subsystem Breakdown (Active vs. Legacy)

1. **Core Runtime & Rendering (`app.js`, `render-budget.js`, `render-fixes.js`, `navigation.js`, `roomscale-collision.js`, `teleport-path.js`)**
   - Uses `RoomEnvironment` PMREM (`scene.environmentIntensity = 0.30`), 1 `HemisphereLight`, and 5 `PointLight` instances tuned for standalone VR frame rates (`72 Hz` target when supported).
   - `render-budget.js` keeps baseline XR framebuffer scale at `1.0×` (`0.85×` Performance, `1.2×` High before session start—never resizing mid-session) and dynamically adjusts foveation between `0.25` and `0.65`, hard-capping at `0.25` whenever `readingUI()` is true.
   - `app.js` also registers optional WebMCP page tools (`hospital_status`, `reset_hospital_position`) via `document.modelContext?.registerTool`.
2. **Hospital Environment Patches (`hospital-floor.js`, `hospital-sign.js`, `frameless-glass.js`, `mri-room-size.js`, `mri-placement.js`, `mri-panel-repair.js`, `mri-panel-triangles.js`, `mri-materials.js`, `reception-decor.js`, `reception-eyes.js`, `reception-look.js`, `reception-material.js`, `room-door-style.js`, `waiting-sofas.js`, `fans.js`, `brain-wall-chart.js`, `preparation-poster.js`)**
   - Procedural/patch modules modify the base GLB scene at load time: replacing old waiting chairs with 2 facing sofas (6 seats), extending the MRI room, repairing scanner panels with rectangular geometry, centering MRI equipment, adding `MRI_Corner_Table`, converting observation glass to frameless, styling doors, and freezing static matrices (`matrixAutoUpdate = false`).
3. **Patient Journey & Gating (`visit-gates.js`, `reception-state.js`, `consultation.js`, `seating.js`)**
   - Enforces progressive visit stages (`reception` → `waiting` [20s countdown] → `consultation` [4 steps, seated check via `/^Consult(?:.*Chair.*_Seat|StoolSeat)$/`] → `mri_preparation` [5 steps] → `mri_scanning` [`5s + 25s + 5s`] → `mri_images` → `journey_complete`).
4. **3D Brain Report & Mesh Slicing (`brain-report.js`, `brain-section.js`, `brain-section-worker.js`, `brain-viewer.js`)**
   - `ANATOMY_DETAILS` covers `15` anatomical structures across `8` categories (`Cerebral cortex`, `White matter`, `Ventricles`, `Hippocampus`, `Basal ganglia`, `Thalamus / diencephalon`, `Cerebellum`, `Brainstem`).
   - `sectionContours()` intersects actual triangle edges along `Axial`, `Sagittal`, or `Coronal` planes inside `brain-section-worker.js`, gracefully falling back to synchronous execution if Worker creation fails.
5. **Unreferenced / Legacy Modules Detected**
   - `mri-workstation.js` (`12,851` bytes), `patient-ui.js` (`7,744` bytes), and `patient-state.js` (`2,067` bytes, imported only by `patient-ui.js`) are not imported by `app.js` or any active runtime path. They total `22,662` bytes (`~22.1 KB`) of residual code from earlier iterations.

---

## 4. Audio & Voice Analytics

### Pre-Rendered MP3 Assets (`53` files, `3.06 MB`)

| Speaker / Folder | Files | Size (KB) | Runtime Status |
| :--- | :---: | :---: | :--- |
| `doctor_male/` | 10 | 1,352.3 | **Active** fallback for Doctor lines in `voice-manifest.js` |
| `doctor_*` (root) | 10 | 670.9 | **Superseded** in `voice-manifest.js` (still referenced by `assets/audio/voice-manifest.json`) |
| `receptionist_*` | 11 | 438.6 | **Active** in `voice-manifest.js` |
| `technologist_*` | 8 | 353.2 | **Active** in `voice-manifest.js` |
| `patient_*` | 13 | 285.6 | **Active** in `voice-manifest.js` |
| `system_*` | 1 | 28.3 | **Active** in `voice-manifest.js` |

### Voice Resolution & Manifest Notes
- `dist/voice-manifest.js` maps **86 keys** (43 lines keyed both with and without `"Role:"` prefix) to **43 unique `.mp3` files** (`doctor_male/` for all 10 doctor lines).
- `dist/assets/audio/voice-manifest.json` has the same 86 keys/43 targets, but still points Doctor lines to the older root `doctor_*.mp3` files rather than `doctor_male/`. At runtime, `narrator.js` imports `dist/voice-manifest.js`, so users hear `doctor_male/` when falling back from Web Speech API.
- **Speech Priority for `Doctor` Role (`narrator.js`):**
  1. English male system voice via `window.speechSynthesis` (ranking `Natural` / `Online` voices first, e.g., Guy, Ryan, Andrew, Christopher, David, Mark, Daniel, Alex, George, James, Arthur, Thomas, Ravi, Prabhat) at `pitch = 1`.
  2. Bundled MP3 recording from `VOICE_MANIFEST` (`doctor_male/`).
  3. Node server `/api/tts` proxy (`translate.google.com/translate_tts` — capped at 190 chars, requires internet access, unavailable on static hosting).
  4. Timer fallback (`max(1400ms, line.length × 40ms)`).

---

## 5. Server & Security Profile (`Hospital_VR/server.mjs`)

- **Protocol & Binding:** HTTP on `0.0.0.0` (default port `3000`, configurable via `PORT`, `--port`, or `--auto-port`).
- **Headers:** Sets `Accept-Ranges: bytes`, `Cache-Control: no-store`, `Access-Control-Allow-Origin: *`, and `Permissions-Policy: xr-spatial-tracking=(self)`.
- **Path Traversal Guard:** Resolves paths against `dist/` (`p !== root && !p.startsWith(root + path.sep)` → `403 Forbidden`).
- **Streaming:** Supports HTTP `206 Partial Content` byte-range requests (critical for large `.part*`/`.glb` and media seeking) and `HEAD` requests.

---

## 6. Verification & QA Audit (`Hospital_VR/tools/`)

Executed on **Windows (`Node.js v24.19.0`)** during this analysis:

| Check File | Type | Local Result | Environment Requirements & Notes |
| :--- | :--- | :---: | :--- |
| `tools/test-vr-audio.mjs` | Node unit test | **PASS** | Verifies audio cancellation, stale callback isolation, and clean stop/resolve |
| `tools/test-vr-budget.mjs` | Node unit test | **PASS** | Verifies `1.0×` baseline XR scale, `1.2×` high pre-session scale, no mid-session resize, `0.25` reading foveation cap |
| `tools/test-free-doctor-voice.mjs` | Node unit test | **PASS** | Verifies natural male voice selection, pitch `1`, synthesis error fallback, cancellation, and MP3 fallback |
| `tools/test-vr-screens.mjs` | Node canvas test | **Blocked locally** | Requires `process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES` (`@napi-rs/canvas`) and `/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf` |
| `tools/test-character-ui.mjs` | Node canvas + GLB test | **Blocked locally** | Same `@napi-rs/canvas` + Linux font path dependency; tests 76 UI cases & hospital seat placements |
| `tools/test-brain-report.mjs` | Node GLB + canvas test | **Blocked locally** | Same `@napi-rs/canvas` dependency + bare `'three'` import resolution in Node |
| `tools/check-waiting-sofas.mjs` | Node GLB geometry test | **Blocked locally** | Fails in Node with `ERR_MODULE_NOT_FOUND: 'three'` because `GLTFLoader.js` relies on the browser import map |
| `tools/vr-ui-review.html` | Browser fixture | Manual / Browser | Interactive Three.js raycast & XR UI test harness (copy into `dist/` to run) |
| `tools/registration-regression.html` | Browser fixture | Manual / Browser | PC & simulated XR registration regression harness |

Per `Hospital_VR/tools/VR-UI-VALIDATION.md`, headset-specific checks (stereoscopic rendering, Quest 3S text legibility, physical controller ergonomics, speaker playback, and live GPU frame rate) require testing on an actual XR headset over HTTPS.

---

## 7. Observations & Maintenance Opportunities

1. **Remove or Archive Unreferenced Legacy Files (~`693 KB` recoverable):**
   - `dist/mri-workstation.js`, `dist/patient-ui.js`, and `dist/patient-state.js` (`~22.7 KB`) are unused by `app.js`.
   - The `10` older root `dist/assets/audio/voices/doctor_*.mp3` files (`~670.9 KB`) are unused by `dist/voice-manifest.js`.
2. **Sync `voice-manifest.json` with `voice-manifest.js`:**
   - Update `dist/assets/audio/voice-manifest.json` Doctor paths to `doctor_male/` if external tools inspect the JSON manifest.
3. **Make `tools/*.mjs` Portable Outside Containerized CI:**
   - Replacing `CODEX_PRIMARY_RUNTIME_NODE_MODULES` and hardcoded `/usr/share/fonts/...` paths with standard `devDependencies` (or graceful skips) and a Node `--experimental-loader`/relative `three` import would allow all `7` automated `.mjs` checks to run cleanly on Windows/macOS/Linux developer machines.
4. **Clean Up Nested `Chirayu Hospital/` Directory:**
   - `Chirayu Hospital/` currently holds only `.git/` and `.gitattributes`, while the actual application and root git repository live at the top level and in `Hospital_VR/`.

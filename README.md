# Chirayu Hospital — Immersive WebXR & 3D MRI Walkthrough

An interactive 3D and WebXR (VR) hospital walkthrough built with **Three.js (r180)** and zero-dependency **Node.js (>= 20)** static/API serving. Visitors can explore Chirayu Hospital on a desktop PC (WASD + mouse) or inside a standalone VR headset (Meta Quest Browser with controller teleportation and spatial raycast UI), progressing through patient reception, waiting area countdown, seated doctor consultation, MRI safety screening, animated 35-second Brain MRI scanning, exploded MRI machine disassembly, and an interactive 3D anatomical brain report.

- **Version:** `1.7.0` (`Hospital_VR/package.json`) — Automatic VR reception registration (`17 November 2026`) & table-only 3D brain report (`9 November 2026`)
- **Live Hosted Link:** https://chirayu-mri-r12-karan.vdcakaran.chatgpt.site
- **Runtime Dependencies:** None (`npm install` and build steps are not required; Three.js r180 is vendored in `Hospital_VR/dist/vendor/`)

> **Educational Simulation Disclaimer:** All patient records, screening checklists, synthetic/sample MRI slices, and 3D anatomical models in this project are strictly educational simulations. They do not represent real clinical imaging, diagnosis, or medical clearance.

---

## Key Features

1. **Dual-Mode Navigation (PC & WebXR VR)**
   - **Desktop PC:** Pointer-lock first-person movement (`WASD` / Arrow keys, `Shift` sprint, mouse look, `E` to interact, `F` to sit/stand, `R` to reset to reception).
   - **Immersive VR:** `local-floor` WebXR session with controller trigger teleportation arcs, right-thumbstick 30° (`π/6`) snap turning, roomscale collision clamping, haptic pulses, and adaptive foveation (`0.25`–`0.65`, capped at `0.25` when reading UI).
2. **Spatial Reception & Doctor Consultation (`reception.js`, `character-ui.js`, `consultation.js`)**
   - Automatic reception UI opening on approach in VR, with a 2048px-wide spatial canvas atlas cropped into panel and on-screen keyboard meshes.
   - Supports **New Patient Registration** (name, age, 10-digit phone) and **Appointment Verification**, persisted in `sessionStorage` (`chirayuHospitalVisit_v1`).
   - Unlocks restricted hospital doors (`Consult_Door`, `Control_Door`, `MRI_Scan_Door`) upon completion, displays a live 20-second countdown on `WaitingArea_WallDisplay`, and guides the visitor into the 4-step seated doctor consultation ending with a Brain MRI prescription.
3. **3-Screen MRI Control Room & Scan Simulation (`mri-controller.js`, `mri-three-screens.js`, `mri-state.js`)**
   - Three ceiling-mounted control-room displays (`2048×1152` canvas textures):
     - **Screen 1 — MRI Scan Control:** 5-step sequential safety & preparation checklist (`education`, `safety`, `metal`, `hearing`, `positioned`) with safety-hold blocking, Start/Stop/Emergency Stop/Reset controls, and a 35-second scan cycle (`5s` insertion, `25s` scan, `5s` withdrawal).
     - **Screen 2 — MRI Exploded View:** Loads `mri-exploded.glb` (`15.97 MB`), animates a 25-second disassembly/reassembly (`mri-disassembly.js`), and displays 14 numbered, ray-selectable MRI hardware part annotations (`mri-part-labels.js`).
     - **Screen 3 — Patient Information & 3D Report:** Patient summary, Axial/Sagittal/Coronal reference & schematic MRI slices, post-scan feedback, and launch button for the 3D Brain Report.
4. **Table-Only 3D Anatomical Brain Report (`brain-report.js`, `brain-section.js`, `brain-section-worker.js`)**
   - Displays `brain-anatomy.glb` (`21.10 MB`) on `MRI_Corner_Table` in the MRI room.
   - Supports 8 anatomical categories, 15 detailed structure descriptions (`ANATOMY_DETAILS`), transparency toggle, rotation/zoom controls, and a movable scanning frame that computes real-time mesh cross-section contours (`Axial`, `Sagittal`, `Coronal`) in a dedicated Web Worker with main-thread fallback.
5. **Spatial & Voice Audio System (`narrator.js`, `mri-audio.js`, `voice-manifest.js`)**
   - Doctor dialogue prefers a natural English male system voice via Web Speech API at natural pitch, falling back cleanly to bundled MP3 recordings (`assets/audio/voices/doctor_male/`), optional `/api/tts` proxy on the Node server, or synthesized Web Audio role chimes.
   - Spatialized HRTF Web Audio synthesis (`createMRIAudio`) generates the 75 Hz scanner hum, 155 Hz knocking pulses, and scan state cues.

---

## Repository Structure

```text
.
├── README.md                          # Project overview, setup, controls, and architecture
├── PROJECT_ANALYTICS.md               # Quantitative codebase, asset, audio, and QA metrics
├── Chirayu Hospital/
│   └── .gitattributes                 # LF normalization rules (nested git metadata)
└── Hospital_VR/
    ├── package.json                   # Package metadata & Node (>=20) scripts
    ├── server.mjs                     # Zero-dependency HTTP server (range requests + /api/tts)
    ├── START_WINDOWS.bat              # Windows one-click launcher (--auto-port --open)
    ├── READ_FIRST.txt                 # Release notes & hosting instructions
    ├── VERSION.txt                    # Latest milestone summary (17 Nov 2026)
    ├── dist/                          # Self-contained web app & deployable static root
    │   ├── index.html                 # Entry HTML with Three.js import map
    │   ├── style.css                  # Desktop HUD & modal styles
    │   ├── app.js                     # Main scene bootstrap, XR/PC loop, collision, doors
    │   ├── *.js                       # 46 ES modules (UI, MRI, brain report, audio, seating)
    │   ├── vendor/                    # Vendored Three.js r180 + GLTFLoader, RoomEnvironment
    │   └── assets/                    # Split hospital GLB (part0–part6), models, textures, MP3s
    └── tools/                         # Automated Node checks & browser UI validation fixtures
        ├── VR-UI-VALIDATION.md        # Validation report & headset verification notes
        └── test-*.mjs / *.html        # Unit tests and regression review pages
```

---

## Quick Start

### Prerequisites
- **Node.js 20+** (verified on `v24.19.0`)
- A modern WebGL2 browser (Chrome/Edge on PC; Meta Quest Browser over **HTTPS** for immersive VR)

### Run Locally on Windows
1. Open `Hospital_VR/` and double-click **`START_WINDOWS.bat`**.
   - Runs `node server.mjs --auto-port --open`, automatically picking a free port if `3000` is occupied and opening the browser.
   - Keep the terminal window open while using the application.

### Run via Terminal (Cross-Platform)
```bash
cd Hospital_VR
npm run dev
# Or specify a custom port:
npm run dev -- --port 3001
```
Then open `http://localhost:3000`. Do **not** open `dist/index.html` directly via `file://`—ES modules, Web Workers, and chunked GLB fetching require HTTP/HTTPS.

### Production / VR Headset Hosting
WebXR (`immersive-vr`) requires a **secure HTTPS context**, and `localhost` on a VR headset points to the headset itself rather than your PC.

- **Static Hosting:** Upload the entire contents of `Hospital_VR/dist/` as the site root (no build command). Ensure `dist/assets/` (including all seven `hospital.part0`–`hospital.part6` files and `hospital.json`) and `dist/vendor/` are preserved.
- **Node Hosting:** Run `npm start` inside `Hospital_VR/` behind an HTTPS reverse proxy (respects `process.env.PORT` and `--port`, supports HTTP `Range` requests, and enables `/api/tts` fallback).

---

## Controls Reference

| Mode | Action | Input |
| :--- | :--- | :--- |
| **PC** | Walk / Sprint | `W A S D` or Arrow keys / `Shift` |
| **PC** | Look around | Mouse (pointer lock) · `Esc` to release |
| **PC** | Interact / Focus MRI screen | `E` (or click while locked) |
| **PC** | Sit / Stand near sofa or chair | `F` |
| **PC** | Return to reception | `R` |
| **PC** | Brain slice axis (when focused) | `1` / `2` / `3` keys |
| **VR** | Teleport | Hold controller trigger to aim arc, release on teal ring |
| **VR** | Snap turn | Right thumbstick Left / Right |
| **VR** | Interact with UI / Doors / Buttons | Point laser & pull trigger |
| **VR** | Grab Brain scanning frame | Point at frame & hold trigger or grip (`squeeze`) |

---

## Verification & Testing

Test scripts live in `Hospital_VR/tools/`. Three standalone unit checks run directly in Node without external dependencies:

```bash
cd Hospital_VR
node tools/test-vr-audio.mjs
node tools/test-vr-budget.mjs
node tools/test-free-doctor-voice.mjs
```

Additional layout, screen, and asset checks in `Hospital_VR/tools/` (`test-character-ui.mjs`, `test-vr-screens.mjs`, `test-brain-report.mjs`, `check-waiting-sofas.mjs`) require `@napi-rs/canvas` / Linux font paths or `three` package resolution outside browser import maps, and `vr-ui-review.html` / `registration-regression.html` provide interactive browser verification fixtures. See [PROJECT_ANALYTICS.md](PROJECT_ANALYTICS.md) and [Hospital_VR/tools/VR-UI-VALIDATION.md](Hospital_VR/tools/VR-UI-VALIDATION.md) for full details.

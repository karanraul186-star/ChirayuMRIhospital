# VR presentation update

Desktop reception DOM construction, CSS layout, registration validation, consultation script, models, audio files and sofa geometry are retained. XR presentation uses the existing visit state, selected by `renderer.xr.isPresenting`.

Reception and consultation share a 2048-pixel-wide canvas atlas cropped into separate spatial panel and keyboard meshes. Fonts are painted at full resolution, with linear filtering, no mipmaps, up to 4x anisotropy, sRGB, unlit materials and depth testing. Layout uses constant logical coordinates for matching ray hitboxes. Content, hover and selection changes trigger texture uploads; idle frames do not.

Placement prefers the viewer's right side using character bounds/orientation and configurable offsets. Geometry and sight-line checks consider furniture, characters and room bounds. Panels reserve their maximum layout height and grow downwards from a stable top edge. Typical tested distances are 1.37–1.53m. The consultation stool requires a 1.88m fallback; one low reception eye position puts the separate keyboard at 2.01m to clear the counter. These fallbacks need actual headset review. Placement remains fixed after opening, including when the user turns their head.

High graphics already supports a 1.2x XR framebuffer on the next session. Baseline remains 1.0x; no unmeasured global resolution increase. Reading interfaces cap foveation at .25, while the existing performance adaptation remains available outside reading interactions.

## Completed checks

- `node tools/test-character-ui.mjs`: 76 layout cases, longest actual consultation lines, validation states, real hospital geometry, all consultation seats.
- `node tools/test-vr-screens.mjs`: MRI safety text/button separation, hitbox bounds and overlaps, idle texture suppression and desktop restoration.
- `node tools/test-vr-audio.mjs`: canceled audio cleanup and stale callback isolation.
- `node tools/test-vr-budget.mjs`: baseline/high resolution and foveation bounds.
- `node tools/check-waiting-sofas.mjs`: preserved sofas and environment transforms.
- JavaScript syntax checks and `git diff --check`.
- `tools/vr-ui-review.html`: browser fixture using actual Three.js raycasts and existing reception code, simulated XR state and mocked audio. Passed PC modal/validation, retained forms on session switches, world stability, registration auto-close, waiting, seated consultation, all four steps, prescription, keyboard trigger input, duplicate release prevention and unchanged-hover upload suppression. Copy it temporarily into `dist/` to run; exclude it from production.

## Not verified here

The cloud browser cannot initialize WebGL. Actual stereoscopic rendering, Quest 3S text clarity, physical controllers, speaker playback and frame rate have not been tested. Test the live site on the headset before treating these as verified. The browser fixture does not emulate headset rendering or measured GPU performance.

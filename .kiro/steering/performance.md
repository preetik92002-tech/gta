---
inclusion: always
---
# Performance & Rendering Guardrails

This game runs full-screen WebGL in Chrome/Edge on mixed student laptops. Always follow these rules:

## CSS & Compositor Rules
- **Never use `mix-blend-mode` (e.g., `overlay`)** on full-screen elements layered over the WebGL canvas — it forces costly full-screen blending/readbacks every frame.
- **Never animate `filter: blur(...)`, `left`, `top`, or `width`** for HUD/intro effects — animate `transform` and `opacity` only.
- **Never put repeating `radial-gradient` dot grids with `mask-image`** over the live WebGL viewport.
- Use `will-change: transform, opacity` on frequently animated overlays and hide offscreen elements with `display: none` or `opacity: 0; pointer-events: none` (so nothing peeks at viewport edges).

## Frame Loop & Three.js Rules
- **Never rebuild DOM `innerHTML` every frame.** Use dirty-checking (update only when text/value changes) and throttle non-critical HUD text to ~10 Hz.
- **Never redraw static 2D canvas layers every frame.** Pre-render once to an offscreen canvas (like `miniBg` for `#mini`) and blit with `drawImage()`.
- **Never run per-pixel CPU loops (`Math.random()` + `putImageData`) every frame** (film grain is generated once and flipped via CSS `transform`).
- Keep the **start screen (`introPhase === 'wait'`) lightweight**: `r.shadowMap.autoUpdate = false` (update once), skip NPC/tree/pickup updates, and throttle background GLB loading.
- Only call `cam.updateProjectionMatrix()` when `fov` or `aspect` actually changes meaningfully.
- Throttle `speechSynthesis` status polling (do not poll every single animation frame).
- Always clean up timers (`clearTimeout`/`clearInterval`), event listeners, and temporary DOM popups on shot change, pause, reset, or Back to Menu.

## Speech / Audio Rules
- Prefer `v.localService === true` offline voices over flaky cloud `Online (Natural)` voices in Microsoft Edge.
- Keep a fallback voice list and retry on `onerror` or stalled `onstart`.
- Keep active `SpeechSynthesisUtterance` referenced until `onend`/`onerror` to prevent garbage collection.
- Always unlock `speechSynthesis` and resume `AudioContext` synchronously inside a user click gesture.

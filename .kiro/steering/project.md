---
inclusion: always
---
# IIT BHAUTI — Project Rules (20-Team Parallel Development)

## Tech Stack
- Pure HTML5 + CSS3 + Vanilla JavaScript (ES Modules). **Do not add frameworks, bundlers, or npm dependencies** unless maintainers explicitly approve.
- **Three.js `0.160.0`** via import map CDN (`three`, `three/addons/`).
- **Web Audio API** for procedural music & SFX (zero sample files required).
- **Web Speech API** (`speechSynthesis`) for Hindi/Hinglish intro voice-over and NPC shouts.
- **Microsoft Rocketbox** `.low.glb` avatars (MIT) loaded via `assets/avatars/roster.json`.
- Local dev server: `node serve.mjs 5500` (avoid port `8080` if Windows returns `EACCES`).

## Parallel Team Guardrails
- **Scope edits strictly to the current task and team's owned files** (see `ARCHITECTURE.md` and `.github/CODEOWNERS`).
- **Never refactor, reformat, or rewrite unrelated sections** — 20 teams are pushing simultaneously and large diffs cause merge conflicts.
- **Never break existing game behaviors:**
  - Intro video uses speech-synced shots with smooth damped camera glide and focus slow-down on reveals.
  - Open World (`!hunter`): solid character collision; NPC bump says *"Dekh ke nahi chal pa raha/rahi, abhi nikalun teri hekdi!"* (gender-matched voice & player gender); guard bump says *"Beta aapki class kahan hai?"*.
  - Hunter Assassin (`hunter`): solid collision stays active; guard bumps trigger the original `SHOUTS` lines via `alertGuard()` (never Open World bump lines).
  - Controls: both `WASD` and Arrow keys work for walking and driving; `ShiftLeft`/`ShiftRight` run; `Space` jump/brake; top-bar **Pause** (`P`) and **Back** buttons.
- When changing JavaScript, verify syntax with `node --check` before finishing.
- Prefer `ARCHITECTURE.md` conventions when creating new modules (`src/core/`, `src/audio/`, `src/intro/`, `src/world/`, `src/characters/`, `src/gameplay/`, `src/ui/`, `src/data/`).

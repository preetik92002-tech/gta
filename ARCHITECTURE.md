# IIT BHAUTI — Architecture & 20-Team Guide

> **How to run locally:** Open a terminal in `iit-bhauti-web/` and run `node serve.mjs 5500` (or double-click `START_GAME.bat`), then visit `http://127.0.0.1:5500/campus.html`.

## 1. Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| **App Shell** | HTML5 + CSS3 + Vanilla ES Modules | No framework, no bundler, no `npm install` needed |
| **3D Engine** | **Three.js `0.160.0`** (jsDelivr import map) | `Sky`, `GLTFLoader`, `SkeletonUtils`, `mergeGeometries`, `MeshoptDecoder` |
| **3D Avatars** | **Microsoft Rocketbox** (MIT) `.low.glb` + animations | Loaded via `assets/avatars/roster.json` (Mixamo fallback) |
| **Audio** | **Web Audio API** | Procedural music, reverb, and SFX (zero audio sample files) |
| **Voice-Over** | **Web Speech API** (`speechSynthesis`) | Hindi/Hinglish intro narration & gender-matched NPC shouts |
| **HUD / Maps** | DOM overlays + HTML5 2D Canvas | Start screen, intro cards/subtitles, dirty-checked HUD, cached minimap, big map with `localStorage` pins |
| **Dev Server** | **Node.js** (`serve.mjs`) | Zero dependencies, `.glb` MIME type, `Cache-Control: no-store` |
| **AI Coding Tool** | **Kiro** | Repo-wide guardrails live in `.kiro/steering/` |

## 2. Current Codebase (`campus.html` Quick Map)

Right now, the entire game lives in `campus.html`. Until the modular split is finished, **only make minimal, scoped edits inside your assigned section** (see Kiro steering file `.kiro/steering/campus-html.md`).

| Section | Key Symbols |
|---|---|
| **1. Imports & State** | `$`, `introOn`, `introPhase`, `musicOn` |
| **2. Audio & SFX** | `AU`, `auInit`, `auStep`, `sfx`, `auSetVol` |
| **3. Voices & Intro Engine** | `pickVoice`, `unlockSpeech`, `SHOTS`, `buildTL`, `enterShot`, `cinFrame`, `startCin`, `endIntro` |
| **4. Scene & Lighting** | `scene`, `cam`, `r` (renderer), `hemi`, `sun`, `sky` |
| **5. Textures & Campus World** | `brickTex`, `flat`, `bld`, `hbld`, gate, roads, trees, cafes |
| **6. Characters & Collisions** | `person`, `player`, `car`, `guards`, `peds`, `isCharFemale`, `shout`, `npcBumpShout`, `resolveCharCollisions` |
| **7. Stealth & Combat** | `hunter`, `setMode`, `takedown`, `melee`, `startHeal`, `pickups` |
| **8. Cafes & Big Map** | `cafes`, order menu, `pins`, `drawBigMap` |
| **9. 3D Avatar Loaders** | `loadRocketbox`, `rbGlb`, `rbApply`, `populateSeats` |
| **10. UI, Controls & Pause** | `say`, `banner`, `setPaused`, `backToMenu`, `keydown`, `interact`, `reset` |
| **11. Main Game Loop** | `grainStep`, `ensureMiniBg`, `updateHud`, `drawMinimap`, `loop` |

## 3. Target Modular Layout (Phase 2 — After Freezing `main`)

To eliminate merge conflicts across 20 teams pushing simultaneously, split `campus.html` into domain-owned ES modules (still zero bundler needed):

```text
iit-bhauti-web/
├─ index.html              # Thin HTML shell + canvas + overlay containers
├─ styles/                 # base.css, intro.css, hud.css, menus.css
├─ src/
│  ├─ main.js              # Bootstrap + system registry loop
│  ├─ core/                # scene.js, state.js, events.js, input.js
│  ├─ audio/               # music.js, sfx.js, voice.js
│  ├─ intro/               # shots.js, cinematic.js
│  ├─ world/               # textures.js, buildings.js, interiors.js, gate.js, foliage.js
│  ├─ characters/          # person.js, player.js, npcs.js, guards.js, dogs.js, loaders.js
│  ├─ gameplay/            # collisions.js, combat.js, stealth.js, missions.js, vehicle.js
│  ├─ ui/                  # hud.js, minimap.js, bigmap.js, cafe.js, pause.js
│  └─ data/                # buildings.json, cafes.json, dialogues.json, shots.json
├─ assets/                 # avatars/, animations/ (binary GLBs)
├─ .kiro/steering/         # Shared Kiro rules loaded automatically for every team
├─ .github/                # CODEOWNERS + CI checks
└─ serve.mjs
```

### Decoupling Contracts for Simultaneous Teams
Once split, teams plug into two small APIs instead of editing `src/main.js` or `loop()`:
1. **System Registry:** `registerSystem({ name, update(dt), reset(), pause(isPaused) })`
2. **Event Bus:** `events.emit('player:bump', { entity, isGuard })` / `events.on(...)`
3. **JSON Data:** Move static lists (cafes, intro lines, NPC shouts, buildings) into `src/data/*.json`.

## 4. 20-Team Ownership Matrix (Suggested)

Fill in real GitHub usernames/handles and team leads before kickoff:

| Team | Domain / Zone | Target Path(s) |
|---|---|---|
| **Core Maintainers** | Architecture, `main.js`, `core/*`, PR merges | `index.html`, `src/main.js`, `src/core/`, `serve.mjs`, `.github/` |
| **Team 01** | Start screen & theme styling | `styles/base.css`, `styles/intro.css` |
| **Team 02** | Intro cinematic engine & camera | `src/intro/cinematic.js` |
| **Team 03** | Intro script, shots & subtitles | `src/data/shots.json`, `src/intro/shots.js` |
| **Team 04** | Synthesized music & ambience | `src/audio/music.js` |
| **Team 05** | SFX & collision audio | `src/audio/sfx.js` |
| **Team 06** | TTS voice system & dialogues | `src/audio/voice.js`, `src/data/dialogues.json` |
| **Team 07** | Procedural textures & sky/time-of-day | `src/world/textures.js`, `src/core/scene.js` |
| **Team 08** | Main gate, roads & perimeter | `src/world/gate.js` |
| **Team 09** | Academic blocks & Admin Tower | `src/world/buildings.js`, `src/data/buildings.json` |
| **Team 10** | Building interiors (classrooms, office, library) | `src/world/interiors.js` |
| **Team 11** | Trees, grass, benches & campus props | `src/world/foliage.js`, `assets/props/` |
| **Team 12** | Player avatar, animations & controls | `src/characters/player.js`, `src/core/input.js` |
| **Team 13** | Pedestrian NPCs & crowd behavior | `src/characters/npcs.js` |
| **Team 14** | Guards, patrol AI & guard dogs | `src/characters/guards.js`, `src/characters/dogs.js` |
| **Team 15** | 3D avatar loaders & optimization | `src/characters/loaders.js`, `assets/avatars/` |
| **Team 16** | Character/world collision & physics | `src/gameplay/collisions.js` |
| **Team 17** | Close combat, healing & pickups | `src/gameplay/combat.js` |
| **Team 18** | Hunter Assassin stealth mode | `src/gameplay/stealth.js` |
| **Team 19** | Vehicle physics & missions | `src/gameplay/vehicle.js`, `src/gameplay/missions.js` |
| **Team 20** | Cafes, HUD, minimap, big map & pause | `src/ui/*`, `styles/hud.css`, `styles/menus.css`, `src/data/cafes.json` |

## 5. Preserved Game Behaviors (Do Not Break)
- **Intro:** Speech-synced shot engine with smooth camera glide and slow-down on reveals; local TTS preferred with auto-fallback.
- **Open World (`!hunter`):** Solid character collision; NPC bump says *"Dekh ke nahi chal pa raha/rahi, abhi nikalun teri hekdi!"* (gender-matched voice & player gender); guard bump says *"Beta aapki class kahan hai?"*.
- **Hunter Assassin (`hunter`):** Solid collision stays on; guard bumps trigger the original `SHOUTS` lines via `alertGuard()` (NOT Open World bump lines).
- **Controls:** `WASD` **and** Arrow keys for walking/driving; `Shift` run; `Space` jump/brake; top-bar **Pause** (`P`) and **Back** buttons.
- **Start Screen & Loop Performance:** Single fast vignette (no dotted `mask-image`), no `mix-blend-mode: overlay` over WebGL, static pre-rendered film grain, cached offscreen minimap (`miniBg`), dirty-checked HUD (`hudCache`), and static shadows on the start screen.

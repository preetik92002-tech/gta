# IIT BHAUTI — Campus GTA (Parody Open-World Web Game)

A browser-based 3D parody open-world campus game built with **Three.js**, **Web Audio API**, **Web Speech API**, and **Microsoft Rocketbox** avatars — zero framework, zero bundler, and zero `npm install` required.

> **Disclaimer:** Fictional parody project. Not an official PSIT or IIT product.

---

## Features
- **Synced Cinematic Intro:** Speech-driven Hindi/Hinglish voice-over with live word-highlighted subtitles, damped camera glides, focus slow-down on reveals, and automatic local-voice fallback.
- **Two Game Modes:**
  - **Open World:** Explore campus, drive the car, visit cafes, complete Mission 01 (*The Document Heist*), and bump into students/guards with gender-matched voice reactions.
  - **Hunter Assassin (Stealth):** Night-time stealth mode with vision cones, silent takedowns (`F`), and guard alerts.
- **Controls:** `WASD` **or** Arrow keys (walk/drive), `Shift` (run), `Space` (jump/brake), `E` (interact/car/cafe), `M` (big map + saved pins), `P` (pause), `V` (FPP/TPP), `X` (swap shoulder), `T` (time of day), `N` (music), `J/K/L` (punch/slap/push), `Q` (chai-bandage heal), `H` (toggle Hunter mode).
- **Performance Optimizations:** Cached offscreen minimap, dirty-checked HUD, static GPU film grain, lightweight start screen with static shadows, and zero `mix-blend-mode` overlays.

---

## Quick Start (Clone & Run Locally)

### Prerequisites
- **[Node.js](https://nodejs.org/)** (v18+ recommended; no `npm install` needed)
- **Google Chrome** or **Microsoft Edge** (modern WebGL + Web Speech API support)
- **Git**

### Steps
1. **Clone the repository:**
   ```bash
   git clone https://github.com/mradul-grit/iit_bhauti.git
   cd iit_bhauti
   ```
2. **Start the local web server:**
   ```bash
   node serve.mjs 5500
   ```
   *(Or run `npm start` — on Windows you can also double-click `START_GAME.bat`, though port `5500` avoids `EACCES` errors that sometimes happen on port `8080`.)*
3. **Open the game in your browser:**
   ```text
   http://127.0.0.1:5500/index.html
   ```
   *(Visiting `http://127.0.0.1:5500/` or `/campus.html` also loads/redirects to `index.html`.)*

---

## Project Structure (Modular ES Modules)

```text
├─ index.html              # Thin HTML shell + canvas + overlay containers
├─ campus.html             # Redirects to ./index.html
├─ serve.mjs               # Zero-dependency local HTTP server (no-store + GLB MIME types)
├─ package.json            # Enables ES module mode for node --check
├─ styles/
│  ├─ base.css             # Layout, start screen, buttons, vignette, grain
│  ├─ intro.css            # Cinematic bars, cards, subtitles, popups, license card
│  ├─ hud.css              # Gameplay HUD, minimap, Pause/Back bar, help
│  ├─ menus.css            # Cafe menu & big map overlay
│  └─ theme.css            # Forest-green & gold theme overrides
├─ src/
│  ├─ main.js              # Bootstraps modules & runs requestAnimationFrame loop
│  ├─ core/                # dom.js, state.js (shared S state), scene.js
│  ├─ audio/               # audio.js (Web Audio synth/SFX), voice.js (TTS & shouts)
│  ├─ intro/               # cinematic.js (synced intro engine)
│  ├─ world/               # campus.js (textures, buildings, interiors, trees, collision)
│  ├─ characters/          # person.js, entities.js, loaders.js
│  ├─ gameplay/            # gameplay.js (stealth, combat, healing, pickups)
│  └─ ui/                  # cafes.js, bigmap.js, controls.js, hud.js
├─ assets/                 # Microsoft Rocketbox avatars & animations (binary GLBs)
├─ .kiro/steering/         # Shared Kiro AI coding rules (loaded automatically)
├─ .github/                # CODEOWNERS, PR/Issue templates, CI workflow
├─ ARCHITECTURE.md         # Tech stack, module guide & 20-team ownership matrix
└─ CONTRIBUTING.md         # Branch, PR, Kiro & asset rules for 20 teams
```

---

## Contributing (20 Simultaneous Teams + Kiro)

1. Read **[ARCHITECTURE.md](./ARCHITECTURE.md)** to find your team's owned folder/module.
2. Read **[CONTRIBUTING.md](./CONTRIBUTING.md)** for branch naming, PR sizing, binary asset rules, and Kiro usage tips.
3. Open this repo in **Kiro** — `.kiro/steering/` rules load automatically for every team.
4. Always branch from latest `main`:
   ```bash
   git checkout -b team-XX/short-task-name
   ```
5. Push your branch and open a Pull Request. **Never push directly to `main`.**

---

## Recommended GitHub Settings (For Repo Admin)
After pushing this repo to GitHub, enable these under **Settings → Branches / General**:
1. **Protect `main`:**
   - Require a Pull Request before merging (**1+ approval** + **Require review from Code Owners**).
   - Require status check **`check`** (from `.github/workflows/check.yml`) to pass before merging.
   - Require branches to be **up to date** before merging (or enable **Merge Queue**).
   - Block force pushes and branch deletions.
2. **Pull Requests (Settings → General):**
   - Enable **Allow squash merging** (keeps history clean across 20 teams).
   - Enable **Automatically delete head branches** after merge.
3. **Update `.github/CODEOWNERS`:**
   - Replace `@org/maintainers` and `@org/team-01`…`@org/team-20` with your real GitHub team/user handles.

---

## Credits & Licenses
- Realistic human avatars: **Microsoft Rocketbox** (MIT License — see `assets/avatars/LICENSE-ROCKETBOX.md` and `assets/avatars/CREDITS.md`).
- 3D engine: **Three.js** (`0.160.0` via jsDelivr).

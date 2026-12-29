<div align="center">

# IIT BHAUTI — Campus GTA

### *"Placement ka sapna, attendance ka dard."*

A browser-based 3D parody open-world campus game built with **Three.js**, **Web Audio API**, **Web Speech API**, and **Microsoft Rocketbox** avatars — **zero framework, zero bundler, and zero `npm install` required.**

[![Three.js](https://img.shields.io/badge/Three.js-0.160.0-black?style=for-the-badge&logo=threedotjs)](https://threejs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=nodedotjs)](https://nodejs.org/)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-blue?style=for-the-badge)](#quick-start-run-locally)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](./LICENSE)

> **Disclaimer:** Purely fictional parody project. All characters, institutions, buildings, and events are works of fiction; any resemblance to real institutions or persons is coincidental.

<br/>

![IIT BHAUTI Gameplay Reel](docs/media/gameplay-reel.gif)

</div>

---

## Table of Contents

- [The Story — Mission 01: The Document Heist](#the-story--mission-01-the-document-heist)
- [Characters & Cast](#characters--cast)
- [Campus Map, Landmarks & Cafes](#campus-map-landmarks--cafes)
- [Gameplay Clips & Screenshots](#gameplay-clips--screenshots)
- [Controls](#controls)
- [Quick Start (Run Locally)](#quick-start-run-locally)
- [Repository Folder Guide (For Contributors)](#repository-folder-guide-for-contributors)
- [Contributing](#contributing)
- [License & Credits](#license--credits)

---

## The Story — Mission 01: *The Document Heist*

Welcome to **IIT BHAUTI** (Kanpur, Uttar Pradesh — Parody Campus). Here, dreams are huge, attendance is stuck at **62%**, assignment deadlines are always tomorrow (*"kal"*), and placements are strictly *Bhagwan bharose*.

### Act I — The Gate & The Avenue
You arrive at the **Main Gate** where ID card checks are pending and excuses are your best currency. Down the **Central Avenue**, students rush between morning lectures and afternoon assignments while **Canteen** stays stocked with ₹15 samosas and free campus politics.

### Act II — Admin Tower (Director's Office)
Towering over the center of campus is the restricted **Admin Tower**, where **Director Sahab** sits on duty. Locked inside his office is the **yellow attendance file** (`peeli file`)—the only document that can save your 62% attendance.

### Act III — The Heist & Escape (Open World)
1. Slip past the patrolling guards and enter **Admin Tower**.
2. Grab the **yellow file** (`E`) from Director Sahab's office.
3. Your **Wanted Level** spikes immediately—guards blow their whistles, bulldogs give chase, and sirens echo across campus.
4. Sprint on foot or hop into the **red car** (`E`), weave through campus, and reach the **green beacon at the Canteen** to deliver the file.
5. **Reward:** **+Rs.500** and free chai from *Canteen wale bhaiya*.

### Alternate Mode — *Hunter Assassin* (Night Stealth)
Press **`H`** anytime (or select `MODE: HUNTER ASSASSIN` on the Start Screen) to flip the campus to **23:00 night stealth**:
- Top-down tactical camera with **yellow guard vision cones**.
- Stay out of sight, sneak behind all **7 guards**, and execute silent takedowns (`F`).
- Eliminate all 7 guards for a **Clean Sweep** and **+Rs.1000**.

---

## Characters & Cast

| Character | Role | Details |
|---|---|---|
| **Chintu** | Male Protagonist | *Student \| Duelist of Deadlines* (`ID NO. 062-0000-0419`). 62% attendance, 0% plan, Specialist Ability: **Jugaad**. |
| **Chinki** | Female Protagonist | Selectable on the Start Screen (`CHARACTER: CHINTU / CHINKI`). Adapts intro narration, HUD, and NPC voice reactions. |
| **Director Sahab** | Antagonist (Off-screen) | Runs the restricted **Admin Tower** office guarding the yellow attendance file. |
| **Security Guards & Bulldogs** | Campus Patrol (7 units) | Stocky blue-uniformed guards (`Police_Male_01–07`, `Police_Female_01`, `Security_Male_01`, `Security_Female_01`) with whistles, batons, radios, and patrolling bulldogs. |
| **Campus Students** | 28 Roaming NPCs | `Male_Adult_01–10` & `Female_Adult_01–10` avatars walking campus roads; bumping into them triggers gender-matched Hinglish voice lines (*"Dekh ke nahi chal pa raha/rahi, abhi nikalun teri hekdi!"*). |
| **Canteen Wale Bhaiya** | Mission Ally | Awaits at the Canteen green beacon and serves free chai on Mission 01 completion. |

---

## Campus Map, Landmarks & Cafes

### Key Landmarks
- **Main Gate (`IN` / `OUT`)** — Spawn point, guard checkpoint, and red car parking.
- **Central Avenue** — Main road connecting the gate to the academic zone.
- **Academic Block A & B** + **Left / Right Wings** + **Rear Block A & B** — Solar-roofed academic buildings.
- **Admin Tower (Director's Office)** — Central restricted tower housing the Mission 01 file.
- **Central Library** — East-side study hall.
- **Helipad** & **Parking** — Open campus landmarks visible on the Big Map (`M`).

### Cafes & Mess (Press `E` at Counter)
Order food and drinks to restore **HP**, trigger **stamina boosts**, or stock up on **Chai-bandages (`Q`)**:

| Outlet | Menu Items & Effects |
|---|---|
| **Cafe 2004** | Chai (Rs.20, +1 Chai-bandage), Cold Coffee (Rs.50, 25s stamina boost), Maggi (Rs.40, +25 HP) |
| **Urban Brio** | Cold Coffee (Rs.60, 25s boost), Shake (Rs.70, 30s boost), Sandwich (Rs.50, +30 HP) |
| **Smocha** | Smocha Roll (Rs.60, +35 HP + boost), Samosa (Rs.15, +15 HP), Cold Drink (Rs.25, 15s boost) |
| **Nescafe (2 Outlets)** | Hot Coffee (Rs.25, 15s boost), Frappe (Rs.45, 25s boost), Maggi / Sandwich |
| **AC Canteen & Cafe** | Mission 01 drop-off beacon |
| **Hostel Mess** | Veg Thali (Rs.60, +50 HP), Aloo Paratha (Rs.30, +25 HP + boost), Gulab Jamun (Rs.20, +10 HP + boost) |

---

## Gameplay Clips & Screenshots

### Mode Switch Showcase (Open World → Big Map → Hunter Assassin)
<div align="center">

![Mode Switch Clip](docs/media/modes-clip.gif)

</div>

### Screenshot Gallery

| Start Screen | Synced Cinematic Intro |
| :---: | :---: |
| ![Start Screen](docs/media/start-screen.png) | ![Cinematic Intro](docs/media/intro-campus.png) |
| *Character (`Chintu`/`Chinki`) & mode selection* | *Speech-synced Hindi/Hinglish intro with location cards* |

| Open World Gameplay | Interactive Campus Big Map (`M`) |
| :---: | :---: |
| ![Open World](docs/media/open-world.png) | ![Big Map](docs/media/big-map.png) |
| *Third-person campus exploration, red car, & Mission 01 HUD* | *Full campus layout with `localStorage`-saved waypoint pins* |

| Hunter Assassin Night Stealth (`H`) |
| :---: |
| ![Hunter Assassin](docs/media/hunter-stealth.png) |
| *Top-down 23:00 stealth mode with yellow guard vision cones & silent takedowns (`F`)* |

---

## Controls

| Key / Input | Action |
|---|---|
| `WASD` / `Arrow Keys` | Walk / Drive car |
| `Shift` | Sprint |
| `Space` | Jump / Car brake |
| `Mouse` (Click canvas) | Mouse look / Camera orbit |
| `Scroll Wheel` | Camera zoom |
| `Right Mouse` | Aim zoom |
| `E` | Interact (enter/exit car, pick up/deliver file, open cafe menu, replay) |
| `F` | Silent takedown (Hunter Assassin mode) |
| `H` | Toggle Hunter Assassin night stealth mode |
| `J` / `Left Click` | Punch |
| `K` | Slap |
| `L` | Push |
| `Q` | Use Chai-bandage (heal + 4s immunity) |
| `V` | Toggle First-Person (FPP) / Third-Person (TPP) |
| `X` | Swap shoulder camera |
| `M` | Open / Close Big Map & drop waypoint pins (max 5, saved locally) |
| `T` | Cycle time of day |
| `N` | Toggle synthesized music |
| `P` / `Esc` | Pause / Resume |

---

## Quick Start (Run Locally)

### Prerequisites
- **[Node.js](https://nodejs.org/)** (v18+ recommended — no `npm install` needed)
- **Google Chrome** or **Microsoft Edge** (WebGL + Web Speech API)
- **Git**

### Steps
1. **Clone the repository:**
   ```bash
   git clone https://github.com/preetik92002-tech/iit_bhauti.git
   cd iit_bhauti
   ```
2. **Start the local web server:**
   ```bash
   node serve.mjs 5500
   ```
   *(Or run `npm start`. On Windows, you can also double-click `START_GAME.bat` to launch on port `8080`, though `5500` avoids `EACCES` errors on some Windows machines.)*
3. **Open in your browser:**
   ```text
   http://127.0.0.1:5500/index.html
   ```

---

## Repository Folder Guide (For Contributors)

The codebase uses **modular ES modules** with zero build step so any contributor can jump straight into a single domain folder:

```text
iit-bhauti-gta/
├── index.html                  # App shell: canvas, preloader, start screen, HUD & map overlays
├── campus.html                 # Lightweight redirect to ./index.html
├── serve.mjs                   # Zero-dependency Node HTTP server (no-store cache + .glb MIME types)
├── package.json                # Enables ES module mode ("type": "module") and `npm start`
├── START_GAME.bat              # Windows one-click launcher (starts server on :8080 & opens browser)
├── vercel.json                 # Vercel static deployment & header configuration
├── LICENSE                     # MIT License
├── ARCHITECTURE.md             # Deep-dive module guide, decoupling contracts & 20-team matrix
├── CONTRIBUTING.md             # Branching rules, Kiro workflow, binary asset rules & PR checklist
│
├── src/                        # Modular game source code (ES Modules)
│   ├── main.js                 # Bootstraps all systems, 15s preloader & requestAnimationFrame loop
│   ├── core/                   # Shared engine primitives
│   │   ├── dom.js              # DOM selector helper ($)
│   │   ├── scene.js            # Three.js Scene, PerspectiveCamera, WebGLRenderer, Sky, Sun & Fog
│   │   └── state.js            # Central mutable runtime state object (S)
│   ├── audio/                  # Procedural audio & voice synthesis
│   │   ├── audio.js            # Web Audio API synth music, reverb & SFX (zero audio files)
│   │   └── voice.js            # Web Speech API Hindi/Hinglish narration & gender-matched shouts
│   ├── intro/                  # Cinematic intro sequence
│   │   └── cinematic.js        # Speech-synced 7-shot intro engine, subtitles, cards & popups
│   ├── world/                  # 3D campus environment
│   │   └── campus.js           # Procedural textures, buildings, interiors, gate, trees & collision
│   ├── characters/             # Avatars, player & NPCs
│   │   ├── person.js           # Procedural fallback human mesh & limb animation
│   │   ├── entities.js         # Player, red car, Mission 01 file/beacon, guards, dogs & pedestrians
│   │   └── loaders.js          # Microsoft Rocketbox .glb loader, tinting & seated NPCs
│   ├── gameplay/               # Core mechanics
│   │   └── gameplay.js         # Hunter Assassin stealth, vision cones, melee combat, heal & pickups
│   └── ui/                     # Overlays, menus & controls
│       ├── hud.js              # Dirty-checked HUD, wanted stars, film grain & cached minimap
│       ├── bigmap.js           # Full-screen interactive campus map (M) with localStorage pins
│       ├── cafes.js            # Cafe/Mess ordering menus, buffs & handheld chai cup
│       └── controls.js         # Keyboard/mouse input, Pause/Back menu, interact (E) & reset
│
├── styles/                     # Modular CSS stylesheets
│   ├── base.css                # Layout, preloader, start screen, buttons, vignette & film grain
│   ├── intro.css               # Cinematic letterbox bars, location cards, subtitles & license card
│   ├── hud.css                 # Gameplay HUD, minimap, top Pause/Back bar & help overlay
│   ├── menus.css               # Cafe menu & big map overlay styling
│   └── theme.css               # Forest-green & gold theme overrides
│
├── assets/                     # Binary 3D assets (GLB + metadata)
│   ├── avatars/                # Microsoft Rocketbox .low.glb avatars, roster.json & MIT license
│   └── animations/             # Shared character animation clips & index.json
│
├── docs/                       # Documentation media
│   └── media/                  # Gameplay GIF reels & screenshots used in this README
│
├── .kiro/                      # Kiro AI coding steering rules
│   └── steering/               # project.md, performance.md, assets.md, campus-html.md, git-workflow.md
│
└── .github/                    # GitHub collaboration & CI setup
    ├── CODEOWNERS              # Team ownership rules
    ├── pull_request_template.md
    ├── ISSUE_TEMPLATE/         # bug_report.yml & team_task.yml
    └── workflows/              # check.yml CI validation
```

---

## Contributing

Contributions are welcome! Whether you are fixing a bug, adding a new cafe, improving stealth AI, or polishing UI:

1. Read **[ARCHITECTURE.md](./ARCHITECTURE.md)** to see how modules and decoupling contracts work.
2. Read **[CONTRIBUTING.md](./CONTRIBUTING.md)** for branch naming (`team-XX/short-task-name`), PR size limits, and binary `.glb` asset rules.
3. Open the repo in **Kiro** (optional) — `.kiro/steering/` rules load automatically.
4. Fork & create your feature branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```
5. Test **both** **Open World** and **Hunter Assassin** modes locally via `node serve.mjs 5500` with DevTools open (zero new console errors).
6. Commit your changes and open a Pull Request!

---

## License & Credits

- **License:** Distributed under the **MIT License** — see [LICENSE](./LICENSE) for details.
- **3D Human Avatars:** **Microsoft Rocketbox** (MIT License — see `assets/avatars/LICENSE-ROCKETBOX.md` and `assets/avatars/CREDITS.md`).
- **3D Engine:** **Three.js `0.160.0`** via jsDelivr.
- **Original Base Repo:** [mradul-grit/iit_bhauti](https://github.com/mradul-grit/iit_bhauti)

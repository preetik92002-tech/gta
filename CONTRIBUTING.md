# Contributing Guide (20 Simultaneous Teams Using Kiro)

## 1. Local Setup
1. Pull latest `main`.
2. Run the local server inside `iit-bhauti-web/`:
   ```bash
   node serve.mjs 5500
   ```
   *(Port `8080` may fail with `EACCES` on some Windows machines; `5500` is the recommended port.)*
3. Open `http://127.0.0.1:5500/campus.html` in Chrome or Edge.
4. Open the repo root in **Kiro** — Kiro will automatically load `.kiro/steering/*.md`.

## 2. Git Workflow (No Exceptions)
- **Never push directly to `main`.** Every change goes through a Pull Request.
- **Branch naming:** `team-XX/short-task-name` (example: `team-14/guard-patrol-fix`).
- **Keep PRs small & short-lived:** Target `< 300 lines` changed and merge within `1–2 days`.
- **Rebase before requesting review:**
  ```bash
  git fetch origin
  git rebase origin/main
  ```
- **Only touch files owned by your team** (see `ARCHITECTURE.md` and `.github/CODEOWNERS`).
- If you need a change in a shared file (`campus.html`, `src/core/*`, `src/main.js`, `serve.mjs`), ping the Core Maintainers before editing.
- **Enable GitHub Merge Queue** (or squash-merge sequentially after CI passes) when multiple teams merge at the same time.

## 3. Working Effectively with Kiro Across 20 Teams
- **Use Kiro Specs for every ticket** before coding so edits stay tightly scoped and easy to review.
- **Don't let Kiro rewrite whole files:** Prompt specifically for the function/section your team owns.
- **Keep steering files active:**
  - `.kiro/steering/project.md` (`always`) — project rules & stack
  - `.kiro/steering/performance.md` (`always`) — frame-rate guardrails
  - `.kiro/steering/campus-html.md` (`fileMatch`) — surgical rules for `campus.html`
  - `.kiro/steering/assets.md` (`fileMatch`) — binary `.glb` / `roster.json` rules
  - `.kiro/steering/git-workflow.md` (`manual`) — invoke with `#git-workflow` in Kiro chat

## 4. Binary Asset Rules
- Binary files (`.glb`, `.png`, `.webp`, `.mp3`, `.wav`) **cannot be merged** in Git.
- Prefix every new asset with your team ID: `assets/props/team11_bench.glb`.
- Never overwrite another team's asset or edit `assets/avatars/roster.json` without maintainer approval.
- Keep models low-poly and meshopt-compressed (match existing `.low.glb` sizes).

## 5. Before Opening a PR Checklist
- [ ] Only files relevant to your task were modified.
- [ ] No console errors in DevTools after refreshing with `Cache-Control: no-store`.
- [ ] Verified **both** modes if gameplay/NPC/guard code was touched: **Open World** and **Hunter Assassin (stealth)**.
- [ ] Verified **Pause** (`P`), **Back**, **WASD**, and **Arrow keys** still work if UI/input was touched.
- [ ] Checked **Start screen** still feels smooth (no `mix-blend-mode`, `filter: blur`, or per-frame shadow rebuilds).
- [ ] CI check (`.github/workflows/check.yml`) passes cleanly.
- [ ] Close extra game tabs while testing FPS (multiple live WebGL tabs compete for the GPU).

## 6. PR Description Template
```markdown
**Team:** Team XX
**Ticket / Feature:** Short description
**Files touched:** list files
**Verified:**
- [ ] Start screen smooth & no right-edge overlap
- [ ] Intro audio/subtitles (if touched)
- [ ] Open World mode
- [ ] Hunter Assassin mode
- [ ] Pause / Back / WASD / Arrow keys
```

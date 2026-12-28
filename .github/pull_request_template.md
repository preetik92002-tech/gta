## Team & Task
- **Team:** Team XX (replace)
- **Issue / Ticket:** #
- **Summary:** Briefly describe what changed and why.

## Scope Check (20-Team Parallel Rules)
- [ ] Only files owned by my team were modified (check `ARCHITECTURE.md` & `.github/CODEOWNERS`).
- [ ] No unrelated reformatting, refactors, or stray temp files.
- [ ] PR is small and focused (target `< 300` changed lines).
- [ ] New binary assets (`.glb`/`.png`/`.webp`) are prefixed with my team ID (e.g., `assets/props/teamXX_name.glb`).

## Verification
- [ ] Ran `node serve.mjs 5500` and checked `http://127.0.0.1:5500/index.html` with **no console errors**.
- [ ] **Start screen** still smooth (no `mix-blend-mode`, `filter: blur`, or right-edge overlap).
- [ ] **Intro video** audio & subtitles synced (if intro/audio was touched).
- [ ] **Open World mode** tested (NPC/guard bump voices intact if characters/collision were touched).
- [ ] **Hunter Assassin (stealth) mode** tested (legacy guard shouts intact if guards/collision were touched).
- [ ] **Pause (`P`), Back, `WASD`, and Arrow keys** work (if UI/controls were touched).
- [ ] CI check (`check`) passes.

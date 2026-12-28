---
inclusion: fileMatch
fileMatchPattern: "**/campus.html"
---
# Working Inside `campus.html` (Monolith Rules)

While the codebase is still in the single-file `campus.html` phase:
- Make **minimal, surgical edits** only inside the section relevant to the task (check the Quick Map comment at the top of `<script type="module">`).
- **Do NOT reformat unrelated lines** — it creates guaranteed merge conflicts across 20 teams.
- **Do NOT rename global/shared symbols** (`introOn`, `introPhase`, `hunter`, `playerKind`, `player`, `car`, `guards`, `peds`, `mapRects`, `AU`, `cin`, `keys`, `paused`, `setPaused`, `backToMenu`, `reset`).
- Keep `#topBar` (Pause/Back buttons) hidden on `body.pre` and `body.cin`.
- Keep `#agent` hidden on `body.pre` so it never peeks on the right border.
- Whenever modifying `campus.html`, run a syntax check on the extracted `<script type="module">` block using `node --check`.
- After editing, remind the user to refresh `http://127.0.0.1:5500/campus.html` (`serve.mjs` sends `Cache-Control: no-store`).

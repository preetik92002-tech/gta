---
inclusion: fileMatch
fileMatchPattern: "assets/**"
---
# 3D Assets & Manifest Rules

- Binary files (`.glb`, `.png`, `.webp`) **cannot be merged in Git**.
- Always add new team assets using a unique team prefix, e.g., `assets/props/team11_bench.glb`.
- Never delete, rename, or overwrite existing avatars/animations owned by another team.
- Do not modify `assets/avatars/roster.json` without maintainer approval — keep male/female/guard entries accurate because voice gender detection inspects `rbName` (`/female/i`).
- Keep new `.glb` files low-poly and meshopt-compressed to match existing `.low.glb` assets and preserve fast start-screen loading.
- Validate every modified `.json` file parses cleanly (`JSON.parse`).

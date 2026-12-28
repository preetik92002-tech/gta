---
inclusion: manual
---
# Git Workflow Runbook (Invoke with `#git-workflow` in Kiro)

1. Confirm the current branch is NOT `main`:
   ```bash
   git branch --show-current
   ```
   If on `main`, create a team-prefixed branch:
   ```bash
   git checkout -b team-XX/short-description
   ```
2. Sync with latest `main` before starting work:
   ```bash
   git fetch origin
   git rebase origin/main
   ```
3. Before committing, check `git status` and `git diff --stat`:
   - Confirm only files scoped to your ticket/team changed.
   - Confirm no accidental formatting churn or stray temp files exist.
4. Run local checks:
   - Syntax check on modified `.js`/`.mjs` files (and inline module script in `campus.html` if edited).
   - JSON validation on any modified `.json` files.
5. Push your branch and open a small Pull Request (target `< 300` changed lines):
   - Do not force-push shared branches.
   - Do not bypass CODEOWNERS or failing CI checks.

# X-Intel Cosmos

Read DESIGN.md for the full vision and PLAN.md for the implementation plan.

## Tech Stack
- Next.js 15 (App Router, TypeScript)
- D3.js (d3-force) + Canvas/WebGL
- Tailwind CSS v4
- better-sqlite3 for server-side DB reads

## DB Location
For development, use the local `x-intel.sqlite` in the project root.
Production path: `~/.openclaw/data/x-intel/x-intel.sqlite`
Configure via `X_INTEL_DB_PATH` env var.

## Workflow
1. Read DESIGN.md and PLAN.md thoroughly
2. Plan your approach — verify you understand each task
3. Implement task by task, verifying each before moving on
4. Commit after each working task

When completely finished, run:
openclaw system event --text "Done: X-Intel Cosmos v1 | Branch: feat/cosmos-v1 | Repo: Hugo-DL/x-intel-cosmos" --mode now

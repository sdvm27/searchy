# Searchy

Local job search and application tracker. **No sign-in** — everything stays in a SQLite file on your machine.

## Stack

- Next.js, Drizzle, SQLite (`data/app.db`)
- Free job feeds: Remotive, Arbeitnow, Remote OK
- Resume parsing (PDF/DOCX) and local fit scoring

## Setup

```bash
npm install
npm run db:push
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) — you land on the **Tracker** directly.

## Usage

1. **Profile** — upload resume, set location, salary, job feeds  
2. **Search** — query jobs, save to tracker  
3. **Tracker** — Kanban/table pipeline  

Data is stored under `data/app.db` (back it up if you care about history).

## Local-first

- No accounts, OAuth, or hosted user database — one implicit user (`local`) on this machine.
- Copy `data/app.db` (and any uploaded resume files if you add file storage later) to move or backup your tracker.
- Auth can be added later without changing the idea: the dashboard is still **your** rows in SQLite, keyed by `userId`.

## Notes

- Job feeds are mostly **remote / tech**; use URL import on Search for other listings.  
- Searches are **unlimited** locally (the old 20/day cap was for a hosted multi-user setup).

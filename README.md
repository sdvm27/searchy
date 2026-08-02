# Searchy

Local job search and application tracker. **No sign-in** — everything stays in a SQLite file on your machine.

## Stack

- Next.js, Drizzle, SQLite (`data/app.db`)
- Free job feeds: Remotive, Arbeitnow, Remote OK, and more
- Resume parsing (PDF/DOCX) and local fit scoring

## What you need

- **Node.js 20 LTS or newer** (includes `npm`)
- **Git** (to download the project)
- A terminal app (Terminal on Mac; PowerShell, Terminal, or **Git Bash** on Windows)

On Windows, Searchy uses **native SQLite bindings** (`better-sqlite3`). The first `npm install` may need **C++ build tools** (see [Windows troubleshooting](#windows-troubleshooting) below).

---

## Setup from scratch

### 1. Get the code

```bash
git clone https://github.com/sdvm27/searchy.git
cd searchy
```

If you downloaded a ZIP instead, unzip it and `cd` into the folder in your terminal.

### 2. Install Node.js and Git

#### macOS

1. Install **Xcode Command Line Tools** (needed to compile native npm packages):
   ```bash
   xcode-select --install
   ```
   If a dialog appears, click **Install** and wait until it finishes.

2. Install **Node.js LTS** (20 or newer):
   - Easiest: [https://nodejs.org](https://nodejs.org) — download the **LTS** macOS installer (`.pkg`), run it, accept defaults.
   - Or with [Homebrew](https://brew.sh) (after installing Homebrew):
     ```bash
     brew install node git
     ```

3. Confirm:
   ```bash
   node -v    # should print v20.x or higher
   npm -v
   git --version
   ```

#### Windows

1. Install **Git for Windows** (includes **Git Bash**, which behaves like the Mac terminal for the commands below):
   - [https://git-scm.com/download/win](https://git-scm.com/download/win)
   - During setup, “Git from the command line and also from 3rd-party software” is a good default.

2. Install **Node.js LTS** (20 or newer):
   - [https://nodejs.org](https://nodejs.org) — download the **LTS** Windows installer (`.msi`), run it, accept defaults (including “Automatically install necessary tools” if offered).

3. Open a **new** **PowerShell** or **Git Bash** window and confirm:
   ```bash
   node -v
   npm -v
   git --version
   ```

4. If `npm install` later fails with errors about **MSBuild**, **node-gyp**, or **Python**, install build tools (see [Windows troubleshooting](#windows-troubleshooting)).

### 3. Install dependencies and database

From the project folder (`searchy`):

```bash
npm install
```

Create the local data folder and apply the database schema:

**macOS or Git Bash (Windows):**

```bash
npm run db:push
```

**Windows PowerShell** (if `db:push` complains about `mkdir`):

```powershell
New-Item -ItemType Directory -Force -Path data
npx drizzle-kit push
```

### 4. Run the app

```bash
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) in your browser — you land on the **Tracker**.

Leave the terminal running while you use Searchy. Stop the server with `Ctrl+C`.

### 5. Production build (optional)

```bash
npm run build
npm start
```

Still opens on [http://127.0.0.1:3000](http://127.0.0.1:3000) (see `package.json` `dev` / hosting notes).

---

## Usage

1. **Profile** — upload resume, set location, salary, job feeds  
2. **Search** — query jobs, save to tracker  
3. **Tracker** — Kanban/table pipeline  

Data is stored under `data/app.db` (back it up if you care about history).

## Local-first

- No accounts, OAuth, or hosted user database — one implicit user (`local`) on this machine.
- Copy `data/app.db` to move or backup your tracker.
- Auth can be added later without changing the idea: the dashboard is still **your** rows in SQLite, keyed by `userId`.

## Windows troubleshooting

**`npm install` fails on `better-sqlite3`**

Install one of:

- **Visual Studio Build Tools** — [Build Tools for Visual Studio](https://visualstudio.microsoft.com/visual-cpp-build-tools/) → workload **“Desktop development with C++”**, or  
- Run (in an **Administrator** PowerShell), then restart the terminal:
  ```powershell
  npm install -g windows-build-tools
  ```
  (Older helper; Node’s Windows installer may already have prompted for similar tools.)

Then in the project folder:

```bash
npm install
```

**`mkdir -p` / `db:push` errors in PowerShell**

Use the PowerShell commands in [step 3](#3-install-dependencies-and-database), or run `npm run db:push` from **Git Bash**.

**Port 3000 in use**

Stop the other app using port 3000, or change the port in `package.json` (`dev` script) temporarily.

## Notes

- Job feeds are mostly **remote / tech**; use URL import on Search for other listings.  
- Searches are **unlimited** locally.  
- Optional: set `DATABASE_PATH` in a `.env` file if you want the SQLite file somewhere other than `./data/app.db` (see `.env.example` comments if present).

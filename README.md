# Jobsy Scraper 🔍

A personal **Job Aggregator & Scraper Dashboard** that pulls listings from multiple job sites automatically on an hourly cron schedule. No login required — built purely for personal use.

---

## Features

- **4 Live Scraper Sources** aggregated automatically every hour:
  - 🇮🇳 **Internshala** — Cheerio HTML scraper for Indian internships & jobs
  - 🌐 **Remotive API** — Public remote jobs JSON API (up to 50 listings)
  - 🇪🇺 **Arbeitnow API** — European & remote jobs public JSON API (up to 40 listings)
  - 🏠 **We Work Remotely** — RSS feed parser (up to 40 listings)
- **Manual trigger buttons** for each scraper engine with live console logs
- **Category tabs** — All, Tech, Design, Internships, Remote
- **Source filter** dropdown + keyword search
- **Expandable job cards** — Description, requirements, expiry date, Apply link
- **Manual job posting** — Add your own tracked listings
- **Auto-expiry** — Jobs auto-delete after 7–14 days; cleaned up every hour
- **Duplicate prevention** — Same job never inserted twice

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 19 + Vite + Tailwind CSS v4 + Framer Motion |
| Backend | Node.js + Express |
| Database | MongoDB (Atlas / Local / In-Memory fallback) |
| Scrapers | Axios + Cheerio (HTML), Public JSON APIs, RSS XML |

---

## Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/sudhanshu0716/Scraper.git
cd Scraper
```

### 2. Install dependencies

```bash
npm install          # root workspace
cd server && npm install
cd ../client && npm install
cd ..
```

### 3. Configure environment

Create `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/jobsy
JWT_SECRET=anysecretkey
GEMINI_API_KEY=          # optional — leave blank
```

> **No MongoDB?** The server automatically falls back to an **in-memory MongoDB** instance — no installation needed. Note: data resets on server restart.
>
> For persistence, use a free [MongoDB Atlas](https://cloud.mongodb.com) cluster and set `MONGO_URI` to your Atlas connection string.

### 4. Run

```bash
npm run dev   # starts both server (port 5000) and client (port 3000)
```

Open **http://localhost:3000** in your browser.

---

## Project Structure

```
Scraper/
├── server/
│   ├── index.js                   # Entry point + hourly cron sync
│   └── src/
│       ├── config/db.js           # MongoDB connection (Atlas / local / in-memory)
│       ├── models/Job.js          # Job schema with expiresAt field
│       ├── controllers/
│       │   └── jobController.js   # GET/POST/DELETE jobs with category mapping
│       ├── routes/api.js          # All public REST endpoints
│       └── services/
│           └── scraperService.js  # 4 scraper engines
└── client/
    └── src/
        ├── App.jsx                # Single-page scraper dashboard
        ├── context/JobContext.jsx # Shared state (fetch, trigger, delete)
        └── index.css              # Custom color theme
```

---

## API Endpoints

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/jobs` | Get all active jobs (supports `?search=`, `?category=`, `?source=`) |
| `POST` | `/api/jobs` | Add a job manually |
| `DELETE` | `/api/jobs/:id` | Delete a job |
| `POST` | `/api/admin/scrape/internshala` | Trigger Internshala scraper |
| `POST` | `/api/admin/scrape/remotive` | Trigger Remotive API |
| `POST` | `/api/admin/scrape/arbeitnow` | Trigger Arbeitnow API |
| `POST` | `/api/admin/scrape/weworkremotely` | Trigger We Work Remotely RSS |
| `POST` | `/api/admin/scrape/mock` | Generate mock fallback jobs |

---

## Color Palette

| Color | Hex | Usage |
|---|---|---|
| Teal | `#76ABAE` | Cards, active tabs, accent |
| Orange | `#FF5722` | CTA buttons, apply links |
| Dark Slate | `#303841` | Background, panels |
| Soft White | `#F5F5F5` | Text, borders |

---

## License

MIT — Personal use only.

# 🏛️ PolitIQ — AI Government & Political Intelligence Platform

> AI-native political intelligence for campaigns, governments, consultants, and journalists.

---

## 🚀 Quick Start

### 1. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Go to **SQL Editor** and run the entire contents of `sql/schema.sql`
3. Copy your **Project URL** and **anon public** key from Project Settings → API

### 2. Configure PolitIQ

Open `config.js` and replace the placeholders:

```js
window.POLITIQ_SUPABASE_URL      = "https://your-project.supabase.co";
window.POLITIQ_SUPABASE_ANON_KEY = "your-anon-key";
```

Or leave them blank and configure via the **Admin Portal** after first login.

### 3. Deploy

**Option A: Static hosting (Vercel, Netlify, GitHub Pages)**
- Upload the entire `politiq/` folder
- No build step needed — pure HTML/CSS/JS

**Option B: Local dev**
```bash
npm install
npm start
# → http://localhost:3000
```

**Option C: Vercel CLI**
```bash
npx vercel
```

### 4. Create Your Admin Account

1. Register at `/register`
2. In Supabase Dashboard → Table Editor → `profiles`:
   - Find your row and set `role` to `admin`
3. Sign back in and access the **Admin Portal**

### 5. Configure APIs

In Admin Portal → **API Config** tab, set:

| Service | Where to Get | What It Powers |
|---------|-------------|---------------|
| Supabase URL + Key | supabase.com → Settings → API | All data |
| OpenAI API Key | platform.openai.com | AI analysis, forecasts, debate prep |
| NewsAPI Key | newsapi.org | Live news feed |
| GNews Key | gnews.io | Backup news feed |
| Guardian API | open-platform.theguardian.com | Quality journalism feed |
| TextBee API Key | textbee.dev | SMS crisis alerts |
| TextBee Device ID | textbee.dev → Devices | SMS delivery |

---

## 📁 File Structure

```
politiq/
├── index.html          ← Main app shell (all screens)
├── config.js           ← Supabase + API constants
├── data.js             ← Supabase backend bridge
├── auth.js             ← Authentication layer
├── intelligence.js     ← AI Intelligence Engine
├── portal.js           ← Sign in / Register screens
├── dashboard.js        ← Main analyst dashboard
├── admin.js            ← Full admin portal
├── modules.js          ← Feature modules (9 modules)
├── app.js              ← Router + screen manager
├── package.json        ← Node config
├── sql/
│   └── schema.sql      ← Full Supabase schema
└── README.md           ← This file
```

---

## 🧠 Intelligence Modules

| Module | Description |
|--------|-------------|
| **Live Intelligence Feed** | Real-time news + narrative scoring |
| **Sentiment Analysis** | Multi-text sentiment tracking |
| **Debate Preparation** | AI debate briefs & rebuttals |
| **Influence Mapping** | Power broker & network analysis |
| **Crisis Response** | Instant response plans |
| **Opposition Analysis** | Attack pattern detection |
| **Narrative Forecasting** | 48-hour trajectory prediction |
| **Briefing Generator** | Auto classified-style briefings |
| **SMS Alerts** | TextBee crisis notifications |

---

## 🔑 Admin Portal

Access via Dashboard → **Admin Portal** (admin role required)

**Tabs:**
- **Overview** — Platform stats, API status
- **API Config** — All API keys + TextBee (encrypted in Supabase)
- **Users** — Manage roles, plans, access
- **Intelligence** — Manage reports
- **SMS & Alerts** — Test TextBee, configure alert rules
- **Settings** — Maintenance mode, registrations, limits
- **Audit Log** — All admin actions logged

---

## 🗄️ Database Tables

- `profiles` — User accounts & roles
- `site_settings` — All platform configuration
- `intelligence_reports` — Saved analysis reports
- `saved_analyses` — User-saved briefings
- `watchlists` — Monitored topics/people
- `alerts` — Intelligence alerts
- `admin_logs` — Audit trail

---

## 🛡️ Security

- Supabase Auth for all authentication
- Row-Level Security (RLS) on all tables
- API keys stored encrypted in Supabase (not in frontend JS after setup)
- Admin role enforced at both frontend and database level
- All admin actions logged with timestamp and admin identity

---

## 📱 TextBee SMS Setup

1. Go to [textbee.dev](https://textbee.dev)
2. Install the Android app and connect your device
3. Copy your **API Key** and **Device ID**
4. Paste into Admin Portal → SMS & Alerts → API Config
5. Test with the built-in test SMS sender

---

## 📡 News API Options

PolitIQ supports three news providers (configure at least one):

**NewsAPI** (recommended): `newsapi.org` — 100 requests/day free
**GNews**: `gnews.io` — 100 requests/day free  
**The Guardian**: `open-platform.theguardian.com` — Free developer access

---

*PolitIQ v1.0 · AI Political Intelligence · UNLICENSED*

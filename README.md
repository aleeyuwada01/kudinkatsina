# KudinKatsina — Katsina State & 34-LGA Public Money Observatory (2023–2026)

A mobile-first, open-source Nigerian civic-tech observatory tracking verified public inflows, annual budgets (2023–2026), exact 31-month Federal Government (FAAC) allocations for both Katsina State and all **34 Local Government Areas (361 Wards)**, executive travel & overhead actuals, security spending, TSA transparency, and major capital projects.

---

## Core Modules
1. **Plain English Guide (For Everyone):** Zero-jargon *"If ₦2.10 Trillion Were ₦100"* breakdown, per-person & per-household math, instant *"Check My LGA"* lookup, 4 bite-sized stories, and an 8-term Jargon Buster.
2. **Viral "Did You Know?" Civic Puzzle Share Cards (111+ Cards):** Downloadable `1080×1350` HD PNG social posters (in English & Hausa across 3 poster themes, watermarked `www.kudinkasina.com.ng`) contrasting scrutinized sector/LGA spend against what true transformation could deliver instead — with 1-tap WhatsApp, X, Facebook & native image sharing and continuous *"Load More"* browsing.
3. **Ask Gemini AI (Hausa & English Bilingual RAG):** Google Gemini-powered civic public-finance assistant (`/api/chat`) strictly grounded in our 70+ record Verified OSINT Knowledge Base + live news wire, featuring **24 pre-built bilingual prompts**, clickable `[SRC-XX]` citations, 1-click Hausa ↔ English translation, and an automatic zero-key Verified Local KB fallback.
3. **Live Spending Radar (`@ElonJet`-Style Public Bot):** Real-time per-second modeled burn-rate odometer derived from audited BPR actuals + live on-demand public OSINT RSS & portal scraper (`/api/live-feed` on Vercel & Vite Dev + 6-hour autonomous GitHub Actions bot `.github/workflows/scrape-live-feeds.yml`).
4. **Follow the Money:** Interactive Apache ECharts **Sankey money-flow diagram** (Cumulative, FY2025, FY2024) + **Interactive Capital Treemap** with detailed project/sector/gap drill-down inspector & dual charts.
5. **34 LGAs Interactive Orion Hex-Matrix Map & Monthly FAAC:** Authentic `geoBoundaries` ADM1 Katsina State border + **all 34 real LGA polygon borders** + **430 luminous Orion honeycomb hex cells** rendered inside Mapbox/MapLibre GL with floating dark-pill hub callouts, 31-month FAAC pulse strip, and a **34-LGA × 31-Month FAAC Thermal Heatmap**.
6. **Budgets & Monthly Federal FAAC:** Annual budget cards (2023, 2024, 2025 + ₦137B Supplementary, 2026) + exact 31-month Katsina State vs. 34-LGA Abuja FAAC tables.
7. **Travels, Vehicles & Overheads:** Audited BPR outlays for local & international travel, foodstuffs/catering, official vehicles & Abuja/state lodges, execution velocity vs. social sectors, and an interactive opportunity-cost converter.
8. **Security & Frontline Audit:** Disclosed ₦36.85B security trajectory, interactive *"Even at High Cost"* hardware/payroll estimator, and balanced official vs. independent (ACLED/SBM) frontline outcomes.
9. **Projects & Open Questions (`?`):** Filterable registry of 26 tracked state & LGA programs with 41 documented open questions and full Audit Dossier Drawer.
10. **Cost Benchmark Simulator:** Road cost-per-km comparator + interactive *"Even at High Cost"* full capital disclosure-gap simulator.
11. **TSA & 25 Verified Sources:** BudgIT States Fiscal Transparency League breakdown, Pledge vs. Reality matrix, 25 clickable primary/independent source groups, and one-click JSON/CSV downloads.

---

## Local Development
```bash
# 1. Install dependencies
npm install

# 2. Verify & regenerate OSINT JSON/CSV datasets (Python 3.10+)
npm run verify-data

# 3. Run the live public OSINT RSS & portal scraper (updates public/data/live_feed.json)
npm run scrape-live

# 4. Start local dev server (includes live /api/live-feed middleware)
npm run dev

# 5. Run strict TypeScript check & production build
npm run build
```

---

## Deploy to GitHub & Vercel

### 1. Push to GitHub
Create a new empty repository on GitHub (e.g., `kudinkatsina`), then run:
```bash
git remote add origin https://github.com/<YOUR-USERNAME>/kudinkatsina.git
git branch -M main
git push -u origin main
```
GitHub Actions (`.github/workflows/ci.yml`) automatically verifies all OSINT math assertions and runs `npm run build` on every push and pull request. A second automated bot workflow (`.github/workflows/scrape-live-feeds.yml`) runs every 6 hours to scrape public Katsina OSINT RSS feeds & portal statuses and auto-update `public/data/live_feed.json`.

### 2. Deploy to Vercel (Zero Config)
- Go to [vercel.com/new](https://vercel.com/new) and import your `kudinkatsina` GitHub repository.
- Vercel automatically reads [`vercel.json`](./vercel.json) (`Framework: Vite`, `Build: npm run build`, `Output: dist`) and deploys [`api/live-feed.ts`](./api/live-feed.ts) (`/api/live-feed`) and [`api/chat.ts`](./api/chat.ts) (`/api/chat`) as live Serverless Functions.
- **Google Gemini AI Chat (`GEMINI_API_KEY`):** Get a free API key from [Google AI Studio](https://aistudio.google.com/apikey) and add `GEMINI_API_KEY` in **Vercel → Project Settings → Environment Variables** (or local `.env`) to power live **Gemini 2.5 Flash** Hausa & English responses. Without a key, the chat still works immediately in built-in Verified Local Knowledge Base mode.
- **Optional Mapbox Tiles:** The interactive Katsina map works out of the box with **zero API key** via MapLibre GL + OpenStreetMap/CARTO. If you want Mapbox-hosted tiles, add `VITE_MAPBOX_TOKEN` in **Vercel → Project Settings → Environment Variables** and redeploy.
- Or deploy directly via CLI:
  ```bash
  npx vercel --prod
  ```

---

## Open-Data Files (`public/data/`)
- `live_feed.json` — Latest auto-scraped live public OSINT RSS dispatches & transparency portal health checks
- `katsina_osint_ledger.json` — Complete structured & source-attributed OSINT dataset
- `state_monthly_faac_2024_2026.csv` — Exact 31-month Katsina State Federal FAAC disbursements
- `lga_monthly_faac_2024_2026.csv` — Full 34-LGA × 31-month FAAC inflow matrix
- `fiscal_summary.csv` — Annual budgets, actual revenues, capital/recurrent execution & debt (2023–2026)
- `projects_audit.csv` — 26 tracked projects, unit costs & open verification questions
- `lgas_34.csv` — All 34 LGAs, 361 wards, census/projected populations, security tiers & shares
- `sources_ledger.csv` — All 25 verified source groups

## License
MIT License — see [`LICENSE`](./LICENSE).

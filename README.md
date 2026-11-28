# KudinKatsina — Katsina State & 34-LGA Public Money Observatory (2023–2026)

A mobile-first, open-source Nigerian civic-tech observatory tracking verified public inflows, annual budgets (2023–2026), exact 31-month Federal Government (FAAC) allocations for both Katsina State and all **34 Local Government Areas (361 Wards)**, executive travel & overhead actuals, security spending, TSA transparency, and major capital projects.

---

## Core Modules
1. **Plain English Guide (For Everyone):** Zero-jargon *"If ₦2.10 Trillion Were ₦100"* breakdown, per-person & per-household math, instant *"Check My LGA"* lookup, 4 bite-sized stories, and an 8-term Jargon Buster.
2. **Follow the Money:** Interactive Apache ECharts **Sankey money-flow diagram** (Cumulative, FY2025, FY2024) + **Zoomable Capital Treemap**.
3. **34 LGAs Interactive Map & Monthly FAAC:** Katsina-locked **Mapbox-compatible WebGL map** (MapLibre GL with dimmed outer-state cutout & Rugu Forest frontline corridor + offline SVG toggle) paired with a **34-LGA × 31-Month FAAC Thermal Heatmap** and per-LGA monthly ledgers.
4. **Budgets & Monthly Federal FAAC:** Annual budget cards (2023, 2024, 2025 + ₦137B Supplementary, 2026) + exact 31-month Katsina State vs. 34-LGA Abuja FAAC tables.
5. **Travels, Vehicles & Overheads:** Audited BPR outlays for local & international travel, foodstuffs/catering, official vehicles & Abuja/state lodges, execution velocity vs. social sectors, and an interactive opportunity-cost converter.
6. **Security & Frontline Audit:** Disclosed ₦36.85B security trajectory, interactive *"Even at High Cost"* hardware/payroll estimator, and balanced official vs. independent (ACLED/SBM) frontline outcomes.
7. **Projects & Open Questions (`?`):** Filterable registry of 26 tracked state & LGA programs with 41 documented open questions and full Audit Dossier Drawer.
8. **Cost Benchmark Simulator:** Road cost-per-km comparator + interactive *"Even at High Cost"* full capital disclosure-gap simulator.
9. **TSA & 25 Verified Sources:** BudgIT States Fiscal Transparency League breakdown, Pledge vs. Reality matrix, 25 clickable primary/independent source groups, and one-click JSON/CSV downloads.

---

## Local Development
```bash
# 1. Install dependencies
npm install

# 2. Verify & regenerate OSINT JSON/CSV datasets (Python 3.10+)
npm run verify-data

# 3. Start local dev server
npm run dev

# 4. Run strict TypeScript check & production build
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
GitHub Actions (`.github/workflows/ci.yml`) will automatically verify all OSINT math assertions and run `npm run build` on every push and pull request.

### 2. Deploy to Vercel (Zero Config)
- Go to [vercel.com/new](https://vercel.com/new) and import your `kudinkatsina` GitHub repository.
- Vercel automatically reads [`vercel.json`](./vercel.json) (`Framework: Vite`, `Build: npm run build`, `Output: dist`).
- **Optional Mapbox Tiles:** The interactive Katsina map works out of the box with **zero API key** via MapLibre GL + OpenStreetMap/CARTO. If you want Mapbox-hosted tiles, add `VITE_MAPBOX_TOKEN` in **Vercel → Project Settings → Environment Variables** and redeploy.
- Or deploy directly via CLI:
  ```bash
  npx vercel --prod
  ```

---

## Open-Data Files (`public/data/`)
- `katsina_osint_ledger.json` — Complete structured & source-attributed OSINT dataset
- `state_monthly_faac_2024_2026.csv` — Exact 31-month Katsina State Federal FAAC disbursements
- `lga_monthly_faac_2024_2026.csv` — Full 34-LGA × 31-month FAAC inflow matrix
- `fiscal_summary.csv` — Annual budgets, actual revenues, capital/recurrent execution & debt (2023–2026)
- `projects_audit.csv` — 26 tracked projects, unit costs & open verification questions
- `lgas_34.csv` — All 34 LGAs, 361 wards, census/projected populations, security tiers & shares
- `sources_ledger.csv` — All 25 verified source groups

## License
MIT License — see [`LICENSE`](./LICENSE).

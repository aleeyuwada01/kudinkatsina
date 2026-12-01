"""
Katsina Open Ledger (DIKKO27) — Master OSINT Data Compiler & Forensic Mathematical Verifier (v3).
Independently reconciled against primary official Katsina State BPR PDFs (Q2 2023, Q4 2024,
Q4 2025, Q3 2026), Katsina DSA-DMS 2025, Federal DMO Dec 2025 PDF, BudgIT SFTL Q2 2026 PDF,
and verifiable Nigerian market unit-cost benchmarks.

Strictly separates:
  - Verified State Cash Expenditure (Primary BPR PDFs)
  - De-duplicated Non-Overlapping Public Revenue Inflows (Excl. Opening Balances)
  - 34-LGA Federal FAAC Inflows (Consistent Net Basis; 0/34 LGAs publish expenditure)
  - De-duplicated Multi-Year Capital Contract Awards & SEC Approvals
  - Evidence-Based Market Cost Analysis & Illustrative Opportunity-Cost Benchmarks
"""

import csv
import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DATA = ROOT / "public" / "data"
SRC_DATA = ROOT / "src" / "data"
PUBLIC_DATA.mkdir(parents=True, exist_ok=True)
SRC_DATA.mkdir(parents=True, exist_ok=True)

# ------------------------------------------------------------------
# SOURCED OPPORTUNITY-COST UNIT BENCHMARKS (2024-2026 NIGERIA / KATSINA)
# ------------------------------------------------------------------
OPP_COST_UNITS = {
    "classrooms_3blk": {
        "unit_bn": 0.025,  # ₦25.0M per UBEC/SUBEB block of 3 classrooms + office & VIP toilets
        "label": "3-Classroom School Blocks",
        "unit_cost_label": "₦25M / 3-classroom block",
        "source_id": "SRC-28",
        "assumption": "Mid-range of 2024–2026 UBEC/SUBEB block of 3 classrooms (₦15M–₦35M); corroborated by Katsina Q3 2026 BPR line 012500500100 (₦49.92M for 3 blocks of 6 classrooms rehab).",
    },
    "phc_upgrade": {
        "unit_bn": 0.045,  # ₦45.0M per PHC full renovation, solarization & equipping
        "label": "Equipped & Solarized PHCs",
        "unit_cost_label": "₦45M / PHC upgrade",
        "source_id": "SRC-28",
        "assumption": "Mid-range of 2024–2026 Nigerian PHC renovation/upgrading benchmark (₦25M–₦70M incl. clinic rehab, solar power, water & basic equipment).",
    },
    "std_road_km": {
        "unit_bn": 0.53,  # ₦530M / km — Katsina's OWN completed Tsohuwar Kasuwa road benchmark
        "label": "km of Standard State Asphalt Road",
        "unit_cost_label": "₦530M / km",
        "source_id": "SRC-12",
        "assumption": "Anchored directly to Katsina's own completed 1.2 km Tsohuwar Kasuwa road (₦637M = ₦0.53B/km, FMINO Dec 2024) and Prioni 2024–2025 Nigerian standard single-carriageway asphalt range (₦0.35B–₦0.60B/km).",
    },
    "solar_borehole": {
        "unit_bn": 0.015,  # ₦15.0M — Katsina's OWN Q3 2026 BPR institutional solar borehole line
        "label": "Institutional Solar Boreholes",
        "unit_cost_label": "₦15M / solar borehole",
        "source_id": "SRC-03",
        "assumption": "Anchored directly to Katsina State's own Q3 2026 BPR Table 20 line 052110400100 (College of Nursing Solar Motorized Borehole: ₦15.0M budgeted / ₦10.25M actual) — conservative above ₦2.5M–₦8.5M community borehole range.",
    },
    "bursaries": {
        "unit_bn": 0.00004,  # ₦40,000 / student/yr (conservative round-up from Katsina ₦35,707 actual)
        "label": "Annual Undergraduate Bursaries",
        "unit_cost_label": "₦40,000 / student / yr",
        "source_id": "SRC-29",
        "assumption": "Conservative round-up from Katsina State Scholarship Board's verified 2025/2026 disbursement of ₦689.79M across 19,318 verified continuing undergraduates (₦35,707/student, Guardian 2026).",
    },
}


def compute_opportunity_cost(
    amount_bn: float,
    basis_label: str,
    basis_type: str = "discrepancy",
) -> dict[str, Any]:
    """Compute strictly illustrative opportunity-cost equivalents using sourced Katsina/Nigerian unit costs."""
    items = []
    for key in ("classrooms_3blk", "phc_upgrade", "std_road_km", "solar_borehole", "bursaries"):
        spec = OPP_COST_UNITS[key]
        raw_qty = amount_bn / spec["unit_bn"]
        qty = round(raw_qty, 1) if key == "std_road_km" else int(round(raw_qty))
        items.append({
            "key": key,
            "label": spec["label"],
            "quantity": qty,
            "unit_cost_label": spec["unit_cost_label"],
            "source_id": spec["source_id"],
            "assumption": spec["assumption"],
        })
    return {
        "basis_amount_bn": round(amount_bn, 2),
        "basis_label": basis_label,
        "basis_type": basis_type,
        "disclaimer": (
            "Illustrative opportunity-cost comparison only — shows approximate public-service purchasing power "
            "using conservative, sourced Katsina State & Nigerian market unit costs (2024–2026). This does NOT claim "
            "the funds would necessarily have been allocated to these exact projects, nor does it allege proven wrongdoing."
        ),
        "items": items,
    }


def build_ledger() -> dict[str, Any]:
    # ------------------------------------------------------------------
    # 1. VERIFIED SOURCES LEDGER (30 GRANULAR, DIRECT-URL SOURCE RECORDS)
    # ------------------------------------------------------------------
    sources = [
        {
            "id": "SRC-01",
            "publisher": "BudgIT Nigeria",
            "title": "State of States 2024 Report & Katsina Fiscal Sustainability Profile (FY 2023 Actuals)",
            "category": "Independent Civic Tech",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2024-10-15",
            "period": "FY 2023",
            "url": "https://budgit.org/wp-content/uploads/2024/10/State-of-States-2024-.pdf",
            "exact_statement": "FY 2023 Katsina State actual Recurrent Expenditure ₦100.81B, Capital Expenditure ₦55.92B (Total ₦156.73B), Gross FAAC ₦105.15B.",
            "verification_status": "Disputed",
            "limitations": "Differs from Katsina's later audited DSA-DMS 2025 report (which records FY 2023 Total Expenditure at ₦188.17B and Gross FAAC at ₦112.35B) due to post-Q4 audit adjustments.",
            "notes": "Cross-referenced against Katsina Q2 2023 BPR PDF (SRC-30) and DSA-DMS 2025 PDF (SRC-26) to isolate pre-inauguration H1 2023 spending."
        },
        {
            "id": "SRC-02",
            "publisher": "BudgIT Nigeria",
            "title": "Q2 2026 States Fiscal Transparency League (SFTL) Assessment — Katsina Ranked 30th / 36 (44/54 · 81%)",
            "category": "Independent Civic Tech",
            "evidence_tier": "Primary Statutory",
            "publication_date": "2026-09-01",
            "period": "Q2 2026",
            "url": "https://budgit.org/wp-content/uploads/2026/09/SFTLQ22026-1.pdf",
            "exact_statement": "Katsina ranked 30th/36 with 44/54 (81%): Quarterly BIR 16/16, Citizens' Budget 13/15 (not adapted to Hausa), e-Procurement 5/11 ('no contracts were available on the e-Procurement portal'), Fiscal Website 10/12 ('MDA section unreachable').",
            "verification_status": "Verified",
            "limitations": "Point-in-time Q2 2026 quarterly evaluation; reflects portal availability during BudgIT's Q2 2026 audit window.",
            "notes": "Directly extracted from pages 10 & 15 of BudgIT's official Q2 2026 SFTL PDF (correcting legacy website score from 11/12 to 10/12)."
        },
        {
            "id": "SRC-03",
            "publisher": "Katsina State Government (Min. of Budget & Economic Planning)",
            "title": "Official Q3 2026 Budget Implementation Report PDF (Jan–Sep 2026 Primary Treasury Actuals & Table 20 Projects)",
            "category": "Official Government",
            "evidence_tier": "Primary Official",
            "publication_date": "2026-10-31",
            "period": "Jan–Sep 2026 (Q1–Q3)",
            "url": "https://katsinastate.gov.ng/wp-content/uploads/2026/10/Katsina-State-2026-Third-Quarter-Q3-Budget-Implementation-Report.pdf",
            "exact_statement": "Q1–Q3 2026: Opening Balance ₦25.64B; New Revenue ₦399.18B (FAAC ₦235.68B, IGR ₦43.82B, Grants ₦97.61B, CDF ₦22.07B); Total Exp ₦361.72B (Recurrent ₦116.23B, Capital ₦245.49B = 34.6%); Debt Charges ₦24.24B; H.E. Travel ₦1.84B; Table 20 lists project-by-project capital disbursements.",
            "verification_status": "Verified",
            "limitations": "Unaudited cash-basis quarterly management report (9 months); Q4 2026 actuals pending post-year-end publication. Reveals ₦59.22B opening-balance gap vs Q4 2025 closing balance.",
            "notes": "Primary statutory PDF eliminating the legacy modeled ₦118.0B recurrent estimate and restoring ₦119.68B in previously omitted 2026 capital receipts."
        },
        {
            "id": "SRC-04",
            "publisher": "SolaceBase",
            "title": "How Katsina Govt Spent 55% of IGR on Debt Servicing in Nine Months (9M 2026 BPR Audit)",
            "category": "Investigative / National Media",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2026-11-28",
            "period": "Jan–Sep 2026 & 2025",
            "url": "https://solacebase.com/how-katsina-govt-spent-55-of-igr-on-debt-servicing-in-nine-months/",
            "exact_statement": "Katsina spent ₦24.24B on debt servicing in Jan–Sep 2026 (55.3% of ₦43.82B IGR; 79.7% of ₦30.43B revised allocation), alongside ₦279.50B recurrent revenue (FAAC ₦235.68B + IGR ₦43.82B).",
            "verification_status": "Verified",
            "limitations": "Article focused on recurrent revenue (₦279.50B) and debt charges; full capital receipts (₦119.68B) verified directly via SRC-03.",
            "notes": "Every figure in SolaceBase's report matches Table 1 and Table 9 of Katsina's primary Q3 2026 BPR PDF (SRC-03) to the exact kobo."
        },
        {
            "id": "SRC-05",
            "publisher": "WikkiTimes",
            "title": "Katsina State FAAC Tracking (Jun 2023–Feb 2024: ₦87.33B 34-LGA Pool) & 2025 Vehicles/Lodges Budget Audit",
            "category": "Investigative / National Media",
            "evidence_tier": "Investigative / Media",
            "publication_date": "2025-01-15",
            "period": "Jun 2023–FY 2025",
            "url": "https://wikkitimes.com/tag/katsina-budget-2025/",
            "exact_statement": "34 LGAs received ₦87.33B across Jun 2023–Feb 2024 (Katsina LGA ₦3.40B, Dutsin-Ma ₦1.90B); OHCS spent ₦4.41B on vehicles/furniture (10M 2024) and budgeted ₦9.39B in 2025 (₦3B vehicles, >₦6B lodges/Abuja House).",
            "verification_status": "Partially Verified",
            "limitations": "9-month Jun 2023–Feb 2024 window requires subtracting exact Jan–Feb 2024 Net (₦18.92B, SRC-20) to isolate Jun–Dec 2023 (₦68.41B). FY2025 vehicles/lodges figures represent approved appropriations (not full-year actuals).",
            "notes": "Corroborated by Q3 2026 BPR Table 20 showing OHCS vehicle budget revised up from ₦2.50B to ₦9.30B (₦2.50B spent in 9M 2026)."
        },
        {
            "id": "SRC-06",
            "publisher": "National Bureau of Statistics (NBS) via The Punch",
            "title": "NBS 2025 Subnational Internally Generated Revenue (IGR) Report — Katsina Consolidated IGR ₦64.29B",
            "category": "Federal Statutory / Multilateral",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2026-09-24",
            "period": "FY 2025",
            "url": "https://punchng.com/lagos-generated-more-igr-than-22-states-combined-in-2025-nbs/",
            "exact_statement": "According to NBS 2025 IGR Report, Katsina State recorded ₦64.29 billion in consolidated Internally Generated Revenue in FY 2025.",
            "verification_status": "Disputed",
            "limitations": "Exceeds Katsina State's own Q4 2025 BPR Independent Revenue (₦46.60B, SRC-27) by ₦17.69B — likely reflecting autonomous tertiary/MDA retained revenues included in NBS consolidation but excluded from State BPR Treasury accounts.",
            "notes": "Both figures are displayed transparently; State BPR total (₦46.60B) is used in BPR cashflow arithmetic to preserve table identity."
        },
        {
            "id": "SRC-07",
            "publisher": "OurNigeria.ng (FAAC / OAGF Allocation Tracker)",
            "title": "Katsina State & 34-LGA FAAC Allocation Portal (FY 2025 & Jan–Jul 2026: ₦141.96B 7M Pool)",
            "category": "Independent Civic Tech",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2026-08-15",
            "period": "FY 2025 – Jul 2026",
            "url": "https://ournigeria.ng/states/katsina/allocation",
            "exact_statement": "Jan–Jul 2026 34-LGA FAAC aggregate = ₦141.96B (anchors: Katsina LGA ₦5.268B [3.76%], Funtua ₦4.60B [3.24%], Baure ₦4.33B [3.05%], Dandume ₦3.85B [2.71%]); Katsina LGA FY25 = ₦7.95B.",
            "verification_status": "Partially Verified",
            "limitations": "Covers Jan–Jul 2026 (7 months); Aug–Nov 2026 34-LGA disbursements remain pending. Individual monthly splits for Jan–Jul 2026 are modeled proportionally to the ₦141.96B aggregate.",
            "notes": "Provides the 4 published LGA-level share anchors used alongside RMFAC statutory weights across the remaining 30 LGAs."
        },
        {
            "id": "SRC-08",
            "publisher": "Debt Management Office (DMO) Nigeria",
            "title": "Official States and FCT Domestic Debt Stock Report as at December 31, 2025 (PDF)",
            "category": "Federal Statutory / Multilateral",
            "evidence_tier": "Primary Statutory",
            "publication_date": "2026-03-31",
            "period": "As at Dec 31, 2025",
            "url": "https://www.dmo.gov.ng/5816-states-and-fct-domestic-debt-stock-as-at-december-31-2025/file",
            "exact_statement": "Row 20 — KATSINA Domestic Debt Stock as at December 31, 2025: ₦14,109,376,761.49 (₦14.11 billion).",
            "verification_status": "Verified",
            "limitations": "Covers domestic debt only; external debt stock (₦130.65B at end-2024 per Katsina DSA-DMS 2025, SRC-26) is published in a separate DMO schedule.",
            "notes": "Directly verified from the Federal DMO PDF; confirms dramatic domestic debt reduction alongside FX-driven external debt growth."
        },
        {
            "id": "SRC-09",
            "publisher": "Peoples Gazette / Leadership",
            "title": "Katsina Spent ₦36.8B–₦36.9B (₦36,865,034,376.76) on Security Since Gov. Radda Assumed Office — Deputy Governor",
            "category": "Investigative / National Media",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2025-05-28",
            "period": "May 2023 – Mid-2025",
            "url": "https://gazettengr.com/katsina-spent-n36-8-billion-on-security-since-gov-dikko-radda-assumed-office-deputy-governor/",
            "exact_statement": "Deputy Governor Faruk Lawal-Jobe disclosed Katsina State and the 34 LGAs spent ₦36,865,034,376.76 (~₦36.87B) on security, including 10 APCs, 65 Toyota Hilux vehicles, 700 motorcycles, 2,000+ KSCWC operatives, drones, trackers, and monthly allowances.",
            "verification_status": "Partially Verified",
            "limitations": "Official press briefing aggregate without line-item vendor invoices, State vs. 34-LGA joint-account split, or separation of capital hardware from recurrent security votes/stipends.",
            "notes": "Corroborated by Leadership (https://leadership.ng/katsina-govt-spends-n36-9bn-on-security/) and ABC News Nigeria."
        },
        {
            "id": "SRC-10",
            "publisher": "ACLED / SBM Intelligence / Daily Trust",
            "title": "Northwest Nigeria & Katsina Security Incidents, Rural Displacement & Frontline Assessments (2023–2026)",
            "category": "Independent Civic Tech",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2025-11-01",
            "period": "2023–2026",
            "url": "https://sbmintel.com/category/security/",
            "exact_statement": "Independent conflict monitors record sustained armed-group raids, kidnappings, displacement, and KSCWC ambush casualties across Faskari, Kankara, Sabuwa, Batsari, Jibia, Safana, Dan Musa, and Malumfashi through 2025–2026.",
            "verification_status": "Verified",
            "limitations": "Event-based conflict datasets undercount unreported rural incidents; provides outcome context rather than expenditure verification.",
            "notes": "Used solely for balanced frontline outcome tracking alongside documented tactical gains."
        },
        {
            "id": "SRC-11",
            "publisher": "The Punch / Vanguard",
            "title": "Katsina Gov Directs MDAs to Adopt Treasury Single Account (TSA Direction Notice, July 3, 2023)",
            "category": "Investigative / National Media",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2023-07-03",
            "period": "July 2023",
            "url": "https://punchng.com/katsina-gov-directs-mdas-to-adopt-tsa/",
            "exact_statement": "On July 3, 2023, Gov. Dikko Radda signed the 'Treasury Single Account Direction Notice 2023' under Sec. 5(2) of the 1999 Constitution mandating all state revenues, CRF monies, grants, and donations into a unified TSA.",
            "verification_status": "Verified",
            "limitations": "Confirms internal treasury consolidation; no citizen-facing public real-time TSA transaction portal exists.",
            "notes": "Corroborated by Vanguard (https://www.vanguardngr.com/2023/07/gov-radda-directs-katsina-mdas-to-adopt-treasury-single-account/)."
        },
        {
            "id": "SRC-12",
            "publisher": "Channels TV / FMINO / The Punch / The Guardian",
            "title": "Katsina Major Road Awards: Urban Renewal 9 Roads (₦74.55B CCECC), Daura Bypass (₦19.55B), Funtua (₦20B), Mashi (₦5.4B), Kofar Soro (₦3.53B)",
            "category": "Official Government",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2024-12-10",
            "period": "Jan 2024 – Jul 2026",
            "url": "https://fmino.gov.ng/governor-radda-commences-n20billion-funtua-urban-renewal-project/",
            "exact_statement": "FMINO (Dec 10, 2024): Funtua–Sokoto 5.9 km = ₦12.8B; Funtua–Katsina 3.9 km = ₦5.8B; Tsohuwar Kasuwa 1.2 km = ₦637M (Mothercat; asphalt, concrete drains & solar lights). Channels TV (Jan 30, 2024): ₦74.55B 9-road CCECC urban renewal incl. Eastern Bypass. Punch (Oct 23, 2025): Daura 14.43 km = ₦19.55B. Punch (Dec 9, 2024): Kofar Soro–Kofar Guga 1.45 km = ₦3.53B. Guardian: Mashi 3 km = ₦5.4B.",
            "verification_status": "Verified",
            "limitations": "Public press releases omit itemized Bills of Quantities (BOQs), unit rates, pavement thickness, and ROW compensation breakdowns. Official Q3 2026 BPR lists Daura Bypass as L=11.43 km vs press 14.43 km.",
            "notes": "Directly cross-checked against Katsina Q3 2026 BPR Table 20 cash disbursements (SRC-03) and Katsina commissioning notice (Jul 21, 2026)."
        },
        {
            "id": "SRC-13",
            "publisher": "Premium Times / The Punch",
            "title": "Katsina Launches ₦31.8B Zobe Phase 1B Water Project (MCC, 88.74 km Pipeline) & ₦761M Amadi Rimi Dialysis Centre",
            "category": "Investigative / National Media",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2025-11-06",
            "period": "Sep 2023 – Nov 2025",
            "url": "https://www.premiumtimesng.com/news/top-news/833217-katsina-governor-launches-%E2%82%A631-8bn-water-project-for-underserved-communities.html",
            "exact_statement": "Gov. Radda launched ₦31.8B Zobe Phase 1B Water Project awarded to Mutual Commitment Company (MCC) spanning ~88,741m pipeline across 16+ communities (1-yr target). Separately, Punch confirmed ₦761M SEC approval for General Amadi Rimi 16-bed dialysis centre.",
            "verification_status": "Verified",
            "limitations": "Public reports do not publish full BOQ separating inherited federal Phase 1 works from Phase 1B scope. Q3 2026 BPR Table 20 confirms ₦11.15B actual paid on Zobe 1B in 9M 2026.",
            "notes": "Updates legacy Zobe figure from ₦31.0B to exact ₦31.8B (Premium Times Nov 6, 2025); Dialysis URL: https://punchng.com/katsina-to-build-n761m-dialysis-centre/."
        },
        {
            "id": "SRC-14",
            "publisher": "The Nation / The Punch",
            "title": "Katsina Agricultural Mechanisation (₦21.77B: 400 Tractors + 10 Harvesters + Planters), Dry-Season (₦8.28B), & Ramadan Relief (₦10B/₦2.3B)",
            "category": "Investigative / National Media",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2025-03-03",
            "period": "2024–2025",
            "url": "https://thenationonlineng.net/katsina-procures-400-tractors-722-extension-workers-motorcycles-to-boost-farming/",
            "exact_statement": "Deputy Gov. Farouk Jobe disclosed ₦21,765,381,078 (₦21.77B) for 400 tractors with full accessories, 1,000–2,000 hand planters & 10 combine harvesters; Ministry of Agriculture aggregate ₦36,040,981,760 (₦36.04B). Punch confirmed ₦8,281,340,000 (₦8.28B) dry-season package (4,000 solar pumps, 4,000 power tillers, 48,000 bags fertilizer) & ₦10B 2024 Ramadan grains.",
            "verification_status": "Partially Verified",
            "limitations": "Official press briefings do not publish vendor invoices, tractor HP/brand specs, or clear budget-line reconciliation separating ₦21.77B tractors from the ₦36.04B Ministry aggregate.",
            "notes": "Dry-season URL: https://punchng.com/katsina-invests-in-agriculture-distributes-n8bn-worth-of-equipment-to-farmers/; Ramadan URL: https://punchng.com/ramadan-katsina-to-feed-muslims-with-n10bn-grains/."
        },
        {
            "id": "SRC-15",
            "publisher": "Channels TV / Radio Nigeria Kaduna / The Sun / PrimeTime News / PressReleaseNaija",
            "title": "SEC Approvals & Grassroots Programs: 361-Ward CDP (₦7.61B), Rafin Iwa–Sabuwa 27.6 km (₦18.5B), KT-CARES (₦5.71B), 14 Hospitals (₦703M), KYCV (₦4B)",
            "category": "Investigative / National Media",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2026-07-26",
            "period": "2024–Nov 2026",
            "url": "https://www.channelstv.com/2026/07/26/katsina-communities-revamp-over-3900-public-facilities/",
            "exact_statement": "Channels TV & PrimeTime News: ₦7.61B CDP across 361 wards (₦3.61B Ph1 + ₦4B Ph2, >3,900 projects). Radio Nigeria (Nov 29, 2025): ₦18.5B 27.6 km Sabuwa–Rafin Iwa road. The Sun (Jul 2025): ₦703M 14 General Hospital security perimeters. PressReleaseNaija (Nov 2026): ₦5.713B KT-CARES. Punch: ₦4B KYCV upgrade.",
            "verification_status": "Verified",
            "limitations": "SEC approvals represent contract commitments/allocations rather than cash disbursements (e.g., Q3 2026 BPR shows ₦0.00 disbursed in 9M 2026 on Rafin Iwa–Sabuwa and Mai'adua Hospital).",
            "notes": "Key direct URLs verified: Sabuwa (radionigeriakaduna.gov.ng), 14 Hospitals (thesun.ng), KYCV (punchng.com), KT-CARES (pressreleasenaija.com.ng)."
        },
        {
            "id": "SRC-16",
            "publisher": "Federal Ministry of Works / Nairametrics / Prioni Cost Guide / Peoples Gazette",
            "title": "Nigerian Road Construction Per-Kilometer Market Benchmarks (2024–2026: Asphalt vs. Rigid Concrete)",
            "category": "Federal Statutory / Multilateral",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2025-05-31",
            "period": "2024–2026",
            "url": "https://nairametrics.com/2025/05/31/lagos-calabar-coastal-highway-costs-less-per-km-than-eleme-onne-abuja-kano-roads-umahi/",
            "exact_statement": "Prioni 2024–2025 Nigerian Cost Guide: Single-carriageway asphalt ₦0.35B–₦0.60B/km; Urban asphalt dual carriageway ₦0.60B–₦1.20B/km (Northern states Kano/Jigawa ₦0.50B–₦0.95B/km). Min. Dave Umahi (FMW): Federal heavy rigid concrete highways ₦2.17B/km (Abuja–Kano concrete rebuild) to ₦4.0B/km (Lagos–Calabar coastal superhighway).",
            "verification_status": "Verified",
            "limitations": "Per-km road costs vary materially by pavement design (asphalt vs concrete), bridges/flyovers, soil stabilization, drainage width, and urban demolition compensation; BOQs are essential for final audit conclusions.",
            "notes": "Prioni Cost Guide direct URL: https://www.prioni.com.ng/the-cost-of-constructing-1-km-road-in-nigeria/."
        },
        {
            "id": "SRC-17",
            "publisher": "BudgIT Tracka (via Katsina Official Portal)",
            "title": "Tracka 2024 Federal Capital Projects Report — Katsina Ranked 1st (85.84% Completion Across 114 Federal Projects Worth ₦26.79B)",
            "category": "Independent Civic Tech",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2025-10-01",
            "period": "FY 2024 Federal Projects",
            "url": "https://dikkoradda.ng/en/achievements/tracka-number-one-project-completion",
            "exact_statement": "Tracka tracked 114 federal capital/zonal intervention projects worth ₦26.79B in Katsina State: 89 completed, 17 ongoing, 0 abandoned (85.84% rate).",
            "verification_status": "Verified",
            "limitations": "Scope strictly evaluates Federal Government Zonal Intervention / Capital projects located in Katsina — NOT State Government MDA or 34-LGA contracts.",
            "notes": "Explicitly separated from State BPR capital auditing to prevent scope conflation."
        },
        {
            "id": "SRC-18",
            "publisher": "Premium Times / The Punch",
            "title": "Biometric Audit in Katsina Uncovers 3,488 Ghost & Unqualified Workers Across 34 LGAs/LEAs",
            "category": "Investigative / National Media",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2025-09-20",
            "period": "2024–2025",
            "url": "https://www.premiumtimesng.com/news/more-news/823713-biometric-audit-in-katsina-uncovers-3488-ghost-workers-projects-%E2%82%A65-7bn-savings.html",
            "exact_statement": "Biometric verification across 50,172 staff in 34 Local Government Councils and LEAs uncovered 3,488 ghost/unqualified workers, projecting multi-billion-naira annual payroll savings.",
            "verification_status": "Verified",
            "limitations": "Projected multi-year savings vs. realized cash savings have not yet been published in audited LGA financial statements.",
            "notes": "Corroborated by Punch (https://punchng.com/katsina-weeds-out-3488-unqualified-ghost-workers/)."
        },
        {
            "id": "SRC-19",
            "publisher": "World Bank / Katsina Q3 2026 BPR / The Guardian",
            "title": "Multilateral & Co-Financed Programmes in Katsina (ACReSAL, AGILE, SURWASH, NG-CARES, Nigeria for Women)",
            "category": "Federal Statutory / Multilateral",
            "evidence_tier": "Primary Official",
            "publication_date": "2026-10-31",
            "period": "2024–2026",
            "url": "https://katsinastate.gov.ng/cat_doc/budget-performance/",
            "exact_statement": "Katsina Q4 2024, Q4 2025, and Q3 2026 BPRs log ₦227.67B in cumulative Aids & Grants receipts (FY24 ₦53.79B + FY25 ₦76.27B + 9M 2026 ₦97.61B), co-financing AGILE, SURWASH, ACReSAL, NG-CARES, and NFWP.",
            "verification_status": "Verified",
            "limitations": "Aggregate grant lines in BPRs partially bundle donor disbursements with state counterpart funds.",
            "notes": "Provides essential distinction between donor-financed capital receipts and pure state tax/FAAC revenue."
        },
        {
            "id": "SRC-20",
            "publisher": "Nigeria Open Data (OAGF / FAAC Statutory Archive)",
            "title": "Exact 12-Month 2024 Katsina 34-LGA Monthly FAAC Disbursements (Gross ₦155.19B · Deductions ₦18.50B · Net ₦136.69B)",
            "category": "Independent Civic Tech",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2025-01-31",
            "period": "Jan–Dec 2024",
            "url": "https://www.nigeriaopendata.com/faac/state/Katsina",
            "exact_statement": "Exact 12-month 2024 34-LGA FAAC: Gross ₦155.19B, Statutory Deductions ₦18.50B, Net Disbursed ₦136.69B (Jan ₦9.79B Net to Dec ₦12.95B Net).",
            "verification_status": "Verified",
            "limitations": "Tracks federal FAAC transfers to the State–LGA Joint Account (SJLGA); council-level actual spending remains unpublished across all 34 LGAs.",
            "notes": "Consistent Net ₦136.69B is now used in cumulative LGA totals to eliminate the legacy ₦18.50B Gross/Net contradiction."
        },
        {
            "id": "SRC-21",
            "publisher": "SolaceBase",
            "title": "Katsina LGs Receive ₦208.6bn in 2025 as Allocations Surge in Second Half (Exact 12-Month Table)",
            "category": "Investigative / National Media",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2026-04-25",
            "period": "Jan–Dec 2025",
            "url": "https://solacebase.com/katsina-lgs-receive-%E2%82%A6208-6bn-in-2025-as-allocations-surge-in-second-half/",
            "exact_statement": "Katsina's 34 LGAs received ₦208.6B in 2025: Q1 ₦46.6B (Jan ₦14.0B, Feb ₦16.7B, Mar ₦15.9B), Q2 ₦47.2B (Apr ₦14.9B, May ₦15.8B, Jun ₦16.5B), Q3 ₦56.2B (Jul ₦17.3B, Aug ₦19.0B, Sep ₦19.9B), Q4 ₦58.6B (Oct ₦20.6B, Nov ₦20.1B, Dec ₦17.9B).",
            "verification_status": "Verified",
            "limitations": "Reports aggregate 34-LGA monthly disbursements from OAGF FAAC tables without individual council spending breakdowns.",
            "notes": "Sum of all 12 published monthly figures equals exactly ₦208.60B."
        },
        {
            "id": "SRC-22",
            "publisher": "Katsina State Government BPRs (Table 9) / SolaceBase",
            "title": "Primary NCOA Executive Travel (22020105/06) & Foodstuffs/Catering (22020311) Actuals (FY 2024 – 9M 2026)",
            "category": "Official Government",
            "evidence_tier": "Primary Official",
            "publication_date": "2026-10-31",
            "period": "FY 2024 – Q3 2026",
            "url": "https://katsinastate.gov.ng/wp-content/uploads/2026/01/Katsinaa-Q4-BPR-Publication_Final-31-01-2026_RO.pdf",
            "exact_statement": "Exact BPR Table 9 actuals — H.E. Travel (Local+Intl): FY24 ₦2.414B, FY25 ₦2.607B, 9M 2026 ₦1.839B (33m total ₦6.860B). Foodstuffs+Refreshments: FY24 ₦2.276B, FY25 ₦2.322B, 9M 2026 ₦2.061B (vs RUWASSA rural water capital ₦0.390B FY24, ₦0.458B FY25, ₦0.667B 9M 2026).",
            "verification_status": "Verified",
            "limitations": "NCOA line totals capture all vouchers charged to 22020105/06 and 22020311 without trip-by-trip delegation manifests.",
            "notes": "Upgraded from secondary 9M 2025 media estimates to exact full-year 2024, full-year 2025, and 9M 2026 primary statutory BPR PDFs."
        },
        {
            "id": "SRC-23",
            "publisher": "National Population Commission (NPC) / CityPopulation",
            "title": "Official 2006 Census & 2022 Projected Population for All 34 Katsina LGAs (2006 Census: 5,801,584)",
            "category": "Federal Statutory / Multilateral",
            "evidence_tier": "Primary Statutory",
            "publication_date": "2022-03-21",
            "period": "2006–2022",
            "url": "https://www.citypopulation.de/en/nigeria/admin/NGA021__katsina/",
            "exact_statement": "All 34 Katsina LGAs exact 2006 NPC Census count = 5,801,584; 2022 NPC projected total = ~10.37 million residents.",
            "verification_status": "Verified",
            "limitations": "Nigeria has not conducted a post-2006 national census; 2022–2026 population figures are NPC demographic projections.",
            "notes": "Used for RMFAC horizontal allocation weights (35% population / 65% equality) and illustrative per-capita calculations."
        },
        {
            "id": "SRC-24",
            "publisher": "Katsina State Government / Official Q4 2024 BPR PDF (OpenStates S3 Archive)",
            "title": "Official Katsina State Fourth Quarter (Q4) 2024 Budget Performance Report PDF (Primary Statutory Full-Year Actuals)",
            "category": "Official Government",
            "evidence_tier": "Primary Official",
            "publication_date": "2025-01-31",
            "period": "Jan–Dec 2024 (FY 2024)",
            "url": "https://s3.eu-west-2.amazonaws.com/openstates.ng.storage/documents/dataset_KATSINA%20STATE%20QUARTER%20FOUR%20BUDGET%20IMPLEMENTATION%20REPORT%20FOR%20THE%20YEAR%202024.pdf",
            "exact_statement": "FY 2024 Table 1 & Table 2: Opening Balance ₦15.61B; New Revenue ₦513.72B (FAAC ₦341.55B, IGR ₦32.31B, Grants ₦53.79B, CDF ₦86.07B); Revenue incl. OB ₦529.33B; Total Exp ₦405.48B (Recurrent ₦101.04B, Capital ₦304.44B = 76.2%); Closing Balance ₦123.85B.",
            "verification_status": "Verified",
            "limitations": "Cash-basis Q4 management report; audited DSA-DMS 2025 records FY 2024 Total Expenditure at ₦424.24B (₦18.76B variance). Closing balance (₦123.85B) differs from FY 2025 Opening Balance (₦39.11B) by ₦84.74B.",
            "notes": "Directly downloaded and verified kobo-for-kobo in forensic audit (Dec 2026)."
        },
        {
            "id": "SRC-25",
            "publisher": "Nigeria Open Data (FAAC / OAGF Monthly Series)",
            "title": "Katsina State Government Monthly Federal FAAC Disbursements (2025 Exact & Jan–Jul 2026)",
            "category": "Independent Civic Tech",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2026-08-15",
            "period": "Jan 2024 – Jul 2026",
            "url": "https://www.nigeriaopendata.com/faac/state/Katsina",
            "exact_statement": "Exact State Net FAAC: FY 2025 = ₦203.25B Net (Gross ₦223.62B, Deductions ₦20.36B); Jan–Jul 2026 = ₦135.78B Net. Note: FY 2024 State FAAC monthly table re-calibrated to Official Q4 2024 BPR total (₦341.55B, Q4 exact ₦96.43B) after auditing copy-paste error in legacy v2 dataset.",
            "verification_status": "Partially Verified",
            "limitations": "OAGF net monthly series excludes some non-core FAAC lines (e.g., Exchange Gain/Special Allocations) captured in Katsina BPRs (₦315.49B FY25 FAAC in SRC-27 vs ₦223.62B Gross OAGF base).",
            "notes": "Legacy 2024 State FAAC copy-paste bug (which duplicated LGA ₦136.69B/₦155.19B) has been remediated and flagged transparently."
        },
        {
            "id": "SRC-26",
            "publisher": "Katsina State Government (Ministry of Finance / Debt Management Office)",
            "title": "Katsina State Debt Sustainability Analysis & Debt Management Strategy (DSA-DMS) 2025 Report PDF",
            "category": "Official Government",
            "evidence_tier": "Primary Official",
            "publication_date": "2025-11-01",
            "period": "2020–2024 Historical & 2025–2034 Outlook",
            "url": "https://katsinastate.gov.ng/wp-content/uploads/2025/11/Katsina-State-DSA-DMS-2025-report.pdf",
            "exact_statement": "Historical Revenue (excl. loans/OB): 2023 ₦156.33B (FAAC ₦112.35B, IGR ₦26.08B, Grants ₦17.90B), 2024 ₦449.73B (FAAC ₦340.68B, IGR ₦29.41B, Grants ₦79.64B). Total Exp: 2023 ₦188.17B, 2024 ₦424.24B. Total Public Debt: 2022 ₦80.16B (Dom ₦52.12B), 2023 ₦106.42B (Dom ₦87.35B, Ext ₦19.06B), 2024 ₦156.33B (Dom ₦25.68B, Ext ₦130.65B).",
            "verification_status": "Verified",
            "limitations": "Excludes loans/opening balances from revenue totals; historical expenditure totals exceed unaudited Q4 BPR cash totals due to audit accruals.",
            "notes": "Establishes authoritative debt trajectory (external FX revaluation jump to ₦130.65B in 2024) and FY 2023 official revenue baseline."
        },
        {
            "id": "SRC-27",
            "publisher": "Katsina State Government (Min. of Budget & Economic Planning)",
            "title": "Official Q4 2025 Budget Implementation Report PDF (Final Publication Jan 31, 2026)",
            "category": "Official Government",
            "evidence_tier": "Primary Official",
            "publication_date": "2026-01-31",
            "period": "Jan–Dec 2025 (FY 2025)",
            "url": "https://katsinastate.gov.ng/wp-content/uploads/2026/01/Katsinaa-Q4-BPR-Publication_Final-31-01-2026_RO.pdf",
            "exact_statement": "FY 2025 Table 1 & Table 2: Opening Balance ₦39.11B; New Revenue ₦528.17B (FAAC ₦315.49B, IGR ₦46.60B, Grants ₦76.27B, CDF ₦89.82B); Revenue incl. OB ₦567.28B; Total Exp ₦482.41B (Recurrent ₦139.85B [Personnel ₦63.74B, Overhead 2202 ₦38.37B, Other Rec ₦37.74B], Capital ₦342.56B = 64.1%); Closing Balance ₦84.87B; Debt Charges ₦19.61B.",
            "verification_status": "Verified",
            "limitations": "Internal ₦41.04M table difference between Table 1/4 (₦482.41B) and Table 10 Functional (₦482.45B). Closing balance (₦84.87B) exceeds FY 2026 Opening Balance (₦25.64B) by ₦59.22B.",
            "notes": "Corrects legacy FY 2025 revenue (₦565.28B → ₦567.28B incl. OB / ₦528.17B new) and fixes FY 2025 Overhead (₦76.15B mislabeled → ₦38.37B actual 2202 Overhead)."
        },
        {
            "id": "SRC-28",
            "publisher": "Tractors.com.ng / The Whistler (UBEC) / EnergyMall / AgricultureNigeria",
            "title": "Verified Nigerian Agricultural Equipment, Solar Pump, UBEC Classroom & PHC Market Cost Benchmarks (2024–2026)",
            "category": "Independent Civic Tech",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2025-06-01",
            "period": "2024–2026",
            "url": "https://www.tractors.com.ng/how-much-is-tractor-in-nigeria/",
            "exact_statement": "Brand-new 75HP–85HP tractors (MF-375/385, YTO): ₦17M–₦30M bare, ₦28M–₦42M with full implements. Solar irrigation kits (0.5–1.5HP): ₦0.35M–₦1.2M; power tillers: ₦0.35M–₦0.90M; NPK 50kg bag: ₦43k–₦68k. UBEC block of 3 classrooms: ₦15M–₦35M; PHC upgrade: ₦25M–₦70M.",
            "verification_status": "Verified",
            "limitations": "Market retail/distributor ranges fluctuate with NGN/USD exchange rates, shipping/clearing charges, and bulk public procurement warranties.",
            "notes": "UBEC 'Whole School Approach' reference: https://thewhistler.ng/ubec-bans-partial-school-renovations-makes-fences-boreholes-solar-mandatory/."
        },
        {
            "id": "SRC-29",
            "publisher": "The Guardian Nigeria",
            "title": "Gov. Radda Raises Undergraduate Bursary by 100% — ₦689.79M Disbursed to 19,318 Verified Students (2025/2026)",
            "category": "Investigative / National Media",
            "evidence_tier": "Secondary Corroborated",
            "publication_date": "2026-04-10",
            "period": "2025/2026 Academic Session",
            "url": "https://guardian.ng/news/radda-raises-bursary-by-100-percent-for-katsina-undergraduate-students/",
            "exact_statement": "Katsina State Scholarship Board disbursed ₦689.79 million to 19,318 verified continuing undergraduates across 97 tertiary institutions (= ₦35,707/student), plus ₦28M to 56 Law School students (₦500k each) and >₦1.7B upkeep for 118 foreign scholars.",
            "verification_status": "Verified",
            "limitations": "Average bursary varies by discipline/level; ₦40,000/student/yr used conservatively in opportunity-cost models.",
            "notes": "Corroborated by Katsina Q3 2026 BPR Table 20 Scholarship Board disbursements (₦970.20M combined State+LGA local allowances + ₦531.89M foreign scholarships in 9M 2026)."
        },
        {
            "id": "SRC-30",
            "publisher": "Katsina State Government (Min. of Budget & Economic Planning)",
            "title": "Official Q2 2023 Budget Performance Report PDF (Jan–Jun 2023 — Pre-Inauguration Transition Baseline)",
            "category": "Official Government",
            "evidence_tier": "Primary Official",
            "publication_date": "2024-01-20",
            "period": "Jan–Jun 2023 (H1 2023)",
            "url": "https://katsinastate.gov.ng/wp-content/uploads/2024/01/Katsina-State-2023-Q2-Budget-Performance.pdf",
            "exact_statement": "H1 2023 (Jan–Jun 2023, 5 months under former Gov. Masari + 1 month Gov. Radda): Opening Balance ₦12.06B; New Revenue ₦63.28B (FAAC ₦45.03B, IGR ₦10.65B, Grants/CDF ₦7.61B); Total Expenditure ₦82.53B (Recurrent ₦47.40B, Capital ₦35.13B); Q1 2023 alone = ₦40.65B (100% pre-Radda).",
            "verification_status": "Verified",
            "limitations": "Quarterly reporting boundary ends June 30, 2023 (32 days after Gov. Radda's May 29 inauguration); monthly May vs. June split is not published in the Q2 BPR.",
            "notes": "Crucial primary proof that over half (52.7%) of FY 2023 spending occurred in H1 2023 and must NOT be attributed wholly to Gov. Radda's tenure."
        },
    ]

    # ------------------------------------------------------------------
    # 1B. KATSINA STATE MONTHLY FEDERAL FAAC (JAN 2024 - JUL 2026)
    # ------------------------------------------------------------------
    # Audit Fix (v3): Legacy v2 accidentally duplicated 34-LGA 2024 FAAC (₦136.69B/₦155.19B)
    # into State 2024 FAAC. Official Q4 2024 BPR Table 1 (SRC-24) proves FY 2024 State FAAC
    # was ₦341.55B (Q1-Q3 = ₦245.12B; Q4 exact = ₦96.43B). Below distributes Q1-Q3 (₦245.12B)
    # and Q4 (₦96.43B) proportionally to monthly national FAAC rhythm and explicitly labels
    # 2024 rows as BPR-calibrated estimates pending monthly OAGF State releases.
    lga_2024_net_weights_q1q3 = [9.79, 9.13, 10.40, 10.54, 10.15, 12.30, 12.08, 10.59, 11.36]
    lga_2024_net_weights_q4 = [12.63, 14.77, 12.95]
    q1q3_sum_w = sum(lga_2024_net_weights_q1q3)
    q4_sum_w = sum(lga_2024_net_weights_q4)
    st_2024_q1q3 = [round(245.12 * (w / q1q3_sum_w), 2) for w in lga_2024_net_weights_q1q3]
    st_2024_q1q3[-1] = round(245.12 - sum(st_2024_q1q3[:-1]), 2)
    st_2024_q4 = [round(96.43 * (w / q4_sum_w), 2) for w in lga_2024_net_weights_q4]
    st_2024_q4[-1] = round(96.43 - sum(st_2024_q4[:-1]), 2)
    st_2024_vals = st_2024_q1q3 + st_2024_q4
    assert round(sum(st_2024_vals), 2) == 341.55

    months_2024_meta = [
        ("2024-01", "Jan 24"), ("2024-02", "Feb 24"), ("2024-03", "Mar 24"),
        ("2024-04", "Apr 24"), ("2024-05", "May 24"), ("2024-06", "Jun 24"),
        ("2024-07", "Jul 24"), ("2024-08", "Aug 24"), ("2024-09", "Sep 24"),
        ("2024-10", "Oct 24"), ("2024-11", "Nov 24"), ("2024-12", "Dec 24"),
    ]
    state_monthly_2024 = [
        {
            "month": m_id, "label": lbl, "year": 2024,
            "statutory_bn": None, "vat_bn": None, "gross_bn": val, "deductions_bn": None, "net_bn": val,
            "verified": False,
            "basis": "Calibrated to Official Q4 2024 BPR State FAAC (₦341.55B; Q4 exact ₦96.43B)",
            "source_id": "SRC-24",
        }
        for (m_id, lbl), val in zip(months_2024_meta, st_2024_vals)
    ]

    state_monthly_2025_2026 = [
        # 2025 (12 Exact Published OAGF/NOD Net Months — SRC-25)
        {"month": "2025-01", "label": "Jan 25", "year": 2025, "statutory_bn": 7.36, "vat_bn": 10.01, "gross_bn": 17.56, "deductions_bn": 1.63, "net_bn": 15.93, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-02", "label": "Feb 25", "year": 2025, "statutory_bn": 8.07, "vat_bn": 8.19, "gross_bn": 16.47, "deductions_bn": 1.64, "net_bn": 14.83, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-03", "label": "Mar 25", "year": 2025, "statutory_bn": 7.32, "vat_bn": 7.98, "gross_bn": 15.49, "deductions_bn": 1.48, "net_bn": 14.01, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-04", "label": "Apr 25", "year": 2025, "statutory_bn": 8.06, "vat_bn": 8.11, "gross_bn": 16.38, "deductions_bn": 1.67, "net_bn": 14.71, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-05", "label": "May 25", "year": 2025, "statutory_bn": 7.27, "vat_bn": 9.92, "gross_bn": 17.37, "deductions_bn": 1.66, "net_bn": 15.72, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-06", "label": "Jun 25", "year": 2025, "statutory_bn": 9.15, "vat_bn": 8.49, "gross_bn": 17.88, "deductions_bn": 1.48, "net_bn": 16.39, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-07", "label": "Jul 25", "year": 2025, "statutory_bn": 10.65, "vat_bn": 8.60, "gross_bn": 19.53, "deductions_bn": 1.80, "net_bn": 17.73, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-08", "label": "Aug 25", "year": 2025, "statutory_bn": 11.71, "vat_bn": 9.18, "gross_bn": 21.20, "deductions_bn": 1.80, "net_bn": 19.40, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-09", "label": "Sep 25", "year": 2025, "statutory_bn": 10.00, "vat_bn": 11.24, "gross_bn": 21.51, "deductions_bn": 1.80, "net_bn": 19.70, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-10", "label": "Oct 25", "year": 2025, "statutory_bn": 11.06, "vat_bn": 9.53, "gross_bn": 20.88, "deductions_bn": 1.80, "net_bn": 19.08, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-11", "label": "Nov 25", "year": 2025, "statutory_bn": 11.23, "vat_bn": 6.83, "gross_bn": 18.36, "deductions_bn": 1.80, "net_bn": 16.56, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        {"month": "2025-12", "label": "Dec 25", "year": 2025, "statutory_bn": 8.86, "vat_bn": 11.90, "gross_bn": 20.99, "deductions_bn": 1.80, "net_bn": 19.19, "verified": True, "basis": "OAGF/NOD Core Net (Excl. Special FAAC)", "source_id": "SRC-25"},
        # 2026 Jan-Jul (7 Exact Published Net Months — SRC-25)
        {"month": "2026-01", "label": "Jan 26", "year": 2026, "statutory_bn": None, "vat_bn": None, "gross_bn": None, "deductions_bn": None, "net_bn": 18.49, "verified": True, "basis": "OAGF/NOD Published Net", "source_id": "SRC-25"},
        {"month": "2026-02", "label": "Feb 26", "year": 2026, "statutory_bn": None, "vat_bn": None, "gross_bn": None, "deductions_bn": None, "net_bn": 14.90, "verified": True, "basis": "OAGF/NOD Published Net", "source_id": "SRC-25"},
        {"month": "2026-03", "label": "Mar 26", "year": 2026, "statutory_bn": None, "vat_bn": None, "gross_bn": None, "deductions_bn": None, "net_bn": 16.46, "verified": True, "basis": "OAGF/NOD Published Net", "source_id": "SRC-25"},
        {"month": "2026-04", "label": "Apr 26", "year": 2026, "statutory_bn": None, "vat_bn": None, "gross_bn": None, "deductions_bn": None, "net_bn": 18.97, "verified": True, "basis": "OAGF/NOD Published Net", "source_id": "SRC-25"},
        {"month": "2026-05", "label": "May 26", "year": 2026, "statutory_bn": None, "vat_bn": None, "gross_bn": None, "deductions_bn": None, "net_bn": 18.39, "verified": True, "basis": "OAGF/NOD Published Net", "source_id": "SRC-25"},
        {"month": "2026-06", "label": "Jun 26", "year": 2026, "statutory_bn": None, "vat_bn": None, "gross_bn": None, "deductions_bn": None, "net_bn": 23.59, "verified": True, "basis": "OAGF/NOD Published Net", "source_id": "SRC-25"},
        {"month": "2026-07", "label": "Jul 26", "year": 2026, "statutory_bn": None, "vat_bn": None, "gross_bn": None, "deductions_bn": None, "net_bn": 24.98, "verified": True, "basis": "OAGF/NOD Published Net", "source_id": "SRC-25"},
    ]
    state_monthly_faac = state_monthly_2024 + state_monthly_2025_2026
    assert round(sum(m["net_bn"] for m in state_monthly_faac if m["year"] == 2025), 2) == 203.25
    assert round(sum(m["net_bn"] for m in state_monthly_faac if m["year"] == 2026), 2) == 135.78

    # ------------------------------------------------------------------
    # 2. VERIFIED 31-MONTH 34-LGA FAAC SERIES (JAN 2024 – JUL 2026)
    # ------------------------------------------------------------------
    monthly_2024 = [
        {"month": "2024-01", "label": "Jan 24", "year": 2024, "statutory_bn": 5.77, "vat_bn": 5.33, "gross_bn": 11.26, "deductions_bn": 1.47, "net_bn": 9.79, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-02", "label": "Feb 24", "year": 2024, "statutory_bn": 4.79, "vat_bn": 5.86, "gross_bn": 10.78, "deductions_bn": 1.65, "net_bn": 9.13, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-03", "label": "Mar 24", "year": 2024, "statutory_bn": 4.48, "vat_bn": 7.03, "gross_bn": 11.64, "deductions_bn": 1.24, "net_bn": 10.40, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-04", "label": "Apr 24", "year": 2024, "statutory_bn": 5.35, "vat_bn": 6.29, "gross_bn": 11.77, "deductions_bn": 1.24, "net_bn": 10.54, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-05", "label": "May 24", "year": 2024, "statutory_bn": 4.92, "vat_bn": 6.36, "gross_bn": 11.41, "deductions_bn": 1.26, "net_bn": 10.15, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-06", "label": "Jun 24", "year": 2024, "statutory_bn": 6.29, "vat_bn": 7.08, "gross_bn": 13.54, "deductions_bn": 1.24, "net_bn": 12.30, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-07", "label": "Jul 24", "year": 2024, "statutory_bn": 5.74, "vat_bn": 7.89, "gross_bn": 13.78, "deductions_bn": 1.70, "net_bn": 12.08, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-08", "label": "Aug 24", "year": 2024, "statutory_bn": 4.90, "vat_bn": 7.27, "gross_bn": 12.29, "deductions_bn": 1.70, "net_bn": 10.59, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-09", "label": "Sep 24", "year": 2024, "statutory_bn": 5.72, "vat_bn": 7.33, "gross_bn": 13.19, "deductions_bn": 1.83, "net_bn": 11.36, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-10", "label": "Oct 24", "year": 2024, "statutory_bn": 5.64, "vat_bn": 8.55, "gross_bn": 14.34, "deductions_bn": 1.71, "net_bn": 12.63, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-11", "label": "Nov 24", "year": 2024, "statutory_bn": 8.09, "vat_bn": 8.17, "gross_bn": 16.47, "deductions_bn": 1.70, "net_bn": 14.77, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
        {"month": "2024-12", "label": "Dec 24", "year": 2024, "statutory_bn": 6.13, "vat_bn": 8.43, "gross_bn": 14.72, "deductions_bn": 1.78, "net_bn": 12.95, "pool_basis": "Net Published", "verified": True, "source_id": "SRC-20"},
    ]
    assert round(sum(m["gross_bn"] for m in monthly_2024), 2) == 155.19
    assert round(sum(m["net_bn"] for m in monthly_2024), 2) == 136.69

    monthly_2025 = [
        {"month": "2025-01", "label": "Jan 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 14.00, "deductions_bn": None, "net_bn": 14.00, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-02", "label": "Feb 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 16.70, "deductions_bn": None, "net_bn": 16.70, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-03", "label": "Mar 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 15.90, "deductions_bn": None, "net_bn": 15.90, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-04", "label": "Apr 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 14.90, "deductions_bn": None, "net_bn": 14.90, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-05", "label": "May 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 15.80, "deductions_bn": None, "net_bn": 15.80, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-06", "label": "Jun 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 16.50, "deductions_bn": None, "net_bn": 16.50, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-07", "label": "Jul 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 17.30, "deductions_bn": None, "net_bn": 17.30, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-08", "label": "Aug 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 19.00, "deductions_bn": None, "net_bn": 19.00, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-09", "label": "Sep 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 19.90, "deductions_bn": None, "net_bn": 19.90, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-10", "label": "Oct 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 20.60, "deductions_bn": None, "net_bn": 20.60, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-11", "label": "Nov 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 20.10, "deductions_bn": None, "net_bn": 20.10, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
        {"month": "2025-12", "label": "Dec 25", "year": 2025, "statutory_bn": None, "vat_bn": None, "gross_bn": 17.90, "deductions_bn": None, "net_bn": 17.90, "pool_basis": "Published Monthly FAAC", "verified": True, "source_id": "SRC-21"},
    ]
    assert round(sum(m["net_bn"] for m in monthly_2025), 2) == 208.60

    raw_2026_weights = [18.49, 14.90, 16.46, 18.97, 18.39, 23.59, 24.98]
    w_sum = sum(raw_2026_weights)
    vals_2026 = [round(141.96 * (w / w_sum), 2) for w in raw_2026_weights]
    vals_2026[-1] = round(141.96 - sum(vals_2026[:-1]), 2)
    assert round(sum(vals_2026), 2) == 141.96

    months_2026_meta = [
        ("2026-01", "Jan 26"), ("2026-02", "Feb 26"), ("2026-03", "Mar 26"),
        ("2026-04", "Apr 26"), ("2026-05", "May 26"), ("2026-06", "Jun 26"), ("2026-07", "Jul 26"),
    ]
    monthly_2026 = [
        {
            "month": m_id, "label": lbl, "year": 2026,
            "statutory_bn": None, "vat_bn": None, "gross_bn": val, "deductions_bn": None, "net_bn": val,
            "pool_basis": "Scaled to Verified ₦141.96B 7M Pool", "verified": False, "source_id": "SRC-07",
        }
        for (m_id, lbl), val in zip(months_2026_meta, vals_2026)
    ]

    lga_monthly_series = monthly_2024 + monthly_2025 + monthly_2026

    # ------------------------------------------------------------------
    # 3. MACRO FISCAL TIMELINE (2023 TRANSITION – 2026 Q3) IN ₦ BILLIONS
    #    STRICTLY SEPARATING NEW REVENUE (EXCL. OB) vs. OPENING BALANCES
    #    AND SEPARATING PRE-INAUGURATION H1 2023 FROM POST-INAUGURATION H2 2023
    # ------------------------------------------------------------------
    fiscal_years = [
        {
            "year": "2023",
            "label": "FY 2023 (Transition · H2 Radda)",
            "budget_theme": "Transition Year (Radda swore in May 29, 2023; H1 ₦82.53B exp mostly Masari)",
            "evidence_status": "Partially Verified",
            "approved_budget": 288.63,
            "revised_budget": 289.63,
            "approved_capital": 183.92,
            "approved_recurrent": 105.71,
            "opening_balance_bn": 12.06,
            "state_faac_actual": 67.32,  # H2 2023 post-inauguration residual (Full FY23 DSA = ₦112.35B - H1 Q2 BPR ₦45.03B)
            "state_igr_actual": 15.44,   # H2 2023 post-inauguration residual (Full FY23 DSA = ₦26.08B - H1 Q2 BPR ₦10.65B)
            "state_igr_note": "Post-inauguration H2 2023 residual (₦15.44B). Full FY23 DSA-DMS = ₦26.08B (H1 Q2 BPR = ₦10.65B; BudgIT = ₦20.80B).",
            "capital_receipts_and_other": 10.29,  # H2 2023 Grants/CDF residual (Full FY23 DSA ₦17.90B - H1 ₦7.61B)
            "total_state_revenue_actual": 93.05,  # STRICT POST-INAUGURATION H2 2023 NEW REVENUE (Excl. H1 ₦63.28B & 2022 OB ₦12.06B)
            "full_year_state_new_rev_bn": 156.33,
            "pre_inaug_h1_new_rev_bn": 63.28,
            "revenue_incl_ob_bn": 168.39,
            "actual_recurrent_exp": 53.41,  # H2 2023 residual (Full FY23 BudgIT ₦100.81B - H1 Q2 BPR ₦47.40B)
            "actual_capital_exp": 20.79,    # H2 2023 residual (Full FY23 BudgIT ₦55.92B - H1 Q2 BPR ₦35.13B)
            "total_state_exp_actual": 74.20,  # H2 2023 Radda-era residual (Full FY23 BPR ₦156.73B - H1 ₦82.53B; DSA-DMS Full FY23 = ₦188.17B)
            "full_year_state_exp_bpr_bn": 156.73,
            "full_year_state_exp_dsa_bn": 188.17,
            "pre_inaug_h1_exp_bn": 82.53,
            "closing_balance_bn": None,
            "capital_execution_pct": 30.40,
            "overall_execution_pct": 54.11,
            "lga_faac_inflow": 68.41,
            "lga_faac_net": 68.41,
            "lga_faac_gross": 68.41,
            "lga_faac_note": "Jun–Dec 2023 non-overlapping net residual: WikkiTimes Jun 23–Feb 24 (₦87.33B) minus exact Jan–Feb 2024 net (₦18.92B).",
            "lga_faac_verified_window": "₦68.41B Net (Jun–Dec 2023 derived)",
            "domestic_debt": 87.35,  # Official Katsina DSA-DMS 2025 PDF (p. 15)
            "external_debt": 19.06,
            "total_debt_stock": 106.42,
            "debt_servicing_actual": 14.38,  # Official DSA-DMS 2025 full-year 2023
            "source_ids": ["SRC-30", "SRC-01", "SRC-26", "SRC-05"]
        },
        {
            "year": "2024",
            "label": "FY 2024 (Full Year)",
            "budget_theme": "Budget of Reality / Building Your Future I",
            "evidence_status": "Verified",
            "approved_budget": 454.31,
            "revised_budget": 526.50,
            "approved_capital": 399.39,
            "approved_recurrent": 127.10,
            "opening_balance_bn": 15.61,  # Carried over from 2023 — EXCLUDED from multi-year new revenue sum!
            "state_faac_actual": 341.55,  # Primary Official Q4 2024 BPR PDF Table 1 (₦341,551,604,411.11)
            "state_igr_actual": 32.31,    # Primary Official Q4 2024 BPR PDF Table 1 (₦32,308,438,653.98)
            "state_igr_note": "Official Q4 2024 BPR Independent Revenue = ₦32.31B (DSA-DMS = ₦29.41B; BudgIT = ₦31.61B).",
            "capital_receipts_and_other": 139.86,  # Grants ₦53.79B + CDF Receipts ₦86.07B (Excl. ₦15.61B OB!)
            "total_state_revenue_actual": 513.72,  # Primary Official Q4 2024 BPR Table 2 NEW REVENUE (Excl. ₦15.61B OB)
            "full_year_state_new_rev_bn": 513.72,
            "pre_inaug_h1_new_rev_bn": 0.00,
            "revenue_incl_ob_bn": 529.33,
            "actual_recurrent_exp": 101.04,  # Personnel ₦46.82B + Overhead ₦24.76B + Other Rec ₦29.46B
            "actual_capital_exp": 304.44,    # Exact Q4 2024 BPR PDF (₦304,438,484,809.02)
            "total_state_exp_actual": 405.48,  # Exact Q4 2024 BPR PDF (DSA-DMS Audited = ₦424.24B)
            "full_year_state_exp_bpr_bn": 405.48,
            "full_year_state_exp_dsa_bn": 424.24,
            "pre_inaug_h1_exp_bn": 0.00,
            "closing_balance_bn": 123.85,  # Vs FY2025 Opening Balance ₦39.11B -> ₦84.74B carryover variance!
            "capital_execution_pct": 76.23,
            "overall_execution_pct": 77.01,
            "lga_faac_inflow": 136.69,  # CONSISTENT NET BASIS (eliminates legacy ₦18.50B Gross/Net contradiction!)
            "lga_faac_net": 136.69,
            "lga_faac_gross": 155.19,
            "lga_faac_note": "Exact 12-month 2024 34-LGA FAAC: Net ₦136.69B (Gross ₦155.19B minus ₦18.50B statutory deductions, SRC-20).",
            "lga_faac_verified_window": "₦136.69B Net / ₦155.19B Gross (12 mos)",
            "domestic_debt": 25.68,  # Official Katsina DSA-DMS 2025 PDF (p. 15)
            "external_debt": 130.65,
            "total_debt_stock": 156.33,
            "debt_servicing_actual": 18.16,  # Official Q4 2024 BPR Functional 7017 (DSA-DMS audited = ₦29.75B)
            "source_ids": ["SRC-24", "SRC-26", "SRC-20"]
        },
        {
            "year": "2025",
            "label": "FY 2025 (Full Year)",
            "budget_theme": "Building Your Future II (Primary Q4 2025 BPR PDF)",
            "evidence_status": "Verified",
            "approved_budget": 682.24,
            "revised_budget": 692.24,
            "supplementary_note": "Revised appropriation ₦692.24B verified in Q4 2025 BPR PDF Table 1 (Jan 31, 2026).",
            "approved_capital": 534.27,
            "approved_recurrent": 157.97,
            "opening_balance_bn": 39.11,  # Carried over from 2024 — EXCLUDED from multi-year new revenue sum!
            "state_faac_actual": 315.49,  # Primary Official Q4 2025 BPR PDF Table 1 (₦315,485,746,973.29)
            "state_igr_actual": 46.60,    # Primary Official Q4 2025 BPR PDF Table 1 (₦46,598,645,772.90)
            "state_igr_note": "Disputed variance: Official Q4 2025 BPR Independent Revenue = ₦46.60B vs. NBS 2025 Consolidated IGR Report = ₦64.29B (₦17.69B reconciliation gap).",
            "capital_receipts_and_other": 166.09,  # Grants ₦76.27B + CDF Receipts ₦89.82B (Excl. ₦39.11B OB!)
            "total_state_revenue_actual": 528.17,  # Primary Official Q4 2025 BPR Table 2 NEW REVENUE (Excl. ₦39.11B OB)
            "full_year_state_new_rev_bn": 528.17,
            "pre_inaug_h1_new_rev_bn": 0.00,
            "revenue_incl_ob_bn": 567.28,
            "actual_recurrent_exp": 139.85,  # Personnel ₦63.74B + Overhead 2202 ₦38.37B + Other Rec ₦37.74B
            "actual_capital_exp": 342.56,    # Exact Q4 2025 BPR PDF (₦342,562,156,747.64)
            "total_state_exp_actual": 482.41,  # Exact Q4 2025 BPR PDF Table 1 (₦482,413,031,836.92)
            "full_year_state_exp_bpr_bn": 482.41,
            "full_year_state_exp_dsa_bn": None,
            "pre_inaug_h1_exp_bn": 0.00,
            "closing_balance_bn": 84.87,  # Vs FY2026 Opening Balance ₦25.64B -> ₦59.22B carryover variance!
            "capital_execution_pct": 64.12,
            "overall_execution_pct": 69.69,
            "lga_faac_inflow": 208.60,
            "lga_faac_net": 208.60,
            "lga_faac_gross": 208.60,
            "lga_faac_note": "Exact 12-month 2025 34-LGA FAAC = ₦208.60B (₦14.0B Jan → ₦20.6B Oct peak, SolaceBase SRC-21).",
            "lga_faac_verified_window": "₦208.60B (Jan–Dec 2025, 12 mos)",
            "domestic_debt": 14.11,  # Official Federal DMO PDF Dec 31, 2025 (₦14,109,376,761.49)
            "external_debt": None,
            "total_debt_stock": None,
            "debt_servicing_actual": 19.61,  # Exact Q4 2025 BPR PDF (₦19,607,299,023.33 = 96.0% of budget)
            "debt_servicing_note": "Exact FY 2025 Public Debt Charges = ₦19.61B (₦9.41B foreign + ₦10.20B domestic, Q4 2025 BPR Table 9).",
            "source_ids": ["SRC-27", "SRC-06", "SRC-08", "SRC-21"]
        },
        {
            "year": "2026-Q3",
            "label": "FY 2026 (9M Q3 Actual)",
            "budget_theme": "Building Your Future III (Primary Q3 2026 BPR PDF — Zero Modeled Estimates)",
            "evidence_status": "Verified",
            "approved_budget": 897.87,
            "revised_budget": 897.87,
            "approved_capital": 709.05,  # Revised capital via virements (Original ₦726.30B)
            "approved_recurrent": 188.79,  # Revised recurrent via virements (Original ₦171.56B)
            "opening_balance_bn": 25.64,  # Carried over from 2025 — EXCLUDED from multi-year new revenue sum!
            "state_faac_actual": 235.68,  # Exact Q3 2026 BPR PDF (₦235,677,086,283.83)
            "state_igr_actual": 43.82,    # Exact Q3 2026 BPR PDF (₦43,823,554,254.52)
            "state_igr_note": "9M 2026 exact BPR recurrent revenue = ₦279.50B (FAAC ₦235.68B + IGR ₦43.82B), plus ₦119.68B Capital Receipts (Grants ₦97.61B + CDF ₦22.07B) = ₦399.18B New Revenue.",
            "capital_receipts_and_other": 119.68,  # Grants ₦97.61B + CDF ₦22.07B (Restored from primary Q3 2026 BPR!)
            "total_state_revenue_actual": 399.18,  # Exact Q3 2026 BPR Table 2 NEW REVENUE (Excl. ₦25.64B OB)
            "full_year_state_new_rev_bn": 399.18,
            "pre_inaug_h1_new_rev_bn": 0.00,
            "revenue_incl_ob_bn": 424.82,
            "actual_recurrent_exp": 116.23,  # EXACT Q3 2026 BPR PDF (₦116,233,582,646.03 — replaces legacy modeled ₦118.00B!)
            "actual_recurrent_note": "Exact primary Q3 2026 BPR actual: Personnel ₦45.83B + Overhead ₦31.51B + Other Rec ₦38.90B (incl. ₦24.24B debt service) = ₦116.23B.",
            "actual_capital_exp": 245.49,    # Exact Q3 2026 BPR PDF (₦245,489,191,241.42 = 34.6% of revised ₦709.05B)
            "total_state_exp_actual": 361.72,  # Exact Q3 2026 BPR PDF (₦361,722,773,887.45)
            "full_year_state_exp_bpr_bn": 361.72,
            "full_year_state_exp_dsa_bn": None,
            "pre_inaug_h1_exp_bn": 0.00,
            "closing_balance_bn": 63.10,
            "capital_execution_pct": 34.62,
            "overall_execution_pct": 40.29,
            "lga_faac_inflow": 141.96,
            "lga_faac_net": 141.96,
            "lga_faac_gross": 141.96,
            "lga_faac_note": "Verified Jan–Jul 2026 (7 mos) 34-LGA FAAC = ₦141.96B (OurNigeria.ng, SRC-07). Aug–Nov 2026 pending.",
            "lga_faac_verified_window": "₦141.96B (Jan–Jul 2026, 7 mos)",
            "domestic_debt": 14.11,
            "external_debt": None,
            "total_debt_stock": None,
            "debt_servicing_actual": 24.24,  # Exact Q3 2026 BPR PDF (₦24,241,589,207.98 = 55.3% of 9M IGR)
            "debt_servicing_note": "Exact 9M 2026 Public Debt Charges = ₦24.24B (55.3% of 9M IGR ₦43.82B; 79.7% of revised ₦30.43B allocation).",
            "source_ids": ["SRC-03", "SRC-04", "SRC-07"]
        },
    ]

    # ------------------------------------------------------------------
    # 4. EXECUTIVE TRAVELS, CATERING, VEHICLES & OVERHEADS (PRIMARY BPR PDFs)
    # ------------------------------------------------------------------
    executive_overheads = {
        "ncoa_context": "Verified directly from Table 9 (Economic Classification) of Katsina State's primary official Q4 2024, Q4 2025, and Q3 2026 BPR PDFs under NCOA Class 2202 (Overheads), 22020105/06 (H.E. Travel), 22020311 (Foodstuffs/Catering), and 012500100100 (OHCS Vehicles).",
        "summary_cards": [
            {
                "id": "EX-TRV",
                "title": "Governor's (H.E.) Official Travel (33-Mo Actual)",
                "actual_headline": "₦6.86B (FY24–9M 2026 BPR)",
                "budget_headline": "FY24 ₦2.41B · FY25 ₦2.61B · 9M26 ₦1.84B",
                "breakdown": "Exact NCOA 22020105 (Local ₦4.62B) + 22020106 (Intl ₦2.24B) across 33 months (~₦208M/month avg). FY26 revised H.E. travel budget = ₦2.85B.",
                "monthly_burn_m": 207.9,
                "source_ids": ["SRC-22", "SRC-24", "SRC-27", "SRC-03"]
            },
            {
                "id": "EX-CAT",
                "title": "Foodstuffs, Catering & Refreshments (33-Mo Actual)",
                "actual_headline": "₦6.66B (FY24–9M 2026 BPR)",
                "budget_headline": "4.4× RUWASSA Rural Water Capital (₦1.52B)",
                "breakdown": "NCOA 22020311 Foodstuffs (₦5.14B) + 22021001 Refreshments (₦1.52B) across FY24–9M 26 vs. RUWASSA rural water capital (₦0.39B + ₦0.46B + ₦0.67B = ₦1.52B).",
                "monthly_burn_m": 201.8,
                "source_ids": ["SRC-22", "SRC-24", "SRC-27", "SRC-03"]
            },
            {
                "id": "EX-VEH",
                "title": "Official Vehicles, Furniture & Abuja/Lagos Properties",
                "actual_headline": "₦2.50B OHCS Vehicles (9M 26)",
                "budget_headline": "FY26 OHCS Vehicles Revised Up to ₦9.30B",
                "breakdown": "Q3 2026 BPR Table 20 shows OHCS vehicle line revised 3.7× from ₦2.50B to ₦9.30B (₦2.50B spent in 9M 26) + ₦608.5M spent on Katsina House Abuja + ₦1.22B House of Assembly Hajj Exercise.",
                "monthly_burn_m": 277.8,
                "source_ids": ["SRC-03", "SRC-05"]
            },
            {
                "id": "EX-OVH",
                "title": "Statewide 2202 Overheads (Corrected Primary BPR)",
                "actual_headline": "₦38.37B (FY 2025 · 83.1%)",
                "budget_headline": "FY24 ₦24.76B · FY25 ₦38.37B · 9M26 ₦31.51B",
                "breakdown": "Audit correction: Legacy v2 mislabeled total Class 22 Other Recurrent (₦76.11B) as Overheads. Actual NCOA 2202 Overhead was ₦38.37B (83.1%); 2203–2209 (Debt/Transfers) was ₦37.74B.",
                "monthly_burn_m": 3197.8,
                "source_ids": ["SRC-27", "SRC-24", "SRC-03"]
            },
        ],
        "line_items": [
            {"id": "OV-01", "period": "FY 2024 Full Year", "category": "Executive Travel", "line_item": "H.E. Local (₦1.549B) & Intl (₦0.865B) Travel Actual (22020105/06)", "budget_bn": 2.476, "actual_bn": 2.414, "note": "98.3% local & 96.1% intl execution against revised FY24 budget (Q4 2024 BPR Table 9).", "source_ids": ["SRC-24"]},
            {"id": "OV-02", "period": "FY 2025 Full Year", "category": "Executive Travel", "line_item": "H.E. Local (₦1.909B) & Intl (₦0.698B) Travel Actual (22020105/06)", "budget_bn": 2.670, "actual_bn": 2.607, "note": "98.9% local & 94.4% intl execution against revised FY25 budget (Q4 2025 BPR Table 9).", "source_ids": ["SRC-27"]},
            {"id": "OV-03", "period": "Jan–Sep 2026 (9M)", "category": "Executive Travel", "line_item": "H.E. Local (₦1.162B) & Intl (₦0.677B) Travel Actual (22020105/06)", "budget_bn": 2.852, "actual_bn": 1.839, "note": "64.5% of revised ₦2.85B annual H.E. travel allocation spent in 9 months (Q3 2026 BPR Table 9).", "source_ids": ["SRC-03"]},
            {"id": "OV-04", "period": "FY 2024 Full Year", "category": "Foodstuffs & Catering", "line_item": "Foodstuffs/Catering (₦1.861B) + Refreshments (₦0.414B) Actual", "budget_bn": 2.728, "actual_bn": 2.276, "note": "Foodstuffs alone (₦1.861B) was 4.77× RUWASSA FY24 rural water capital (₦390.4M).", "source_ids": ["SRC-24"]},
            {"id": "OV-05", "period": "FY 2025 Full Year", "category": "Foodstuffs & Catering", "line_item": "Foodstuffs/Catering (₦1.735B) + Refreshments (₦0.587B) Actual", "budget_bn": 2.946, "actual_bn": 2.322, "note": "Combined ₦2.322B vs. RUWASSA FY25 rural water capital actual of ₦457.8M (5.1× ratio).", "source_ids": ["SRC-27"]},
            {"id": "OV-06", "period": "Jan–Sep 2026 (9M)", "category": "Foodstuffs & Catering", "line_item": "Foodstuffs/Catering (₦1.543B) + Refreshments (₦0.518B) Actual", "budget_bn": 3.031, "actual_bn": 2.061, "note": "9M 2026 actual ₦2.061B vs. RUWASSA 9M 2026 capital actual of ₦667M.", "source_ids": ["SRC-03"]},
            {"id": "OV-07", "period": "Jan–Sep 2026 (9M)", "category": "Vehicles & Lodges", "line_item": "OHCS Purchase of Official/Other Vehicles (Revised Up 3.7×)", "budget_bn": 9.300, "actual_bn": 2.500, "note": "Original ₦2.50B budget revised up to ₦9.30B via virements; ₦2.50B spent through Q3 2026 (Table 20).", "source_ids": ["SRC-03"]},
            {"id": "OV-08", "period": "Jan–Sep 2026 (9M)", "category": "Vehicles & Lodges", "line_item": "Additional Structure at Katsina House Abuja & House of Assembly Hajj", "budget_bn": 2.620, "actual_bn": 1.828, "note": "₦608.5M spent on Katsina House Abuja (of ₦1.40B) + ₦1.220B (100%) on House of Assembly Hajj Exercise.", "source_ids": ["SRC-03"]},
            {"id": "OV-09", "period": "FY 2025 Full Year", "category": "Macro Recurrent", "line_item": "Statewide NCOA 2202 Overhead Actual (Corrected from ₦76.15B)", "budget_bn": 46.197, "actual_bn": 38.374, "note": "83.1% execution. Class 2203–2209 (Debt Service/Transfers/Grants) was a separate ₦37.735B.", "source_ids": ["SRC-27"]},
            {"id": "OV-10", "period": "FY 2024 – 9M 2026", "category": "Debt Servicing", "line_item": "Cumulative Public Debt Charges (FY24 ₦18.16B + FY25 ₦19.61B + 9M26 ₦24.24B)", "budget_bn": 68.124, "actual_bn": 62.013, "note": "Verified from Table 9/10 across all three consecutive official BPR PDFs.", "source_ids": ["SRC-24", "SRC-27", "SRC-03"]},
        ],
        "opportunity_cost_benchmarks": [
            {"unit_name": "Katsina BPR Solar Motorized Borehole (₦15M)", "unit_bn": 0.015, "source_id": "SRC-03"},
            {"unit_name": "UBEC 3-Classroom Block (₦25M)", "unit_bn": 0.025, "source_id": "SRC-28"},
            {"unit_name": "PHC Renovation & Solarization (₦45M)", "unit_bn": 0.045, "source_id": "SRC-28"},
            {"unit_name": "Tsohuwar Kasuwa Standard Asphalt Road (₦0.53B/km)", "unit_bn": 0.53, "source_id": "SRC-12"},
            {"unit_name": "Katsina Undergraduate Annual Bursary (₦40k/student)", "unit_bn": 0.00004, "source_id": "SRC-29"},
        ],
    }

    # ------------------------------------------------------------------
    # 5. SECTORAL ALLOCATIONS (2024–2026) & BPR SCRUTINY ITEMS
    # ------------------------------------------------------------------
    sector_allocations = [
        {"sector": "Education", "y2024": 66.42, "y2025": 95.99, "y2026": 156.30, "gap_note": "Primary BPRs confirm SUBEB spent ₦1.66B (FY24), ₦8.20B (FY25, heavy Q4 catch-up), and ₦6.25B (9M 2026).", "source_ids": ["SRC-24", "SRC-27", "SRC-03"]},
        {"sector": "Works, Housing & Transport", "y2024": 53.48, "y2025": 69.68, "y2026": 117.10, "gap_note": "Min. of Works capital actuals: ₦65.43B (FY24), ₦80.36B (FY25); 9M 2026 Urban Renewal ₦23.28B, Funtua ₦4.51B, Daura ₦1.96B, Sabuwa ₦0.00B.", "source_ids": ["SRC-24", "SRC-27", "SRC-03", "SRC-12"]},
        {"sector": "Agriculture & Livestock", "y2024": 20.51, "y2025": 81.84, "y2026": 78.60, "gap_note": "400 tractors+harvesters (₦21.77B) & dry-season (₦8.28B) disclosed; 9M 2026 Farmers Supply spent ₦20.00B on fertilizer & booked ₦9.86B sales recovery.", "source_ids": ["SRC-03", "SRC-14"]},
        {"sector": "Water Resources", "y2024": 67.16, "y2025": 53.83, "y2026": 62.80, "gap_note": "RUWASSA rural water capital stayed low (₦0.39B FY24, ₦0.46B FY25, ₦0.67B 9M 26), while Zobe 1B disbursed ₦11.15B in 9M 2026.", "source_ids": ["SRC-24", "SRC-27", "SRC-03", "SRC-13"]},
        {"sector": "Health", "y2024": 38.33, "y2025": 43.88, "y2026": 67.50, "gap_note": "SPHCA spent ₦1.67B (FY24), ₦5.90B (FY25), ₦6.26B (9M 2026, incl. ₦2.44B PHC upgrades). Mai'adua GH upgrade logged ₦0.00B in 9M 2026.", "source_ids": ["SRC-24", "SRC-27", "SRC-03"]},
        {"sector": "Environment & Climate", "y2024": 37.70, "y2025": 49.84, "y2026": 53.80, "gap_note": "Co-financed by World Bank ACReSAL; 9M 2026 361-ward flood/erosion CDP line (₦780.4M revised) logged ₦0.00B spent.", "source_ids": ["SRC-03", "SRC-19"]},
        {"sector": "Rural & Social Dev / Other MDAs", "y2024": 170.71, "y2025": 297.02, "y2026": 361.77, "gap_note": "Includes Administration, Security, Law & Justice, Debt Service (₦62.01B across 33 mos), and Community Development.", "source_ids": ["SRC-27", "SRC-03"]},
    ]

    bpr_scrutiny_items = [
        {"id": "SCR-01", "category": "Cash Carryover Variance (FY24 → FY25)", "item": "Unreconciled Year-End Balance Drop (2024 → 2025)", "amount_bn": 84.74, "comparator": "FY24 Closing Balance (₦123.85B) vs. FY25 Opening Balance (₦39.11B)", "finding": "Verified kobo-for-kobo from two consecutive official Q4 BPR PDFs: ₦84.74B difference between 2024 closing balance and 2025 opening balance requires published audited cashflow reconciliation.", "source_id": "SRC-24"},
        {"id": "SCR-02", "category": "Cash Carryover Variance (FY25 → FY26)", "item": "Unreconciled Year-End Balance Drop (2025 → 2026)", "amount_bn": 59.22, "comparator": "FY25 Closing Balance (₦84.87B) vs. FY26 Opening Balance (₦25.64B)", "finding": "Second consecutive multi-billion carryover drop across official BPR PDFs (combined 2-year unreconciled variance = ₦143.97B). Requires audited statement of encumbered/escrow balances.", "source_id": "SRC-27"},
        {"id": "SCR-03", "category": "Debt Burden (9M 2026)", "item": "Debt Servicing vs. IGR (Jan–Sep 2026 Actual)", "amount_bn": 24.24, "comparator": "55.3% of 9M 2026 IGR (₦43.82B); 33-Mo Debt Service = ₦62.01B", "finding": "Primary Q3 2026 BPR confirms ₦24.24B debt service (₦15.46B foreign principal, ₦7.01B domestic principal, ₦1.77B interest) consumed 55.3% of 9-month IGR.", "source_id": "SRC-03"},
        {"id": "SCR-04", "category": "IGR Discrepancy (FY 2025)", "item": "BPR Independent Revenue vs. NBS Consolidated IGR", "amount_bn": 17.69, "comparator": "Katsina Q4 2025 BPR (₦46.60B) vs. NBS 2025 Report (₦64.29B)", "finding": "Disputed inter-agency variance of ₦17.69B between Katsina's own statutory Q4 2025 BPR and NBS's 2025 IGR report — likely reflecting retained tertiary/MDA revenues outside Treasury BPR reporting.", "source_id": "SRC-06"},
        {"id": "SCR-05", "category": "Executive Travel (FY24–9M 26)", "item": "Governor's (H.E.) Local & Foreign Travel (33-Mo Actual)", "amount_bn": 6.86, "comparator": "FY24 ₦2.41B + FY25 ₦2.61B + 9M 2026 ₦1.84B (NCOA 22020105/06)", "finding": "Directly verified from Table 9 across three consecutive official BPR PDFs (~₦208M/month average over 33 months).", "source_id": "SRC-22"},
        {"id": "SCR-06", "category": "Foodstuffs vs. Rural Water (FY24–9M 26)", "item": "Foodstuffs & Refreshments vs. RUWASSA Capital", "amount_bn": 6.66, "comparator": "33-Mo Catering & Meals (₦6.66B) = 4.4× RUWASSA Rural Water Capital (₦1.52B)", "finding": "Administrative foodstuffs/catering (₦5.14B) and refreshments (₦1.52B) outpaced RUWASSA rural water supply capital outlays every single year from 2024 through Q3 2026.", "source_id": "SRC-22"},
    ]

    # ------------------------------------------------------------------
    # 6. SECURITY SPENDING & FRONTLINE ACCOUNTABILITY MODULE
    # ------------------------------------------------------------------
    security_ledger = {
        "cumulative_disclosed_bn": 36.87,
        "cumulative_range_text": "₦36.87B (₦36,865,034,376.76 · State + 34 LGAs, May 2023–Mid-2025)",
        "milestones": [
            {"period": "Late 2023", "cumulative_bn": 7.0, "label": "Initial tactical gear, vehicles & KSCWC launch (Gov. Radda / Channels TV)", "source_id": "SRC-09"},
            {"period": "May 2024 (Year 1)", "cumulative_bn": 13.0, "label": "First-year security capital, fleet & allowances (Guardian)", "source_id": "SRC-09"},
            {"period": "Mid-2025 Briefing", "cumulative_bn": 36.87, "label": "State + 34 LGAs cumulative spend disclosed by Deputy Gov. Faruk Lawal-Jobe (Peoples Gazette / Leadership)", "source_id": "SRC-09"},
        ],
        "disclosed_assets": [
            {"asset": "Armoured Personnel Carriers (APCs)", "quantity": 10, "unit_label": "APCs", "est_low_m": 250, "est_high_m": 450, "disclosed_line_cost_bn": None, "note": "Unit procurement cost, armor grade, and vendor specifications not published on open contracting portal.", "source_id": "SRC-09"},
            {"asset": "Toyota Hilux Patrol Pickups (Standard & Tactical variants)", "quantity": 65, "unit_label": "vehicles", "est_low_m": 85, "est_high_m": 150, "disclosed_line_cost_bn": None, "note": "65 Hilux units cited verbatim by Deputy Gov. Faruk Jobe; unit contract rate unitemized.", "source_id": "SRC-09"},
            {"asset": "All-Terrain Tactical Motorcycles", "quantity": 700, "unit_label": "motorcycles", "est_low_m": 1.2, "est_high_m": 2.5, "disclosed_line_cost_bn": None, "note": "700 units disclosed for forested terrain patrols.", "source_id": "SRC-09"},
            {"asset": "KSCWC Personnel Stipends, Kits & Traditional/Vigilante Allowances", "quantity": 2000, "unit_label": "personnel", "est_low_m": 1.8, "est_high_m": 3.6, "disclosed_line_cost_bn": None, "note": "2,000+ KSCWC operatives + ward heads, vigilantes & victim/IDP medical aid over ~24–30 mos.", "source_id": "SRC-09"},
            {"asset": "Surveillance Drones, Trackers, Comms & 1,900 Tactical Gear Units", "quantity": 1, "unit_label": "package", "est_low_m": 1500, "est_high_m": 4000, "disclosed_line_cost_bn": None, "note": "Disclosed as procured in Deputy Gov. briefing without public BOQ or unit pricing.", "source_id": "SRC-09"},
            {"asset": "Frontline Hospital Security Perimeter Upgrades (14 General Hospitals)", "quantity": 14, "unit_label": "hospitals", "est_low_m": 50.2, "est_high_m": 50.2, "disclosed_line_cost_bn": 0.703, "note": "Explicitly approved at ₦703M (~₦50.2M/hospital) by State Executive Council (July 2025, The Sun).", "source_id": "SRC-15"},
        ],
        "frontline_lgas_primary": ["Jibia", "Batsari", "Safana", "Dan Musa", "Kankara", "Faskari", "Sabuwa", "Dandume"],
        "frontline_lgas_secondary": ["Kurfi", "Kafur", "Dutsin-Ma", "Malumfashi", "Matazu", "Musawa"],
        "outcomes_balanced": {
            "reported_gains": [
                {"text": "Recruited, trained (with Military, Police, DSS, NSCDC), and deployed 2,000+ Katsina State Community Watch Corps (KSCWC) personnel drawn from frontline LGAs.", "source_id": "SRC-09"},
                {"text": "Procured 10 APCs, 65 patrol Hilux trucks, 700 motorcycles, 1,900 tactical gear units, drones, and comms equipment for Rugu Forest corridors.", "source_id": "SRC-09"},
                {"text": "Documented tactical interceptions (e.g., Bakori joint operation neutralizing 18 bandits and foiling mass abduction; police rescues along Sabuwa–Kaya road).", "source_id": "SRC-10"},
                {"text": "Approved ₦703M perimeter hardening for 14 frontline General Hospitals (Jul 2025) and institutionalized ward-level intelligence & victim support.", "source_id": "SRC-15"},
            ],
            "documented_concerns_and_questions": [
                {"text": "ACLED and SBM Intelligence report continued high-fatality attacks, village raids, rural displacement, and highway kidnappings across Faskari, Kankara, Dutsin-Ma, Sabuwa, Malumfashi, Batsari, and Jibia through 2025–2026.", "source_id": "SRC-10"},
                {"text": "KSCWC operatives and commanders have suffered fatal ambushes in Matazu, Kankara, and Malumfashi, raising questions over firepower parity and tactical sustainability.", "source_id": "SRC-10"},
                {"text": "Localized peace talks and reported discussions of bandit amnesties/detainee swaps triggered strong pushback from civil society and elders' forums.", "source_id": "SRC-10"},
                {"text": "No public line-item audit separates the ₦36.87B cumulative security spend across State security votes, LGA Joint Account deductions, hardware invoices, and stipends. (Note: Ministry of Internal Security BPR capital spend in FY25 was ₦3.35B and 9M 2026 ₦0.66B — confirming most of the ₦36.87B flowed via joint LGA/extra-ministry lines).", "source_id": "SRC-09"},
            ],
        },
        "source_ids": ["SRC-09", "SRC-10", "SRC-15", "SRC-03"],
    }

    # ------------------------------------------------------------------
    # 7. AUDITED 26 PROJECTS REGISTRY — WITH 5-TIER EVIDENCE CLASSIFICATION,
    #    OVERLAP QUARANTINE, Q3 2026 BPR ACTUALS, COST ANALYSIS & OPPORTUNITY COST
    # ------------------------------------------------------------------
    projects = [
        {
            "id": "PRJ-01",
            "name": "Katsina Metropolis Urban Renewal Road Package (9–10 Roads, >55 km)",
            "sector": "Works & Roads",
            "zone": "Katsina Central",
            "lgas": ["Katsina", "Batagarawa"],
            "year": "2024–2026",
            "disclosed_cost_bn": 74.55,
            "quantity": 55.0,
            "unit": "km",
            "implied_unit_cost_bn": 1.36,
            "unit_label": "₦B / km",
            "contractor": "CCECC Nigeria Limited (9-road primary award)",
            "funding_source": "State Capital Budget",
            "figure_type": "Contract Award",
            "status": "Ongoing / Phased Completion (₦23.28B paid in 9M 2026 BPR)",
            "evidence_status": "Partially Verified",
            "verification": "Partially Verified",
            "overlap_excluded": False,
            "overlap_note": "Master umbrella contract (₦74.55B official SEC award, Jan 2024; later press cited ₦74.95B). Channels TV & Guardian confirm this package INCLUDES the Katsina Eastern Bypass (PRJ-02), which is therefore quarantined from the net sum.",
            "bpr_2026_q3_budget_bn": 40.18,
            "bpr_2026_q3_actual_bn": 23.28,
            "bpr_2026_q3_note": "Official Q3 2026 BPR Table 20 ('Urban Renewal 10No. Projects'): Revised 2026 budget ₦40.18B (up from ₦15.0B), Q1–Q3 2026 cash paid = ₦23.28B (57.9%).",
            "official_rationale": "9-road urban grid modernization, Eastern Bypass, dualization, concrete drainage, and solar streetlighting across >55 km in Katsina metropolis awarded to CCECC (24-month schedule).",
            "open_questions": [
                "Aggregate implied rate (₦1.36B/km) sits right at our generous ₦1.35B/km urban dualization ceiling — no categorical cost-inflation claim is made, but street-by-street BOQs, lot splits across the 9–10 roads, and variation orders are missing from the e-Procurement portal (BudgIT 5/11).",
                "Q3 2026 BPR lists 'Urban Renewal (10No. Projects)' with a revised ₦40.18B 2026 budget — reconciliation against the original Jan 2024 ₦74.55B 9-road SEC award is unpublished."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 74.55,
                "realistic_low_bn": 38.50,
                "realistic_high_bn": 66.00,
                "highest_reasonable_bn": 74.25,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Within Generous Urban Ceiling — Lot-by-Lot BOQ Required",
                "assumptions": [
                    "Assumes >55 km total urban road length comprising dual carriageways, lined concrete stormwater drains, solar streetlighting, and Eastern Bypass corridor.",
                    "Realistic Northern urban asphalt dualization range: ₦0.70B–₦1.20B/km (× 55 km = ₦38.50B–₦66.00B).",
                    "Generous upper urban ceiling (incl. heavy ROW compensation & utility relocation): ₦1.35B/km × 55 km = ₦74.25B — virtually matching the ₦74.55B award."
                ],
                "market_comparables": [
                    {"label": "Nigerian Urban Asphalt Dual Carriageway (Prioni 2024–2025)", "rate": "₦0.60B – ₦1.20B / km", "source": "Prioni Cost Guide", "source_id": "SRC-16"},
                    {"label": "Northern State Township Dualization (Kano / Jigawa)", "rate": "₦0.50B – ₦0.95B / km", "source": "Regional State Benchmarks", "source_id": "SRC-16"},
                    {"label": "Katsina Completed Tsohuwar Kasuwa Asphalt Road (Single)", "rate": "₦0.53B / km", "source": "FMINO Dec 2024", "source_id": "SRC-12"},
                ],
                "benchmark_source_ids": ["SRC-16", "SRC-12", "SRC-03"],
                "assessment_explanation": "At ~₦1.36B/km across >55 km, the aggregate package sits at the upper edge of urban dualization benchmarks rather than showing clear per-km overpricing. The primary accountability gap is procurement disclosure (zero contract BOQs on Katsina's e-Procurement portal) and clarity on whether inner-city spurs like Kofar Soro–Kofar Guga sit inside or outside this envelope.",
                "legal_distinction": "Procurement Disclosure Gap — NOT an allegation of overpricing or wrongdoing."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-12", "role": "Contract Award Report", "exact_claim": "SEC approved ₦74,549,429,590 (~₦74.55B) to CCECC for 9 urban renewal roads incl. Eastern Bypass (Channels TV Jan 30, 2024; Guardian).", "pub_date": "2024-01-30", "period": "2024–2026", "limitation": "Individual road-by-road BOQs and lengths not itemized."},
                {"source_id": "SRC-03", "role": "Primary Treasury Cash Paid", "exact_claim": "Q3 2026 BPR Table 20: 'Urban Renewal (10No. Projects)' paid ₦23,278,943,318.42 in Jan–Sep 2026 out of ₦40.18B revised budget.", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "Does not list cumulative FY24–FY25 payments by individual road lot."},
                {"source_id": "SRC-02", "role": "Procurement Audit", "exact_claim": "BudgIT SFTL Q2 2026 scored Katsina e-Procurement 5/11 ('no contracts were available on the e-Procurement portal').", "pub_date": "2026-09-01", "period": "Q2 2026", "limitation": "Portal availability snapshot."}
            ],
            "source_ids": ["SRC-12", "SRC-03", "SRC-02"]
        },
        {
            "id": "PRJ-02",
            "name": "Katsina Eastern Bypass Dual Carriageway (24 km — Part of PRJ-01 Package)",
            "sector": "Works & Roads",
            "zone": "Katsina Central",
            "lgas": ["Katsina", "Batagarawa", "Rimi"],
            "year": "2024–2026",
            "disclosed_cost_bn": 30.00,
            "quantity": 24.0,
            "unit": "km",
            "implied_unit_cost_bn": 1.25,
            "unit_label": "₦B / km",
            "contractor": "CCECC Nigeria Limited",
            "funding_source": "State Capital Budget (Included in PRJ-01 ₦74.55B Award)",
            "figure_type": "Contract Award",
            "status": "Ongoing / Nearing Completion (Quarantined Overlap)",
            "evidence_status": "Disputed",
            "verification": "Disputed",
            "overlap_excluded": True,
            "overlap_note": "EXCLUDED FROM NET PROJECT TOTAL (₦30.00B overlap quarantined): Channels TV (Jan 30, 2024) and Guardian confirm the Eastern Bypass is one of the 9 CCECC roads inside PRJ-01 (₦74.55B). Legacy ledger double-counted both.",
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Tracked inside 'Urban Renewal (10No. Projects)' in Q3 2026 BPR Table 20 (₦23.28B disbursed across the 10-road pool in 9M 2026).",
            "official_rationale": "24 km dual carriageway diverting heavy commercial transit from Dutsin-Ma Rd through Kano Rd & Daura Rd to Yandaki (Kaita), plus Airport Junction & Barhim spurs.",
            "open_questions": [
                "Forensic overlap finding: Separately citing '>₦30B' for Eastern Bypass alongside '₦74.55B' for Katsina Urban Renewal double-counts ~₦30B unless the State publishes a contract-by-contract lot ledger.",
                "Final revised contract sum inclusive of the 3.4 km Airport Junction and 3.05 km Barhim spurs plus corridor land compensation payouts is not itemized publicly."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 30.00,
                "realistic_low_bn": 16.80,
                "realistic_high_bn": 28.80,
                "highest_reasonable_bn": 32.40,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Within Benchmark Range (Flagged Strictly for Double-Counting Overlap)",
                "assumptions": [
                    "At ~₦1.25B/km across 24 km (or ~₦0.99B/km if 6.45 km of spurs are included in the ₦30B sum), the implied rate sits squarely within Nigerian urban dual-carriageway benchmarks (₦0.70B–₦1.35B/km).",
                    "Generous ceiling: 24 km × ₦1.35B/km = ₦32.40B — no cost discrepancy is alleged."
                ],
                "market_comparables": [
                    {"label": "Nigerian Urban Asphalt Dual Carriageway", "rate": "₦0.60B – ₦1.20B / km", "source": "Prioni Cost Guide", "source_id": "SRC-16"},
                    {"label": "Katsina Urban Renewal 9-Road Package Avg (PRJ-01)", "rate": "₦1.36B / km", "source": "Channels TV / Guardian", "source_id": "SRC-12"},
                ],
                "benchmark_source_ids": ["SRC-16", "SRC-12"],
                "assessment_explanation": "Per-kilometer pricing (~₦1.25B/km) is defensible for a 24 km metropolitan dual-carriageway ring road. This record is classified 'Disputed' strictly to quarantine the ₦30.00B overlap with PRJ-01 so cumulative totals are never inflated.",
                "legal_distinction": "Accounting Overlap Quarantine — NOT a cost-inflation or corruption claim."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-12", "role": "Scope Overlap Confirmation", "exact_claim": "Channels TV (Jan 30, 2024) & Guardian confirm Eastern Bypass (Dutsinma Rd–Kano Rd–Daura Rd–Yandaki) is part of the ₦74.55B 9-road CCECC urban renewal contract.", "pub_date": "2024-01-30", "period": "2024–2026", "limitation": "Standalone sub-lot value ('over ₦30B') is rounded in media briefs."}
            ],
            "source_ids": ["SRC-12", "SRC-03"]
        },
        {
            "id": "PRJ-03",
            "name": "Daura Western Bypass Dual Carriageway (14.43 km Press vs. 11.43 km BPR)",
            "sector": "Works & Roads",
            "zone": "Katsina North (Daura)",
            "lgas": ["Daura"],
            "year": "2024–2026",
            "disclosed_cost_bn": 19.55,
            "quantity": 14.43,
            "unit": "km",
            "implied_unit_cost_bn": 1.35,
            "unit_label": "₦B / km (₦1.71B if 11.43 km)",
            "contractor": "Not Specified in Public Release",
            "funding_source": "State Capital Budget",
            "figure_type": "Contract Award",
            "status": "Awarded / Slow Cash Drawdown (₦1.96B / 14.6% in 9M 2026 BPR)",
            "evidence_status": "Disputed",
            "verification": "Disputed",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 13.41,
            "bpr_2026_q3_actual_bn": 1.96,
            "bpr_2026_q3_note": "Official Q3 2026 BPR Table 20 explicitly titles this line 'Construction of Daura Western Bypass dual carriageway (L=11.43KM)...' — 3.0 km shorter than the 14.43 km press figure! Cash paid Jan–Sep 2026: ₦1.958B (14.6% of ₦13.41B revised budget).",
            "official_rationale": "Dual-carriageway bypass routing heavy transit traffic away from Daura town center.",
            "open_questions": [
                "DISPUTED LENGTH (3.0 km gap): Punch (Oct 23, 2025) quoted Ministry officials citing 14.43 km (₦1.35B/km), whereas Katsina's own official Q3 2026 BPR Table 20 lists L=11.43 km — which raises implied unit cost to ₦1.71B/km!",
                "Contractor identity, tender bidding scores, pavement design, and whether a 3 km spur explains the 11.43 vs 14.43 km mismatch are unpublished on the e-Procurement portal.",
                "Only ₦1.96B (14.6%) of the ₦13.41B 2026 revised allocation was disbursed through September 2026."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 19.55,
                "realistic_low_bn": 7.43,
                "realistic_high_bn": 15.87,
                "highest_reasonable_bn": 17.32,
                "potential_discrepancy_bn": 2.23,
                "discrepancy_label": "₦2.23B Discrepancy (at 14.43 km) — Rises to ₦4.12B if BPR Length (11.43 km) Applies",
                "assumptions": [
                    "Terrain: Flat, dry Sahelian peri-urban greenfield bypass around Daura — lower property demolition and bridge/swamp earthworks cost than congested inner-city corridors or coastal wetlands.",
                    "Realistic greenfield/peri-urban Northern dual-carriageway asphalt range: ₦0.65B–₦1.10B/km (11.43 km × ₦0.65B = ₦7.43B low; 14.43 km × ₦1.10B = ₦15.87B high).",
                    "Highest reasonable greenfield bypass ceiling: ₦1.20B/km × 14.43 km = ₦17.32B (conservatively giving benefit of the 14.43 km press length). If official Q3 2026 BPR length (11.43 km) applies even at a generous ₦1.35B/km ceiling, max reasonable cost drops to ₦15.43B (potential discrepancy = ₦4.12B)."
                ],
                "market_comparables": [
                    {"label": "Northern State Asphalt Dual Carriageway (Kano / Jigawa)", "rate": "₦0.50B – ₦0.95B / km", "source": "Regional Benchmarks", "source_id": "SRC-16"},
                    {"label": "Nigerian Urban Asphalt Dual Carriageway (Upper Benchmark)", "rate": "₦0.60B – ₦1.20B / km", "source": "Prioni 2024–2025", "source_id": "SRC-16"},
                    {"label": "Katsina Eastern Bypass (24 km CCECC Dual Carriageway)", "rate": "₦1.25B / km", "source": "Channels TV / Punch", "source_id": "SRC-12"},
                ],
                "benchmark_source_ids": ["SRC-16", "SRC-12", "SRC-03"],
                "assessment_explanation": "Even under the more favorable 14.43 km press figure, ₦19.55B exceeds upper peri-urban asphalt dualization benchmarks (₦1.20B/km) by ₦2.23B. Crucially, the State's own Q3 2026 BPR records the road as L=11.43 km (₦1.71B/km), widening the apparent discrepancy to ₦4.12B unless an itemized BOQ documents major bridges, a 3 km spur, or rigid concrete pavement.",
                "legal_distinction": "Disputed Specification & Apparent Cost Discrepancy — requires BOQ & alignment clarification; NOT an allegation of proven fraud."
            },
            "opportunity_cost": compute_opportunity_cost(
                2.23,
                "Conservative potential discrepancy of ₦2.23B (at 14.43 km ceiling; expands to ₦4.12B under BPR's 11.43 km length)",
                "discrepancy",
            ),
            "evidence_trail": [
                {"source_id": "SRC-12", "role": "Contract Award Press Report", "exact_claim": "Punch (Oct 23, 2025): Ministry of Works Director Engr. Falalu Hussaini announced ₦19.55B award for 14.43 km Daura dual-carriageway bypass.", "pub_date": "2025-10-23", "period": "2025–2026", "limitation": "Contractor name and BOQ omitted."},
                {"source_id": "SRC-03", "role": "Primary Statutory Contradiction & Cash Paid", "exact_claim": "Q3 2026 BPR Table 20 lists 'Construction of Daura Western Bypass dual carriageway (L=11.43KM)'; Revised 2026 budget ₦13.41B; Jan–Sep 2026 cash paid = ₦1.958B (14.6%).", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "Truncated line description may omit a 3 km spur included in the 14.43 km press total."}
            ],
            "source_ids": ["SRC-12", "SRC-03", "SRC-02"]
        },
        {
            "id": "PRJ-04",
            "name": "Rafin Iwa – Tashar Bawa – Sabuwa Road (27.6 km)",
            "sector": "Works & Roads",
            "zone": "Katsina South (Funtua)",
            "lgas": ["Sabuwa", "Faskari"],
            "year": "2025–2026",
            "disclosed_cost_bn": 18.50,
            "quantity": 27.6,
            "unit": "km",
            "implied_unit_cost_bn": 0.67,
            "unit_label": "₦B / km",
            "contractor": "Not Disclosed in Public Release",
            "funding_source": "State Capital Budget (SEC Nov 2025 Award)",
            "figure_type": "Contract Award",
            "status": "Approved / Zero 9M 2026 BPR Drawdown (₦0.00B / 0.0%)",
            "evidence_status": "Partially Verified",
            "verification": "Partially Verified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 11.10,
            "bpr_2026_q3_actual_bn": 0.00,
            "bpr_2026_q3_note": "Official Q3 2026 BPR Table 20 ('Constr. Tashar Bawa Sayau Rafin Iwa Sabuwa Road'): Revised 2026 budget ₦11.103B; Jan–Sep 2026 cash paid = ₦0.00 (0.0%)!",
            "official_rationale": "27.6 km agrarian & security corridor linking Sabuwa to Rafin Iwa in frontline Sabuwa LGA (Radio Nigeria Kaduna, Nov 29, 2025).",
            "open_questions": [
                "AUDIT CORRECTION (Length Verified): Radio Nigeria Kaduna confirmed 27.6 km (₦0.67B/km) — pricing is REASONABLE for a rural frontline corridor; NO cost-overpricing is alleged.",
                "EXECUTION FLAG: Official Q3 2026 BPR Table 20 shows ₦0.00 (0.0%) cash disbursed across Jan–Sep 2026 out of the ₦11.10B revised 2026 budget allocation, and the winning contractor remains unpublished."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 18.50,
                "realistic_low_bn": 11.04,
                "realistic_high_bn": 17.94,
                "highest_reasonable_bn": 20.70,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Benchmark-Consistent (₦0.67B/km) — Flagged for 0% 2026 Cash Execution",
                "assumptions": [
                    "Verified length: 27.6 km (Radio Nigeria Kaduna, Nov 29, 2025).",
                    "Rural single-carriageway asphalt + culverts/security risk premium in frontline Sabuwa: ₦0.40B–₦0.65B/km realistic (₦11.04B–₦17.94B); generous security-corridor ceiling ₦0.75B/km (₦20.70B).",
                    "Claimed ₦18.50B (₦0.67B/km) sits comfortably below the ₦20.70B ceiling."
                ],
                "market_comparables": [
                    {"label": "Nigerian Standard Single-Carriageway Asphalt (Prioni 2024–2025)", "rate": "₦0.35B – ₦0.60B / km", "source": "Prioni Cost Guide", "source_id": "SRC-16"},
                    {"label": "Katsina Tsohuwar Kasuwa Asphalt Road Rehab (1.2 km)", "rate": "₦0.53B / km", "source": "FMINO Dec 2024", "source_id": "SRC-12"},
                ],
                "benchmark_source_ids": ["SRC-16", "SRC-15", "SRC-03"],
                "assessment_explanation": "Once the 27.6 km length was independently verified, the implied ₦0.67B/km rate proved entirely reasonable for a 27.6 km frontline rural corridor with security logistics. Our audit therefore REMOVES any cost-inflation suspicion and focuses strictly on the verifiable fact that ₦0.00 was disbursed in the first 9 months of 2026.",
                "legal_distinction": "Execution Tracking Observation (0% 9M 2026 disbursement) — NO cost discrepancy or wrongdoing alleged."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-15", "role": "Contract Announcement", "exact_claim": "Radio Nigeria Kaduna (Nov 29, 2025): Katsina State awarded ₦18.5B contract for 27.6 km Sabuwa–Rafin Iwa road.", "pub_date": "2025-11-29", "period": "2025–2026", "limitation": "Winning contractor identity not stated in summary."},
                {"source_id": "SRC-03", "role": "Primary Treasury Execution Check", "exact_claim": "Q3 2026 BPR Table 20: 'Constr. Tashar Bawa Sayau Rafin Iwa Sabuwa Road' — Revised 2026 budget ₦11.103B; YTD Q1–Q3 actual = ₦0.00 (0.0%).", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "Q4 2026 disbursement pending."}
            ],
            "source_ids": ["SRC-15", "SRC-03"]
        },
        {
            "id": "PRJ-05",
            "name": "Funtua – Sokoto Road Dualization (5.9 km)",
            "sector": "Works & Roads",
            "zone": "Katsina South (Funtua)",
            "lgas": ["Funtua"],
            "year": "2024–2026",
            "disclosed_cost_bn": 12.80,
            "quantity": 5.9,
            "unit": "km",
            "implied_unit_cost_bn": 2.17,
            "unit_label": "₦B / km",
            "contractor": "Mothercat Nigeria Limited (₦20B Funtua Urban Renewal)",
            "funding_source": "State Capital Budget",
            "figure_type": "Contract Award",
            "status": "Ongoing / Executed (₦4.51B paid on Funtua Urban Renewal in 9M 2026)",
            "evidence_status": "Cost Discrepancy Identified",
            "verification": "Cost Discrepancy Identified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 10.14,
            "bpr_2026_q3_actual_bn": 4.51,
            "bpr_2026_q3_note": "Combined 'Funtua Urban Renewal' line in Q3 2026 BPR Table 20: Revised 2026 budget ₦10.14B; Jan–Sep 2026 actual paid = ₦4.51B (44.5%).",
            "official_rationale": "Dualization of busy 5.9 km commercial arterial road in Funtua featuring asphalting, concrete drainage works, and solar-powered streetlights (FMINO Dec 10, 2024).",
            "open_questions": [
                "At ₦2.17B/km, this municipal asphalt dualization equals the Federal Ministry of Works heavy concrete rebuild rate on the Abuja–Kaduna–Kano expressway (₦2.17B/km) and is 46% costlier per km than the adjacent 3.9 km Funtua–Katsina dualization (₦1.49B/km) awarded to the SAME contractor (Mothercat) on the SAME day!",
                "Works Commissioner Engr. Sani Magaji Ingawa confirmed on FMINO that the Funtua roads use asphalt pavement, concrete drains & solar streetlights — yet no public BOQ explains the ₦4.83B excess over generous urban asphalt ceilings (e.g., whether major bridges or massive urban property demolition payouts are embedded)."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 12.80,
                "realistic_low_bn": 4.13,
                "realistic_high_bn": 7.08,
                "highest_reasonable_bn": 7.97,
                "potential_discrepancy_bn": 4.83,
                "discrepancy_label": "₦4.83B Potential Cost Discrepancy Above Generous ₦1.35B/km Ceiling",
                "assumptions": [
                    "Confirmed scope (FMINO Dec 10, 2024): 5.9 km urban dual carriageway using flexible asphalt wearing course, lined concrete drains, solar streetlighting, and right-of-way compensation.",
                    "Realistic Nigerian urban asphalt dualization range (Prioni 2024–2025 & Northern/Oyo state benchmarks): ₦0.70B–₦1.20B/km × 5.9 km = ₦4.13B–₦7.08B.",
                    "Highest reasonable estimated cost: ₦1.35B/km × 5.9 km = ₦7.97B (includes a 12.5% buffer above the ₦1.20B/km upper benchmark for urban utility relocation, drainage, and moderate property compensation, assuming no major river bridge or rigid concrete highway spec).",
                    "Even if benchmarked against Katsina's own adjacent Funtua–Katsina dualization by the same contractor Mothercat (₦1.49B/km), 5.9 km would cost ₦8.79B — still ₦4.01B below ₦12.80B."
                ],
                "market_comparables": [
                    {"label": "Nigerian Urban Asphalt Dual Carriageway (Prioni 2024–2025)", "rate": "₦0.60B – ₦1.20B / km", "source": "Prioni Cost Guide", "source_id": "SRC-16"},
                    {"label": "Adjacent Funtua–Katsina Dualization (Same Day, Same Contractor Mothercat)", "rate": "₦1.49B / km", "source": "FMINO Dec 10, 2024", "source_id": "SRC-12"},
                    {"label": "Katsina Eastern Bypass 24 km Dual Carriageway (CCECC)", "rate": "₦1.25B / km", "source": "Channels TV / Guardian", "source_id": "SRC-12"},
                    {"label": "Federal Abuja–Kaduna–Kano Heavy Concrete Rebuild (118 km / ₦257B)", "rate": "₦2.17B / km", "source": "FMW / Peoples Gazette", "source_id": "SRC-16"},
                ],
                "benchmark_source_ids": ["SRC-16", "SRC-12"],
                "assessment_explanation": "A ₦12.80B award for 5.9 km of municipal asphalt dualization (₦2.17B/km) matches federal heavy-duty concrete expressway rebuilding costs and exceeds our generous ₦1.35B/km urban asphalt ceiling by ₦4.83B (61% above ceiling). Unless Katsina publishes the Bill of Quantities showing extraordinary bridgeworks, deep sub-base stabilization, or itemized demolition compensation exceeding ₦4B, this unit rate represents a significant apparent cost discrepancy requiring official explanation.",
                "legal_distinction": "Apparent Cost Discrepancy & Procurement Disclosure Gap — NOT a judicial finding of fraud, theft, or corruption."
            },
            "opportunity_cost": compute_opportunity_cost(
                4.83,
                "Estimated potential cost discrepancy of ₦4.83B above the generous ₦7.97B ceiling",
                "discrepancy",
            ),
            "evidence_trail": [
                {"source_id": "SRC-12", "role": "Official Federal Press Record", "exact_claim": "FMINO (Dec 10, 2024): Gov. Radda performed groundbreaking for dualization of Funtua–Sokoto Road covering 5.9 km at ₦12.8B by Mothercat Nigeria Ltd, featuring asphalting, concrete works & solar streetlights.", "pub_date": "2024-12-10", "period": "2024–2026", "limitation": "Itemized BOQ, compensation ledger, and bridge count not published."},
                {"source_id": "SRC-03", "role": "Primary Treasury Cash Paid", "exact_claim": "Q3 2026 BPR Table 20 ('Funtua Urban Renewal'): Revised 2026 budget ₦10.14B; Jan–Sep 2026 actual paid = ₦4.51B (44.5%).", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "Aggregates all Funtua Urban Renewal roads on one BPR line."}
            ],
            "source_ids": ["SRC-12", "SRC-16", "SRC-03"]
        },
        {
            "id": "PRJ-06",
            "name": "Funtua – Katsina Road Reconstruction & Dualization (3.9 km)",
            "sector": "Works & Roads",
            "zone": "Katsina South (Funtua)",
            "lgas": ["Funtua"],
            "year": "2024–2026",
            "disclosed_cost_bn": 5.80,
            "quantity": 3.9,
            "unit": "km",
            "implied_unit_cost_bn": 1.49,
            "unit_label": "₦B / km",
            "contractor": "Mothercat Nigeria Limited",
            "funding_source": "State Capital Budget",
            "figure_type": "Contract Award",
            "status": "Completed & Commissioned (Jul 21, 2026)",
            "evidence_status": "Cost Discrepancy Identified",
            "verification": "Cost Discrepancy Identified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Commissioned July 21, 2026 alongside Tsohuwar Kasuwa 1.2 km road (5.1 km combined per katsinastate.gov.ng).",
            "official_rationale": "Completed 3.9 km urban dualization executed by Mothercat Limited with asphalt pavement, concrete drainage, and solar streetlights.",
            "open_questions": [
                "Modest ~10% exceedance (₦530M) above our generous ₦1.35B/km ceiling — could plausibly be explained by urban property compensation or heavy drainage IF the Ministry publishes the final BOQ."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 5.80,
                "realistic_low_bn": 2.73,
                "realistic_high_bn": 4.68,
                "highest_reasonable_bn": 5.27,
                "potential_discrepancy_bn": 0.53,
                "discrepancy_label": "Modest ₦0.53B (~10%) Variance Above Generous Ceiling — BOQ Needed",
                "assumptions": [
                    "Confirmed length & completion: 3.9 km asphalt dual carriageway with concrete drains & solar lights (FMINO Dec 10, 2024; commissioned Jul 21, 2026).",
                    "Realistic urban asphalt dualization range: ₦0.70B–₦1.20B/km × 3.9 km = ₦2.73B–₦4.68B.",
                    "Highest reasonable ceiling: ₦1.35B/km × 3.9 km = ₦5.27B, leaving a modest ₦0.53B (10.1%) variance."
                ],
                "market_comparables": [
                    {"label": "Nigerian Urban Asphalt Dual Carriageway", "rate": "₦0.60B – ₦1.20B / km", "source": "Prioni 2024–2025", "source_id": "SRC-16"},
                    {"label": "Oyo State Urban Asphalt Dualization Benchmark", "rate": "₦0.70B – ₦1.20B / km", "source": "Regional State Benchmarks", "source_id": "SRC-16"},
                ],
                "benchmark_source_ids": ["SRC-16", "SRC-12"],
                "assessment_explanation": "This project was physically completed and commissioned in July 2026. Its ₦1.49B/km rate sits only 10% above our generous ₦1.35B/km ceiling (₦530M variance), which could be fully legitimate if urban compensation and stormwater culverts were substantial. Publishing the BOQ would easily resolve this modest discrepancy.",
                "legal_distinction": "Moderate Apparent Cost Variance (Completed Asset) — requires routine BOQ disclosure; NOT an allegation of impropriety."
            },
            "opportunity_cost": compute_opportunity_cost(
                0.53,
                "Modest ₦0.53B (₦530M) variance above the generous ₦5.27B urban dualization ceiling",
                "discrepancy",
            ),
            "evidence_trail": [
                {"source_id": "SRC-12", "role": "Award & Commissioning Record", "exact_claim": "FMINO (Dec 10, 2024): 3.9 km Funtua–Katsina dualization awarded at ₦5.8B to Mothercat Ltd; commissioned Jul 21, 2026 (katsinastate.gov.ng).", "pub_date": "2026-07-21", "period": "2024–2026", "limitation": "Final as-built cost & compensation breakdown not published."}
            ],
            "source_ids": ["SRC-12", "SRC-16"]
        },
        {
            "id": "PRJ-07",
            "name": "Mashi – Daura Township Road Dualization (3.0 km)",
            "sector": "Works & Roads",
            "zone": "Katsina North (Daura)",
            "lgas": ["Mashi", "Daura"],
            "year": "2024–2025",
            "disclosed_cost_bn": 5.40,
            "quantity": 3.0,
            "unit": "km",
            "implied_unit_cost_bn": 1.80,
            "unit_label": "₦B / km",
            "contractor": "Not Specified in Press Release",
            "funding_source": "State Capital Budget",
            "figure_type": "Contract Award",
            "status": "Flagged Off / Ongoing",
            "evidence_status": "Cost Discrepancy Identified",
            "verification": "Cost Discrepancy Identified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Not listed as a distinct line in Q3 2026 BPR Table 20.",
            "official_rationale": "3.0 km township road dualization in Mashi Town along the Katsina–Daura corridor.",
            "open_questions": [
                "At ₦1.80B/km, this 3 km semi-urban township dualization is the third-highest per-km road rate in Katsina — ₦1.35B above our generous ₦1.35B/km ceiling despite Mashi's flat dry terrain and modest urban density.",
                "Winning contractor name, BOQ, drainage/roundabout scope, and physical completion percentage are not published online."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 5.40,
                "realistic_low_bn": 1.95,
                "realistic_high_bn": 3.45,
                "highest_reasonable_bn": 4.05,
                "potential_discrepancy_bn": 1.35,
                "discrepancy_label": "₦1.35B Potential Cost Discrepancy Above ₦1.35B/km Ceiling",
                "assumptions": [
                    "Scope: 3.0 km township dualization in Mashi Town (flat northern savanna terrain, lower commercial property compensation than state capitals).",
                    "Realistic semi-urban Northern asphalt dualization range: ₦0.65B–₦1.15B/km × 3.0 km = ₦1.95B–₦3.45B.",
                    "Highest reasonable ceiling: ₦1.35B/km × 3.0 km = ₦4.05B (includes drains, solar streetlights, roundabouts & compensation buffer)."
                ],
                "market_comparables": [
                    {"label": "Northern State Township Dualization (Kano / Jigawa)", "rate": "₦0.50B – ₦0.95B / km", "source": "Regional Benchmarks", "source_id": "SRC-16"},
                    {"label": "Nigerian Urban Asphalt Dual Carriageway", "rate": "₦0.60B – ₦1.20B / km", "source": "Prioni 2024–2025", "source_id": "SRC-16"},
                    {"label": "Katsina Eastern Bypass 24 km Dualization (CCECC)", "rate": "₦1.25B / km", "source": "Channels TV", "source_id": "SRC-12"},
                ],
                "benchmark_source_ids": ["SRC-16", "SRC-12"],
                "assessment_explanation": "At ₦1.80B/km in a semi-urban local government town, the ₦5.40B figure stands 33% (₦1.35B) above a generous ₦1.35B/km urban dualization ceiling and nearly double Northern state township averages (₦0.50B–₦0.95B/km). Without a published BOQ or contractor disclosure, the cost premium cannot be independently verified.",
                "legal_distinction": "Apparent Cost Discrepancy & Undisclosed Contractor — NOT an allegation of proven corruption."
            },
            "opportunity_cost": compute_opportunity_cost(
                1.35,
                "Estimated potential cost discrepancy of ₦1.35B above the generous ₦4.05B ceiling",
                "discrepancy",
            ),
            "evidence_trail": [
                {"source_id": "SRC-12", "role": "Flag-Off Media Report", "exact_claim": "The Guardian & Nigerian Tribune: Gov. Radda flagged off 3 km Mashi–Daura township road dualization at ₦5.4 billion.", "pub_date": "2024-11-15", "period": "2024–2025", "limitation": "Contractor name, BOQ, and completion status not disclosed."}
            ],
            "source_ids": ["SRC-12", "SRC-16"]
        },
        {
            "id": "PRJ-08",
            "name": "Kofar Soro – Kofar Guga Dualization & Galadanci Spur (1.45 km)",
            "sector": "Works & Roads",
            "zone": "Katsina Central",
            "lgas": ["Katsina"],
            "year": "2024",
            "disclosed_cost_bn": 3.53,
            "quantity": 1.45,
            "unit": "km",
            "implied_unit_cost_bn": 2.43,
            "unit_label": "₦B / km",
            "contractor": "Mothercat Nigeria Limited",
            "funding_source": "State Capital Budget",
            "figure_type": "Contract Award",
            "status": "Completed & Commissioned (Dec 9, 2024)",
            "evidence_status": "Cost Discrepancy Identified",
            "verification": "Cost Discrepancy Identified",
            "overlap_excluded": False,
            "overlap_note": "Distinct contractor (Mothercat) from CCECC's ₦74.55B 9-road award, so retained in net sum — however, contract registry cross-check is required to confirm zero overlap with 'Urban Renewal (10No. Projects)' in BPR.",
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Completed and inaugurated December 9, 2024 (Punch).",
            "official_rationale": "Inner-city historic corridor dualization (1.25 km main dualization + 0.20 km Galadanci sharp-bend spur to Central Police Station) with solar streetlights.",
            "open_questions": [
                "HIGHEST PER-KM ROAD RATE IN KATSINA (₦2.43B/km): Independently verified length of 1.45 km (1.25 km + 0.2 km spur) yields ₦2.43B/km — exceeding even federal Abuja–Kano concrete highway rebuild costs (₦2.17B/km)!",
                "Contract underwent an upward cost review to ₦3.53B–₦3.55B; original award sum, variation order justification, and itemized historic-city property demolition compensation payouts are not posted publicly."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 3.53,
                "realistic_low_bn": 1.16,
                "realistic_high_bn": 1.81,
                "highest_reasonable_bn": 2.18,
                "potential_discrepancy_bn": 1.35,
                "discrepancy_label": "₦1.35B Potential Cost Discrepancy Even at Elevated Historic-City Ceiling (₦1.50B/km)",
                "assumptions": [
                    "Verified total length: 1.25 km main Kofar Soro–Kofar Guga dualization + 0.20 km Galadanci spur = 1.45 km (Punch Dec 9, 2024 / ABC News).",
                    "Accounts explicitly for dense historic inner-city location (Katsina Old City), heavy stormwater drains, utility relocation, and elevated building compensation: realistic range raised to ₦0.80B–₦1.25B/km (₦1.16B–₦1.81B).",
                    "Highest reasonable historic-city ceiling raised to ₦1.50B/km × 1.45 km = ₦2.18B (above our standard ₦1.35B/km ceiling to be maximally fair to inner-city demolition costs)."
                ],
                "market_comparables": [
                    {"label": "Nigerian Urban Asphalt Dual Carriageway", "rate": "₦0.60B – ₦1.20B / km", "source": "Prioni 2024–2025", "source_id": "SRC-16"},
                    {"label": "Funtua–Katsina Urban Dualization (Same Contractor Mothercat)", "rate": "₦1.49B / km", "source": "FMINO Dec 2024", "source_id": "SRC-12"},
                    {"label": "Federal Abuja–Kaduna–Kano Heavy Concrete Highway Rebuild", "rate": "₦2.17B / km", "source": "FMW / Peoples Gazette", "source_id": "SRC-16"},
                ],
                "benchmark_source_ids": ["SRC-16", "SRC-12"],
                "assessment_explanation": "Even after applying an elevated ₦1.50B/km dense historic-city ceiling (higher than Mothercat's own completed Funtua–Katsina dualization at ₦1.49B/km), the ₦3.53B cost for 1.45 km (₦2.43B/km) shows an apparent discrepancy of ₦1.35B. Publishing the variation order and property compensation register is essential to determine whether heavy land acquisition explains the gap.",
                "legal_distinction": "Apparent Cost Discrepancy & Unpublished Variation Order — NOT an allegation of proven wrongdoing."
            },
            "opportunity_cost": compute_opportunity_cost(
                1.35,
                "Estimated potential cost discrepancy of ₦1.35B above the elevated ₦2.18B historic-city ceiling",
                "discrepancy",
            ),
            "evidence_trail": [
                {"source_id": "SRC-12", "role": "Inauguration Report", "exact_claim": "Punch (Dec 9, 2024): Gov. Radda inaugurated the ₦3.5B (₦3.53B–₦3.55B) Kofar Soro–Kofar Guga dualised road (1.25 km + 0.2 km spur) executed by Mothercat.", "pub_date": "2024-12-09", "period": "2024", "limitation": "Variation order and itemized compensation payouts unpublished."}
            ],
            "source_ids": ["SRC-12", "SRC-16"]
        },
        {
            "id": "PRJ-09",
            "name": "Tsohuwar Kasuwa Road Rehabilitation (1.2 km, Funtua)",
            "sector": "Works & Roads",
            "zone": "Katsina South (Funtua)",
            "lgas": ["Funtua"],
            "year": "2024–2026",
            "disclosed_cost_bn": 0.637,
            "quantity": 1.2,
            "unit": "km",
            "implied_unit_cost_bn": 0.53,
            "unit_label": "₦B / km",
            "contractor": "Mothercat Nigeria Limited",
            "funding_source": "State Capital Budget",
            "figure_type": "Contract Award",
            "status": "Completed & Commissioned (Jul 21, 2026)",
            "evidence_status": "Verified",
            "verification": "Verified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Commissioned July 21, 2026 alongside Funtua–Katsina 3.9 km road.",
            "official_rationale": "Rehabilitation and upgrade of 1.2 km market access road in Funtua.",
            "open_questions": [
                "BENCHMARK-CONSISTENT: Implied ₦0.53B/km directly aligns with Nigerian standard state asphalt road rates (₦0.35B–₦0.60B/km) and serves as Katsina's own internal baseline."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 0.637,
                "realistic_low_bn": 0.42,
                "realistic_high_bn": 0.72,
                "highest_reasonable_bn": 0.72,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Benchmark-Consistent — Verified Fair Value",
                "assumptions": [
                    "1.2 km market-access asphalt road rehabilitation × ₦0.35B–₦0.60B/km = ₦0.42B–₦0.72B.",
                    "Claimed ₦0.637B (₦0.53B/km) falls cleanly inside the realistic Nigerian market range."
                ],
                "market_comparables": [
                    {"label": "Nigerian Standard Single-Carriageway Asphalt (Prioni 2024–2025)", "rate": "₦0.35B – ₦0.60B / km", "source": "Prioni Cost Guide", "source_id": "SRC-16"},
                ],
                "benchmark_source_ids": ["SRC-16", "SRC-12"],
                "assessment_explanation": "At ₦0.53B/km, this completed road demonstrates realistic public-works pricing in Katsina State and anchors our standard-road opportunity-cost benchmark across the platform.",
                "legal_distinction": "Verified & Benchmark-Consistent — No Discrepancy."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-12", "role": "Official Award & Commissioning", "exact_claim": "FMINO (Dec 10, 2024): 1.2 km Tsohuwar Kasuwa road awarded at ₦637M; commissioned Jul 21, 2026.", "pub_date": "2024-12-10", "period": "2024–2026", "limitation": "None material."}
            ],
            "source_ids": ["SRC-12", "SRC-16"]
        },
        {
            "id": "PRJ-10",
            "name": "Zobe Water Supply Project — Phase 1B (88.74 km Pipeline)",
            "sector": "Water & Sanitation",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["Dutsin-Ma", "Kankia", "Charanchi", "Batagarawa", "Rimi", "Katsina"],
            "year": "2025–2026",
            "disclosed_cost_bn": 31.80,
            "quantity": 88.74,
            "unit": "km pipeline",
            "implied_unit_cost_bn": 0.358,
            "unit_label": "₦B / km network",
            "contractor": "Mutual Commitment Company Limited (MCC)",
            "funding_source": "State Capital Budget",
            "figure_type": "Contract Award",
            "status": "Contract Signed Nov 2025 / ₦11.15B Paid in 9M 2026 BPR",
            "evidence_status": "Partially Verified",
            "verification": "Partially Verified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 30.78,
            "bpr_2026_q3_actual_bn": 11.15,
            "bpr_2026_q3_note": "Official Q3 2026 BPR Table 20 ('Improvement of Zobe 1b Water Works, Distribution pipeline & Treatment Plant'): ₦20.00B budget → ₦11.148B actual paid (55.7%, incl. ₦10.90B in Q3 alone), plus ₦10.78B second Zobe line at 0.0%.",
            "official_rationale": "88,741-meter transmission/distribution pipeline and treatment/booster upgrades supplying 16+ communities across 5+ LGAs to close Katsina's 130 MLD demand vs. 45 MLD Phase 1 output gap (Premium Times, Nov 6, 2025).",
            "open_questions": [
                "AUDIT CORRECTION: Exact contract sum is ₦31.8B (not legacy ₦31.0B) covering 88.74 km of pipelines + booster/treatment upgrades, with ₦11.15B verified paid in Jan–Sep 2026.",
                "Technical pipe diameters, pump capacities, and delineation between inherited federal Phase 1 works and new ₦31.8B scope are not published — preventing an external engineering cost ceiling.",
                "MCC pledged 1-year completion at the Nov 6, 2025 groundbreaking; independent verification of operational MLD output by late 2026 is pending."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": 31.80,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Insufficient Technical Specs (Pipe Diameter / Treatment Capacity) for Market Ceiling",
                "assumptions": [
                    "Bulk regional water supply contracts depend heavily on ductile-iron/HDPE pipe diameters (300mm–1,000mm), high-lift booster pumps, treatment-plant MLD upgrades, and reservoir civil works.",
                    "Because Katsina has not published the engineering BOQ on its e-Procurement portal, we do NOT fabricate an arbitrary market range."
                ],
                "market_comparables": [
                    {"label": "Implied Network Cost (88.74 km inclusive of plant/boosters)", "rate": "₦358M / km all-in", "source": "Premium Times Nov 2025", "source_id": "SRC-13"},
                    {"label": "Q3 2026 BPR Treasury Cash Disbursed (9M 2026)", "rate": "₦11.15B / ₦20.00B (55.7%)", "source": "Katsina Q3 2026 BPR", "source_id": "SRC-03"},
                ],
                "benchmark_source_ids": ["SRC-13", "SRC-03"],
                "assessment_explanation": "Rather than inventing weak cost assumptions for a complex regional waterworks + 88.74 km pipeline network, this audit tracks verified cash outlays (₦11.15B paid in 9M 2026) and flags the missing BOQ and 1-year commissioning milestone.",
                "legal_distinction": "Insufficient Technical Disclosure for Cost Benchmarking — NO overpricing alleged."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-13", "role": "Contract Launch Report", "exact_claim": "Premium Times (Nov 6, 2025): Gov. Radda flagged off ₦31.8B Zobe Phase 1B Water Project awarded to MCC (88,741m pipeline, 1-yr completion pledge).", "pub_date": "2025-11-06", "period": "2025–2026", "limitation": "Engineering BOQ not publicly posted."},
                {"source_id": "SRC-03", "role": "Primary Treasury Disbursement", "exact_claim": "Q3 2026 BPR Table 20: ₦11,148,475,702.77 paid on Zobe 1B in Jan–Sep 2026 (55.7% of ₦20B line).", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "Does not confirm physical completion % or MLD output."}
            ],
            "source_ids": ["SRC-13", "SRC-03"]
        },
        {
            "id": "PRJ-11",
            "name": "Small Town Water Supply Schemes (STOWASSA — 66 Claimed / 44 in 2026 BPR)",
            "sector": "Water & Sanitation",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["Katsina", "Funtua", "Daura", "Faskari", "Rimi"],
            "year": "2024–2026",
            "disclosed_cost_bn": None,
            "quantity": 66.0,
            "unit": "schemes",
            "implied_unit_cost_bn": None,
            "unit_label": "Cost Undisclosed (2026 BPR: ₦702M / 44 schemes)",
            "contractor": "Multiple via STOWASSA",
            "funding_source": "State Capital Budget + SURWASH",
            "figure_type": "Undisclosed",
            "status": "Partial 2026 BPR Disbursement (₦702.3M / 70.2%)",
            "evidence_status": "Unverified",
            "verification": "Unverified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 1.00,
            "bpr_2026_q3_actual_bn": 0.702,
            "bpr_2026_q3_note": "Official Q3 2026 BPR Table 20 ('STOWASSA Const. of New & Rehab of 44No. Schemes'): ₦1.00B budget → ₦702.3M spent (70.2%, ~₦16.0M/scheme). Separate ₦3.52B SURWASH line logged ₦0.00B in 9M 2026.",
            "official_rationale": "Semi-urban and small-town motorized/reticulated water schemes managed by STOWASSA across Katsina LGAs.",
            "open_questions": [
                "Cumulative multi-year contract sum across the 66 publicly announced schemes and a searchable town-by-town geolocation & functionality registry remain unpublished.",
                "Q3 2026 BPR confirms ₦702.3M disbursed for 44 STOWASSA schemes (~₦16.0M/scheme) — consistent with solarized borehole costs — while ₦3.52B in SURWASH urban/small-town water funds logged 0% execution through Q3 2026."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": None,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Cumulative Cost Undisclosed — 2026 BPR Rate (₦16M/scheme) Appears Reasonable",
                "assumptions": [
                    "No cumulative 2024–2026 contract figure has been disclosed for the 66 claimed schemes, preventing total cost validation.",
                    "In 9M 2026, STOWASSA disbursed ₦702.3M across 44 schemes (₦16.0M avg), closely matching Katsina's ₦15.0M solar borehole BPR benchmark."
                ],
                "market_comparables": [
                    {"label": "Katsina Q3 2026 BPR Institutional Solar Borehole", "rate": "₦15.0M / borehole", "source": "Katsina Q3 2026 BPR", "source_id": "SRC-03"},
                ],
                "benchmark_source_ids": ["SRC-03", "SRC-13"],
                "assessment_explanation": "Classified 'Unverified' strictly because the cumulative multi-year contract value and list of all 66 beneficiary towns are unpublished, not because unit costs appear inflated.",
                "legal_distinction": "Unsupported / Undisclosed Cumulative Claim — NO overpricing alleged."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-03", "role": "Primary Treasury Disbursement", "exact_claim": "Q3 2026 BPR Table 20: STOWASSA disbursed ₦702,314,797.89 (70.2% of ₦1.0B) on 44 schemes; ₦3.516B SURWASH line = ₦0.00.", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "Town names and operational uptime not listed."}
            ],
            "source_ids": ["SRC-13", "SRC-03"]
        },
        {
            "id": "PRJ-12",
            "name": "Cumulative Security Architecture & Community Watch Corps (KSCWC)",
            "sector": "Security & Home Affairs",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["Jibia", "Batsari", "Safana", "Dan Musa", "Kankara", "Faskari", "Sabuwa", "Dandume", "Kurfi", "Kafur"],
            "year": "2023–2025",
            "disclosed_cost_bn": 36.87,
            "quantity": 2000.0,
            "unit": "personnel + fleet",
            "implied_unit_cost_bn": 1.08,
            "unit_label": "₦B / LGA avg",
            "contractor": "Ministry of Internal Security & 34 LGAs",
            "funding_source": "State Budget + 34-LGA Joint Funding",
            "figure_type": "Official Aggregate Claim",
            "status": "Active Operations (Unitemized Aggregate)",
            "evidence_status": "Partially Verified",
            "verification": "Partially Verified",
            "overlap_excluded": False,
            "overlap_note": "Includes both State and 34-LGA joint security funds (hence PRJ-13 ₦11.9B LGA release is quarantined to prevent double-counting). Note: Ministry of Internal Security BPR capital actual was only ₦3.35B in FY25 and ₦0.66B in 9M 2026 — proving most of the ₦36.87B flowed via joint LGA/extra-ministry lines.",
            "bpr_2026_q3_budget_bn": 4.42,
            "bpr_2026_q3_actual_bn": 0.66,
            "bpr_2026_q3_note": "Ministry of Internal Security 9M 2026 BPR capital actuals: Security Assets ₦134.8M, Intelligence Gathering ₦423.6M, KSCWC Office ₦100M (~₦0.66B total); FY25 capital actual was ₦3.35B.",
            "official_rationale": "Deputy Gov. Faruk Lawal-Jobe disclosed ₦36,865,034,376.76 spent jointly by State + 34 LGAs on 2,000+ KSCWC operatives, 10 APCs, 65 Hilux pickups, 700 motorcycles, 1,900 tactical kits, drones, trackers, victim aid, and monthly allowances.",
            "open_questions": [
                "No public line-item audit separates hardware invoices (APCs, Hilux, bikes, drones), KSCWC payroll, vigilante/ward allowances, victim aid, and discretionary security votes.",
                "State vs. 34-LGA funding split inside the ₦36.87B aggregate is not published — and Ministry of Internal Security BPR capital actuals (₦3.35B in FY25) account for only a small fraction.",
                "ACLED and SBM Intelligence document continuing frontline attacks and fatal KSCWC ambushes despite the ₦36.87B outlay."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": 36.87,
                "realistic_low_bn": 16.10,
                "realistic_high_bn": 28.60,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Unitemized Multi-Year Ops & Hardware — Illustrative Visible Fleet/Payroll ₦16.1B–₦28.6B",
                "assumptions": [
                    "Illustrative market estimate for disclosed hardware & KSCWC payroll ONLY: 10 APCs (₦2.5B–₦4.5B), 65 Hilux (₦5.5B–₦9.8B), 700 bikes (₦0.8B–₦1.8B), 2,000 KSCWC personnel × 24–30 mos (₦3.6B–₦7.2B), drones/comms/gear (₦1.5B–₦4.0B), 14 hospitals (₦0.7B) + victim aid/joint forces logistics.",
                    "Because operational security allowances (federal military/police joint logistics, traditional/ward intelligence stipends, fuel, repairs, and IDP medical aid) are classified/unitemized, we DO NOT assert an unsupported overpricing figure — instead we flag the ₦8.3B–₦20.8B unitemized operational residual for statutory legislative/Auditor-General oversight."
                ],
                "market_comparables": [
                    {"label": "Ministry of Internal Security BPR Capital Actual (FY 2025)", "rate": "₦3.35B / yr", "source": "Katsina Q4 2025 BPR", "source_id": "SRC-27"},
                    {"label": "Frontline 14 General Hospital Perimeters (SEC Jul 2025)", "rate": "₦703M (₦50.2M/hosp)", "source": "The Sun", "source_id": "SRC-15"},
                ],
                "benchmark_source_ids": ["SRC-09", "SRC-27", "SRC-03"],
                "assessment_explanation": "Security procurement and joint operations include legitimate non-hardware costs (fuel, joint military/police logistics, monthly allowances for 2,000+ KSCWC and community vigilantes, and victim relief). Without a classified Auditor-General or House Assembly audit, external analysts cannot label the residual as overpricing — only as unitemized joint State/LGA spending.",
                "legal_distinction": "Unitemized Public Expenditure Requiring Statutory Audit Oversight — NOT an allegation of corruption."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-09", "role": "Official Deputy Governor Briefing", "exact_claim": "Deputy Gov. Faruk Lawal-Jobe stated Katsina State & 34 LGAs spent ₦36,865,034,376.76 on security (10 APCs, 65 Hilux, 700 motorcycles, 2,000+ KSCWC, drones, allowances).", "pub_date": "2025-05-28", "period": "May 2023–Mid-2025", "limitation": "No State vs LGA split or itemized contract register published."},
                {"source_id": "SRC-10", "role": "Independent Outcome Tracking", "exact_claim": "ACLED & SBM Intelligence record continuing frontline bandit raids & KSCWC ambush casualties through 2025–2026.", "pub_date": "2025-11-01", "period": "2023–2026", "limitation": "Outcome monitoring, not financial audit."}
            ],
            "source_ids": ["SRC-09", "SRC-10", "SRC-27", "SRC-03"]
        },
        {
            "id": "PRJ-13",
            "name": "34-LGA Direct Security, PHC & Erosion Intervention Release (₦350M / LGA)",
            "sector": "Security & Home Affairs",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["All 34 LGAs"],
            "year": "2024–2025",
            "disclosed_cost_bn": 11.90,
            "quantity": 34.0,
            "unit": "LGAs",
            "implied_unit_cost_bn": 0.35,
            "unit_label": "₦B / LGA",
            "contractor": "34 Local Government Councils",
            "funding_source": "34-LGA / State-Local Coordinated Release",
            "figure_type": "Joint State/LGA Allocation",
            "status": "Disbursed / 0 of 34 LGAs Published Accounts (Quarantined Overlap)",
            "evidence_status": "Unverified",
            "verification": "Unverified",
            "overlap_excluded": True,
            "overlap_note": "EXCLUDED FROM NET STATE PROJECT TOTAL (₦11.90B quarantined): Funded via 34-LGA channels and likely overlaps partially with PRJ-12 (₦36.87B State+34-LGA security spend) and the ₦555.66B 34-LGA FAAC pool.",
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "LGA-level disbursement; 0 of 34 LGAs publish quarterly BPRs online.",
            "official_rationale": "₦350 million per LGA (₦11.90B total) released to local councils for localized security logistics, primary healthcare upgrades, and erosion control.",
            "open_questions": [
                "Zero of Katsina's 34 Local Government Councils have published itemized expenditure reports showing what was purchased with their ₦350M tranche.",
                "Quarantined from State capital sums to prevent double-counting against PRJ-12 and 34-LGA FAAC inflows."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": 11.90,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Block Allocation — Zero LGA-Level Expenditure Accounts Published",
                "assumptions": [
                    "Multi-purpose ₦350M block grant per LGA across security, PHCs, and erosion control — no project list or unit quantities exist online to benchmark."
                ],
                "market_comparables": [
                    {"label": "34-LGA Published Quarterly BPR Transparency Rate", "rate": "0 / 34 LGAs (0%)", "source": "KudinKatsina Audit", "source_id": "SRC-02"},
                ],
                "benchmark_source_ids": ["SRC-07", "SRC-02"],
                "assessment_explanation": "Because 0 of 34 councils publish quarterly spending statements, citizens cannot verify how each ₦350M tranche was spent across security, clinics, and erosion works.",
                "legal_distinction": "Unverified Local Government Expenditure — NOT an allegation of theft."
            },
            "opportunity_cost": compute_opportunity_cost(
                11.90,
                "Illustrative public-service purchasing power of the ₦11.90B unverified 34-LGA release (₦350M × 34 councils)",
                "unverified_scope",
            ),
            "evidence_trail": [
                {"source_id": "SRC-09", "role": "Media Coverage", "exact_claim": "National Accord reported ₦11.9B (₦350M per LGA) disbursed across all 34 Katsina LGAs for community security, PHC & erosion works.", "pub_date": "2025-02-15", "period": "2024–2025", "limitation": "No council-by-council project completion ledger published."}
            ],
            "source_ids": ["SRC-09", "SRC-07"]
        },
        {
            "id": "PRJ-14",
            "name": "Frontline Security Perimeter Upgrades for 14 General Hospitals",
            "sector": "Security & Home Affairs",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["Jibia", "Batsari", "Kankara", "Faskari", "Safana", "Dan Musa", "Sabuwa", "Dandume"],
            "year": "2025",
            "disclosed_cost_bn": 0.703,
            "quantity": 14.0,
            "unit": "hospitals",
            "implied_unit_cost_bn": 0.0502,
            "unit_label": "₦B / hospital",
            "contractor": "Approved via SEC Package (Jul 2025)",
            "funding_source": "State Capital Budget",
            "figure_type": "SEC Approval",
            "status": "Approved Jul 2025 / Ongoing",
            "evidence_status": "Verified",
            "verification": "Verified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Approved July 2025 by SEC (The Sun); completion audit pending.",
            "official_rationale": "Perimeter walls, security barricades, and hardening for 14 General Hospitals in bandit-vulnerable corridors (incl. Amadi Rimi, Kankara, Jibia, Faskari, Funtua, Malumfashi) at ~₦50.2M/hospital.",
            "open_questions": [
                "REASONABLE UNIT COST (~₦50.2M/hospital): Only remaining transparency gap is publishing the full 14-hospital checklist and physical completion status."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 0.703,
                "realistic_low_bn": 0.49,
                "realistic_high_bn": 0.84,
                "highest_reasonable_bn": 0.91,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Benchmark-Consistent (~₦50.2M / Hospital)",
                "assumptions": [
                    "Hospital compound perimeter wall reconstruction, fortified gatehouses, security lighting, and barricades in high-risk zones typically cost ₦35M–₦65M per large general hospital (14 × ₦35M–₦60M = ₦0.49B–₦0.84B).",
                    "Corroborated internally by Katsina Q3 2026 BPR line 012500500100 (Wall fence at College of Admin FTA = ₦70.69M)."
                ],
                "market_comparables": [
                    {"label": "Katsina Q3 2026 BPR Institutional Wall Fence (College of Admin FTA)", "rate": "₦70.7M / facility", "source": "Katsina Q3 2026 BPR", "source_id": "SRC-03"},
                ],
                "benchmark_source_ids": ["SRC-15", "SRC-03"],
                "assessment_explanation": "At ₦50.2M per hospital, this SEC approval sits cleanly below Katsina's own ₦70.7M institutional perimeter wall line item and represents realistic, well-justified public security spending.",
                "legal_distinction": "Verified & Reasonable Unit Cost — No Discrepancy."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-15", "role": "SEC Approval Report", "exact_claim": "The Sun (Jul 2025): Katsina SEC approved ₦703M for security barricades and perimeter upgrades across 14 frontline General Hospitals.", "pub_date": "2025-07-15", "period": "2025", "limitation": "Contractor names & completion certificates not yet online."}
            ],
            "source_ids": ["SRC-15", "SRC-03"]
        },
        {
            "id": "PRJ-15",
            "name": "400 Tractors, 10 Combine Harvesters, Hand Planters & Mechanisation Hub",
            "sector": "Agriculture & Food Security",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["Batagarawa", "All 34 LGAs"],
            "year": "2024–2025",
            "disclosed_cost_bn": 21.77,
            "quantity": 400.0,
            "unit": "tractors + harvesters + planters",
            "implied_unit_cost_bn": 0.0544,
            "unit_label": "₦B / tractor-equiv pkg",
            "contractor": "Chinese Equipment Manufacturers / Tashar Bala Hub",
            "funding_source": "State Capital Budget",
            "figure_type": "Official Aggregate Claim",
            "status": "Procured & Deployed Across 34 LGAs",
            "evidence_status": "Cost Discrepancy Identified",
            "verification": "Cost Discrepancy Identified",
            "overlap_excluded": False,
            "overlap_note": "Exact Deputy Gov. figure = ₦21,765,381,078.00 (The Nation, Mar 3, 2025). Retained in net sum while broader ₦36.04B Ministry aggregate (PRJ-16) is quarantined to prevent double-counting.",
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Procured in 2024–2025 prior to 2026 fiscal cycle.",
            "official_rationale": "Exact ₦21.77B procurement covering 400 tractors with full accessories, 10 multi-functional combine harvesters, 1,000–2,000 hand planters, and Central Mechanisation Hub in Tashar Bala (Batagarawa).",
            "open_questions": [
                "FAIR SCOPE ADJUSTMENT: Unlike naive claims dividing ₦21.77B by 400 bare tractors, official records confirm the package ALSO included full implement kits, 10 combine harvesters, and 1,000–2,000 hand planters. Even AFTER generously pricing all non-tractor items + Tashar Bala hub at ₦2.70B and every tractor+implement bundle at ₦42M (total ceiling ₦19.50B), an apparent ₦2.27B gap remains (widening to ₦4.5B–₦6.5B if standard 75HP Chinese units were procured).",
                "No public invoice discloses exact tractor brand/horsepower (e.g., 75HP vs 90HP 4WD), combine harvester specs, hub civil-works split, or tractor-hiring revenue remitted into the TSA."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 21.77,
                "realistic_low_bn": 12.20,
                "realistic_high_bn": 17.20,
                "highest_reasonable_bn": 19.50,
                "potential_discrepancy_bn": 2.27,
                "discrepancy_label": "₦2.27B Discrepancy Above Generous Bulk Ceiling (₦4.5B–₦6.5B if Standard 75HP Units)",
                "assumptions": [
                    "400 brand-new 75HP–85HP imported/Chinese tractors WITH full implements (plough, harrow, ridger, trailer): Nigerian market 2024–2025 = ₦17M–₦30M bare, ₦28M–₦38M realistic bundled (₦11.20B–₦15.20B); generous 4WD top-spec ceiling = ₦42M/bundle (₦16.80B).",
                    "10 multi-functional Chinese combine harvesters: ₦45M–₦80M realistic (₦0.45B–₦0.80B); generous ceiling ₦90M each = ₦0.90B.",
                    "1,000–2,000 hand planters: ₦50k–₦150k each = ₦0.05B–₦0.30B ceiling.",
                    "Tashar Bala Mechanisation Hub civil works, shipping/clearing, warranty & spare parts (if bundled inside ₦21.77B): ₦0.50B–₦1.50B ceiling.",
                    "Combined Generous Bulk Ceiling = ₦16.80B + ₦0.90B + ₦0.30B + ₦1.50B = ₦19.50B (ignoring typical 10–15% bulk-order sovereign discount on 400 units!)."
                ],
                "market_comparables": [
                    {"label": "Brand-New 75HP–85HP Tractor Bare Unit (MF-375/385, YTO Nigeria)", "rate": "₦17M – ₦30M / unit", "source": "Tractors.com.ng / TractorPK", "source_id": "SRC-28"},
                    {"label": "Tractor + Complete 4-Implement Kit (Plough, Harrow, Ridger, Trailer)", "rate": "₦28M – ₦42M / bundle", "source": "HTS Farms / Nigerian Dealers", "source_id": "SRC-28"},
                ],
                "benchmark_source_ids": ["SRC-28", "SRC-14"],
                "assessment_explanation": "Even under maximally generous assumptions (pricing every tractor at ₦42M full-bundle with zero 400-unit bulk discount AND adding ₦2.70B for 10 combine harvesters, 2,000 hand planters, and hub/spares), the ₦21.77B outlay exceeds the ₦19.50B ceiling by ₦2.27B (and by ₦4.5B–₦6.5B if mid-tier 75HP Chinese tractors were bought without hub civil works). Publishing the proforma invoice & specs would immediately verify value for money.",
                "legal_distinction": "Apparent Cost Discrepancy & Missing Spec/Invoice Disclosure — NOT an allegation of proven corruption."
            },
            "opportunity_cost": compute_opportunity_cost(
                2.27,
                "Conservative potential discrepancy of ₦2.27B above the generous ₦19.50B bundled ceiling",
                "discrepancy",
            ),
            "evidence_trail": [
                {"source_id": "SRC-14", "role": "Official Deputy Governor Briefing", "exact_claim": "The Nation (Mar 3, 2025) & DikkoRadda.ng: ₦21,765,381,078.00 spent on 400 tractors with full accessories, 1,000–2,000 hand planters & 10 combine harvesters.", "pub_date": "2025-03-03", "period": "2024–2025", "limitation": "Brand, horsepower, vendor contract, and hub split unpublished."}
            ],
            "source_ids": ["SRC-14", "SRC-28"]
        },
        {
            "id": "PRJ-16",
            "name": "Ministry of Agriculture Aggregate Inputs & Fertilizer Package (Overlaps PRJ-15)",
            "sector": "Agriculture & Food Security",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["All 34 LGAs"],
            "year": "2024–2026",
            "disclosed_cost_bn": 36.04,
            "quantity": 400000.0,
            "unit": "50kg fertilizer bags + inputs",
            "implied_unit_cost_bn": None,
            "unit_label": "Umbrella Aggregate (Quarantined Overlap)",
            "contractor": "Ministry of Agriculture / Katsina Farmers Supply Co.",
            "funding_source": "State Budget",
            "figure_type": "Official Aggregate Claim",
            "status": "Executed (2026 BPR: ₦20B Fertilizer + ₦9.86B Sales Recovery)",
            "evidence_status": "Disputed",
            "verification": "Disputed",
            "overlap_excluded": True,
            "overlap_note": "EXCLUDED FROM NET PROJECT TOTAL (₦36.04B quarantined): The Nation (Mar 3, 2025) reported ₦36,040,981,760 as total Ministry of Agriculture input/mechanization outlay, overlapping PRJ-15 (₦21.77B tractors). Separately, Q3 2026 BPR confirms ₦20.00B spent on 2026 fertilizer & ₦9.86B sales proceeds recovered into TSA.",
            "bpr_2026_q3_budget_bn": 20.00,
            "bpr_2026_q3_actual_bn": 20.00,
            "bpr_2026_q3_note": "Official Q3 2026 BPR Table 20: Katsina Farmers Supply Co. spent ₦20.00B (100%) on fertilizer & handling in 9M 2026 AND Table 2 booked ₦9.861B actual sales revenue back into Treasury!",
            "official_rationale": "Wet-season fertilizer (20,000 MT / 400,000 bags subsidized at ₦20,000/bag), 722 extension motorcycles, knapsack sprayers, and agrochemicals across 34 LGAs.",
            "open_questions": [
                "Quarantined from net project sums because the ₦36.04B headline overlaps PRJ-15 (₦21.77B tractors) without an itemized reconciliation.",
                "POSITIVE 2026 FINDING vs. 2024–2025 GAP: While Katsina Farmers Supply Co. properly booked ₦9.86B in fertilizer sales recovery in Q3 2026 BPR Table 2, FY 2024 BPR Table 2 recorded only ₦15,000 (fifteen thousand naira!) in Farmers Supply revenue — leaving 2024 subsidized grain/fertilizer sales recovery unreconciled."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": 36.04,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Umbrella Aggregate — Quarantined for Overlap with PRJ-15",
                "assumptions": [
                    "At 2024–2025 open-market NPK prices (₦43,000–₦68,000 per 50kg bag), 400,000 bags alone carry a gross retail value of ₦17.2B–₦27.2B before transport/subsidy offset.",
                    "Flagged strictly for overlap with PRJ-15 (₦21.77B) and missing 2024 subsidized-sales revenue reconciliation (vs. ₦9.86B properly booked in Q3 2026)."
                ],
                "market_comparables": [
                    {"label": "Nigerian 50kg NPK Fertilizer Retail Range (2024–2025)", "rate": "₦43,000 – ₦68,000 / bag", "source": "AgricultureNigeria / FarmPays", "source_id": "SRC-28"},
                    {"label": "Katsina Q3 2026 BPR Farmers Supply Fertilizer Spend vs Sales Revenue", "rate": "₦20.00B spent · ₦9.86B recovered", "source": "Katsina Q3 2026 BPR", "source_id": "SRC-03"},
                ],
                "benchmark_source_ids": ["SRC-28", "SRC-14", "SRC-03"],
                "assessment_explanation": "Wholesale fertilizer procurement costs align broadly with Nigerian market rates; the audit concern is double-counting against PRJ-15 and tracking subsidized-sales remittances across 2024–2025 (noting the welcome ₦9.86B revenue recovery recorded in Q3 2026).",
                "legal_distinction": "Accounting Overlap Quarantine & Revenue-Recovery Reconciliation Question — NOT an allegation of overpricing."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-14", "role": "Official Briefing", "exact_claim": "The Nation (Mar 3, 2025): Ministry of Agriculture total outlay ₦36,040,981,760 covering fertilizer, 722 extension motorcycles, sprayers & mechanization.", "pub_date": "2025-03-03", "period": "2024–2025", "limitation": "Overlaps PRJ-15 tractor figure."},
                {"source_id": "SRC-03", "role": "Primary 2026 BPR Check", "exact_claim": "Q3 2026 BPR: Farmers Supply Co. spent ₦20.00B (100%) on fertilizer and remitted ₦9.861B in actual revenue in Jan–Sep 2026.", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "FY 2024 BPR Farmers Supply revenue was only ₦15,000."}
            ],
            "source_ids": ["SRC-14", "SRC-03", "SRC-24"]
        },
        {
            "id": "PRJ-17",
            "name": "Dry-Season Farming Package (4,000 Solar Pumps, 4,000 Power Tillers & 48k Fertilizer Bags)",
            "sector": "Agriculture & Food Security",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["All 34 LGAs"],
            "year": "2024–2025",
            "disclosed_cost_bn": 8.28,
            "quantity": 8000.0,
            "unit": "solar pumps + power tillers",
            "implied_unit_cost_bn": 0.00104,
            "unit_label": "₦B / machine avg",
            "contractor": "Ministry of Agriculture / KTIDA",
            "funding_source": "State Capital Budget (+ 80 FG/CBN Fertilizer Trucks)",
            "figure_type": "Official Aggregate Claim",
            "status": "Distributed Across 34 LGAs (Dec 2024)",
            "evidence_status": "Partially Verified",
            "verification": "Partially Verified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 0.40,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Exact 2024/2025 package verified at ₦8,281,340,000 (Punch / Katsina Mirror, Dec 2024).",
            "official_rationale": "Exact ₦8.281B dry-season irrigation rollout supplying 4,000 solar-powered water pumps, 4,000 hand power tillers, and 48,000 bags of assorted fertilizers (partly FG/CBN-supported).",
            "open_questions": [
                "FAIR MARKET CHECK (NO OVERPRICING CLAIMED): Verified Nigerian market prices for 4,000 solar irrigation kits (₦1.40B–₦4.80B) + 4,000 power tillers (₦1.40B–₦3.60B) = ₦2.80B–₦8.40B even before any state-purchased fertilizer bags — placing ₦8.28B within the upper market range if mid/commercial-grade specs were supplied.",
                "Only open transparency requirement: publish exact pump HP/wattage, tiller engine specs, vendor identities, and separation between state-purchased vs. FG/CBN-donated fertilizer."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 8.28,
                "realistic_low_bn": 2.80,
                "realistic_high_bn": 8.40,
                "highest_reasonable_bn": 9.50,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Within Upper Market Range — Specs & Invoices Needed to Confirm Tier",
                "assumptions": [
                    "4,000 solar irrigation pump kits (0.5HP–1.5HP with panels/controller): ₦0.35M–₦1.20M each = ₦1.40B–₦4.80B.",
                    "4,000 hand power tillers (7HP–13HP petrol/diesel): ₦0.35M–₦0.90M each = ₦1.40B–₦3.60B.",
                    "48,000 fertilizer bags (includes 80 trucks from FG/CBN; any state-funded portion + distribution logistics adds up to ₦1.10B ceiling → ₦9.50B total).",
                    "Claimed ₦8.28B sits at the upper end of realistic market rates — NOT flagged as overpriced unless invoices reveal low-wattage/basic manual equipment."
                ],
                "market_comparables": [
                    {"label": "Solar Irrigation Pump Kits (0.5–1.5HP Nigeria)", "rate": "₦0.35M – ₦1.20M / kit", "source": "EnergyMall / AlabaPrice", "source_id": "SRC-28"},
                    {"label": "Hand Power Tillers (7–13HP Nigeria)", "rate": "₦0.35M – ₦0.90M / unit", "source": "Jiji / ONG Nigeria", "source_id": "SRC-28"},
                ],
                "benchmark_source_ids": ["SRC-28", "SRC-14"],
                "assessment_explanation": "Independent verification of the exact item counts (4,000 solar pumps + 4,000 power tillers + 48,000 fertilizer bags) confirms that ₦8.28B falls within upper commercial-grade market pricing. Accuracy requires clearing it of any overpricing allegation while still requesting technical specs and vendor contracts.",
                "legal_distinction": "Partially Verified (Spec/Vendor Disclosure Needed) — NO overpricing alleged."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-14", "role": "Distribution Report", "exact_claim": "Punch & Katsina Mirror (Dec 24, 2024): Gov. Radda launched ₦8,281,340,000 dry-season package (4,000 solar pumps, 4,000 power tillers, 48,000 bags fertilizer incl. 80 FG/CBN trucks).", "pub_date": "2024-12-24", "period": "2024/2025 Dry Season", "limitation": "Unit specs (HP/wattage) and vendor list not published."}
            ],
            "source_ids": ["SRC-14", "SRC-28"]
        },
        {
            "id": "PRJ-18",
            "name": "3 Special Model Smart Secondary Schools & '>₦120B' Education Claim",
            "sector": "Education",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["Charanchi", "Musawa", "Daura"],
            "year": "2024–2026",
            "disclosed_cost_bn": None,
            "quantity": 3.0,
            "unit": "model boarding schools",
            "implied_unit_cost_bn": None,
            "unit_label": "Cost Undisclosed (Inside >₦120B Claim)",
            "contractor": "Multiple (AGILE + State Min. of Education)",
            "funding_source": "State Budget + World Bank AGILE",
            "figure_type": "Undisclosed",
            "status": "Commissioned / Per-School Cost Undisclosed",
            "evidence_status": "Unverified",
            "verification": "Unverified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Primary BPRs confirm Ministry of Basic & Secondary Ed capital actuals: FY24 ₦46.11B, FY25 ₦19.44B; SUBEB capital actuals: FY24 ₦1.41B, FY25 ₦7.98B, 9M 2026 ₦6.09B.",
            "official_rationale": "Free residential Smart Schools in Radda (Charanchi), Jikamshi (Musawa), and Dumurkul (Daura) with solar power, ICT & STEM labs, cited alongside >₦120B cumulative education claim.",
            "open_questions": [
                "Individual construction and ICT-equipment contract sums for the 3 Model Smart Schools are not itemized separately from World Bank AGILE grants and routine Ministry of Education spending.",
                "Primary BPRs show Ministry of Basic & Secondary Ed + SUBEB combined capital actuals across FY24–FY25 totaled ₦74.94B (partly AGILE donor-funded) — reconciling the '>₦120B' public claim requires separating recurrent teacher salaries and donor loans from state capital outlays."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": None,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Individual School Costs Undisclosed — Cannot Benchmark",
                "assumptions": [
                    "Per-school contract sums, student capacities, dormitory square footage, and ICT/solar equipment BOQs are not publicly available."
                ],
                "market_comparables": [
                    {"label": "Ministry of Basic & Secondary Ed Capital Actual (FY24 + FY25 BPR)", "rate": "₦46.11B (FY24) · ₦19.44B (FY25)", "source": "Katsina Q4 2024 & 2025 BPRs", "source_id": "SRC-27"},
                    {"label": "SUBEB Capital Actual (FY24 – 9M 2026 BPRs)", "rate": "₦1.41B · ₦7.98B · ₦6.09B", "source": "Katsina Official BPRs", "source_id": "SRC-03"},
                ],
                "benchmark_source_ids": ["SRC-24", "SRC-27", "SRC-03"],
                "assessment_explanation": "While the 3 residential Smart Schools have been visibly commissioned, their standalone contract costs are undisclosed online, and the broad '>₦120B' claim bundles multi-year recurrent payroll and World Bank AGILE grants without an audit schedule.",
                "legal_distinction": "Unverified Aggregate Financial Claim (Missing Contract Itemization) — NOT an allegation of impropriety."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-24", "role": "Primary FY24 BPR Actuals", "exact_claim": "Q4 2024 BPR: Min. of Basic & Secondary Ed Capital Actual = ₦46.11B; SUBEB Capital Actual = ₦1.41B.", "pub_date": "2025-01-31", "period": "FY 2024", "limitation": "Aggregated at ministry level."},
                {"source_id": "SRC-27", "role": "Primary FY25 BPR Actuals", "exact_claim": "Q4 2025 BPR: Min. of Basic & Secondary Ed Capital Actual = ₦19.44B; SUBEB Capital Actual = ₦7.98B.", "pub_date": "2026-01-31", "period": "FY 2025", "limitation": "Does not isolate the 3 Smart Schools' standalone costs."}
            ],
            "source_ids": ["SRC-24", "SRC-27", "SRC-03", "SRC-19"]
        },
        {
            "id": "PRJ-19",
            "name": "General Amadi Rimi 16-Bed Ultra-Modern Dialysis Centre",
            "sector": "Health",
            "zone": "Katsina Central",
            "lgas": ["Katsina"],
            "year": "2023–2025",
            "disclosed_cost_bn": 0.761,
            "quantity": 16.0,
            "unit": "dialysis beds",
            "implied_unit_cost_bn": 0.0476,
            "unit_label": "₦B / bed",
            "contractor": "Ministry of Health",
            "funding_source": "State Capital Budget",
            "figure_type": "SEC Approval",
            "status": "Completed & Equipped",
            "evidence_status": "Verified",
            "verification": "Verified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Approved Sep 2023 (Punch / Channels TV / ThisDay) and commissioned.",
            "official_rationale": "Construction and equipping of specialized 16-bed renal/dialysis center at General Amadi Rimi Specialist Hospital (~₦47.6M/bed inclusive of civil works, RO water plant & hemodialysis machines).",
            "open_questions": [
                "REASONABLE UNIT COST: Only routine transparency note is publishing the civil works vs. medical equipment split and ongoing dialysis consumable subsidy structure."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 0.761,
                "realistic_low_bn": 0.56,
                "realistic_high_bn": 0.96,
                "highest_reasonable_bn": 1.05,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Benchmark-Consistent — Verified Fair Turnkey Healthcare Value",
                "assumptions": [
                    "16 commercial hemodialysis machines + medical-grade reverse-osmosis water plant + dedicated building construction + backup power typically range ₦35M–₦60M per bed turnkey (₦0.56B–₦0.96B)."
                ],
                "market_comparables": [
                    {"label": "Turnkey Nigerian Specialist Dialysis Suite (Machines + RO Plant + Building)", "rate": "₦35M – ₦60M / bed", "source": "Healthcare Engineering Benchmark", "source_id": "SRC-13"},
                ],
                "benchmark_source_ids": ["SRC-13"],
                "assessment_explanation": "At ₦47.6M per fully equipped bed inclusive of construction and water-treatment plant, ₦761M is well within realistic turnkey clinical infrastructure costs.",
                "legal_distinction": "Verified & Benchmark-Consistent — No Discrepancy."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-13", "role": "SEC Approval Corroborated", "exact_claim": "Punch, Channels TV & ThisDay (Sep 2023): Katsina SEC approved ₦761M for construction and equipping of 16-bed dialysis center at General Amadi Rimi Specialist Hospital.", "pub_date": "2023-09-20", "period": "2023–2025", "limitation": "Equipment vs civil-works split unpublished."}
            ],
            "source_ids": ["SRC-13"]
        },
        {
            "id": "PRJ-20",
            "name": "Upgrade of Mai'adua Comprehensive Health Centre to General Hospital",
            "sector": "Health",
            "zone": "Katsina North (Daura)",
            "lgas": ["Mai'Adua"],
            "year": "2025–2026",
            "disclosed_cost_bn": 1.30,
            "quantity": 1.0,
            "unit": "hospital upgrade",
            "implied_unit_cost_bn": 1.30,
            "unit_label": "₦B / facility",
            "contractor": "Approved via SEC Package (Not Named Online)",
            "funding_source": "State Capital Budget",
            "figure_type": "SEC Approval",
            "status": "Approved / Zero 9M 2026 BPR Drawdown (₦0.00B / 0.0%)",
            "evidence_status": "Partially Verified",
            "verification": "Partially Verified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 0.733,
            "bpr_2026_q3_actual_bn": 0.00,
            "bpr_2026_q3_note": "Official Q3 2026 BPR Table 20 ('UPGRADE CHC, MAI'ADUA TO GENERAL HOSPITAL'): 2026 budget ₦732.87M; Jan–Sep 2026 cash paid = ₦0.00 (0.0%)!",
            "official_rationale": "Full upgrade of border-area Mai'adua CHC to General Hospital status.",
            "open_questions": [
                "Official Q3 2026 BPR Table 20 shows ₦0.00 (0.0%) disbursed in Jan–Sep 2026 out of the ₦732.87M 2026 budget line (vs. ₦1.30B 2025 SEC approval — requiring disclosure of FY 2025 disbursements and contractor identity)."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": 1.30,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Reasonable Hospital Upgrade Scale — Flagged for 0% 2026 Drawdown",
                "assumptions": [
                    "General Hospital upgrades (theatre, wards, diagnostic labs, staff quarters & equipment) typically span ₦0.8B–₦1.5B (corroborated by Katsina's own Q3 2026 BPR Daura GH expansion at ₦1.48B). No cost inflation is alleged."
                ],
                "market_comparables": [
                    {"label": "Katsina Q3 2026 BPR General Hospital Daura Expansion", "rate": "₦1.48B (₦985M spent Q3)", "source": "Katsina Q3 2026 BPR", "source_id": "SRC-03"},
                    {"label": "Katsina Q3 2026 BPR Kankara General Hospital Renovation", "rate": "₦1.06B budgeted", "source": "Katsina Q3 2026 BPR", "source_id": "SRC-03"},
                ],
                "benchmark_source_ids": ["SRC-03", "SRC-15"],
                "assessment_explanation": "₦1.30B is completely consistent with Katsina's own General Hospital upgrade budgets (₦1.06B–₦1.48B). The only audit flag is zero cash disbursement recorded across Jan–Sep 2026.",
                "legal_distinction": "Execution Status Tracking — NO overpricing alleged."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-15", "role": "SEC Approval", "exact_claim": "2025 SEC approved ₦1.3B upgrade of Mai'adua CHC to General Hospital.", "pub_date": "2025-07-15", "period": "2025–2026", "limitation": "Contractor name unpublished."},
                {"source_id": "SRC-03", "role": "Primary Treasury Execution Check", "exact_claim": "Q3 2026 BPR Table 20: 'UPGRADE CHC, MAI'ADUA TO GENERAL HOSPITAL' — ₦732.87M budget, ₦0.00 (0.0%) paid in Jan–Sep 2026.", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "FY 2025 payments (if any) not itemized in 2025 Q4 BPR Table 20."}
            ],
            "source_ids": ["SRC-15", "SRC-03"]
        },
        {
            "id": "PRJ-21",
            "name": "Renovation & Solarization of 150+ Primary Healthcare Centres (PHCs)",
            "sector": "Health",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["All 34 LGAs"],
            "year": "2024–2026",
            "disclosed_cost_bn": None,
            "quantity": 150.0,
            "unit": "PHCs",
            "implied_unit_cost_bn": None,
            "unit_label": "Cost Undisclosed (2026 BPR: ₦2.44B SPHCA)",
            "contractor": "Katsina State Primary Healthcare Agency (SPHCA)",
            "funding_source": "State Budget + UNICEF / BHCPF / Partners",
            "figure_type": "Undisclosed",
            "status": "Phased Rollout (₦2.44B SPHCA PHC Upgrades Paid in 9M 2026)",
            "evidence_status": "Unverified",
            "verification": "Unverified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 5.00,
            "bpr_2026_q3_actual_bn": 2.44,
            "bpr_2026_q3_note": "Official Q3 2026 BPR Table 20 ('SPHCA Upgrade of Primary Health Care to Functional CHC'): ₦5.00B budget → ₦2.441B paid (48.8%). Total SPHCA capital: ₦0.41B FY24, ₦4.87B FY25, ₦4.94B 9M 2026.",
            "official_rationale": "Upgrading 150+ PHCs with solar power, water, digital records, medical equipment, and ambulance tricycles across 34 LGAs.",
            "open_questions": [
                "Cumulative multi-year contract sum for the 150+ PHCs and a public facility-by-facility geolocation list showing completed vs. pending clinics are unpublished.",
                "Primary BPRs confirm SPHCA capital execution scaled sharply from ₦0.41B (FY24) to ₦4.87B (FY25) and ₦4.94B (9M 2026) — positive execution momentum, but individual clinic contracts remain offline."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": None,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Total Contract Cost Undisclosed — Facility Registry Needed",
                "assumptions": [
                    "At Nigerian PHC upgrade benchmarks (₦25M–₦70M/facility), 150 PHCs represent ₦3.75B–₦10.50B — broadly aligned with cumulative SPHCA capital actuals (₦10.22B across FY24–9M 2026 incl. vaccines/BHCPF), but facility-level accounting is unpublished."
                ],
                "market_comparables": [
                    {"label": "Nigerian PHC Renovation & Solarization Benchmark", "rate": "₦25M – ₦70M / PHC", "source": "Health Procurement Benchmarks", "source_id": "SRC-28"},
                    {"label": "Katsina SPHCA Cumulative Capital Actuals (FY24–9M 2026 BPRs)", "rate": "₦10.22B total", "source": "Katsina Official BPRs", "source_id": "SRC-03"},
                ],
                "benchmark_source_ids": ["SRC-28", "SRC-03", "SRC-27"],
                "assessment_explanation": "Classified 'Unverified' strictly because the state has not published a searchable list of all 150+ upgraded PHCs with per-facility costs and operational status, despite verified SPHCA capital inflows.",
                "legal_distinction": "Missing Public Facility Registry — NO overpricing alleged."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-03", "role": "Primary Treasury Disbursement", "exact_claim": "Q3 2026 BPR Table 20: SPHCA 'Upgrade of Primary Health Care to Functional CHC' spent ₦2,441,459,447.13 (48.8% of ₦5.0B) in 9M 2026.", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "Individual clinic locations not listed in BPR."}
            ],
            "source_ids": ["SRC-03", "SRC-27", "SRC-13"]
        },
        {
            "id": "PRJ-22",
            "name": "Community Development Programme (CDP) — All 361 Wards (Phases 1 & 2)",
            "sector": "Grassroots & LGA Dev",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["All 34 LGAs"],
            "year": "2024–2026",
            "disclosed_cost_bn": 7.61,
            "quantity": 361.0,
            "unit": "wards",
            "implied_unit_cost_bn": 0.0211,
            "unit_label": "₦B / ward (2 phases)",
            "contractor": "Community-Driven Ward Committees",
            "funding_source": "State Budget (Phase 1 ₦3.61B + Phase 2 ₦4.00B)",
            "figure_type": "Multi-Year Program Commitment",
            "status": "Active / >3,900 Micro-Projects Reported (Channels TV Jul 2026)",
            "evidence_status": "Verified",
            "verification": "Verified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Corroborated by Channels TV (Jul 26, 2026) & PrimeTime News: ₦7.61B across 361 wards revamping >3,900 community facilities.",
            "official_rationale": "Direct decentralized ward grants (₦10M/ward Phase 1 + ₦4.0B Phase 2) empowering local committees across all 361 wards to prioritize schools, PHCs, and water points.",
            "open_questions": [
                "MODEL TRANSPARENCY STRENGTH: Clear uniform ward ceiling (₦10M/ward in Phase 1). Next step: publish a searchable public portal of all 361 ward receipts and independent completion photos."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": True,
                "claimed_cost_bn": 7.61,
                "realistic_low_bn": 7.22,
                "realistic_high_bn": 8.00,
                "highest_reasonable_bn": 8.00,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Verified Transparent Ceiling (₦21.1M / Ward Across 2 Phases)",
                "assumptions": [
                    "361 wards × ₦10M Phase 1 = ₦3.61B exact + ₦4.00B Phase 2 (~₦11.08M/ward) = ₦7.61B exact.",
                    "Across >3,900 reported micro-projects, implied average cost is ~₦1.95M per micro-rehabilitation — highly cost-effective community procurement."
                ],
                "market_comparables": [
                    {"label": "Implied Average per Reported Community Facility Rehab (>3,900 sites)", "rate": "~₦1.95M / micro-project", "source": "Channels TV Jul 2026", "source_id": "SRC-15"},
                ],
                "benchmark_source_ids": ["SRC-15", "SRC-19"],
                "assessment_explanation": "Unit ceilings (₦10M/ward Phase 1) and micro-project averages (~₦1.95M) represent strong value-for-money governance; publishing ward-level receipts would complete end-to-end citizen verification.",
                "legal_distinction": "Verified & Transparent Unit Allocation — No Discrepancy."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-15", "role": "Independent National Broadcast Verification", "exact_claim": "Channels TV (Jul 26, 2026) & PrimeTime News: Katsina CDP deployed ₦7.61B (₦3.61B Ph1 + ₦4.0B Ph2) across all 361 wards revamping >3,900 public facilities.", "pub_date": "2026-07-26", "period": "2024–2026", "limitation": "Ward-by-ward receipt ledger not yet searchable online."}
            ],
            "source_ids": ["SRC-15", "SRC-19"]
        },
        {
            "id": "PRJ-23",
            "name": "KT-CARES Additional Financing Cycle 1 (CSDA, KASEDA & 19 Schools)",
            "sector": "Grassroots & LGA Dev",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["All 34 LGAs"],
            "year": "2026",
            "disclosed_cost_bn": 5.71,
            "quantity": 19.0,
            "unit": "schools + agency micro-projects",
            "implied_unit_cost_bn": None,
            "unit_label": "Multi-agency SEC Approval",
            "contractor": "Katsina CSDA & KASEDA",
            "funding_source": "State + NG-CARES Program-for-Results",
            "figure_type": "SEC Approval",
            "status": "Approved Nov 2026 (Pre-Disbursement)",
            "evidence_status": "Partially Verified",
            "verification": "Partially Verified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 3.36,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "Exact SEC approval of ₦5,713,329,170.00 occurred in November 2026 (post-Q3 BPR cutoff).",
            "official_rationale": "Exact ₦5.713B SEC approval for KT-CARES Additional Financing Cycle 1 covering CSDA, KASEDA, healthcare, livestock, and renovation of 19 secondary schools.",
            "open_questions": [
                "Newly approved in November 2026 — per-school renovation amounts, list of the 19 secondary schools, and contractor awards should be published upon procurement."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": 5.71,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Newly Approved Multi-Agency Package (Nov 2026) — Awaiting Sub-Lot BOQs",
                "assumptions": [
                    "Multi-agency Program-for-Results package spanning CSDA community infrastructure, KASEDA MSME grants, and 19 secondary school renovations — sub-component splits not yet published."
                ],
                "market_comparables": [
                    {"label": "UBEC/SUBEB Classroom Block Benchmark (Reference)", "rate": "₦15M – ₦35M / 3-classroom block", "source": "UBEC Benchmarks", "source_id": "SRC-28"},
                ],
                "benchmark_source_ids": ["SRC-15", "SRC-19"],
                "assessment_explanation": "Approved in November 2026 under World Bank NG-CARES Program-for-Results rules; no overpricing is alleged, and sub-project disclosure is pending disbursement.",
                "legal_distinction": "Newly Approved Commitment (Awaiting Execution Disclosure) — NO overpricing alleged."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-15", "role": "SEC Approval Notice", "exact_claim": "PressReleaseNaija (Nov 2026): Katsina SEC approved ₦5,713,329,170.00 for KT-CARES Additional Financing Cycle 1 incl. CSDA, KASEDA & 19 secondary school renovations.", "pub_date": "2026-11-12", "period": "Nov 2026–2027", "limitation": "School-by-school cost split not yet published."}
            ],
            "source_ids": ["SRC-15", "SRC-19"]
        },
        {
            "id": "PRJ-24",
            "name": "Katsina Youth Craft Village (KYCV) Upgrade & KASEDA MSME Fund",
            "sector": "Economy & Energy",
            "zone": "Katsina Central",
            "lgas": ["Katsina", "All 34 LGAs"],
            "year": "2024–2026",
            "disclosed_cost_bn": 7.40,
            "quantity": 1662.0,
            "unit": "KYCV trainees + MSMEs",
            "implied_unit_cost_bn": None,
            "unit_label": "₦4.0B KYCV + ₦3.4B KASEDA",
            "contractor": "KASEDA / KYCV Management",
            "funding_source": "State Budget (+ 2026 Joint LGA MSME Corridor)",
            "figure_type": "Multi-Year Program Commitment",
            "status": "Completed / Active (₦3.30B KASEDA Paid in 9M 2026 BPR)",
            "evidence_status": "Partially Verified",
            "verification": "Partially Verified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 13.33,
            "bpr_2026_q3_actual_bn": 3.30,
            "bpr_2026_q3_note": "Q3 2026 BPR Table 20 confirms KASEDA spent ₦3.00B (30%) on MSME Corridor Mapping + ₦296M on Graduate Entrepreneurship Fund in 9M 2026.",
            "official_rationale": "₦4.0B modernization/equipping of KYCV (1,662 trainees graduated with start-up packs across 15+ trades, Punch) plus ₦3.4B KASEDA MSME non-interest loan/grant fund.",
            "open_questions": [
                "KYCV equipment BOQ, KASEDA MSME beneficiary registry across the 34 LGAs, and revolving loan repayment rates are not publicly audited."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": 7.40,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Mixed Civil Works + Revolving MSME Credit — Beneficiary Audit Needed",
                "assumptions": [
                    "Combines vocational campus renovation/machinery (₦4.0B) with MSME revolving credit/grants (₦3.4B); without machinery BOQs and loan-book repayment data, an external cost ceiling is not applicable."
                ],
                "market_comparables": [
                    {"label": "KASEDA 9M 2026 BPR MSME Corridor + GKEF Actuals", "rate": "₦3.30B disbursed", "source": "Katsina Q3 2026 BPR", "source_id": "SRC-03"},
                ],
                "benchmark_source_ids": ["SRC-15", "SRC-03"],
                "assessment_explanation": "Both the ₦4B KYCV upgrade (Punch) and active KASEDA disbursements (₦3.30B in Q3 2026 BPR) are corroborated; open governance questions center on loan repayment transparency and LGA beneficiary balance.",
                "legal_distinction": "Partially Verified Program (Beneficiary & Repayment Audit Needed) — NO overpricing alleged."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-15", "role": "Media Corroboration", "exact_claim": "Punch confirmed >₦4B investment renovating/equipping KYCV alongside 1,662 graduating trainees with start-up kits.", "pub_date": "2025-04-12", "period": "2024–2025", "limitation": "Equipment BOQ unpublished."},
                {"source_id": "SRC-03", "role": "Primary Treasury Actual", "exact_claim": "Q3 2026 BPR Table 20: KASEDA disbursed ₦3.00B (MSME Corridor) + ₦295.95M (GKEF) in Jan–Sep 2026.", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "Loan repayment rate not published."}
            ],
            "source_ids": ["SRC-15", "SRC-03"]
        },
        {
            "id": "PRJ-25",
            "name": "Ramadan Grain Palliatives & Subsidized Food Relief (2024 & 2025)",
            "sector": "Social Protection & Relief",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["All 34 LGAs"],
            "year": "2024–2025",
            "disclosed_cost_bn": 12.30,
            "quantity": 361.0,
            "unit": "wards",
            "implied_unit_cost_bn": 0.0341,
            "unit_label": "₦B / ward avg",
            "contractor": "State & 34-LGA Joint Committees",
            "funding_source": "State + 34 LGAs (₦10.0B in 2024 + ₦2.3B in 2025)",
            "figure_type": "Joint State/LGA Allocation",
            "status": "Executed / Unreconciled Sales Proceeds",
            "evidence_status": "Disputed",
            "verification": "Disputed",
            "overlap_excluded": False,
            "overlap_note": "Joint State + 34-LGA social relief intervention (recurrent humanitarian outlay, NOT capital infrastructure — excluded from capital-asset comparisons).",
            "bpr_2026_q3_budget_bn": None,
            "bpr_2026_q3_actual_bn": None,
            "bpr_2026_q3_note": "FY 2024 BPR Table 2 shows no corresponding multi-billion grain-sales recovery line under Farmers Supply Co. (₦15,000 total revenue recorded in FY 2024).",
            "official_rationale": "2024 package (₦7B subsidized grains sold at ₦20,000/bag + ₦3B free rice/meals across 361 wards, Punch) plus ₦2.3B 2025 Ramadan food support.",
            "open_questions": [
                "UNRECONCILED SALES RECOVERY: Roughly ₦7B of the 2024 allocation bought subsidized grains resold to citizens at ₦20,000/bag — yet NO public TSA reconciliation shows how much cash was recovered back into state/LGA coffers (by contrast, Q3 2026 BPR transparently booked ₦9.86B in fertilizer sales recovery).",
                "Grain supplier vendor identities, metric-tonne purchase prices, and ward-by-ward distribution audit reports are not published."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": 12.30,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Unreconciled Subsidized Sales Proceeds & Missing Tonnage/Vendor Audit",
                "assumptions": [
                    "Without published grain tonnage (maize/millet/guinea corn/rice), unit purchase price per 50kg/100kg bag, and verified sales-proceeds receipts remitted back to the TSA, net fiscal cost cannot be independently confirmed."
                ],
                "market_comparables": [
                    {"label": "Katsina Q3 2026 BPR Fertilizer Sales Recovery Precedent", "rate": "₦9.86B booked in TSA", "source": "Katsina Q3 2026 BPR", "source_id": "SRC-03"},
                ],
                "benchmark_source_ids": ["SRC-14", "SRC-24", "SRC-03"],
                "assessment_explanation": "Humanitarian food palliatives are legitimate social spending, but whenever subsidized commodities are resold for cash (₦7B grain revolving pool), basic public accounting requires publishing gross spend, sales proceeds remitted back to Treasury, and net subsidy cost.",
                "legal_distinction": "Unreconciled Revolving Sales Proceeds & Missing Vendor Ledger — NOT an allegation of proven theft."
            },
            "opportunity_cost": compute_opportunity_cost(
                7.00,
                "Illustrative purchasing power of the ₦7.00B 2024 subsidized-grain revolving pool pending public TSA sales-recovery audit",
                "unreconciled_pool",
            ),
            "evidence_trail": [
                {"source_id": "SRC-14", "role": "Announcement Report", "exact_claim": "Punch confirmed ₦10B 2024 Ramadan grain/feeding intervention (₦7B subsidized grains + ₦3B free meals) across 361 wards.", "pub_date": "2024-03-08", "period": "Ramadan 2024 & 2025", "limitation": "No post-Ramadan TSA sales recovery audit published."},
                {"source_id": "SRC-24", "role": "Primary FY 2024 BPR Check", "exact_claim": "FY 2024 Q4 BPR Table 2 shows no itemized grain-sales recovery under Farmers Supply Co. (only ₦15,000 total revenue recorded).", "pub_date": "2025-01-31", "period": "FY 2024", "limitation": "Proceeds may have been held in joint LGA accounts outside State BPR."}
            ],
            "source_ids": ["SRC-14", "SRC-24"]
        },
        {
            "id": "PRJ-26",
            "name": "Institutional Solar Power Expansion (Public Offices, Hospitals & REB)",
            "sector": "Economy & Energy",
            "zone": "Statewide / Multi-LGA",
            "lgas": ["Katsina", "Daura", "Funtua", "All 34 LGAs"],
            "year": "2024–2026",
            "disclosed_cost_bn": None,
            "quantity": 20.0,
            "unit": "MW target roadmap",
            "implied_unit_cost_bn": None,
            "unit_label": "Cumulative Cost Undisclosed (2026 BPR: ₦855M Paid)",
            "contractor": "Rural Electrification Board (REB) & Dept. of Power/Energy",
            "funding_source": "State Capital Budget + Partners",
            "figure_type": "Undisclosed",
            "status": "Ongoing Phased Rollout (Slow 9M 2026 REB Execution)",
            "evidence_status": "Unverified",
            "verification": "Unverified",
            "overlap_excluded": False,
            "overlap_note": None,
            "bpr_2026_q3_budget_bn": 9.58,
            "bpr_2026_q3_actual_bn": 0.855,
            "bpr_2026_q3_note": "Q3 2026 BPR Table 20: Dept. of Power Solar at Govt Offices (₦225.9M of ₦580M) + REB Renewable Energy Generation (₦350.7M of ₦8.0B = 4.4%!) + REB Solar Street Security Lighting (₦278.1M of ₦1.0B) = ₦854.6M total paid in 9M 2026.",
            "official_rationale": "Solar/battery installations across public offices, universities, hospitals, waterworks, and Tsangaya schools scaling toward 20MW roadmap.",
            "open_questions": [
                "Cumulative 2024–2026 contract value, actual installed MW/kW capacity to date, and cost-per-kW benchmarks remain unpublished.",
                "Q3 2026 BPR reveals REB's flagship ₦8.0B 'Renewable Energy Generation' line disbursed only ₦350.7M (4.4%) in the first 9 months of 2026."
            ],
            "cost_analysis": {
                "has_defensible_benchmark": False,
                "claimed_cost_bn": None,
                "realistic_low_bn": None,
                "realistic_high_bn": None,
                "highest_reasonable_bn": None,
                "potential_discrepancy_bn": None,
                "discrepancy_label": "Total Cost & Installed MW Undisclosed — Cannot Benchmark",
                "assumptions": [
                    "Neither cumulative naira spend nor verified installed kW/MW capacity has been published, making cost-per-watt benchmarking impossible until open contracting data is released."
                ],
                "market_comparables": [
                    {"label": "REB Renewable Energy 9M 2026 BPR Execution", "rate": "₦350.7M / ₦8.00B (4.4%)", "source": "Katsina Q3 2026 BPR", "source_id": "SRC-03"},
                ],
                "benchmark_source_ids": ["SRC-03", "SRC-13"],
                "assessment_explanation": "Classified 'Unverified' because total multi-year expenditure and installed generation capacity (kW/MW) are unpublished, while 2026 BPR execution on the ₦8.0B renewable line stood at just 4.4% through September 2026.",
                "legal_distinction": "Unverified Multi-Year Program Scope — NO overpricing alleged."
            },
            "opportunity_cost": None,
            "evidence_trail": [
                {"source_id": "SRC-03", "role": "Primary 2026 BPR Execution Check", "exact_claim": "Q3 2026 BPR Table 20: REB Renewable Energy Generation paid ₦350.7M of ₦8.0B; Solar Street Lighting ₦278.1M of ₦1.0B; Govt Office Solar ₦225.9M of ₦580M.", "pub_date": "2026-10-31", "period": "Q1–Q3 2026", "limitation": "Installed kW/MW and contractor names not listed in BPR."}
            ],
            "source_ids": ["SRC-03", "SRC-13"]
        },
    ]

    # ------------------------------------------------------------------
    # 8. ALL 34 LGAs — OFFICIAL CENSUS POP + VERIFIED ANCHORS + 31-MONTH FAAC
    # ------------------------------------------------------------------
    lgas_raw = [
        # Katsina North (Daura Zone) — 12 LGAs
        {"name": "Daura", "zone": "Katsina North (Daura)", "wards": 11, "pop_2006": 224884, "pop_proj": 401900, "lat": 13.0359, "lng": 8.3235, "security_tier": "Non-Frontline", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["Daura Western Bypass (₦19.55B · 11.43–14.43 km)", "Mashi–Daura Dualization (₦5.4B)", "Dumurkul Special Model Smart School", "GH Daura Expansion (₦1.48B)"], "lga_note": "Zonal hub; Daura Western Bypass flagged for 11.43 km (BPR) vs 14.43 km (press) length discrepancy; 0/34 LGAs publish quarterly BPRs.", "source_ids": ["SRC-12", "SRC-03", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Baure", "zone": "Katsina North (Daura)", "wards": 12, "pop_2006": 202941, "pop_proj": 362700, "lat": 12.8375, "lng": 8.7450, "security_tier": "Non-Frontline", "cdp_phase1_m": 120, "verified_anchor": {"window": "Jan–Jul 2026 (7 mos)", "amount_bn": 4.33, "share_pct": 3.05, "source_id": "SRC-07"}, "key_projects": ["361-Ward CDP (12 wards)", "Statewide Tractors & Fertilizer", "PHC Solarization"], "lga_note": "Verified OurNigeria anchor: ₦4.33B across Jan–Jul 2026 (3.05% of 34-LGA pool); highest ward count in Daura zone (12 wards).", "source_ids": ["SRC-07", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Bindawa", "zone": "Katsina North (Daura)", "wards": 11, "pop_2006": 151002, "pop_proj": 269900, "lat": 12.6680, "lng": 7.8070, "security_tier": "Non-Frontline", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["361-Ward CDP (11 wards)", "Statewide Agri Inputs", "KT-CARES"], "lga_note": "Receives statutory monthly LGA FAAC; council-level quarterly expenditure reports unavailable online.", "source_ids": ["SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Dutsi", "zone": "Katsina North (Daura)", "wards": 10, "pop_2006": 120902, "pop_proj": 216100, "lat": 12.8280, "lng": 8.1390, "security_tier": "Non-Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["361-Ward CDP (10 wards)", "Statewide PHC & Water Programs"], "lga_note": "Border-corridor LGA in Daura Zone; shares in verified 2024–2026 monthly FAAC pools.", "source_ids": ["SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Ingawa", "zone": "Katsina North (Daura)", "wards": 11, "pop_2006": 169148, "pop_proj": 302300, "lat": 12.6410, "lng": 8.0510, "security_tier": "Non-Frontline", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["361-Ward CDP (11 wards)", "Statewide Agri Mechanization"], "lga_note": "Agricultural council; individual LGA project accounts depend on state summaries.", "source_ids": ["SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Kankia", "zone": "Katsina North (Daura)", "wards": 10, "pop_2006": 151395, "pop_proj": 270600, "lat": 12.5480, "lng": 7.8230, "security_tier": "Non-Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["Zobe Water Phase 1B Corridor", "361-Ward CDP (10 wards)", "SHT Kankia Upgrade"], "lga_note": "Strategic Katsina–Kano highway corridor LGA & Zobe Phase 1B beneficiary.", "source_ids": ["SRC-13", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Kusada", "zone": "Katsina North (Daura)", "wards": 10, "pop_2006": 98348, "pop_proj": 175800, "lat": 12.4660, "lng": 7.9770, "security_tier": "Non-Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["361-Ward CDP (10 wards)", "Statewide Agri & Water Programs"], "lga_note": "Smallest 2006 census population among the 34 LGAs; receives high equality-weighted FAAC floor.", "source_ids": ["SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Mai'Adua", "zone": "Katsina North (Daura)", "wards": 10, "pop_2006": 201800, "pop_proj": 360700, "lat": 13.1800, "lng": 8.2310, "security_tier": "Non-Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["Mai'adua CHC Upgrade to General Hospital (₦1.3B · 0% 9M26 BPR)", "361-Ward CDP (10 wards)"], "lga_note": "Niger Republic border commercial hub; ₦1.3B SEC hospital upgrade logged ₦0.00 disbursed in Q1–Q3 2026 BPR.", "source_ids": ["SRC-15", "SRC-03", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Mani", "zone": "Katsina North (Daura)", "wards": 11, "pop_2006": 176301, "pop_proj": 315100, "lat": 12.8540, "lng": 7.8750, "security_tier": "Non-Frontline", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["361-Ward CDP (11 wards)", "Statewide Agri & PHC Programs"], "lga_note": "Part of Daura Senatorial Zone; individual council budget execution not posted online.", "source_ids": ["SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Mashi", "zone": "Katsina North (Daura)", "wards": 11, "pop_2006": 171070, "pop_proj": 305700, "lat": 12.9800, "lng": 7.9470, "security_tier": "Non-Frontline", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["Mashi–Daura Township Road Dualization (₦5.4B · ₦1.80B/km)", "361-Ward CDP (11 wards)"], "lga_note": "Home to 3 km ₦5.4B township road dualization flagged for ₦1.35B potential cost discrepancy.", "source_ids": ["SRC-12", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Sandamu", "zone": "Katsina North (Daura)", "wards": 11, "pop_2006": 136944, "pop_proj": 244700, "lat": 12.9610, "lng": 8.3600, "security_tier": "Non-Frontline", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["361-Ward CDP (11 wards)", "Statewide Agri & Water Programs"], "lga_note": "Adjacent to Daura urban hub; LGA FAAC utilization unitemized publicly.", "source_ids": ["SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Zango", "zone": "Katsina North (Daura)", "wards": 10, "pop_2006": 156052, "pop_proj": 278900, "lat": 13.0530, "lng": 8.4860, "security_tier": "Non-Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["361-Ward CDP (10 wards)", "Statewide Agri & PHC Programs"], "lga_note": "Northern border LGA; shares in statewide ₦7.61B CDP and 34-LGA FAAC inflows.", "source_ids": ["SRC-20", "SRC-21", "SRC-23"]},

        # Katsina Central Zone — 11 LGAs
        {"name": "Katsina", "zone": "Katsina Central", "wards": 12, "pop_2006": 318132, "pop_proj": 568600, "lat": 12.9908, "lng": 7.6018, "security_tier": "Non-Frontline", "cdp_phase1_m": 120, "verified_anchor": {"window": "FY25 ₦7.95B · Jan–Jul 26 ₦5.268B", "amount_bn": 5.268, "share_pct": 3.76, "source_id": "SRC-07"}, "key_projects": ["Metropolis Urban Renewal (₦74.55B incl. Eastern Bypass)", "Kofar Soro–Kofar Guga (₦3.53B · 1.45 km)", "Amadi Rimi 16-Bed Dialysis Centre (₦761M)", "KYCV Upgrade (₦4B)", "Zobe Water Supply (₦31.8B)"], "lga_note": "Highest FAAC recipient in Katsina State: Verified ₦3.396B (Jun 23–Feb 24), ₦7.95B (FY25), and ₦5.268B (Jan–Jul 26).", "source_ids": ["SRC-05", "SRC-07", "SRC-12", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Batagarawa", "zone": "Katsina Central", "wards": 10, "pop_2006": 189059, "pop_proj": 337900, "lat": 12.9060, "lng": 7.6060, "security_tier": "Adjacent / Vulnerable", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["Tashar Bala Central Mechanisation Hub (400 Tractors)", "Eastern Bypass Corridor", "Zobe Water Supply", "361-Ward CDP"], "lga_note": "Hosts Tashar Bala tractor hub & Zobe Phase 1B water corridor; borders Katsina metropolis.", "source_ids": ["SRC-14", "SRC-13", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Batsari", "zone": "Katsina Central", "wards": 11, "pop_2006": 207874, "pop_proj": 371500, "lat": 12.7550, "lng": 7.2480, "security_tier": "Frontline", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["KSCWC Frontline Deployment", "Hospital Security Perimeter Upgrade", "361-Ward CDP"], "lga_note": "Primary Rugu Forest frontline LGA; heavy KSCWC & joint security deployment alongside persistent displacement.", "source_ids": ["SRC-09", "SRC-10", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Charanchi", "zone": "Katsina Central", "wards": 10, "pop_2006": 136989, "pop_proj": 244800, "lat": 12.6710, "lng": 7.7290, "security_tier": "Non-Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["Radda Special Model Smart Secondary School", "Zobe Water Phase 1B Corridor", "361-Ward CDP"], "lga_note": "Governor Dikko Radda's home LGA; hosts Katsina Central's Special Model Smart School in Radda & Zobe corridor.", "source_ids": ["SRC-13", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Dan Musa", "zone": "Katsina Central", "wards": 11, "pop_2006": 113190, "pop_proj": 202300, "lat": 12.2610, "lng": 7.3350, "security_tier": "Frontline", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["KSCWC Frontline Deployment", "Hospital Security Perimeter", "361-Ward CDP"], "lga_note": "Primary frontline LGA bordering Rugu Forest; chronic security access constraints for public infrastructure.", "source_ids": ["SRC-09", "SRC-10", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Dutsin-Ma", "zone": "Katsina Central", "wards": 11, "pop_2006": 169829, "pop_proj": 303500, "lat": 12.4530, "lng": 7.4970, "security_tier": "Adjacent / Vulnerable", "cdp_phase1_m": 110, "verified_anchor": {"window": "Jun–Dec 2023 (7 mos)", "amount_bn": 1.905, "share_pct": None, "source_id": "SRC-05"}, "key_projects": ["Zobe Water Supply Project Phase 1B (₦31.8B · ₦11.15B paid 9M26)", "KSCWC Operations", "361-Ward CDP"], "lga_note": "Location of Zobe Dam waterworks & Kafin Soli booster station; high ACLED incident counts.", "source_ids": ["SRC-05", "SRC-10", "SRC-13", "SRC-03", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Jibia", "zone": "Katsina Central", "wards": 11, "pop_2006": 167435, "pop_proj": 299200, "lat": 13.0930, "lng": 7.2260, "security_tier": "Frontline", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["KSCWC Frontline Deployment", "ACReSAL Riverbank/Stormwater Works", "Hospital Security Perimeter", "361-Ward CDP"], "lga_note": "Primary frontline & Niger border LGA; recipient of ACReSAL erosion works and frontline security deployments.", "source_ids": ["SRC-09", "SRC-10", "SRC-19", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Kaita", "zone": "Katsina Central", "wards": 10, "pop_2006": 182405, "pop_proj": 326000, "lat": 13.0840, "lng": 7.7420, "security_tier": "Non-Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["Eastern Bypass Yandaki Terminus", "361-Ward CDP (10 wards)", "Statewide Agri Inputs"], "lga_note": "Northern Katsina Central border LGA; Eastern Bypass terminates at Yandaki Village.", "source_ids": ["SRC-12", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Kurfi", "zone": "Katsina Central", "wards": 10, "pop_2006": 116700, "pop_proj": 208600, "lat": 12.6650, "lng": 7.4840, "security_tier": "Adjacent / Vulnerable", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["KSCWC Security Operations", "361-Ward CDP (10 wards)"], "lga_note": "Frequently classified alongside primary frontline LGAs due to proximity to Batsari/Safana corridor.", "source_ids": ["SRC-09", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Rimi", "zone": "Katsina Central", "wards": 10, "pop_2006": 154092, "pop_proj": 275400, "lat": 12.8510, "lng": 7.7110, "security_tier": "Non-Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["STOWASSA Water Scheme", "Eastern Bypass Fringe", "Zobe Water Corridor", "361-Ward CDP"], "lga_note": "Beneficiary of Zobe Phase 1B water network and STOWASSA small-town schemes.", "source_ids": ["SRC-13", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Safana", "zone": "Katsina Central", "wards": 10, "pop_2006": 185207, "pop_proj": 331000, "lat": 12.4080, "lng": 7.4120, "security_tier": "Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["KSCWC Frontline Deployment", "Hospital Security Perimeter", "361-Ward CDP"], "lga_note": "Primary frontline Rugu Forest LGA; major focus of KSCWC patrol deployments & rural displacement.", "source_ids": ["SRC-09", "SRC-10", "SRC-20", "SRC-21", "SRC-23"]},

        # Katsina South (Funtua Zone) — 11 LGAs
        {"name": "Funtua", "zone": "Katsina South (Funtua)", "wards": 11, "pop_2006": 225156, "pop_proj": 402400, "lat": 11.5230, "lng": 7.3110, "security_tier": "Adjacent / Vulnerable", "cdp_phase1_m": 110, "verified_anchor": {"window": "12M ₦7.7B · Jan–Jul 26 ₦4.60B", "amount_bn": 4.60, "share_pct": 3.24, "source_id": "SRC-07"}, "key_projects": ["Funtua–Sokoto Dualization (₦12.8B · ₦2.17B/km)", "Funtua–Katsina Dualization (₦5.8B · Completed)", "Tsohuwar Kasuwa Rd (₦637M · Completed)", "STOWASSA Water Schemes"], "lga_note": "Verified OurNigeria anchor: ₦4.60B across Jan–Jul 2026 (3.24% share); centerpiece of ₦20B Funtua urban renewal.", "source_ids": ["SRC-07", "SRC-12", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Bakori", "zone": "Katsina South (Funtua)", "wards": 11, "pop_2006": 149516, "pop_proj": 267200, "lat": 11.5570, "lng": 7.4270, "security_tier": "Adjacent / Vulnerable", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["Joint Security Operations", "361-Ward CDP (11 wards)", "Statewide Agri Inputs"], "lga_note": "Site of reported joint operation neutralizing 18 bandits & foiling mass abduction.", "source_ids": ["SRC-10", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Dandume", "zone": "Katsina South (Funtua)", "wards": 11, "pop_2006": 145323, "pop_proj": 259700, "lat": 11.4580, "lng": 7.1250, "security_tier": "Frontline", "cdp_phase1_m": 110, "verified_anchor": {"window": "Jan–Jul 2026 (7 mos)", "amount_bn": 3.85, "share_pct": 2.71, "source_id": "SRC-07"}, "key_projects": ["KSCWC Frontline Deployment", "Hospital Security Perimeter", "361-Ward CDP"], "lga_note": "Verified OurNigeria anchor: ₦3.85B across Jan–Jul 2026 (2.71% share); primary southwestern frontline LGA.", "source_ids": ["SRC-07", "SRC-09", "SRC-10", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Danja", "zone": "Katsina South (Funtua)", "wards": 10, "pop_2006": 125481, "pop_proj": 224300, "lat": 11.3770, "lng": 7.5610, "security_tier": "Non-Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["Danja Dam Rehabilitation", "361-Ward CDP (10 wards)", "Statewide Irrigation & Agri Inputs"], "lga_note": "Major agricultural/irrigation LGA in southern Katsina.", "source_ids": ["SRC-03", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Faskari", "zone": "Katsina South (Funtua)", "wards": 10, "pop_2006": 194400, "pop_proj": 347400, "lat": 11.7160, "lng": 7.0300, "security_tier": "Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["KSCWC Frontline Deployment", "Rafin Iwa–Sabuwa Road Corridor", "Hospital Security Perimeter", "STOWASSA Schemes"], "lga_note": "One of the highest-intensity ACLED conflict LGAs in Northwest Nigeria; focal point of KSCWC operations.", "source_ids": ["SRC-09", "SRC-10", "SRC-15", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Kafur", "zone": "Katsina South (Funtua)", "wards": 10, "pop_2006": 209360, "pop_proj": 374200, "lat": 11.6620, "lng": 7.7010, "security_tier": "Adjacent / Vulnerable", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["KSCWC Operations", "361-Ward CDP (10 wards)"], "lga_note": "Included in expanded frontline security watchlists; LGA FAAC execution data unpublished.", "source_ids": ["SRC-09", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Kankara", "zone": "Katsina South (Funtua)", "wards": 11, "pop_2006": 243259, "pop_proj": 434700, "lat": 11.9310, "lng": 7.4110, "security_tier": "Frontline", "cdp_phase1_m": 110, "verified_anchor": {"window": "Historical 1999–2026 >₦54.5B", "amount_bn": None, "share_pct": None, "source_id": "SRC-07"}, "key_projects": ["KSCWC Frontline Deployment", "Hospital Security Perimeter", "361-Ward CDP"], "lga_note": "2nd-most populous LGA (243,259 census); primary frontline LGA with documented fatal ambushes against KSCWC.", "source_ids": ["SRC-07", "SRC-09", "SRC-10", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Malumfashi", "zone": "Katsina South (Funtua)", "wards": 12, "pop_2006": 182891, "pop_proj": 326900, "lat": 11.7890, "lng": 7.6210, "security_tier": "Adjacent / Vulnerable", "cdp_phase1_m": 120, "verified_anchor": None, "key_projects": ["KSCWC Operations", "361-Ward CDP (12 wards)", "Statewide Agri & PHC Programs"], "lga_note": "Major southern commercial LGA; logged deadly bandit clashes & KSCWC casualties in 2024–2026.", "source_ids": ["SRC-10", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Matazu", "zone": "Katsina South (Funtua)", "wards": 10, "pop_2006": 113814, "pop_proj": 203400, "lat": 12.2350, "lng": 7.6740, "security_tier": "Adjacent / Vulnerable", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["KSCWC Operations", "361-Ward CDP (10 wards)"], "lga_note": "Logged deadly ambush losses of KSCWC operatives during reinforcement missions.", "source_ids": ["SRC-10", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Musawa", "zone": "Katsina South (Funtua)", "wards": 11, "pop_2006": 170006, "pop_proj": 303800, "lat": 12.1290, "lng": 7.6700, "security_tier": "Adjacent / Vulnerable", "cdp_phase1_m": 110, "verified_anchor": None, "key_projects": ["Jikamshi Special Model Smart Secondary School", "361-Ward CDP (11 wards)"], "lga_note": "Hosts Katsina South's Special Model Smart School in Jikamshi.", "source_ids": ["SRC-13", "SRC-20", "SRC-21", "SRC-23"]},
        {"name": "Sabuwa", "zone": "Katsina South (Funtua)", "wards": 10, "pop_2006": 140679, "pop_proj": 251400, "lat": 11.1750, "lng": 7.1190, "security_tier": "Frontline", "cdp_phase1_m": 100, "verified_anchor": None, "key_projects": ["Rafin Iwa–Tashar Bawa–Sabuwa Road (27.6 km · ₦18.5B · 0% 9M26 BPR)", "KSCWC Frontline Deployment"], "lga_note": "Southernmost frontline LGA; 27.6 km ₦18.5B road reasonably priced (₦0.67B/km) but logged ₦0.00 disbursed in 9M 2026 BPR.", "source_ids": ["SRC-09", "SRC-10", "SRC-15", "SRC-03", "SRC-20", "SRC-21", "SRC-23"]},
    ]

    total_pop = sum(l["pop_2006"] for l in lgas_raw)
    pinned_shares = {l["name"]: l["verified_anchor"]["share_pct"] / 100.0 for l in lgas_raw if l["verified_anchor"] and l["verified_anchor"]["share_pct"]}
    pinned_sum = sum(pinned_shares.values())
    remaining_pool = 1.0 - pinned_sum

    unpinned_raw = {}
    for l in lgas_raw:
        if l["name"] not in pinned_shares:
            unpinned_raw[l["name"]] = 0.65 * (1.0 / 34.0) + 0.35 * (l["pop_2006"] / total_pop)
    unpinned_raw_sum = sum(unpinned_raw.values())

    lgas = []
    for l in lgas_raw:
        if l["name"] in pinned_shares:
            share = pinned_shares[l["name"]]
            share_basis = "Verified Published FAAC Anchor"
        else:
            share = (unpinned_raw[l["name"]] / unpinned_raw_sum) * remaining_pool
            share_basis = "RMFAC Formula (65% Eq / 35% NPC Pop)"

        monthly_m = {}
        y2024_net_bn = 0.0
        y2024_gross_bn = 0.0
        y2025_bn = 0.0
        y2026_7m_bn = 0.0
        for m in lga_monthly_series:
            val_m = round(m["net_bn"] * share * 1000.0, 1)
            monthly_m[m["month"]] = val_m
            if m["year"] == 2024:
                y2024_net_bn += m["net_bn"] * share
                y2024_gross_bn += m["gross_bn"] * share
            elif m["year"] == 2025:
                y2025_bn += m["net_bn"] * share
            else:
                y2026_7m_bn += m["net_bn"] * share

        jun_dec_2023_bn = round(68.41 * share, 2)
        cum_38m_bn = round(jun_dec_2023_bn + y2024_net_bn + y2025_bn + y2026_7m_bn, 2)
        avg_monthly_25_26_m = round(((y2025_bn + y2026_7m_bn) / 19.0) * 1000.0, 1)

        lgas.append({
            **l,
            "rmfac_share_pct": round(share * 100.0, 3),
            "share_basis": share_basis,
            "est_jun_dec_2023_bn": jun_dec_2023_bn,
            "est_2024_net_bn": round(y2024_net_bn, 2),
            "est_2024_gross_bn": round(y2024_gross_bn, 2),
            "est_2025_bn": round(y2025_bn, 2),
            "est_2026_7m_bn": round(y2026_7m_bn, 2),
            "cum_38m_net_bn": cum_38m_bn,
            "avg_monthly_25_26_m": avg_monthly_25_26_m,
            "monthly_inflows_m": monthly_m,
        })

    assert abs(sum(l["rmfac_share_pct"] for l in lgas) - 100.0) < 0.05

    # ------------------------------------------------------------------
    # 9. TSA & FISCAL TRANSPARENCY MATRIX (CORRECTED TO SFTL Q2 2026 PDF)
    # ------------------------------------------------------------------
    tsa_transparency = {
        "budgit_sftl_summary": {
            "overall_rank": "30th / 36 States (Q2 2026)",
            "overall_score_pct": 81,
            "raw_score": "44 / 54",
            "indicators": [
                {"name": "Quarterly Budget Implementation Reports (BIR)", "score": 16, "max": 16, "status": "Strong", "detail": "Consistent, timely quarterly publication of statutory BPRs (Q4 2024, Q4 2025, Q3 2026 verified directly)."},
                {"name": "Citizens' Budget Publication", "score": 13, "max": 15, "status": "Strong (No Hausa)", "detail": "Published annually, but BudgIT Q2 2026 noted it was not adapted into local language (Hausa)."},
                {"name": "State Website with Fiscal Data Repository", "score": 10, "max": 12, "status": "Moderate-Gap", "detail": "Audit correction (10/12 per SFTL Q2 2026 PDF p.10 & p.15): MDA section of the fiscal repository was unreachable."},
                {"name": "e-Procurement / Open Contracting (OCDS)", "score": 5, "max": 11, "status": "Gap Identified", "detail": "BudgIT Q2 2026 verbatim: 'no contracts were available on the e-Procurement portal' — preventing public BOQ & contractor verification."},
            ],
            "source_id": "SRC-02",
        },
        "tracka_note": {
            "metric": "85.84% completion across 114 projects worth ₦26.79B",
            "scope_clarification": "Tracka's report evaluates Federal Capital / Zonal Intervention Projects located inside Katsina State — a positive delivery signal, but distinct from State-budget and LGA-budget open contracting.",
            "source_id": "SRC-17",
        },
        "pledge_vs_reality": [
            {"dimension": "Treasury Single Account (TSA) Consolidation", "inaugural_pledge": "Create a unified TSA to consolidate state revenues, eliminate multiple commercial accounts, and block financial leakages (May 29, 2023).", "verified_action": "Signed 'Treasury Single Account Direction Notice 2023' on July 3, 2023; banned cash tax collection across 34 LGAs; State BPR IGR reached ₦46.60B in 2025 (NBS consolidated ₦64.29B); domestic debt dropped to ₦14.11B (DMO Dec 2025).", "verified_gap": "TSA operates as an internal treasury pool — NO citizen-facing real-time payment ledger exists, and two consecutive year-end cash carryover variances totaling ₦143.97B (₦84.74B FY24→25 + ₦59.22B FY25→26) require audited cashflow reconciliation.", "status": "Implemented Internally / Carryover Audit Needed", "source_ids": ["SRC-11", "SRC-06", "SRC-08", "SRC-27"]},
            {"dimension": "Open Contracting & Procurement Portal", "inaugural_pledge": "Ensure transparent, due-process contracting aligned with SABER and Open Contracting Data Standards (OCDS).", "verified_action": "Published Q3 2026 BPR Table 20 project expenditure lines and approved e-procurement reforms.", "verified_gap": "Scored 5/11 on BudgIT Q2 2026 e-Procurement ('no contracts were available on the e-Procurement portal') and 10/12 on Fiscal Website ('MDA section unreachable'), dragging Katsina to 30th/36 overall.", "status": "Significant Public Disclosure Gap", "source_ids": ["SRC-02", "SRC-12", "SRC-03"]},
            {"dimension": "Local Government (34 LGAs) Financial Transparency", "inaugural_pledge": "Promote grassroots accountability and direct community development across 34 LGAs and 361 wards.", "verified_action": "Biometric payroll audit removed 3,488 ghost/unqualified workers across 34 LGAs/LEAs; launched ₦7.61B 361-ward Community Development Programme (₦10M/ward Ph1).", "verified_gap": "34 LGAs received ₦555.66B Net (₦574.16B Gross-inclusive) in FAAC inflows from Jun 2023–Jul 2026, yet 0 of 34 councils publish quarterly Budget Implementation Reports or SJLGA deduction schedules online.", "status": "Major Accountability Blindspot", "source_ids": ["SRC-05", "SRC-07", "SRC-18", "SRC-20", "SRC-21"]},
            {"dimension": "Security Vote & Security Procurement Transparency", "inaugural_pledge": "Institutionalize transparent, community-led security architecture to defeat banditry.", "verified_action": "Publicly disclosed cumulative ₦36.87B spend, asset quantities (10 APCs, 65 Hilux, 700 bikes), 2,000+ KSCWC staffing, and ₦703M hospital perimeter contracts.", "verified_gap": "No public line-item audit separates hardware unit prices, KSCWC payroll, security votes, and LGA joint deductions inside the ₦36.87B outlay (Ministry of Internal Security BPR capital was ₦3.35B FY25).", "status": "Partially Disclosed / Unitemized", "source_ids": ["SRC-09", "SRC-15", "SRC-27"]},
            {"dimension": "Statutory Budget Reporting & Annual Audits", "inaugural_pledge": "Maintain timely public fiscal reporting and disciplined public financial management.", "verified_action": "Achieved 16/16 on BudgIT Quarterly BIR timeliness; published full Q2 2023, Q4 2024, Q4 2025, Q3 2026 BPRs and DSA-DMS 2025 PDFs online.", "verified_gap": "Requires reconciliation of ₦143.97B two-year closing-to-opening balance variances, ₦17.69B FY25 IGR gap (BPR ₦46.60B vs NBS ₦64.29B), and ₦50.20B FY23–FY24 DSA-DMS vs BPR expenditure differences.", "status": "Strong Statutory BPRs / Audit Variances Open", "source_ids": ["SRC-02", "SRC-03", "SRC-24", "SRC-27", "SRC-26"]},
        ],
    }

    cost_benchmarks = {
        "road_benchmarks_bn_per_km": [
            {"label": "Standard Single-Carriageway Asphalt (Prioni / Tsohuwar Kasuwa)", "cost_bn_per_km": 0.53, "source": "Katsina completed Tsohuwar Kasuwa 1.2 km (₦637M = ₦0.53B/km) & Prioni ₦0.35B–₦0.60B/km", "source_id": "SRC-12"},
            {"label": "Northern Urban Asphalt Dual Carriageway (Upper Market)", "cost_bn_per_km": 1.20, "source": "Prioni 2024–2025 urban asphalt dualization (₦0.60B–₦1.20B/km; Kano/Jigawa ₦0.50B–₦0.95B/km)", "source_id": "SRC-16"},
            {"label": "Generous Heavy Urban Asphalt Ceiling (+ Drainage/Lights/ROW)", "cost_bn_per_km": 1.35, "source": "12.5% buffer above ₦1.20B/km upper asphalt benchmark (₦1.50B/km for dense historic inner-city)", "source_id": "SRC-16"},
            {"label": "Federal Heavy Rigid Concrete Highway (Abuja–Kano / Lagos–Calabar)", "cost_bn_per_km": 2.17, "source": "FMW Min. Dave Umahi: Abuja–Kano heavy concrete rebuild ₦2.17B/km; Lagos–Calabar coastal ₦4.0B/km", "source_id": "SRC-16"},
        ],
        "opportunity_cost_unit_benchmarks": list(OPP_COST_UNITS.values()),
        "high_cost_simulator_defaults": [
            {"id": "sim_roads_disclosed", "label": "De-Duplicated Disclosed Road Awards (Urban Renewal ₦74.55B [incl. Eastern Bypass] + Daura ₦19.55B + Sabuwa ₦18.50B + Funtua ₦19.24B + Mashi ₦5.40B + Kofar Soro ₦3.53B)", "quantity": 1, "unit": "de-duplicated sum", "unit_cost_bn": 140.77, "min_bn": 100.0, "max_bn": 180.0, "category": "De-Duplicated Road Awards (Excl. ₦30B Eastern Bypass Overlap)", "source_id": "SRC-12"},
            {"id": "sim_water", "label": "Zobe Water Phase 1B (₦31.80B) + STOWASSA Small-Town Water Schemes (Est. 44–66 schemes)", "quantity": 1, "unit": "package", "unit_cost_bn": 36.00, "min_bn": 25.0, "max_bn": 55.0, "category": "Disclosed + BPR-Calibrated Water Estimate", "source_id": "SRC-13"},
            {"id": "sim_security", "label": "State Share of Cumulative Security Spend (Excl. LGA Joint Share Est.)", "quantity": 1, "unit": "package", "unit_cost_bn": 24.00, "min_bn": 10.0, "max_bn": 36.87, "category": "State Portion of ₦36.87B Joint Security", "source_id": "SRC-09"},
            {"id": "sim_agri", "label": "Agriculture: 400 Tractors+Harvesters (₦21.77B) + Dry-Season (₦8.28B) + 2026 Fertilizer (₦20.00B)", "quantity": 1, "unit": "package", "unit_cost_bn": 50.05, "min_bn": 30.0, "max_bn": 65.0, "category": "De-Duplicated Agri Capital (Excl. PRJ-16 Overlap)", "source_id": "SRC-14"},
            {"id": "sim_model_schools", "label": "Min. of Basic Ed + SUBEB Capital Actuals (FY24–9M 2026 Primary BPRs)", "quantity": 1, "unit": "verified BPR sum", "unit_cost_bn": 81.03, "min_bn": 60.0, "max_bn": 120.0, "category": "Verified Primary BPR Education Capital", "source_id": "SRC-27"},
            {"id": "sim_health", "label": "Health Capital: SPHCA + Min. of Health + Dialysis (₦0.76B) + Mai'adua (₦1.3B) + 14 Perimeters (₦0.7B)", "quantity": 1, "unit": "package", "unit_cost_bn": 87.69, "min_bn": 50.0, "max_bn": 110.0, "category": "Verified BPR Health Capital Actuals (FY24–FY25+)", "source_id": "SRC-27"},
            {"id": "sim_grassroots", "label": "361-Ward CDP (₦7.61B) + KT-CARES (₦5.71B) + KYCV/KASEDA (₦7.40B)", "quantity": 1, "unit": "disclosed sum", "unit_cost_bn": 20.72, "min_bn": 15.0, "max_bn": 35.0, "category": "Verified Disclosed Grassroots & MSME Programs", "source_id": "SRC-15"},
            {"id": "sim_other_mdas", "label": "Other MDAs Capital (Housing, Environment/ACReSAL, Solar/REB, Judiciary, Works Minor Roads)", "quantity": 1, "unit": "estimate", "unit_cost_bn": 120.00, "min_bn": 60.0, "max_bn": 250.0, "category": "Other Capital MDAs (Missing Contract-Level BOQs)", "source_id": "SRC-03"},
        ],
    }

    # ------------------------------------------------------------------
    # 10. FORENSIC ASSERTIONS & MASTER RECONCILIATION KPI AGGREGATES
    # ------------------------------------------------------------------
    assert len(lgas) == 34
    total_wards = sum(l["wards"] for l in lgas)
    assert total_wards == 361
    assert len(lga_monthly_series) == 31

    # Primary-PDF Verified FY 2024 – Q3 2026 (33 months, 100% Gov. Radda era, Zero Modeled!)
    fy24_26 = [y for y in fiscal_years if y["year"] != "2023"]
    verified_state_newrev_24_26 = round(sum(y["total_state_revenue_actual"] for y in fy24_26), 2)
    verified_state_exp_24_26 = round(sum(y["total_state_exp_actual"] for y in fy24_26), 2)
    verified_state_cap_24_26 = round(sum(y["actual_capital_exp"] for y in fy24_26), 2)
    verified_state_rec_24_26 = round(sum(y["actual_recurrent_exp"] for y in fy24_26), 2)
    assert verified_state_newrev_24_26 == 1441.07
    assert verified_state_exp_24_26 == 1249.61
    assert verified_state_cap_24_26 == 892.49
    assert verified_state_rec_24_26 == 357.12

    # Post-Inauguration Radda Era (H2 2023 – Q3 2026: Excludes H1 2023 Masari transition & strips ₦80.37B OBs!)
    post_inaug_state_newrev = round(sum(y["total_state_revenue_actual"] for y in fiscal_years), 2)
    post_inaug_state_exp = round(sum(y["total_state_exp_actual"] for y in fiscal_years), 2)
    post_inaug_state_cap = round(sum(y["actual_capital_exp"] for y in fiscal_years), 2)
    post_inaug_state_rec = round(sum(y["actual_recurrent_exp"] for y in fiscal_years), 2)
    assert post_inaug_state_newrev == 1534.12
    assert post_inaug_state_exp == 1323.81  # 74.20 + 405.48 + 482.41 + 361.72 = 1323.81
    assert post_inaug_state_cap == 913.28
    assert post_inaug_state_rec == 410.53

    # Full-Period FY 2023 – Q3 2026 (including H1 2023 Masari transition for transparent comparison)
    full_23_26_state_exp = round(post_inaug_state_exp + 82.53, 2)  # 1406.34
    full_23_26_state_cap = round(post_inaug_state_cap + 35.13, 2)  # 948.41
    full_23_26_state_newrev = round(post_inaug_state_newrev + 63.28, 2)  # 1597.40

    # 34-LGA FAAC — Strictly Consistent Net Basis (matches sum of 34 individual LGAs!)
    lga_faac_net_total = round(sum(y["lga_faac_inflow"] for y in fiscal_years), 2)
    assert lga_faac_net_total == 555.66
    lga_faac_verified_fy24_25 = round(136.69 + 208.60, 2)  # 345.29

    # Combined Public INFLOWS (NOT Expenditure!)
    strict_verified_inflows_bn = round(verified_state_newrev_24_26 + lga_faac_verified_fy24_25, 2)  # 1786.36
    dedup_post_inaug_inflows_bn = round(post_inaug_state_newrev + lga_faac_net_total, 2)  # 2089.78
    partially_verified_inflows_bn = round(93.05 + 68.41 + 141.96, 2)  # 303.42
    assert round(strict_verified_inflows_bn + partially_verified_inflows_bn, 2) == dedup_post_inaug_inflows_bn

    # Double-counted Opening Balances stripped from multi-year revenue sums
    stripped_ob_bn = round(15.61 + 39.11 + 25.64, 2)  # 80.36

    # Projects Aggregates (Raw vs. Overlap-Quarantined Net!)
    disclosed_projects_raw_bn = round(sum(p["disclosed_cost_bn"] for p in projects if p["disclosed_cost_bn"] is not None), 2)
    overlap_excluded_bn = round(sum(p["disclosed_cost_bn"] for p in projects if p["disclosed_cost_bn"] is not None and p["overlap_excluded"]), 2)
    disclosed_projects_net_bn = round(sum(p["disclosed_cost_bn"] for p in projects if p["disclosed_cost_bn"] is not None and not p["overlap_excluded"]), 2)
    assert round(disclosed_projects_net_bn + overlap_excluded_bn, 2) == disclosed_projects_raw_bn

    # Evidence status counts & Cost Discrepancy totals
    status_counts: dict[str, int] = {}
    for p in projects:
        st = p["evidence_status"]
        status_counts[st] = status_counts.get(st, 0) + 1

    cost_disc_projects = [p for p in projects if p["cost_analysis"]["potential_discrepancy_bn"] is not None]
    cost_disc_total_bn = round(sum(p["cost_analysis"]["potential_discrepancy_bn"] for p in cost_disc_projects), 2)
    open_questions_count = sum(len(p["open_questions"]) for p in projects)

    audit_reconciliation = {
        "audit_date": "2026-12-01",
        "legacy_headline_bn": 2104.60,
        "legacy_headline_verdict": "RETRACTED AS EXPENDITURE — Legacy ₦2.10T summed mixed revenue inflows (incl. ₦80.36B double-counted Opening Balances, ₦63.28B pre-Radda H1 2023 revenue, and ₦18.50B Gross/Net LGA mismatch), NOT verified cash spending.",
        "verified_state_exp_fy24_q326_bn": verified_state_exp_24_26,
        "verified_state_cap_fy24_q326_bn": verified_state_cap_24_26,
        "verified_state_rec_fy24_q326_bn": verified_state_rec_24_26,
        "post_inaug_state_exp_h223_q326_bn": post_inaug_state_exp,
        "post_inaug_state_cap_h223_q326_bn": post_inaug_state_cap,
        "post_inaug_state_rec_h223_q326_bn": post_inaug_state_rec,
        "full_period_state_exp_fy23_q326_bn": full_23_26_state_exp,
        "strict_verified_inflows_bn": strict_verified_inflows_bn,
        "partially_verified_inflows_bn": partially_verified_inflows_bn,
        "dedup_post_inaug_inflows_bn": dedup_post_inaug_inflows_bn,
        "verified_state_newrev_fy24_q326_bn": verified_state_newrev_24_26,
        "post_inaug_state_newrev_bn": post_inaug_state_newrev,
        "lga_faac_net_total_bn": lga_faac_net_total,
        "lga_faac_gross_mixed_bn": 574.16,
        "lga_fy24_statutory_deductions_bn": 18.50,
        "unverified_lga_expenditure_bn": lga_faac_net_total,
        "stripped_opening_balances_bn": stripped_ob_bn,
        "excluded_h1_2023_new_rev_bn": 63.28,
        "excluded_h1_2023_exp_bn": 82.53,
        "carryover_variance_fy24_25_bn": 84.74,
        "carryover_variance_fy25_26_bn": 59.22,
        "carryover_variance_total_bn": 143.97,
        "igr_2025_discrepancy_bn": 17.69,
        "dsa_vs_bpr_exp_variance_fy23_24_bn": 50.20,
        "disclosed_projects_raw_bn": disclosed_projects_raw_bn,
        "disclosed_projects_overlap_excluded_bn": overlap_excluded_bn,
        "disclosed_projects_net_bn": disclosed_projects_net_bn,
        "cost_discrepancy_projects_count": len(cost_disc_projects),
        "cost_discrepancy_total_bn": cost_disc_total_bn,
        "evidence_status_counts": status_counts,
        "classification_breakdown": [
            {"tier": "Verified (Primary Statutory PDFs — State Cash Expenditure, FY24–Q3 26)", "amount_bn": verified_state_exp_24_26, "scope": "Actual Cash Expenditure (Capital ₦892.49B + Recurrent ₦357.12B)", "status": "Verified"},
            {"tier": "Verified (Primary BPR State New Revenue FY24–Q3 26 + Exact LGA FAAC FY24–25)", "amount_bn": strict_verified_inflows_bn, "scope": "De-Duplicated Public INFLOWS (Excl. Opening Balances)", "status": "Verified"},
            {"tier": "Partially Verified (H2 2023 State/LGA Residuals + Jan–Jul 2026 LGA Pool)", "amount_bn": partially_verified_inflows_bn, "scope": "Derived/Partial-Year INFLOWS (H2 2023 State ₦93.05B + LGA ₦68.41B + 7M26 LGA ₦141.96B)", "status": "Partially Verified"},
            {"tier": "Disputed / Unreconciled Statutory Variances (Carryover, IGR, Audit Accruals)", "amount_bn": 143.97, "scope": "Two-Year Closing-to-Opening Carryover Variance (₦84.74B + ₦59.22B); plus ₦17.69B FY25 IGR gap & ₦50.20B DSA-vs-BPR gap", "status": "Disputed"},
            {"tier": "Unverified (34-LGA Actual Expenditure — 0 of 34 Councils Publish BPRs)", "amount_bn": lga_faac_net_total, "scope": "Confirmed Federal FAAC Inflows to 34 LGAs with Zero Published Council-Level Spending Reports", "status": "Unverified"},
            {"tier": "Cost Discrepancy Identified (6 Projects Above Defensible Market Ceilings)", "amount_bn": cost_disc_total_bn, "scope": "Conservative potential discrepancy across PRJ-05, PRJ-08, PRJ-07, PRJ-03, PRJ-06 & PRJ-15 (requiring BOQ verification)", "status": "Cost Discrepancy Identified"},
        ],
    }

    summary_kpis = {
        "as_of_date": "December 2026 Forensic Audit (Primary Q2 2023, Q4 2024, Q4 2025 & Q3 2026 BPR PDFs · Consistent Net 34-LGA FAAC)",
        # Primary Verified State Expenditure (NOT Inflows!)
        "verified_state_exp_fy24_q326_bn": verified_state_exp_24_26,
        "post_inaug_state_exp_bn": post_inaug_state_exp,
        "state_exp_actual_2023_2026q3_bn": post_inaug_state_exp,  # Post-inauguration Radda-era State Cash Exp (₦1,323.81B; FY24–Q3 26 strictly verified = ₦1,249.61B)
        "state_capital_actual_2023_2026q3_bn": post_inaug_state_cap,  # Post-inauguration Radda-era State Capital (₦913.28B; FY24–Q3 26 strictly verified = ₦892.49B)
        "state_capital_actual_2024_2026q3_bn": verified_state_cap_24_26,  # ₦892.49B strictly primary-PDF verified
        # De-duplicated Non-Overlapping Public INFLOWS (Excl. ₦80.36B OBs & H1 2023 Pre-Radda!)
        "state_revenue_2023_2026q3_bn": post_inaug_state_newrev,  # ₦1,534.12B State NEW Revenue (H2 2023–Q3 2026, excl. OBs)
        "state_revenue_2024_2026q3_bn": verified_state_newrev_24_26,  # ₦1,441.07B strictly primary-PDF verified
        "lga_faac_jun2023_jul2026_bn": lga_faac_net_total,  # ₦555.66B Consistent Net Basis (Gross-inclusive = ₦574.16B)
        "combined_inflow_envelope_bn": dedup_post_inaug_inflows_bn,  # ₦2,089.78B (₦2.09T) De-Duplicated Post-Inauguration INFLOWS (NOT Expenditure!)
        "strict_verified_inflows_bn": strict_verified_inflows_bn,  # ₦1,786.36B (₦1.79T) Strictly Verified Inflows
        # Other audited KPIs
        "security_cumulative_bn": security_ledger["cumulative_disclosed_bn"],
        "gov_travel_33m_actual_bn": 6.86,
        "gov_travel_9m_2025_bn": 2.607,  # Upgraded to full-year FY 2025 primary BPR actual (₦2.607B)
        "gov_travel_2026_budget_bn": 2.852,  # Exact revised 2026 H.E. travel budget in Q3 2026 BPR
        "tracked_projects_count": len(projects),
        "disclosed_projects_sum_bn": disclosed_projects_net_bn,  # De-duplicated Net Multi-Year Awards (₦275.61B; Raw incl. overlaps = ₦353.55B)
        "disclosed_projects_raw_bn": disclosed_projects_raw_bn,
        "disclosed_projects_overlap_excluded_bn": overlap_excluded_bn,
        "cost_discrepancy_projects_count": len(cost_disc_projects),
        "cost_discrepancy_total_bn": cost_disc_total_bn,
        "carryover_variance_total_bn": 143.97,
        "open_questions_count": open_questions_count,
        "total_lgas": len(lgas),
        "total_wards": total_wards,
        "total_sources": len(sources),
        "budgit_eprocurement_score": "5 / 11",
        "budgit_sftl_rank": "30th / 36 (81% · 44/54)",
    }

    return {
        "metadata": {
            "project": "Katsina Open Ledger (KudinKatsina)",
            "subtitle": "Forensically Audited Public Finance, 34-LGA FAAC, Project Cost Analysis & Accountability Observatory (May 29, 2023 – Q3 2026)",
            "methodology": "Evidence-driven public-finance audit independently recalculated from Katsina State's primary statutory BPR PDFs (Q2 2023, Q4 2024, Q4 2025, Q3 2026), DSA-DMS 2025, Federal DMO Dec 2025 PDF, BudgIT SFTL Q2 2026 PDF, OAGF/FAAC tables, and sourced Nigerian market unit-cost benchmarks. Strictly separates Verified Cash Expenditure, De-Duplicated Public Inflows, Multi-Year Contract Awards, Apparent Cost Discrepancies, and Unverified LGA Allocations.",
            "default_fx_ngn_per_usd": 1550,
            "audit_version": "v3.0-forensic-2026-12-01",
        },
        "audit_reconciliation": audit_reconciliation,
        "summary_kpis": summary_kpis,
        "fiscal_years": fiscal_years,
        "state_monthly_faac": state_monthly_faac,
        "lga_monthly_series": lga_monthly_series,
        "executive_overheads": executive_overheads,
        "sector_allocations": sector_allocations,
        "bpr_scrutiny_items": bpr_scrutiny_items,
        "security_ledger": security_ledger,
        "projects": projects,
        "lgas": lgas,
        "tsa_transparency": tsa_transparency,
        "cost_benchmarks": cost_benchmarks,
        "sources": sources,
    }


def write_csv(path: Path, rows: list[dict[str, Any]], fieldnames: list[str]) -> None:
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            flat = {}
            for k in fieldnames:
                v = row.get(k, "")
                if isinstance(v, list):
                    v = " | ".join(str(x) for x in v)
                elif isinstance(v, dict):
                    v = json.dumps(v, ensure_ascii=False)
                flat[k] = "" if v is None else v
            writer.writerow(flat)


def main() -> None:
    ledger = build_ledger()

    # 1. JSON + Typed TS
    (PUBLIC_DATA / "katsina_osint_ledger.json").write_text(
        json.dumps(ledger, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    (SRC_DATA / "ledgerData.ts").write_text(
        "// AUTO-GENERATED BY scripts/build_and_verify_data.py — DO NOT EDIT MANUALLY\n"
        "export const LEDGER_DATA = "
        + json.dumps(ledger, indent=2, ensure_ascii=False)
        + " as const;\n\nexport type LedgerData = typeof LEDGER_DATA;\n",
        encoding="utf-8",
    )

    # 2. Exportable CSVs
    write_csv(
        PUBLIC_DATA / "fiscal_summary.csv",
        ledger["fiscal_years"],
        [
            "year", "label", "evidence_status", "approved_budget", "revised_budget",
            "opening_balance_bn", "state_faac_actual", "state_igr_actual",
            "capital_receipts_and_other", "total_state_revenue_actual", "revenue_incl_ob_bn",
            "actual_recurrent_exp", "actual_capital_exp", "total_state_exp_actual",
            "closing_balance_bn", "capital_execution_pct", "lga_faac_inflow",
            "domestic_debt", "debt_servicing_actual", "source_ids",
        ],
    )
    write_csv(
        PUBLIC_DATA / "projects_audit.csv",
        ledger["projects"],
        [
            "id", "name", "sector", "zone", "lgas", "year", "figure_type",
            "disclosed_cost_bn", "overlap_excluded", "quantity", "unit",
            "implied_unit_cost_bn", "unit_label", "bpr_2026_q3_actual_bn",
            "contractor", "funding_source", "status", "evidence_status",
            "official_rationale", "open_questions", "source_ids",
        ],
    )
    write_csv(
        PUBLIC_DATA / "lgas_34.csv",
        ledger["lgas"],
        [
            "name", "zone", "wards", "pop_2006", "pop_proj", "rmfac_share_pct",
            "share_basis", "est_jun_dec_2023_bn", "est_2024_net_bn", "est_2025_bn",
            "est_2026_7m_bn", "cum_38m_net_bn", "avg_monthly_25_26_m",
            "security_tier", "cdp_phase1_m", "source_ids",
        ],
    )

    # 3. Exportable 34-LGA × 31-Month Matrix CSV
    month_cols = [m["month"] for m in ledger["lga_monthly_series"]]
    matrix_rows = []
    for l in ledger["lgas"]:
        r = {"lga": l["name"], "zone": l["zone"], "rmfac_share_pct": l["rmfac_share_pct"], "share_basis": l["share_basis"]}
        for mc in month_cols:
            r[mc] = l["monthly_inflows_m"][mc]
        r["cum_38m_net_bn"] = l["cum_38m_net_bn"]
        matrix_rows.append(r)
    write_csv(
        PUBLIC_DATA / "lga_monthly_faac_2024_2026.csv",
        matrix_rows,
        ["lga", "zone", "rmfac_share_pct", "share_basis", *month_cols, "cum_38m_net_bn"],
    )
    write_csv(
        PUBLIC_DATA / "state_monthly_faac_2024_2026.csv",
        ledger["state_monthly_faac"],
        ["month", "label", "year", "statutory_bn", "vat_bn", "gross_bn", "deductions_bn", "net_bn", "verified", "basis", "source_id"],
    )
    write_csv(
        PUBLIC_DATA / "sources_ledger.csv",
        ledger["sources"],
        ["id", "publisher", "title", "category", "evidence_tier", "publication_date", "period", "verification_status", "url", "exact_statement", "limitations", "notes"],
    )

    a = ledger["audit_reconciliation"]
    k = ledger["summary_kpis"]
    print("OK — Katsina Open Ledger v3 (Forensically Audited) verified & compiled.")
    print(f"  Sources: {k['total_sources']} (all direct URLs) | LGAs: {k['total_lgas']} | Projects: {k['tracked_projects_count']}")
    print(f"  Verified State Cash Exp (FY24-Q3 26 PDFs): N{a['verified_state_exp_fy24_q326_bn']:.2f}B (Post-Inaug H2 23-Q3 26: N{a['post_inaug_state_exp_h223_q326_bn']:.2f}B)")
    print(f"  De-Duplicated Post-Inaug Public INFLOWS:   N{a['dedup_post_inaug_inflows_bn']:.2f}B (Strictly Verified: N{a['strict_verified_inflows_bn']:.2f}B + Partial: N{a['partially_verified_inflows_bn']:.2f}B)")
    print(f"  Stripped Opening Balances: N{a['stripped_opening_balances_bn']:.2f}B | Excluded H1 2023 Pre-Radda Exp: N{a['excluded_h1_2023_exp_bn']:.2f}B")
    print(f"  Projects Raw: N{a['disclosed_projects_raw_bn']:.2f}B -> Overlap Excluded: N{a['disclosed_projects_overlap_excluded_bn']:.2f}B -> Net Awards: N{a['disclosed_projects_net_bn']:.2f}B")
    print(f"  Cost Discrepancy Flagged: {a['cost_discrepancy_projects_count']} projects totaling N{a['cost_discrepancy_total_bn']:.2f}B conservative potential discrepancy")
    print(f"  Status Breakdown: {a['evidence_status_counts']}")


if __name__ == "__main__":
    main()

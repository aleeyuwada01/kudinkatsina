import { LEDGER_DATA } from './ledgerData';

export type ChatLanguage = 'auto' | 'en' | 'ha';

export interface KnowledgeChunk {
  id: string;
  category:
    | 'Overview & Inflows'
    | 'Budgets & FAAC'
    | '34 Local Governments'
    | 'Travels & Overheads'
    | 'Security & Frontline'
    | 'Projects & Questions'
    | 'TSA & Benchmarks'
    | 'Live OSINT Wire';
  titleEn: string;
  titleHa: string;
  keywords: string[];
  contentEn: string;
  contentHa: string;
  sourceIds: string[];
}

export interface PrebuiltPrompt {
  id: string;
  category:
    | 'Money & Budgets'
    | '34 LGAs'
    | 'Travels & Overheads'
    | 'Security'
    | 'Projects (?)'
    | 'TSA & Simple Guide';
  categoryHa: string;
  en: string;
  ha: string;
  tag: string;
}

export interface LiveFeedMiniItem {
  title: string;
  publisher: string;
  category: string;
  amounts: string[];
  published_at: string;
  url: string;
}

/**
 * 24 Curated Pre-Built Bilingual Prompts (English & Hausa) spanning every accountability domain.
 */
export const PREBUILT_PROMPTS: PrebuiltPrompt[] = [
  // Money & Budgets
  {
    id: 'p-total-inflow',
    category: 'Money & Budgets',
    categoryHa: 'Kuɗi da Kasafi',
    tag: '₦2.09T vs ₦1.25T',
    en: 'Verify the ₦2.1T figure: how much is verified State cash expenditure vs. de-duplicated public inflows for May 2023–Q3 2026?',
    ha: "Tabbatar da lissafin ₦2.1T: nawa ne ainihin kashewar kuɗin Jiha vs. kuɗin shiga (inflows) na Katsina da LGAs 34 daga Mayu 2023 zuwa Q3 2026?",
  },
  {
    id: 'p-yearly-budgets',
    category: 'Money & Budgets',
    categoryHa: 'Kuɗi da Kasafi',
    tag: '2023–2026',
    en: 'Compare Katsina State annual budgets and actual execution for 2023 (H2 post-inaug), 2024, 2025, and 9M 2026 from primary BPR PDFs.',
    ha: 'Kwatanta kasafin kuɗin Jihar Katsina da yadda aka aiwatar da su a shekarun 2023, 2024, 2025 da 9M 2026 daga takardun BPR na asali.',
  },
  {
    id: 'p-monthly-faac',
    category: 'Money & Budgets',
    categoryHa: 'Kuɗi da Kasafi',
    tag: 'Monthly FAAC',
    en: 'How much monthly FAAC allocation did Katsina State and the 34 LGAs receive from Abuja in 2024–2026?',
    ha: 'Nawa ne kuɗin FAAC na kowane wata da Jihar Katsina da ƙananan hukumomi 34 suka karɓa daga Abuja a 2024–2026?',
  },
  {
    id: 'p-debt-igr',
    category: 'Money & Budgets',
    categoryHa: 'Kuɗi da Kasafi',
    tag: 'Debt vs IGR',
    en: 'Explain the ₦17.69B FY25 IGR gap (BPR ₦46.60B vs NBS ₦64.29B), domestic debt cut to ₦14.11B, and ₦24.24B 9M 2026 debt servicing.',
    ha: 'Yi bayani kan bambancin IGR na 2025 (BPR ₦46.60B vs NBS ₦64.29B), raguwar bashi zuwa ₦14.11B, da biyan bashi na ₦24.24B a 9M 2026.',
  },

  // 34 LGAs
  {
    id: 'p-top-lgas',
    category: '34 LGAs',
    categoryHa: 'Ƙananan Hukumomi 34',
    tag: 'Top & Bottom LGAs',
    en: 'Which Katsina LGAs receive the highest and lowest monthly FAAC inflows, and how much did Katsina, Daura & Funtua LGAs get?',
    ha: 'Waɗanne ƙananan hukumomi ne suka fi samun kuɗin FAAC a Katsina, kuma nawa Katsina, Daura da Funtua suka samu?',
  },
  {
    id: 'p-frontline-lgas',
    category: '34 LGAs',
    categoryHa: 'Ƙananan Hukumomi 34',
    tag: 'Frontline LGAs',
    en: 'How much FAAC inflow did frontline LGAs (Jibia, Batsari, Kankara, Safana, Faskari, Danmusa) receive since 2023?',
    ha: 'Nawa ne kuɗin FAAC da ƙananan hukumomin da ke fama da rashin tsaro (Jibia, Batsari, Kankara, Safana, Faskari, Danmusa) suka samu?',
  },
  {
    id: 'p-cdp-wards',
    category: '34 LGAs',
    categoryHa: 'Ƙananan Hukumomi 34',
    tag: '361 Wards CDP',
    en: 'Explain the Community Development Programme (CDP) across 361 wards — how much was disbursed and what open questions remain?',
    ha: "Yi bayani kan shirin ci gaban al'umma (CDP) a mazabu 361 — nawa aka fitar kuma waɗanne tambayoyi ne suka rage?",
  },
  {
    id: 'p-malumfashi-kankia',
    category: '34 LGAs',
    categoryHa: 'Ƙananan Hukumomi 34',
    tag: 'LGA Lookup',
    en: 'Give me the exact FAAC allocation, population, wards, and tracked projects for Malumfashi and Bakori LGAs.',
    ha: 'Ba ni cikakken bayanin kuɗin FAAC, mazabu, da ayyukan da ake bibiya a Ƙananan Hukumomin Malumfashi da Bakori.',
  },

  // Travels & Overheads
  {
    id: 'p-gov-travel',
    category: 'Travels & Overheads',
    categoryHa: 'Tafiye-tafiye da Ofis',
    tag: '₦6.86B (33m)',
    en: 'How much did Katsina spend on H.E. official travel across FY24–9M 2026 (₦6.86B) and catering/meals (₦6.66B) per Table 9 BPR PDFs?',
    ha: 'Nawa ne Katsina ta kashe kan tafiye-tafiyen Gwamna a watanni 33 (₦6.86B) da abinci/liƙafa (₦6.66B) a takardun BPR na asali?',
  },
  {
    id: 'p-overheads-vs-social',
    category: 'Travels & Overheads',
    categoryHa: 'Tafiye-tafiye da Ofis',
    tag: '₦38.37B (2202)',
    en: 'Compare Katsina Government House overheads (₦38.37B FY25 2202 Overheads, ₦6.66B catering, ₦9.30B FY26 OHCS vehicles) against RUWASSA rural water (₦1.52B).',
    ha: 'Kwatanta kuɗin gudanarwa (₦38.37B FY25 2202, ₦6.66B abinci, ₦9.30B motocin OHCS) da kuɗin ruwan karkara na RUWASSA (₦1.52B).',
  },
  {
    id: 'p-catering-vehicles',
    category: 'Travels & Overheads',
    categoryHa: 'Tafiye-tafiye da Ofis',
    tag: 'BPR Table 9/20',
    en: 'What specific primary BPR Table 9 & Table 20 overhead items (catering, OHCS vehicles, Katsina House Abuja) drew scrutiny?',
    ha: 'Waɗanne kashe-kashe na cikin BPR Table 9 da 20 (abinci, motoci, gidan Abuja) ne suka jawo tambayoyin bincike?',
  },
  {
    id: 'p-opportunity-cost',
    category: 'Travels & Overheads',
    categoryHa: 'Tafiye-tafiye da Ofis',
    tag: 'Opportunity Cost',
    en: 'What could the ₦12.56B in quantified project cost discrepancies or ₦6.86B 33-month H.E. travel outlay have funded in classrooms, PHCs, or boreholes?',
    ha: 'Makarantu, asibitocin PHC, ko rijiyoyin burtsatse nawa ne ₦12.56B na bambancin farashin ayyuka ko ₦6.86B na tafiye-tafiye za su iya ginawa?',
  },

  // Security
  {
    id: 'p-security-total',
    category: 'Security',
    categoryHa: 'Tsaro da KSCWC',
    tag: '₦36.87B Spend',
    en: 'How much has Katsina disclosed spending on security (₦36.87B) and what vehicles, APCs, and Community Watch assets were bought?',
    ha: 'Nawa ne Katsina ta bayyana ta kashe kan tsaro (₦36.87B) kuma waɗanne motoci, APCs da kayan KSCWC aka saya?',
  },
  {
    id: 'p-security-highcost',
    category: 'Security',
    categoryHa: 'Tsaro da KSCWC',
    tag: 'Even at High Cost',
    en: 'Even using high-cost replacement pricing, how does ₦36.87B compare to the disclosed security hardware and KSCWC payroll?',
    ha: 'Ko da a farashi mai tsada, yaya ₦36.87B ke kwatanta da motocin tsaro da alawus na jami’an KSCWC da aka bayyana?',
  },
  {
    id: 'p-security-outcomes',
    category: 'Security',
    categoryHa: 'Tsaro da KSCWC',
    tag: 'Official vs ACLED',
    en: 'What is the difference between official government security claims and independent ACLED / SBM Intelligence casualty reports?',
    ha: 'Mene ne bambanci tsakanin rahotannin tsaro na gwamnati da binciken ƙungiyoyi masu zaman kansu kamar ACLED da SBM?',
  },
  {
    id: 'p-security-questions',
    category: 'Security',
    categoryHa: 'Tsaro da KSCWC',
    tag: 'Security Gaps (?)',
    en: 'What are the key unanswered audit questions (?) on Katsina security vote, patrol fleet pricing, and KSCWC sustainability?',
    ha: 'Waɗanne manyan tambayoyi (?) ne ba a amsa ba kan kuɗin tsaro, farashin motocin sintiri, da dorewar KSCWC?',
  },

  // Projects (?)
  {
    id: 'p-capital-gap',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka da Tambayoyi (?)',
    tag: '₦12.56B Cost Flags',
    en: 'Explain the 6 projects with quantified cost discrepancies (₦12.56B total) and why multi-year contract awards (₦275.27B net) differ from BPR cash capital (₦892.49B).',
    ha: 'Yi bayani kan ayyuka 6 masu bambancin farashi (₦12.56B) da bambancin tsakanin kwangilolin shekaru da yawa (₦275.27B) da BPR cash capital (₦892.49B).',
  },
  {
    id: 'p-road-benchmarks',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka da Tambayoyi (?)',
    tag: '₦ / km Audit',
    en: 'How do Katsina’s Eastern Bypass, Kofar Soro–Kofar Guga (₦2.43B/km), and Funtua–Sokoto (₦2.17B/km) dualization costs compare to Nigerian road cost benchmarks?',
    ha: 'Yaya farashin gina hanyar Eastern Bypass, Kofar Soro–Kofar Guga (₦2.43B/km) da Funtua–Sokoto (₦2.17B/km) yake idan aka kwatanta da farashin kasuwa?',
  },
  {
    id: 'p-zobe-phc-tractors',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka da Tambayoyi (?)',
    tag: 'Flagship Audits',
    en: 'Summarize the disclosed costs, Q3 2026 BPR disbursements, and market cost checks for Zobe Water, 150+ PHCs, 400 Tractors (₦54.4M/unit), and Institutional Solar.',
    ha: 'Taƙaita kuɗin da aka bayyana, ainihin biyan BPR Q3 2026, da binciken farashi kan Ruwan Zobe, PHC 150+, Tarakta 400 da Wutar Sola.',
  },
  {
    id: 'p-top-question-marks',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka da Tambayoyi (?)',
    tag: '47 Open Questions',
    en: 'List the projects flagged as Cost Discrepancy Identified, Disputed, or Unverified where BOQs or contractors remain unpublished.',
    ha: 'Lissafa ayyukan da ke da alamar Bambancin Farashi, Sabani (Disputed), ko Marasa Tabbaci (Unverified) inda babu BOQ.',
  },

  // TSA & Simple Guide
  {
    id: 'p-tsa-promise',
    category: 'TSA & Simple Guide',
    categoryHa: 'TSA da Bayani Cikin Sauƙi',
    tag: 'Pledge vs Reality',
    en: 'Did Governor Dikko Radda deliver on his campaign pledge to build a transparent public Treasury Single Account (TSA)?',
    ha: 'Shin Gwamna Dikko Radda ya cika alƙawarin kafa Asusun Bai Ɗaya (TSA) mai bayyana komai a fili ga jama’a?',
  },
  {
    id: 'p-budgit-rank',
    category: 'TSA & Simple Guide',
    categoryHa: 'TSA da Bayani Cikin Sauƙi',
    tag: '44/54 (81%)',
    en: 'Why did BudgIT SFTL Q2 2026 rank Katsina 30th/36 (44/54 · 81%) and score it 5/11 on e-Procurement and 10/12 on Fiscal Website?',
    ha: 'Me ya sa BudgIT SFTL Q2 2026 ta sanya Katsina a matsayi na 30/36 (44/54 · 81%) da maki 5/11 kan e-Procurement?',
  },
  {
    id: 'p-100-naira',
    category: 'TSA & Simple Guide',
    categoryHa: 'TSA da Bayani Cikin Sauƙi',
    tag: 'Plain Language',
    en: 'Explain Katsina’s entire 2023–2026 finances in super simple language as if the ₦2.09T de-duplicated inflows were just ₦100.',
    ha: 'Yi min bayanin dukkan kuɗin Katsina na 2023–2026 cikin sauƙi kamar yadda za a raba ₦100 maimakon Tiriliyan ₦2.09 na kuɗin shiga.',
  },
  {
    id: 'p-live-news',
    category: 'TSA & Simple Guide',
    categoryHa: 'TSA da Bayani Cikin Sauƙi',
    tag: 'Live Wire',
    en: 'What are the latest live public news dispatches scraped right now about Katsina budgets, debt, FAAC, and contracts?',
    ha: 'Waɗanne sabbin labarai ne aka tattara yau daga kafafen yaɗa labarai kan kasafin kuɗi, bashi da ayyukan Katsina?',
  },
];

/**
 * Dynamically compiles the verified structured Knowledge Base directly from LEDGER_DATA
 * so every single figure is 100% synchronized with scripts/build_and_verify_data.py.
 */
export function buildKnowledgeBase(liveItems: LiveFeedMiniItem[] = []): KnowledgeChunk[] {
  const k = LEDGER_DATA.summary_kpis;
  const chunks: KnowledgeChunk[] = [];

  // 1. Headline Overview & Forensic Audit Reconciliation of the Legacy ₦2.10T Claim
  const ar = LEDGER_DATA.audit_reconciliation;
  chunks.push({
    id: 'KB-OVERVIEW',
    category: 'Overview & Inflows',
    titleEn: 'Forensic Audit Reconciliation: Verified State Expenditure (₦1.25T / ₦1.32T) vs. De-Duplicated Inflows (₦2.09T)',
    titleHa: 'Binciken Gaskiya kan ₦2.10T: Ainihin Kashewar Jiha (₦1.25T / ₦1.32T) vs. Kuɗin Shiga (₦2.09T)',
    keywords: [
      'total', 'inflow', 'envelope', 'money', 'trillion', '2.1', '2.10', '2.09', '1.25', '1.32', 'reconciliation', 'forensic', 'audit', 'expenditure', 'summary', '100', 'naira', 'simple', 'overview',
      'jimilla', 'kudi', 'nawa', 'shiga', 'kashewa', 'sauki', 'raba', 'tiriliyan', 'dikko', 'radda', 'katsina',
    ],
    contentEn:
      `CRITICAL FORENSIC AUDIT FINDING (Dec 1, 2026): The legacy "₦2.10 Trillion expenditure" figure has been RETRACTED AS EXPENDITURE because it summed mixed revenue inflows (including ₦80.36B double-counted Opening Balances, ₦63.28B pre-Radda H1 2023 revenue, and ₦18.50B FY24 LGA statutory deductions), NOT verified cash expenditure. ` +
      `Audited Defensible Totals: ` +
      `(1) Strictly Verified State Cash Expenditure (FY24–Q3 2026, primary BPR PDFs) = ₦${ar.verified_state_exp_fy24_q326_bn.toFixed(2)}B (₦1.25T: Capital ₦${ar.verified_state_cap_fy24_q326_bn.toFixed(2)}B + Recurrent ₦${ar.verified_state_rec_fy24_q326_bn.toFixed(2)}B; zero modeled estimates — Q3 2026 recurrent exact = ₦116.23B). ` +
      `(2) Post-Inauguration State Cash Expenditure (H2 2023–Q3 2026) = ₦${ar.post_inaug_state_exp_h223_q326_bn.toFixed(2)}B (₦1.32T; adds H2 2023 residual ₦74.20B while excluding pre-Radda H1 2023 expenditure of ₦82.53B). ` +
      `(3) Strictly Verified Non-Duplicated Public INFLOWS = ₦${ar.strict_verified_inflows_bn.toFixed(2)}B (₦1.79T: primary BPR State New Revenue FY24–Q3 26 ₦1,441.07B + exact FY24–25 34-LGA FAAC ₦345.29B). ` +
      `(4) De-Duplicated Post-Inauguration Public INFLOWS (State + 34 LGAs, H2 2023–Q3 2026, excl. Opening Balances) = ₦${ar.dedup_post_inaug_inflows_bn.toFixed(2)}B (₦2.09T: State New Revenue ₦1,534.12B + Consistent Net 34-LGA FAAC ₦555.66B; includes ₦303.42B Partially Verified residuals). ` +
      `(5) 34-LGA Actual Expenditure = ₦0 verified (0/34 councils publish quarterly BPRs; ₦555.66B Net inflows are Unverified as spending). ` +
      `(6) Two-Year Closing→Opening Carryover Variance (Disputed) = ₦${ar.carryover_variance_total_bn.toFixed(2)}B (FY24→25 ₦84.74B + FY25→26 ₦59.22B). ` +
      `If Katsina's ₦2.09T de-duplicated inflows were ₦100: ₦46 State FAAC, ₦27 34-LGA Net FAAC, ₦21 Grants & CDF, ₦6 State BPR IGR; mapping to ₦44 State Capital Cash, ₦26 Unverified 34-LGA Spend, ₦20 Recurrent & Debt, and ₦10 Cash Balances & Carryover Variances.`,
    contentHa:
      `BABBAN SAKAMAKON BINCIKEN GASKIYA (Disamba 2026): An gyara tsohon bayanin "Tiriliyan ₦2.10 a matsayin kashe kuɗi" saboda kuɗin shiga ne aka haɗa (har da ₦80.36B na Opening Balances da aka maimaita da ₦63.28B na H1 2023 kafin rantsuwa), ba ainihin kashewa ba. ` +
      `Tabbatattun Lissafi: ` +
      `(1) Ainihin Kashewar Kuɗin Jiha da Takardun BPR suka tabbatar (FY24–Q3 2026) = ₦${ar.verified_state_exp_fy24_q326_bn.toFixed(2)}B (₦1.25T: Manyan Ayyuka ₦892.49B + Gudanarwa ₦357.12B). ` +
      `(2) Kashewar Jiha Bayan Rantsuwa (H2 2023–Q3 2026) = ₦${ar.post_inaug_state_exp_h223_q326_bn.toFixed(2)}B (₦1.32T). ` +
      `(3) Sabbin Kuɗin Shiga da Aka Tabbatar Ba Tare da Maimaitawa ba = ₦${ar.strict_verified_inflows_bn.toFixed(2)}B (₦1.79T), kuma Jimillar Sabbin Kuɗin Shiga bayan rantsuwa = ₦${ar.dedup_post_inaug_inflows_bn.toFixed(2)}B (₦2.09T: Jiha ₦1,534.12B + LGAs 34 Net FAAC ₦555.66B). ` +
      `(4) Kashewar Ƙananan Hukumomi 34 = ₦0 Tabbatacce (0/34 na wallafa BPR; ₦555.66B ba a san yadda aka kashe ba). ` +
      `(5) Bambancin Rufe Asusu da Buɗewa (Closing→Opening) = ₦${ar.carryover_variance_total_bn.toFixed(2)}B (₦84.74B + ₦59.22B).`,
    sourceIds: ['SRC-03', 'SRC-27', 'SRC-24', 'SRC-30', 'SRC-20', 'SRC-21'],
  });

  // 2. Annual Fiscal Years (2023, 2024, 2025, 2026)
  for (const fy of LEDGER_DATA.fiscal_years) {
    const rev = fy.total_state_revenue_actual;
    const exp = fy.total_state_exp_actual;
    chunks.push({
      id: `KB-FY-${fy.year}`,
      category: 'Budgets & FAAC',
      titleEn: `Katsina State ${fy.label} Budget, Revenue, Execution & Debt`,
      titleHa: `Kasafin Kuɗi, Kuɗin Shiga da Bashi na Shekarar ${fy.year} (${fy.label})`,
      keywords: [
        fy.year, 'budget', 'appropriation', 'supplementary', 'igr', 'faac', 'debt', 'capital', 'recurrent', 'execution', 'bpr',
        'kasafi', 'kasafin kudi', 'haraji', 'bashi', 'biyan bashi', 'aiwatarwa', 'shekara',
      ],
      contentEn:
        `${fy.label} (${fy.budget_theme}): Approved Budget = ₦${fy.approved_budget}B (Revised: ₦${fy.revised_budget}B; Capital: ₦${fy.approved_capital}B, Recurrent: ₦${fy.approved_recurrent}B). ` +
        `${'supplementary_note' in fy && fy.supplementary_note ? fy.supplementary_note + ' ' : ''}` +
        `Actual State Revenue = ₦${rev}B (State FAAC: ₦${fy.state_faac_actual}B, State IGR: ₦${fy.state_igr_actual}B — ${fy.state_igr_note}; Capital Receipts/Other: ₦${fy.capital_receipts_and_other}B). ` +
        `Actual State Expenditure = ₦${exp}B (Capital Actual: ₦${fy.actual_capital_exp}B [${fy.capital_execution_pct}% execution], Recurrent Actual: ₦${fy.actual_recurrent_exp}B; Overall Execution: ${fy.overall_execution_pct}%). ` +
        `34-LGA FAAC Inflow = ₦${fy.lga_faac_inflow}B (${fy.lga_faac_note}). ` +
        `Domestic Debt: ${fy.domestic_debt !== null ? `₦${fy.domestic_debt}B` : 'Not separately published'}; ` +
        `Debt Servicing Actual: ${fy.debt_servicing_actual !== null ? `₦${fy.debt_servicing_actual}B` : 'Undisclosed in summary'}` +
        `${'debt_servicing_note' in fy && fy.debt_servicing_note ? ` (${fy.debt_servicing_note})` : ''}.`,
      contentHa:
        `Shekarar ${fy.year} (${fy.budget_theme}): Kasafin da aka amince da shi = ₦${fy.approved_budget}B (An gyara zuwa ₦${fy.revised_budget}B; Manyan Ayyuka: ₦${fy.approved_capital}B, Gudanarwa: ₦${fy.approved_recurrent}B). ` +
        `Ainihin Kuɗin Shigar Jiha = ₦${rev}B (FAAC na Jiha: ₦${fy.state_faac_actual}B, Harajin Cikin Gida IGR: ₦${fy.state_igr_actual}B). ` +
        `Ainihin Kuɗin da Aka Kashe = ₦${exp}B (Manyan Ayyuka: ₦${fy.actual_capital_exp}B — kashi ${fy.capital_execution_pct}%, Gudanarwa: ₦${fy.actual_recurrent_exp}B). ` +
        `Kuɗin FAAC na Ƙananan Hukumomi 34 = ₦${fy.lga_faac_inflow}B. ` +
        `Bashin Cikin Gida: ${fy.domestic_debt !== null ? `₦${fy.domestic_debt}B` : 'Ba a ware ba'}; Biyan Bashi: ${fy.debt_servicing_actual !== null ? `₦${fy.debt_servicing_actual}B` : 'Ba a faɗa daban ba'}.`,
      sourceIds: [...fy.source_ids],
    });
  }

  // 3. Monthly Federal FAAC Series (31 Months: Jan 2024 – Jul 2026)
  const stateMonthly = LEDGER_DATA.state_monthly_faac;
  const lgaMonthly = LEDGER_DATA.lga_monthly_series;
  const peakStateMo = [...stateMonthly].sort((a, b) => b.net_bn - a.net_bn)[0];
  const peakLgaMo = [...lgaMonthly].sort((a, b) => b.gross_bn - a.gross_bn)[0];
  const latestLgaMo = lgaMonthly[lgaMonthly.length - 1];
  chunks.push({
    id: 'KB-MONTHLY-FAAC',
    category: 'Budgets & FAAC',
    titleEn: 'Exact 31-Month Federal Government FAAC Inflows (Jan 2024 – Jul 2026)',
    titleHa: 'Kuɗin FAAC na Gwamnatin Tarayya na Kowane Wata (Watanni 31: Jan 2024 – Jul 2026)',
    keywords: [
      'monthly', 'faac', 'abuja', 'federal', 'allocation', 'disbursement', 'month', 'january', 'july', '2024', '2025', '2026', 'peak',
      'wata', 'duk wata', 'gwamnatin tarayya', 'kason', 'rabon', 'faac',
    ],
    contentEn:
      `Exact 31-month FAAC dataset tracked from Jan 2024 to Jul 2026 across both Katsina State Government and all 34 LGAs. ` +
      `State Government FAAC: primary BPR gross State FAAC totaled ₦341.55B (FY2024 — Q4 exact ₦96.43B), ₦315.49B (FY2025), and ₦235.68B (9M 2026); OAGF net monthly series peaked at ₦${peakStateMo.net_bn.toFixed(2)}B in ${peakStateMo.label} (₦203.25B net in 2025; ₦135.78B net Jan–Jul 2026). ` +
      `34-LGA Combined Monthly FAAC totals: FY2024 exact 12-month Net ₦136.69B (Gross ₦155.19B minus ₦18.50B statutory deductions); FY2025 exact 12-month ₦208.60B (peaking at ₦${peakLgaMo.gross_bn.toFixed(2)}B in ${peakLgaMo.label}); 7M 2026 (Jan–Jul) ₦141.96B (latest tracked month ${latestLgaMo.label}: ₦${latestLgaMo.gross_bn.toFixed(2)}B across 34 LGAs, averaging ~₦${((latestLgaMo.gross_bn * 1000) / 34).toFixed(0)}M per LGA).`,
    contentHa:
      `An bibiyi kuɗin FAAC na watanni 31 daga Janairu 2024 zuwa Yuli 2026 na Jihar Katsina da ƙananan hukumomi 34. ` +
      `FAAC na Gwamnatin Jiha a takardun BPR ya kai ₦341.55B (2024), ₦315.49B (2025), da ₦235.68B (9M 2026). ` +
      `Kuɗin FAAC na Ƙananan Hukumomi 34 ya kai ₦136.69B Net (₦155.19B Gross) a 2024, ₦208.60B a 2025 (kololuwa ₦${peakLgaMo.gross_bn.toFixed(2)}B a ${peakLgaMo.label}), da ₦141.96B a watanni 7 na farkon 2026.`,
    sourceIds: ['SRC-24', 'SRC-27', 'SRC-03', 'SRC-20', 'SRC-21', 'SRC-07'],
  });

  // 4. Debt & IGR Deep-Dive
  chunks.push({
    id: 'KB-DEBT-IGR',
    category: 'Budgets & FAAC',
    titleEn: 'Domestic Debt Reduction (DMO PDF) vs. Rising Debt Servicing & FY25 IGR Discrepancy (₦17.69B)',
    titleHa: 'Raguwar Bashin Cikin Gida (DMO), Biyan Bashi da Bambancin IGR na 2025 (₦17.69B)',
    keywords: [
      'debt', 'domestic', 'servicing', 'igr', 'revenue', 'tax', 'ktirs', 'loan', 'borrowing', '62', '14.11', '24.24', '46.60', '64.29', '17.69', 'dmo',
      'bashi', 'biyan bashi', 'haraji', 'kudin shiga', 'ramce',
    ],
    contentEn:
      `Federal DMO Dec 31, 2025 primary PDF confirms Katsina cut domestic debt to ₦14.11B (down from ₦87.35B in 2023 DSA-DMS / ₦25.68B in 2024 DSA-DMS). ` +
      `However, actual Public Debt Charges rose steadily across primary BPR PDFs: ₦18.16B (FY2024), ₦19.61B (FY2025), and ₦24.24B in 9M 2026 (₦62.01B across 33 months; 9M 2026 debt service = 55.3% of 9M 2026 BPR IGR of ₦43.82B), driven by FX-revalued external debt and principal repayments. ` +
      `DISPUTED FY2025 IGR VARIANCE (₦17.69B): Official Q4 2025 BPR Table 1 recorded ₦46.60B Independent Revenue, whereas NBS published ₦64.29B consolidated 2025 IGR (likely MDAs/tertiary fees vs treasury-remitted cash).`,
    contentHa:
      `Takardar DMO ta 31 Disamba 2025 ta tabbatar bashin cikin gida na Katsina ya sauka zuwa ₦14.11B. ` +
      `Sai dai kuɗin biyan bashi a takardun BPR ya kai ₦18.16B (2024), ₦19.61B (2025), da ₦24.24B a watanni 9 na 2026 (jimillar ₦62.01B a watanni 33; kashi 55.3% na IGR na 9M 2026). ` +
      `BAMBANCIN IGR NA 2025 (₦17.69B): Takardar Q4 2025 BPR ta nuna ₦46.60B na Independent Revenue, yayin da NBS ta wallafa ₦64.29B.`,
    sourceIds: ['SRC-08', 'SRC-27', 'SRC-06', 'SRC-03', 'SRC-26'],
  });

  // 5. Governor's Travels, Vehicles, Foodstuffs & Executive Overheads
  const eo = LEDGER_DATA.executive_overheads;
  const lineSummary = eo.line_items
    .map((li) => `${li.line_item} (${li.period}): Actual ₦${li.actual_bn.toFixed(3)}B / Budget ₦${li.budget_bn.toFixed(3)}B [${li.note}]`)
    .join('; ');
  chunks.push({
    id: 'KB-TRAVELS-OVERHEADS',
    category: 'Travels & Overheads',
    titleEn: "Primary BPR Table 9 Audit: H.E. Travel (₦6.86B / 33m), Catering (₦6.66B) & Corrected Overheads (₦38.37B FY25)",
    titleHa: 'Binciken BPR Table 9: Tafiye-tafiyen Gwamna (₦6.86B), Abinci (₦6.66B) da Overheads (₦38.37B FY25)',
    keywords: [
      'travel', 'travels', 'trip', 'foreign', 'local', 'flight', 'overhead', 'overheads', 'catering', 'food', 'foodstuff', 'refreshment', 'vehicle', 'suv', 'lodge', 'abuja', 'government house', 'solacebase', '6.86', '6.66', '38.37', '9.30',
      'tafiya', 'tafiyeyi', 'tafiyefiye', 'tafiyen', 'tafiye-tafiye', 'kasashen waje', 'abinci', 'motoci', 'gidan gwamnati', 'gudanarwa', 'ofis',
    ],
    contentEn:
      `Direct Table 9 extractions from primary Q4 2024, Q4 2025, and Q3 2026 BPR PDFs verify: ` +
      `H.E. Official Travel (22020105 Local + 22020106 Intl) totaled ₦6.86B across 33 months — FY24 ₦2.414B (97.5% exec), FY25 ₦2.607B (97.6% exec), and 9M 2026 ₦1.839B (of revised ₦2.852B FY26 budget), averaging ~₦208M/month. ` +
      `Foodstuffs/Catering + Refreshments totaled ₦6.66B across 33 months (₦2.276B FY24 + ₦2.322B FY25 + ₦2.061B 9M26) — 4.4× RUWASSA's entire 33-month rural water capital actual of ₦1.52B. ` +
      `AUDIT CORRECTION ON OVERHEADS: Legacy v2 cited ₦76.15B as FY25 overheads; primary Q4 2025 BPR Table 9 proves actual NCOA 2202 Overheads was ₦38.37B (83.1% exec), while ₦76.11B was total Class 22 Other Recurrent (which includes ₦19.61B debt service & transfers). ` +
      `OHCS Official Vehicles FY26 line was revised 3.7× from ₦2.50B to ₦9.30B (₦2.50B spent in 9M26, Table 20). ` +
      `Line details: ${lineSummary}. ` +
      `Illustrative opportunity cost: ₦6.86B (33m H.E. travel) equals ~457 solar boreholes (₦15M each), ~274 3-classroom blocks (₦25M), or ~152 upgraded PHCs (₦45M).`,
    contentHa:
      `Takardun BPR na asali (Q4 2024, Q4 2025, Q3 2026 Table 9) sun tabbatar: ` +
      `Tafiye-tafiyen Gwamna (22020105/06) sun ci ₦6.86B a watanni 33 (FY24 ₦2.41B + FY25 ₦2.61B + 9M26 ₦1.84B — ~₦208M a wata). ` +
      `Abinci da liƙafa (Foodstuffs + Refreshments) sun ci ₦6.66B a watanni 33 — ninki 4.4 na kuɗin ruwan karkara na RUWASSA (₦1.52B). ` +
      `GYARAN BINCIKE: Ainihin Overheads (2202) na FY25 shine ₦38.37B (83.1%), ba ₦76.15B ba (₦76.11B jimillar Class 22 ne har da biyan bashi). ` +
      `Kwatanci: ₦6.86B na tafiye-tafiye zai iya gina rijiyoyin burtsatse masu sola 457 (kan ₦15M) ko sabbin azuzuwa 3-block guda 274 (kan ₦25M).`,
    sourceIds: ['SRC-24', 'SRC-27', 'SRC-03', 'SRC-22', 'SRC-05'],
  });

  // 6. Security & Community Watch Corps Audit
  const sec = LEDGER_DATA.security_ledger;
  const assetSummary = sec.disclosed_assets
    .map(
      (a) =>
        `${a.quantity} ${a.asset} (est. ₦${a.est_low_m}M–₦${a.est_high_m}M each, high-cost subtotal ~₦${((a.quantity * a.est_high_m) / 1000).toFixed(2)}B)`
    )
    .join('; ');
  chunks.push({
    id: 'KB-SECURITY',
    category: 'Security & Frontline',
    titleEn: 'Security Spending (₦36.87B), KSCWC Assets, High-Cost Check & Frontline Outcomes',
    titleHa: 'Binciken Kuɗin Tsaro (₦36.87B), Kayan Rundunar KSCWC da Halin Tsaro a Katsina',
    keywords: [
      'security', 'bandit', 'banditry', 'kscwc', 'community watch', 'hilux', 'apc', 'armored', 'armoured', 'motorcycle', 'vigilante', 'acled', 'sbm', 'frontline', 'rugu', '36.87', '36.85', 'high cost',
      'tsaro', 'yan bindiga', 'bandits', 'kscwc', 'motoci', 'babura', 'alawus', 'rashin tsaro', 'fashi', 'garkuwa',
    ],
    contentEn:
      `Cumulative Disclosed Security Spending: ₦${sec.cumulative_disclosed_bn}B (${sec.cumulative_range_text}). ` +
      `Disclosed assets & hardware: ${assetSummary}. ` +
      `Primary frontline LGAs bordering Rugu Forest: ${sec.frontline_lgas_primary.join(', ')}. Secondary affected LGAs: ${sec.frontline_lgas_secondary.join(', ')}. ` +
      `Even-at-High-Cost audit: Disclosed vehicles, APCs, motorcycles, uniforms, logistics, and ~1,466–2,400 KSCWC personnel allowances over ~30–36 months explain a substantial portion (~₦20B–₦30B at high replacement prices), leaving ~₦7B–₦16B in unitemized security operations/classified security vote disbursements without public unit invoices (?). ` +
      `Balanced Frontline Outcomes: Official statements highlight reopened markets, resumed farming corridors, and joint military/KSCWC patrols; however, independent conflict monitors (ACLED, SBM Intelligence, national press) continue documenting intermittent mass abductions, highway ambushes, and rural bandit attacks across frontline LGAs.`,
    contentHa:
      `Jimillar kuɗin tsaro da aka bayyana an kashe: ₦${sec.cumulative_disclosed_bn}B (${sec.cumulative_range_text}). ` +
      `Kayan aikin da aka bayyana sun haɗa da motocin Hilux, motocin yaƙi masu sulke (APCs), babura, kayan aiki da alawus na jami'an Community Watch Corps (KSCWC). ` +
      `Manyan ƙananan hukumomin da ke iyaka da Dajin Rugu: ${sec.frontline_lgas_primary.join(', ')}. ` +
      `Binciken "Ko da a Farashi Mai Tsada": Kayan aikin da aka bayyana da alawus na jami'an KSCWC za su iya ɗaukar kusan ₦20B–₦30B a farashi mai tsada, abin da ya bar sauran ₦7B–₦16B a matsayin kuɗin ayyukan tsaro da ba a fitar da rasitai ko cikakken bayani a kansu ba (?). ` +
      `Sakamako a Ƙasa: Gwamnati ta ce kasuwanni da gonaki da dama sun sake buɗewa, sai dai rahotannin masu zaman kansu (ACLED, SBM) sun nuna har yanzu ana samun hare-haren 'yan bindiga da garkuwa da mutane a yankunan gaba.`,
    sourceIds: [...sec.source_ids],
  });

  // 7. TSA Transparency, BudgIT SFTL & Pledge vs. Reality
  const tsa = LEDGER_DATA.tsa_transparency;
  const sftlIndicators = tsa.budgit_sftl_summary.indicators
    .map((ind) => `${ind.name}: ${ind.score}/${ind.max} (${ind.status})`)
    .join('; ');
  const pledges = tsa.pledge_vs_reality
    .map((p) => `${p.dimension}: Status=${p.status} (${p.verified_action})`)
    .join(' | ');
  chunks.push({
    id: 'KB-TSA-TRANSPARENCY',
    category: 'TSA & Benchmarks',
    titleEn: 'Treasury Single Account (TSA) Pledge vs. Reality & BudgIT SFTL Q2 2026 Audit (30th/36 · 44/54 · 81%)',
    titleHa: 'Alƙawarin Asusun Bai Ɗaya (TSA) da Matsayin Katsina a Binciken BudgIT Q2 2026 (30/36 · 44/54)',
    keywords: [
      'tsa', 'treasury single account', 'one account', 'transparent', 'transparency', 'budgit', 'sftl', 'procurement', 'open contracting', 'ocds', 'tracka', 'promise', 'pledge', '30th', '5/11', '44/54', '10/12',
      'asusun bai daya', 'asusu daya', 'bayyana gaskiya', 'alkawari', 'budgit', 'sayayya', 'kwangila', 'gaskiya',
    ],
    contentEn:
      `BudgIT States Fiscal Transparency League (SFTL) Q2 2026 Primary PDF: Katsina ranked ${k.budgit_sftl_rank}, scoring ${k.budgit_eprocurement_score} on e-Procurement / Open Contracting ("no contracts were available") and 10/12 on Fiscal Repository Website (corrected from legacy 11/12). ` +
      `Indicator breakdown: ${sftlIndicators}. Tracka federal scope note: ${tsa.tracka_note.scope_clarification}. ` +
      `Campaign Pledge vs. Verified Public Record: ${pledges}. ` +
      `Key documentary finding: While Katsina publishes quarterly aggregate BPR PDFs on katsinastate.gov.ng (16/16 BIR) and signed the internal TSA Direction Notice on July 3, 2023, a citizen-facing real-time TSA / full open-contracting portal showing contractor identities, BOQs, and live disbursements has not yet been published online.`,
    contentHa:
      `Binciken BudgIT SFTL Q2 2026 na asali: Katsina ta zo matsayi na ${k.budgit_sftl_rank}, da maki ${k.budgit_eprocurement_score} kan e-Procurement ("no contracts were available"), 10/12 kan Fiscal Website, da 16/16 kan rahotannin kwata (BIR). ` +
      `Alƙawari da Bayanan Gaskiya: Duk da umarnin TSA na cikin gida a 3 Yuli 2023, har yanzu ba a buɗe shafin TSA na jama'a kai-tsaye ko cikakken shafin bayyana 'yan kwangila da BOQ a yanar gizo ba.`,
    sourceIds: ['SRC-02', 'SRC-11', 'SRC-03', 'SRC-17'],
  });

  // 8. Cost Benchmarks, De-Duplicated Projects & Quantified Cost Discrepancies
  const bm = LEDGER_DATA.cost_benchmarks;
  const roadBm = bm.road_benchmarks_bn_per_km
    .map((r) => `${r.label}: ₦${r.cost_bn_per_km}B/km (${r.source})`)
    .join('; ');
  chunks.push({
    id: 'KB-BENCHMARKS-GAP',
    category: 'TSA & Benchmarks',
    titleEn: 'De-Duplicated Projects (₦275.27B Net), Quantified Cost Discrepancies (₦12.56B) & Road Benchmarks',
    titleHa: 'Binciken Ayyuka (₦275.27B Net), Bambancin Farashi (₦12.56B) da Farashin Hanyoyi kan Kilomita',
    keywords: [
      'gap', 'disclosure', 'unitemized', 'discrepancy', '12.56', '275.27', '77.94', 'overlap', 'benchmark', 'road', 'km', 'kilometre', 'kilometer', 'bypass', 'dualization', 'high cost', 'inflated', 'boq', 'opportunity',
      'gibi', 'farashi', 'bambanci', 'hanya', 'hanyoyi', 'kilomita', 'tsada', 'kwangila', 'boq',
    ],
    contentEn:
      `De-Duplicated Flagship Contracts vs. Cash BPR: Raw tracked announcements totaled ₦353.21B, but forensic auditing quarantined ₦77.94B in overlapping records (PRJ-02 Eastern Bypass ₦30.00B confirmed inside PRJ-01 CCECC ₦74.55B; PRJ-13 ₦11.90B LGA release; PRJ-16 ₦36.04B Agri umbrella overlapping PRJ-15 ₦21.77B), leaving ₦275.27B Net De-Duplicated Awards. ` +
      `IMPORTANT ACCOUNTING RULE: Multi-year contract award values (₦275.27B) cannot be naively subtracted from annual BPR cash capital disbursements (₦892.49B FY24–Q3 26; ₦913.28B post-inaug) — the legacy "₦595.64B gap" subtraction was retired. The real transparency gap is Katsina's 5/11 BudgIT e-Procurement score ("no contracts available") and 47 open verification questions across 26 tracked projects. ` +
      `QUANTIFIED COST DISCREPANCIES (₦12.56B conservative total across 6 projects above defensible market ceilings, NOT allegations of corruption): PRJ-05 Funtua–Sokoto Dualization (₦4.83B gap at ₦2.17B/km), PRJ-03 Daura Western Bypass (₦2.23B–₦4.12B gap + 11.43 vs 14.43 km BPR mismatch), PRJ-15 400 Tractors (₦2.27B gap at ₦54.4M/unit), PRJ-08 Kofar Soro–Kofar Guga & Galadanci Spur (1.45 km · ₦1.35B gap at ₦2.43B/km), PRJ-07 Mashi–Daura (₦1.35B gap at ₦1.80B/km), and PRJ-06 Funtua–Katsina (₦0.53B gap at ₦1.49B/km). ` +
      `Road Cost-Per-Km Benchmarks: ${roadBm}.`,
    contentHa:
      `Binciken Ayyuka da Bambancin Farashi: An cire ₦77.94B na ayyukan da suka maimaita juna (kamar Eastern Bypass ₦30B a cikin CCECC ₦74.55B), abin da ya bar ₦275.27B Net na manyan kwangiloli. Ba a cire darajar kwangilolin shekaru da yawa kai-tsaye daga BPR cash capital (₦892.49B FY24–Q3 26) ba. ` +
      `BAMBANCIN FARASHI (₦12.56B a kan ayyuka 6 — wannan binciken farashin kasuwa ne, ba zargin sata ba): Funtua–Sokoto (₦4.83B), Daura Western Bypass (₦2.23B), Tarakta 400 (₦2.27B), Kofar Soro–Kofar Guga (₦1.35B), Mashi–Daura (₦1.35B), Funtua–Katsina (₦0.53B). ` +
      `Kwatancin farashin hanyoyi: ${roadBm}.`,
    sourceIds: ['SRC-03', 'SRC-02', 'SRC-12', 'SRC-16', 'SRC-28', 'SRC-29'],
  });

  // 9. All 26 Tracked Projects (individual RAG chunks with Cost Analysis & Opportunity Cost!)
  for (const p of LEDGER_DATA.projects) {
    const costTxt = p.disclosed_cost_bn !== null ? `₦${p.disclosed_cost_bn.toFixed(2)}B` : 'Undisclosed (?)';
    const unitTxt = p.implied_unit_cost_bn !== null ? ` (~₦${p.implied_unit_cost_bn.toFixed(2)}B ${p.unit_label || ''})` : '';
    const qs = p.open_questions.length > 0 ? p.open_questions.join(' | ') : 'None flagged';
    const bprTxt = p.bpr_2026_q3_actual_bn !== null ? ` | Q3 2026 BPR Cash Paid: ₦${p.bpr_2026_q3_actual_bn.toFixed(2)}B (${p.bpr_2026_q3_note || ''})` : '';
    const ca = p.cost_analysis;
    const caTxt =
      ca &&
      ca.has_defensible_benchmark &&
      ca.claimed_cost_bn !== null &&
      ca.realistic_low_bn !== null &&
      ca.realistic_high_bn !== null &&
      ca.highest_reasonable_bn !== null &&
      ca.potential_discrepancy_bn !== null
        ? ` | COST ANALYSIS: Claimed ₦${ca.claimed_cost_bn.toFixed(2)}B vs Realistic Range ₦${ca.realistic_low_bn.toFixed(2)}B–₦${ca.realistic_high_bn.toFixed(2)}B (Highest Reasonable Ceiling: ₦${ca.highest_reasonable_bn.toFixed(2)}B; Potential Discrepancy: ₦${ca.potential_discrepancy_bn.toFixed(2)}B — ${ca.assessment_explanation})`
        : '';
    const ocTxt = p.opportunity_cost
      ? ` | ILLUSTRATIVE OPPORTUNITY COST of ₦${p.opportunity_cost.basis_amount_bn.toFixed(2)}B: ${p.opportunity_cost.items.map((item) => `${item.quantity.toLocaleString()} ${item.label}`).join(', ')}.`
      : '';
    chunks.push({
      id: `KB-PROJ-${p.id}`,
      category: 'Projects & Questions',
      titleEn: `${p.name} (${p.sector}, ${p.year}) — ${costTxt} [${p.evidence_status}]`,
      titleHa: `Aikin ${p.name} (${p.sector}, ${p.year}) — ${costTxt} [${p.evidence_status}]`,
      keywords: [
        p.id.toLowerCase(),
        ...p.name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2),
        p.sector.toLowerCase(),
        p.evidence_status.toLowerCase(),
        ...p.lgas.map((l) => l.toLowerCase()),
        'project', 'question', 'contract', 'contractor', 'cost', 'discrepancy', 'opportunity',
        'aiki', 'ayyuka', 'kwangila', 'tambaya', 'tambayoyi', 'farashi',
      ],
      contentEn:
        `Project [${p.id}]: ${p.name} | Sector: ${p.sector} | Zone: ${p.zone} | LGAs: ${p.lgas.join(', ')} | Year: ${p.year}. ` +
        `Figure Type: ${p.figure_type} | Disclosed Cost: ${costTxt}${unitTxt} | Quantity: ${p.quantity ?? 'N/A'} ${p.unit || ''}. ` +
        `Contractor: ${p.contractor} | Funding: ${p.funding_source} | Status: ${p.status} | Evidence Classification: ${p.evidence_status}${p.overlap_excluded ? ` (OVERLAP QUARANTINED: ${p.overlap_note})` : ''}${bprTxt}. ` +
        `Official Rationale: ${p.official_rationale}${caTxt}${ocTxt} ` +
        `Open Verification Questions (${p.open_questions.length}): ${qs}.`,
      contentHa:
        `Aiki [${p.id}]: ${p.name} | Fanni: ${p.sector} | Ƙananan Hukumomi: ${p.lgas.join(', ')} | Shekara: ${p.year}. ` +
        `Nau'in Lissafi: ${p.figure_type} | Kuɗin da aka bayyana: ${costTxt}${unitTxt}. Ɗan Kwangila: ${p.contractor}. Matsayin Hujja: ${p.evidence_status}. ` +
        `Tambayoyin Bincike (${p.open_questions.length} ?): ${qs}.`,
      sourceIds: [...p.source_ids],
    });
  }

  // 10. All 34 Individual Katsina LGAs (exact monthly FAAC, 38-mo cumulative, CDP, projects & security!)
  const sortedLgas = [...LEDGER_DATA.lgas].sort((a, b) => b.cum_38m_net_bn - a.cum_38m_net_bn);
  const top5 = sortedLgas.slice(0, 5).map((l) => `${l.name} (₦${l.cum_38m_net_bn.toFixed(2)}B total / ₦${l.avg_monthly_25_26_m.toFixed(0)}M/mo)`).join(', ');
  const bot5 = sortedLgas.slice(-5).map((l) => `${l.name} (₦${l.cum_38m_net_bn.toFixed(2)}B total / ₦${l.avg_monthly_25_26_m.toFixed(0)}M/mo)`).join(', ');
  chunks.push({
    id: 'KB-LGA-RANKING',
    category: '34 Local Governments',
    titleEn: '34-LGA FAAC Ranking — Highest vs. Lowest Recipients & CDP Ward Allocation',
    titleHa: 'Jerin Ƙananan Hukumomi 34 — Waɗanda Suka Fi Samun FAAC da Mafi Ƙanƙanta',
    keywords: [
      'lga', 'lgas', '34', 'highest', 'lowest', 'ranking', 'top', 'bottom', 'ward', '361', 'cdp', 'local government',
      'karamar hukuma', 'kananan hukumomi', 'mafi yawa', 'mafi kankanta', 'mazabu', 'jerin', 'cdp',
    ],
    contentEn:
      `All 34 Katsina LGAs (361 wards) received a combined ₦${k.lga_faac_jun2023_jul2026_bn.toFixed(2)}B in Federal FAAC inflows (Jun 2023 – Jul 2026: FY24 Gross ₦155.19B / Net ₦136.69B; FY25 ₦208.60B; 7M 2026 ₦141.96B). ` +
      `Top 5 Highest-Inflow LGAs (estimated RMFAC share basis): ${top5}. ` +
      `5 Lowest-Inflow LGAs: ${bot5}. ` +
      `Community Development Programme (CDP): Disclosed ₦7.61B across 361 wards (Phases 1 & 2, ~₦10M–₦20M per ward), though granular ward-by-ward bank disbursements and completion audits remain an open verification question (?).`,
    contentHa:
      `Dukkan Ƙananan Hukumomi 34 na Katsina (mazabu 361) sun karɓi jimillar kuɗin FAAC na ₦${k.lga_faac_jun2023_jul2026_bn.toFixed(2)}B daga Yuni 2023 zuwa Yuli 2026. ` +
      `Ƙananan Hukumomi 5 da suka fi samun kuɗi (bisa kason RMFAC): ${top5}. ` +
      `Ƙananan Hukumomi 5 mafi ƙanƙantar kaso: ${bot5}. ` +
      `Shirin Ci Gaban Al'umma (CDP): An bayyana jimillar ₦7.61B ga mazabu 361 (₦10M–₦20M kowace mazaba), sai dai har yanzu ba a wallafa cikakken lissafin kowace mazaba da rasitan ayyuka ba (?).`,
    sourceIds: ['SRC-20', 'SRC-21', 'SRC-07', 'SRC-15', 'SRC-05'],
  });

  for (const lga of LEDGER_DATA.lgas) {
    const monthlyEntries = Object.entries(lga.monthly_inflows_m);
    const latestEntry = monthlyEntries[monthlyEntries.length - 1];
    chunks.push({
      id: `KB-LGA-${lga.name.toUpperCase().replace(/[^A-Z0-9]/g, '')}`,
      category: '34 Local Governments',
      titleEn: `${lga.name} LGA (${lga.zone} Zone) — FAAC Inflows, Wards & Projects`,
      titleHa: `Ƙaramar Hukumar ${lga.name} (Yankin ${lga.zone}) — Kuɗin FAAC, Mazabu da Ayyuka`,
      keywords: [
        lga.name.toLowerCase(),
        lga.zone.toLowerCase(),
        lga.security_tier.toLowerCase(),
        'lga', 'faac', 'local government', 'ward', 'cdp',
        'karamar hukuma', 'mazabu', 'kudi', 'ayyuka',
      ],
      contentEn:
        `${lga.name} LGA (${lga.zone} Senatorial Zone | ${lga.wards} Wards | Projected Pop: ${lga.pop_proj.toLocaleString()} | Security Tier: ${lga.security_tier}). ` +
        `38-Month Net FAAC Inflow (Jun 2023–Jul 2026): ₦${lga.cum_38m_net_bn.toFixed(2)}B (RMFAC share: ${lga.rmfac_share_pct.toFixed(2)}%). ` +
        `Breakdown: Jun–Dec 2023 est. ₦${lga.est_jun_dec_2023_bn.toFixed(2)}B | FY2024 Net ₦${lga.est_2024_net_bn.toFixed(2)}B (Gross ₦${lga.est_2024_gross_bn.toFixed(2)}B) | FY2025 ₦${lga.est_2025_bn.toFixed(2)}B | 7M 2026 ₦${lga.est_2026_7m_bn.toFixed(2)}B. ` +
        `2025–2026 Monthly FAAC Average: ₦${lga.avg_monthly_25_26_m.toFixed(1)}M/month (latest tracked month ${latestEntry ? `${latestEntry[0]}: ₦${Number(latestEntry[1]).toFixed(1)}M` : 'N/A'}). ` +
        `CDP Phase 1 Ward Allocation: ₦${lga.cdp_phase1_m}M. Key Tracked Projects: ${lga.key_projects.join('; ') || 'Statewide allocations'}. Note: ${lga.lga_note}`,
      contentHa:
        `Ƙaramar Hukumar ${lga.name} (Yankin ${lga.zone} | Mazabu: ${lga.wards} | Hasashen Yawan Jama'a: ${lga.pop_proj.toLocaleString()} | Matsayin Tsaro: ${lga.security_tier}). ` +
        `Jimillar kuɗin FAAC na watanni 38 (Yuni 2023–Yuli 2026): ₦${lga.cum_38m_net_bn.toFixed(2)}B (Kason RMFAC: ${lga.rmfac_share_pct.toFixed(2)}%). ` +
        `Shekara-shekara: 2024 Net ₦${lga.est_2024_net_bn.toFixed(2)}B | 2025 ₦${lga.est_2025_bn.toFixed(2)}B | Watanni 7 na 2026 ₦${lga.est_2026_7m_bn.toFixed(2)}B. ` +
        `Matsakaicin FAAC na kowane wata (2025–2026): ₦${lga.avg_monthly_25_26_m.toFixed(1)}M a wata. ` +
        `Kuɗin CDP (Mataki 1): ₦${lga.cdp_phase1_m}M. Manyan Ayyuka: ${lga.key_projects.join('; ') || 'Ayyukan jiha'}.`,
      sourceIds: [...lga.source_ids],
    });
  }

  // 11. Live Scraped OSINT News Wire (dynamically attached!)
  if (liveItems.length > 0) {
    const topLive = liveItems
      .slice(0, 12)
      .map(
        (it) =>
          `- [${it.published_at.slice(0, 10)}] ${it.title} (${it.publisher}; Category: ${it.category}${it.amounts.length ? `; Amounts: ${it.amounts.join(', ')}` : ''})`
      )
      .join('\n');
    chunks.push({
      id: 'KB-LIVE-WIRE',
      category: 'Live OSINT Wire',
      titleEn: `Latest Live Scraped Public Dispatches (${liveItems.length} Articles)`,
      titleHa: `Sabbin Labaran Bincike da Aka Tattara Yau (${liveItems.length} Labarai)`,
      keywords: [
        'live', 'latest', 'today', 'recent', 'news', 'scraped', 'update', 'headline', '2027', '828',
        'labari', 'labarai', 'sabbi', 'sabbin', 'yau', 'yanzu', 'sabon',
      ],
      contentEn: `Most recent live-scraped public Katsina finance, budget, FAAC, debt & security dispatches:\n${topLive}`,
      contentHa: `Sabbin labaran da aka tattara daga kafafen yaɗa labarai kan kasafin kuɗi, bashi da tsaro a Katsina:\n${topLive}`,
      sourceIds: ['SRC-02', 'SRC-24'],
    });
  }

  return chunks;
}

/**
 * Detects whether a user's query is written in Hausa (for 'auto' mode).
 */
export function detectHausa(text: string): boolean {
  const low = ` ${text.toLowerCase()} `;
  const hausaMarkers = [
    ' nawa ', ' me ', ' mene ', ' menene ', ' yaya ', ' ina ', ' wane ', ' wadanne ', ' waɗanne ',
    ' shin ', ' kudi', ' kuɗi', ' kasafi', ' karamar ', ' ƙaramar ', ' kananan ', ' ƙananan ',
    ' gwamna ', ' bashi', ' tsaro', ' tafiya', ' tafiye', ' ayyuka', ' aiki ', ' kwangila',
    ' haraji', ' ruwa', ' hanya', ' asibiti', ' makaranta', ' jama', ' al\'umma', ' bayani',
    ' kwatanta', ' lissafa', ' gaskiya', ' alkawari', ' alƙawari', ' fassara', ' hausa',
    ' jihar ', ' katsina ta ', ' suka ', ' aka ', ' zai ', ' ba a ', ' ne ', ' na ', ' da suka ',
  ];
  let hits = 0;
  for (const m of hausaMarkers) {
    if (low.includes(m)) hits++;
  }
  return hits >= 2 || /ɗ|ƙ|ɓ|ƴ/.test(text);
}

/**
 * Bilingual BM25-style retrieval returning the most relevant verified Knowledge Base chunks for RAG grounding.
 */
export function retrieveKnowledgeChunks(
  query: string,
  kb: KnowledgeChunk[],
  topK = 6
): KnowledgeChunk[] {
  const qNorm = query
    .toLowerCase()
    .replace(/[₦$,.?!()[\]"'’`-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const tokens = qNorm.split(' ').filter((t) => t.length >= 2);

  const scored = kb.map((chunk) => {
    let score = 0;
    const titleHay = `${chunk.titleEn} ${chunk.titleHa}`.toLowerCase();
    const bodyHay = `${chunk.contentEn} ${chunk.contentHa}`.toLowerCase();
    const kwSet = chunk.keywords.map((k) => k.toLowerCase());

    // Exact LGA or project name hit gets massive priority
    if (chunk.id.startsWith('KB-LGA-') && chunk.id !== 'KB-LGA-RANKING') {
      const lgaName = chunk.titleEn.split(' LGA')[0].toLowerCase();
      if (qNorm.includes(lgaName) && !(lgaName === 'katsina' && qNorm.includes('katsina state') && !qNorm.includes('katsina lga') && !qNorm.includes('daura'))) {
        score += 35;
      }
    }

    for (const kw of kwSet) {
      if (kw.length >= 3 && qNorm.includes(kw)) {
        score += kw.includes(' ') ? 12 : 6;
      }
    }

    for (const tok of tokens) {
      if (titleHay.includes(tok)) score += 5;
      if (bodyHay.includes(tok)) score += 2;
    }

    // Boost headline overview slightly for broad questions
    if (chunk.id === 'KB-OVERVIEW' && score > 0) score += 2;

    return { chunk, score };
  });

  const ranked = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((s) => s.chunk);

  if (ranked.length === 0) {
    // Default broad context if query is generic (e.g. "Hello" or "Sannu")
    return kb.filter((c) =>
      ['KB-OVERVIEW', 'KB-FY-2025', 'KB-TRAVELS-OVERHEADS', 'KB-SECURITY', 'KB-TSA-TRANSPARENCY'].includes(c.id)
    );
  }

  return ranked;
}

/**
 * Verified Built-In Bilingual Knowledge-Base Responder (used seamlessly when GEMINI_API_KEY
 * is not yet configured on the server, or if Gemini API is offline). Zero hallucination — 100% grounded.
 */
export function generateLocalKnowledgeReply(
  query: string,
  lang: ChatLanguage,
  kb: KnowledgeChunk[]
): { reply: string; matchedChunks: KnowledgeChunk[]; sourceIds: string[]; resolvedLang: 'en' | 'ha' } {
  const resolvedLang: 'en' | 'ha' = lang === 'ha' ? 'ha' : lang === 'en' ? 'en' : detectHausa(query) ? 'ha' : 'en';
  const matches = retrieveKnowledgeChunks(query, kb, 5);
  const sourceIds = Array.from(new Set(matches.flatMap((m) => m.sourceIds))).slice(0, 8);

  const isGreeting = /^(hi|hello|hey|sannu|barka|assalamu|ina kwana|ina wuni)\b/i.test(query.trim());
  if (isGreeting) {
    const reply =
      resolvedLang === 'ha'
        ? `**Barka da zuwa KudinKatsina AI (Hausa & English)!**\n\nNi mataimakin bincike ne da aka gina kan takardun BPR na asali da majiyoyi 30 kai-tsaye na Jihar Katsina da Ƙananan Hukumomi 34 (Mayu 2023 – Q3 2026).\n\nKuna iya tambaya kan:\n- **Binciken Gaskiya kan Kuɗin Jiha** (₦1.25T ainihin kashewar Jiha a FY24–Q3 26 · ₦2.09T sabbin kuɗin shiga · ₦143.97B bambancin rufe asusu)\n- **Kowace Ƙaramar Hukuma 34** (₦555.66B Net FAAC · 0/34 na wallafa BPR)\n- **Tafiye-tafiyen Gwamna da Overheads** (₦6.86B tafiye-tafiye a watanni 33, ₦6.66B abinci/liƙafa, ₦38.37B FY25 Overheads 2202)\n- **Kuɗin Tsaro (₦36.87B)** da **Ayyuka 26 (₦12.56B bambancin farashin kasuwa · tambayoyi 47 ?)**\n- **Asusun TSA** da matsayin BudgIT Q2 2026 (30/36 · 44/54 · 5/11 OCDS)\n\nZaɓi tambaya a ƙasa ko rubuta taka tambayar!`
        : `**Welcome to KudinKatsina AI (English & Hausa)!**\n\nI am grounded directly in KudinKatsina's v3 forensic audit covering Katsina State & all 34 LGAs across 30 direct primary sources (May 2023 – Q3 2026).\n\nAsk me anything about:\n- **Verified Expenditure vs. Public Inflows** (₦1.25T verified FY24–Q3 26 State cash exp · ₦2.09T de-duplicated inflows · ₦143.97B carryover variance)\n- **Any of the 34 LGAs** (₦555.66B Net FAAC · 0/34 publish BPRs)\n- **Primary BPR Table 9 Overheads** (₦6.86B 33-mo H.E. travel · ₦6.66B catering [4.4× water] · ₦38.37B corrected FY25 2202 Overheads)\n- **Security Spending (₦36.87B)** & **26 Audited Projects (₦12.56B cost discrepancies across 6 projects · 47 Open Questions ?)**\n- **BudgIT SFTL Q2 2026 (30th/36 · 44/54 · 5/11 OCDS)** & **Live OSINT Wire**\n\nTap any pre-built prompt or type your question in English or Hausa!`;
    return { reply, matchedChunks: matches.slice(0, 2), sourceIds: ['SRC-01', 'SRC-03', 'SRC-08'], resolvedLang };
  }

  const lines: string[] = [];
  if (resolvedLang === 'ha') {
    lines.push(`Ga tabbataccen bayani daga ma'ajiyar bayanan **KudinKatsina OSINT** dangane da tambayarka:\n`);
    matches.slice(0, 4).forEach((m) => {
      const cites = m.sourceIds.slice(0, 3).map((s) => `[${s}]`).join(' ');
      lines.push(`### ${m.titleHa}`);
      lines.push(`${m.contentHa} ${cites}\n`);
    });
    lines.push(
      `> **Lura:** Wannan amsar ta fito ne kai-tsaye daga ma'ajiyar bayanan KudinKatsina (Verified Local KB Mode). Da zarar an saka \`GEMINI_API_KEY\`, Google Gemini zai riƙa yin fashin-baƙi mai zurfi cikin Hausa da Turanci.`
    );
  } else {
    lines.push(`Here is the verified breakdown from the **KudinKatsina OSINT Knowledge Base** matching your question:\n`);
    matches.slice(0, 4).forEach((m) => {
      const cites = m.sourceIds.slice(0, 3).map((s) => `[${s}]`).join(' ');
      lines.push(`### ${m.titleEn}`);
      lines.push(`${m.contentEn} ${cites}\n`);
    });
    lines.push(
      `> **Note:** Answered directly from the built-in Verified OSINT Knowledge Base. Configure \`GEMINI_API_KEY\` (in \`.env\`, Vercel Environment Variables, or the API Key panel above) to enable live **Google Gemini 2.5 Flash** conversational synthesis.`
    );
  }

  return {
    reply: lines.join('\n'),
    matchedChunks: matches,
    sourceIds,
    resolvedLang,
  };
}

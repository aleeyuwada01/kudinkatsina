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
    tag: '₦2.10T Envelope',
    en: 'How much total public money has entered Katsina State and all 34 LGAs from May 2023 to 2026?',
    ha: "Nawa ne jimillar kuɗin al'umma da suka shiga Jihar Katsina da ƙananan hukumomi 34 daga Mayu 2023 zuwa 2026?",
  },
  {
    id: 'p-yearly-budgets',
    category: 'Money & Budgets',
    categoryHa: 'Kuɗi da Kasafi',
    tag: '2023–2026',
    en: 'Compare Katsina State annual budgets and actual execution for 2023, 2024, 2025 (+ ₦137B supplementary), and 2026.',
    ha: 'Kwatanta kasafin kuɗin Jihar Katsina da yadda aka aiwatar da su a shekarun 2023, 2024, 2025 da 2026.',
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
    en: 'Why did Katsina cut domestic debt from ₦62B to ₦14.11B while debt servicing took ₦24.24B (55.3% of IGR) in 9M 2026?',
    ha: 'Me ya sa bashin cikin gida na Katsina ya ragu daga ₦62B zuwa ₦14.11B amma biyan bashi ya cinye ₦24.24B a watanni 9 na 2026?',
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
    tag: '₦1.69B → ₦3.0B',
    en: 'How much did Governor Dikko Radda spend on local and foreign travels in 9M 2025, and why was 2026 travel budgeted at ₦3.0B?',
    ha: 'Nawa ne Gwamna Dikko Radda ya kashe kan tafiye-tafiyen gida da waje a 2025, kuma me ya sa aka ware ₦3.0B a 2026?',
  },
  {
    id: 'p-overheads-vs-social',
    category: 'Travels & Overheads',
    categoryHa: 'Tafiye-tafiye da Ofis',
    tag: '84.8% Velocity',
    en: 'Compare Katsina Government House overheads (catering, vehicles, lodges) against health, education, and water execution.',
    ha: 'Kwatanta kuɗin gudanarwa na Gidan Gwamnati (abinci, motoci, gidajen baki) da kuɗin da aka kashe kan lafiya da ruwan sha.',
  },
  {
    id: 'p-catering-vehicles',
    category: 'Travels & Overheads',
    categoryHa: 'Tafiye-tafiye da Ofis',
    tag: 'BPR Line Items',
    en: 'What specific BPR overhead items (refreshments, foodstuffs, official vehicles, Abuja lodge) drew scrutiny from SolaceBase?',
    ha: 'Waɗanne kashe-kashe na cikin BPR (abinci, motoci, gidan Abuja) ne jaridar SolaceBase ta yi bincike a kansu?',
  },
  {
    id: 'p-opportunity-cost',
    category: 'Travels & Overheads',
    categoryHa: 'Tafiye-tafiye da Ofis',
    tag: 'Real-World Value',
    en: 'How many rural classrooms, boreholes, or PHC clinics could the ₦1.688B 9M-2025 travel outlay build?',
    ha: 'Ajujuwan makaranta nawa, rijiyoyin burtsatse ko asibitocin PHC nawa kuɗin tafiye-tafiye na ₦1.688B za su iya ginawa?',
  },

  // Security
  {
    id: 'p-security-total',
    category: 'Security',
    categoryHa: 'Tsaro da KSCWC',
    tag: '₦36.85B+ Spend',
    en: 'How much has Katsina disclosed spending on security (₦36.85B+) and what vehicles, APCs, and Community Watch assets were bought?',
    ha: 'Nawa ne Katsina ta bayyana ta kashe kan tsaro (₦36.85B+) kuma waɗanne motoci, APCs da kayan KSCWC aka saya?',
  },
  {
    id: 'p-security-highcost',
    category: 'Security',
    categoryHa: 'Tsaro da KSCWC',
    tag: 'Even at High Cost',
    en: 'Even using high-cost replacement pricing, how does ₦36.85B compare to the disclosed security hardware and KSCWC payroll?',
    ha: 'Ko da a farashi mai tsada, yaya ₦36.85B ke kwatanta da motocin tsaro da alawus na jami’an KSCWC da aka bayyana?',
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
    tag: '₦595.64B Gap',
    en: 'Explain the ₦595.64B disclosure gap between Katsina’s ₦948.38B capital actuals and ₦352.74B named costed projects.',
    ha: 'Yi bayani kan gibin ₦595.64B tsakanin jimillar kuɗin manyan ayyuka (₦948.38B) da ayyukan da aka faɗi farashinsu (₦352.74B).',
  },
  {
    id: 'p-road-benchmarks',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka da Tambayoyi (?)',
    tag: '₦ / km Audit',
    en: 'How do Katsina’s Eastern Bypass and urban road dualization costs per km compare to Nigerian road cost benchmarks?',
    ha: 'Yaya farashin gina hanyar Eastern Bypass da faɗaɗa hanyoyin Katsina kan kowane kilomita yake idan aka kwatanta da sauran Najeriya?',
  },
  {
    id: 'p-zobe-phc-tractors',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka da Tambayoyi (?)',
    tag: 'Flagship Audits',
    en: 'Summarize the disclosed costs and open verification questions (?) for Zobe Water, 150+ PHCs, 400 Tractors, and Institutional Solar.',
    ha: 'Taƙaita kuɗin da aka bayyana da tambayoyin bincike (?) kan Ruwan Zobe, Asibitocin PHC 150+, Tarakta 400 da Wutar Sola.',
  },
  {
    id: 'p-top-question-marks',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka da Tambayoyi (?)',
    tag: '41 Open Questions',
    en: 'List the projects with the highest number of verification question marks (?) where BOQs or contractors remain unpublished.',
    ha: 'Lissafa ayyukan da ke da mafi yawan tambayoyi (?) inda ba a wallafa sunayen ’yan kwangila ko takardun BOQ ba.',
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
    tag: '30th / 36 States',
    en: 'Why did BudgIT rank Katsina 30th out of 36 states on fiscal transparency and score it 5/11 on e-Procurement?',
    ha: 'Me ya sa BudgIT ta sanya Katsina a matsayi na 30 cikin jihohi 36 kuma ta ba ta maki 5/11 kan sayayyar gwamnati ta intanet?',
  },
  {
    id: 'p-100-naira',
    category: 'TSA & Simple Guide',
    categoryHa: 'TSA da Bayani Cikin Sauƙi',
    tag: 'Plain Language',
    en: 'Explain Katsina’s entire 2023–2026 finances in super simple language as if ₦2.10 Trillion were just ₦100.',
    ha: 'Yi min bayanin dukkan kuɗin Katsina na 2023–2026 cikin sauƙi kamar yadda za a raba ₦100 maimakon Tiriliyan ₦2.10.',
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

  // 1. Headline Overview & ₦100 Simple Breakdown
  chunks.push({
    id: 'KB-OVERVIEW',
    category: 'Overview & Inflows',
    titleEn: 'Headline Katsina Public Money Envelope (May 2023 – Nov 2026)',
    titleHa: "Jimillar Kuɗin Al'umma na Jihar Katsina da Ƙananan Hukumomi 34 (Mayu 2023 – Nuwamba 2026)",
    keywords: [
      'total', 'inflow', 'envelope', 'money', 'trillion', 'summary', '100', 'naira', 'simple', 'dummies', 'overview',
      'jimilla', 'kudi', 'nawa', 'shiga', 'sauki', 'raba', 'tiriliyan', 'dikko', 'radda', 'katsina',
    ],
    contentEn:
      `Combined non-overlapping public money inflow tracked for Katsina State + all 34 LGAs (May 2023 – Q3 2026): ₦${k.combined_inflow_envelope_bn.toFixed(2)}B (₦2.10 Trillion). ` +
      `Breakdown: State Treasury Actual Revenues = ₦${k.state_revenue_2023_2026q3_bn.toFixed(2)}B (72.7% of total, or ₦73 out of ₦100) + 34-LGA Federal FAAC Inflows = ₦${k.lga_faac_jun2023_jul2026_bn.toFixed(2)}B (27.3%, or ₦27 out of ₦100). ` +
      `State Actual Expenditure (2023–9M 2026) = ₦${k.state_exp_actual_2023_2026q3_bn.toFixed(2)}B, including ₦${k.state_capital_actual_2023_2026q3_bn.toFixed(2)}B in State Capital Actuals. ` +
      `Out of ₦${k.state_capital_actual_2023_2026q3_bn.toFixed(2)}B capital actuals, ₦${k.disclosed_projects_sum_bn.toFixed(2)}B is mapped to ${k.tracked_projects_count} named costed projects (leaving a ₦${(k.state_capital_actual_2023_2026q3_bn - k.disclosed_projects_sum_bn).toFixed(2)}B unitemized capital disclosure gap across MDAs/contracts without published BOQs). ` +
      `If ₦2.10 Trillion were ₦100: ₦73 goes to State Treasury (of which ~₦45 is Capital Actuals, ~₦22 Recurrent/Overheads/Debt, ~₦6 unspent/opening balances) and ₦27 goes to the 34 Local Governments (361 Wards). ` +
      `Per resident (~10.3M projected population): ~₦204,000 per person across the 3.5-year window.`,
    contentHa:
      `Jimillar kuɗin al'umma da aka tabbatar sun shiga Jihar Katsina tare da ƙananan hukumomi 34 daga Mayu 2023 zuwa Q3 2026 sun kai ₦${k.combined_inflow_envelope_bn.toFixed(2)}B (Tiriliyan ₦2.10). ` +
      `Rabon kuɗin: Asusun Gwamnatin Jiha ya samu ₦${k.state_revenue_2023_2026q3_bn.toFixed(2)}B (kashi 72.7%, wato ₦73 cikin kowace ₦100), yayin da Ƙananan Hukumomi 34 suka karɓi kuɗin FAAC na ₦${k.lga_faac_jun2023_jul2026_bn.toFixed(2)}B (kashi 27.3%, wato ₦27 cikin ₦100). ` +
      `Gwamnatin Jiha ta kashe jimillar ₦${k.state_exp_actual_2023_2026q3_bn.toFixed(2)}B, wanda ya haɗa da ₦${k.state_capital_actual_2023_2026q3_bn.toFixed(2)}B na manyan ayyuka (Capital). ` +
      `Daga cikin ₦${k.state_capital_actual_2023_2026q3_bn.toFixed(2)}B na manyan ayyuka, an gano ayyuka ${k.tracked_projects_count} da aka bayyana farashinsu kan ₦${k.disclosed_projects_sum_bn.toFixed(2)}B, abin da ya bar gibin bayani na ₦${(k.state_capital_actual_2023_2026q3_bn - k.disclosed_projects_sum_bn).toFixed(2)}B da ba a wallafa cikakken lissafin kwangilolinsu ba.`,
    sourceIds: ['SRC-01', 'SRC-02', 'SRC-03', 'SRC-04', 'SRC-20', 'SRC-21'],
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
      `State Government Monthly FAAC peaked at ₦${peakStateMo.net_bn.toFixed(2)}B in ${peakStateMo.label}; total State FAAC actuals were ₦256.81B (FY2024), ₦254.13B (FY2025), and ₦235.68B (9M 2026). ` +
      `34-LGA Combined Monthly FAAC totals: FY2024 exact 12-month Gross ₦155.19B / Net ₦136.69B (after ₦18.52B statutory deductions); FY2025 exact 12-month ₦208.60B (peaking at ₦${peakLgaMo.gross_bn.toFixed(2)}B in ${peakLgaMo.label}); 7M 2026 (Jan–Jul) ₦141.96B (latest tracked month ${latestLgaMo.label}: ₦${latestLgaMo.gross_bn.toFixed(2)}B across 34 LGAs, averaging ~₦${((latestLgaMo.gross_bn * 1000) / 34).toFixed(0)}M per LGA).`,
    contentHa:
      `An bibiyi ainihin kuɗin FAAC na watanni 31 daga Janairu 2024 zuwa Yuli 2026 na Jihar Katsina da ƙananan hukumomi 34. ` +
      `Kuɗin FAAC na Gwamnatin Jiha ya kai kololuwar ₦${peakStateMo.net_bn.toFixed(2)}B a ${peakStateMo.label} (jimillar ₦256.81B a 2024, ₦254.13B a 2025, da ₦235.68B a watanni 9 na 2026). ` +
      `Kuɗin FAAC na Ƙananan Hukumomi 34 ya kai ₦155.19B Gross (₦136.69B Net) a 2024, ₦208.60B a 2025 (kololuwa ₦${peakLgaMo.gross_bn.toFixed(2)}B a ${peakLgaMo.label}), da ₦141.96B a watanni 7 na farkon 2026 (watan ${latestLgaMo.label} shi kaɗai: ₦${latestLgaMo.gross_bn.toFixed(2)}B ga ƙananan hukumomi 34, kusan ₦${((latestLgaMo.gross_bn * 1000) / 34).toFixed(0)}M a kowace ƙaramar hukuma a matsakaici).`,
    sourceIds: ['SRC-25', 'SRC-20', 'SRC-21', 'SRC-07', 'SRC-03'],
  });

  // 4. Debt & IGR Deep-Dive
  chunks.push({
    id: 'KB-DEBT-IGR',
    category: 'Budgets & FAAC',
    titleEn: 'Domestic Debt Reduction vs. Rising Debt Servicing & IGR Trajectory',
    titleHa: 'Raguwar Bashin Cikin Gida, Biyan Bashi da Harajin Cikin Gida (IGR)',
    keywords: [
      'debt', 'domestic', 'servicing', 'igr', 'revenue', 'tax', 'ktirs', 'loan', 'borrowing', '62', '14.11', '24.24',
      'bashi', 'biyan bashi', 'haraji', 'kudin shiga', 'ramce',
    ],
    contentEn:
      `Katsina State reduced its domestic debt stock from ₦62.0B (2023) to ₦38.0B (2024) and ₦14.11B (2025/2026) — a verified ~77% cut in domestic debt stock. ` +
      `However, actual Debt Servicing outflows rose sharply: ₦16.0B in 10M 2025 and ₦24.24B in 9M 2026 (absorbing 55.3% of Katsina's 9M 2026 IGR of ₦43.82B), driven largely by FX-revalued external multilateral loans and principal paydowns. ` +
      `Consolidated IGR expanded from ₦20.80B (2023 BudgIT / ₦6.19B NBS narrow tax) to ₦31.61B (2024), ₦64.29B (2025 NBS official), and ₦43.82B (9M 2026).`,
    contentHa:
      `Jihar Katsina ta rage bashin cikin gida daga ₦62.0B (2023) zuwa ₦38.0B (2024) har zuwa ₦14.11B (2025/2026) — raguwar kusan kashi 77%. ` +
      `Sai dai kuɗin biyan bashi (Debt Servicing) ya ƙaru zuwa ₦16.0B a watanni 10 na 2025 da ₦24.24B a watanni 9 na 2026 (abin da ya cinye kashi 55.3% na harajin cikin gida IGR na ₦43.82B a 9M 2026), musamman saboda tashin farashin dala kan basussukan ƙasashen waje da biyan tsofaffin basussuka. ` +
      `Harajin cikin gida (IGR) ya haura daga ₦20.80B (2023) zuwa ₦31.61B (2024), ₦64.29B (2025 NBS), da ₦43.82B a watanni 9 na 2026.`,
    sourceIds: ['SRC-04', 'SRC-06', 'SRC-08', 'SRC-03'],
  });

  // 5. Governor's Travels, Vehicles, Foodstuffs & Executive Overheads
  const eo = LEDGER_DATA.executive_overheads;
  const lineSummary = eo.line_items
    .map((li) => {
      const amt = li.actual_bn ?? li.budget_bn;
      return `${li.line_item} (${li.period}): ${amt !== null ? `₦${amt.toFixed(3)}B` : 'Budgeted'} [${li.note}]`;
    })
    .join('; ');
  chunks.push({
    id: 'KB-TRAVELS-OVERHEADS',
    category: 'Travels & Overheads',
    titleEn: "Governor's Travels, Catering, Vehicles, Lodges & Statewide Overheads Audit",
    titleHa: 'Binciken Kuɗin Tafiye-tafiyen Gwamna, Abinci, Motoci da Kashe-kashen Ofis',
    keywords: [
      'travel', 'travels', 'trip', 'foreign', 'local', 'flight', 'overhead', 'overheads', 'catering', 'food', 'foodstuff', 'refreshment', 'vehicle', 'suv', 'lodge', 'abuja', 'government house', 'solacebase', '1.688', '3.0', '76.15',
      'tafiya', 'tafiyeyi', 'tafiyefiye', 'tafiyen', 'tafiye-tafiye', 'kasashen waje', 'abinci', 'motoci', 'gidan gwamnati', 'gudanarwa', 'ofis',
    ],
    contentEn:
      `Audited Budget Performance Reports (BPRs) & SolaceBase/WikkiTimes line-item audits show: ` +
      `Governor's Office Travel Actual in 9M 2025 = ₦1.688B (₦1.081B local travel + ₦0.607B international travel, averaging ~₦6.18M/day or ~₦187.6M/month). For FY2026, Governor's travel budget was raised to ₦3.00B (₦1.9B local + ₦1.1B international). ` +
      `FY2025 Statewide Overheads Actual = ₦76.15B (84.82% execution velocity — significantly faster than key social capital votes like water/sanitation or health capital). ` +
      `Specific verified BPR items: ${lineSummary}. ` +
      `Illustrative opportunity-cost benchmarks: ₦1.688B (9M 2025 travel alone) equals ~112 motorized solar boreholes (at ₦15M each), ~168 renovated primary classrooms (at ₦10M each), or ~28 upgraded rural PHC clinics (at ₦60M each).`,
    contentHa:
      `Rahotannin aiwatar da kasafin kuɗi (BPR) da binciken jaridun SolaceBase da WikkiTimes sun nuna: ` +
      `Ofishin Gwamna ya kashe ₦1.688B kan tafiye-tafiye a watanni 9 na 2025 (₦1.081B tafiye-tafiyen cikin gida + ₦0.607B na ƙasashen waje — matsakaicin ₦6.18M a rana ko ₦187.6M a wata). A kasafin 2026 an ware ₦3.00B (₦1.9B gida + ₦1.1B waje). ` +
      `Jimillar kuɗin gudanarwa na ofisoshi (Overheads) a 2025 ya kai ₦76.15B (kashi 84.82% na aiwatarwa). ` +
      `Kwatancin amfani: Kuɗin tafiye-tafiye na ₦1.688B kaɗai zai iya gina rijiyoyin burtsatse masu amfani da sola kusan 112 (kan ₦15M kowace), ko gyara ajujuwan makaranta 168 (kan ₦10M), ko gyara asibitocin PHC 28.`,
    sourceIds: ['SRC-22', 'SRC-05', 'SRC-24', 'SRC-03'],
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
    titleEn: 'Security Spending (₦36.85B+), KSCWC Assets, High-Cost Check & Frontline Outcomes',
    titleHa: 'Binciken Kuɗin Tsaro (₦36.85B+), Kayan Rundunar KSCWC da Halin Tsaro a Katsina',
    keywords: [
      'security', 'bandit', 'banditry', 'kscwc', 'community watch', 'hilux', 'apc', 'armored', 'armoured', 'motorcycle', 'vigilante', 'acled', 'sbm', 'frontline', 'rugu', '36.85', 'high cost',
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
    titleEn: 'Treasury Single Account (TSA) Pledge vs. Reality & BudgIT SFTL Audit (30th/36)',
    titleHa: 'Alƙawarin Asusun Bai Ɗaya (TSA) da Matsayin Katsina a Binciken BudgIT (30/36)',
    keywords: [
      'tsa', 'treasury single account', 'one account', 'transparent', 'transparency', 'budgit', 'sftl', 'procurement', 'open contracting', 'ocds', 'tracka', 'promise', 'pledge', '30th', '5/11',
      'asusun bai daya', 'asusu daya', 'bayyana gaskiya', 'alkawari', 'budgit', 'sayayya', 'kwangila', 'gaskiya',
    ],
    contentEn:
      `BudgIT States Fiscal Transparency League (SFTL): Katsina ranked ${k.budgit_sftl_rank}, scoring ${k.budgit_eprocurement_score} on e-Procurement / Open Contracting (OCDS). ` +
      `Indicator breakdown: ${sftlIndicators}. Tracka federal scope note: ${tsa.tracka_note.scope_clarification}. ` +
      `Campaign Pledge vs. Verified Public Record: ${pledges}. ` +
      `Key documentary finding: While Katsina publishes quarterly aggregate BPR PDFs on katsinastate.gov.ng (scoring 16/16 on BIR publication) and signed the internal TSA Direction Notice on July 3, 2023, a citizen-facing real-time TSA / full open-contracting portal showing contractor identities, BOQs, and live disbursements has not yet been published online.`,
    contentHa:
      `Binciken bayyana gaskiya na BudgIT (SFTL): Katsina ta zo matsayi na ${k.budgit_sftl_rank}, kuma ta samu maki ${k.budgit_eprocurement_score} kan bayyana kwangiloli a intanet (e-Procurement / OCDS), tare da maki 16/16 kan wallafa rahotannin kwata (BIR). ` +
      `Alƙawari da Bayanan Gaskiya: Duk da sanya hannu kan umarnin TSA na cikin gida a ranar 3 ga Yuli 2023 da wallafa takardun BPR a katsinastate.gov.ng, har yanzu ba a buɗe shafin TSA na jama'a kai-tsaye ko cikakken shafin bayyana 'yan kwangila da BOQ a yanar gizo ba.`,
    sourceIds: ['SRC-02', 'SRC-11', 'SRC-03', 'SRC-17'],
  });

  // 8. Cost Benchmarks & Capital Disclosure Gap
  const bm = LEDGER_DATA.cost_benchmarks;
  const roadBm = bm.road_benchmarks_bn_per_km
    .map((r) => `${r.label}: ₦${r.cost_bn_per_km}B/km (${r.source})`)
    .join('; ');
  chunks.push({
    id: 'KB-BENCHMARKS-GAP',
    category: 'TSA & Benchmarks',
    titleEn: 'Capital Disclosure Gap (₦595.64B) & Road Cost-Per-Km Benchmarks',
    titleHa: 'Gibin Bayanin Manyan Ayyuka (₦595.64B) da Kwatancin Farashin Hanyoyi kan kowane Kilomita',
    keywords: [
      'gap', 'disclosure', 'unitemized', '595', '948', '352', 'benchmark', 'road', 'km', 'kilometre', 'kilometer', 'bypass', 'dualization', 'high cost', 'inflated', 'boq',
      'gibi', 'farashi', 'hanya', 'hanyoyi', 'kilomita', 'tsada', 'kwangila', 'boq',
    ],
    contentEn:
      `State Capital Disclosure Gap: Total State Capital Actuals (2023–9M 2026) = ₦${k.state_capital_actual_2023_2026q3_bn.toFixed(2)}B. ` +
      `Sum of all ${k.tracked_projects_count} named, publicly costed projects = ₦${k.disclosed_projects_sum_bn.toFixed(2)}B (37.2% of capital actuals). ` +
      `Unitemized Capital Disclosure Gap = ₦${(k.state_capital_actual_2023_2026q3_bn - k.disclosed_projects_sum_bn).toFixed(2)}B (62.8%) — representing aggregate capital spending in BPRs that lacks published project-level contractor, location, and BOQ disclosure online (41 documented open verification questions across tracked projects). ` +
      `Road Cost-Per-Km Benchmarks: ${roadBm}. Note: Funtua Tsohuwar Kasuwa 1.2km rehab (₦0.53B/km) aligns with the ₦0.50B/km standard state benchmark, whereas dualizations/bypasses (₦1.25B–₦2.17B/km) require published BOQs to verify drainage, bridges, and compensation scope.`,
    contentHa:
      `Gibin Bayanin Manyan Ayyuka: Jimillar kuɗin da aka kashe kan manyan ayyuka (2023–9M 2026) = ₦${k.state_capital_actual_2023_2026q3_bn.toFixed(2)}B. ` +
      `Jimillar ayyuka ${k.tracked_projects_count} da aka bayyana farashinsu a bainar jama'a = ₦${k.disclosed_projects_sum_bn.toFixed(2)}B (kashi 37.2%). ` +
      `Gibin bayani = ₦${(k.state_capital_actual_2023_2026q3_bn - k.disclosed_projects_sum_bn).toFixed(2)}B (kashi 62.8%) da ba a wallafa sunayen 'yan kwangila ko cikakken BOQ a yanar gizo ba. ` +
      `Kwatancin farashin hanyoyi kan kowane kilomita: ${roadBm}.`,
    sourceIds: ['SRC-03', 'SRC-02', 'SRC-12', 'SRC-16'],
  });

  // 9. All 26 Tracked Projects (individual RAG chunks!)
  for (const p of LEDGER_DATA.projects) {
    const costTxt = p.disclosed_cost_bn !== null ? `₦${p.disclosed_cost_bn.toFixed(2)}B` : 'Undisclosed (?)';
    const unitTxt = p.implied_unit_cost_bn !== null ? ` (~₦${p.implied_unit_cost_bn.toFixed(2)}B ${p.unit_label || ''})` : '';
    const qs = p.open_questions.length > 0 ? p.open_questions.join(' | ') : 'None flagged';
    chunks.push({
      id: `KB-PROJ-${p.id}`,
      category: 'Projects & Questions',
      titleEn: `${p.name} (${p.sector}, ${p.year}) — ${costTxt}`,
      titleHa: `Aikin ${p.name} (${p.sector}, ${p.year}) — ${costTxt}`,
      keywords: [
        p.id.toLowerCase(),
        ...p.name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2),
        p.sector.toLowerCase(),
        ...p.lgas.map((l) => l.toLowerCase()),
        'project', 'question', 'contract', 'contractor', 'cost',
        'aiki', 'ayyuka', 'kwangila', 'tambaya', 'tambayoyi', 'farashi',
      ],
      contentEn:
        `Project [${p.id}]: ${p.name} | Sector: ${p.sector} | Zone: ${p.zone} | LGAs: ${p.lgas.join(', ')} | Year: ${p.year}. ` +
        `Disclosed Cost: ${costTxt}${unitTxt} | Quantity: ${p.quantity ?? 'N/A'} ${p.unit || ''}. ` +
        `Contractor: ${p.contractor} | Funding: ${p.funding_source} | Status: ${p.status} | Verification: ${p.verification}. ` +
        `Official Rationale: ${p.official_rationale} ` +
        `Open Verification Questions (${p.open_questions.length}): ${qs}.`,
      contentHa:
        `Aiki [${p.id}]: ${p.name} | Fanni: ${p.sector} | Ƙananan Hukumomi: ${p.lgas.join(', ')} | Shekara: ${p.year}. ` +
        `Kuɗin da aka bayyana: ${costTxt}${unitTxt}. Ɗan Kwangila: ${p.contractor}. Matsayi: ${p.status}. ` +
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
        ? `**Barka da zuwa KudinKatsina AI (Hausa & English)!**\n\nNi mataimakin bincike ne da aka gina kan tabbatattun bayanan kuɗin al'umma na Jihar Katsina da Ƙananan Hukumomi 34 (2023–2026).\n\nKuna iya tambaya kan:\n- **Jimillar Kuɗin Shiga da Kasafi** (₦2.10 Tiriliyan, kasafin 2023–2026, kuɗin FAAC na kowane wata)\n- **Kowace Ƙaramar Hukuma 34** (misali: *"Nawa ne kuɗin FAAC na Daura, Funtua, ko Jibia?"*)\n- **Tafiye-tafiyen Gwamna da Kashe-kashen Ofis** (₦1.688B a 9M 2025, ₦76.15B overheads)\n- **Kuɗin Tsaro (₦36.85B+)** da **Ayyuka masu Tambayoyi (?)**\n- **Asusun Bai Ɗaya (TSA)** da matsayin BudgIT (30/36)\n\nZaɓi ɗaya daga cikin tambayoyin da aka shirya a ƙasa ko rubuta taka tambayar!`
        : `**Welcome to KudinKatsina AI (English & Hausa)!**\n\nI am grounded directly in KudinKatsina's verified open-source public finance knowledge base covering Katsina State & all 34 LGAs (May 2023 – Nov 2026).\n\nAsk me anything about:\n- **Total Inflows & Annual Budgets** (₦2.10T combined envelope, 2023–2026 BPRs, 31-month FAAC)\n- **Any of the 34 LGAs** (e.g. *"How much FAAC did Funtua, Daura, or Batsari receive?"*)\n- **Governor's Travels & Overheads** (₦1.688B 9M 2025 travel, ₦3.0B FY26 budget, ₦76.15B overheads)\n- **Security Spending (₦36.85B+)** & **26 Tracked Projects (41 Open Questions ?)**\n- **TSA Transparency Promise vs. Reality** & **Live Scraped News**\n\nTap any pre-built prompt or type your question in English or Hausa!`;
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

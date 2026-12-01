import { LEDGER_DATA } from './ledgerData';
import { INEC_2027_ELECTIONS } from './dailyDecideCards';
import { buildLgaInsight, UNIT_COSTS_M } from '../utils/lgaInsights';
import {
  detectHausa,
  generateLocalKnowledgeReply,
  PREBUILT_PROMPTS,
  type ChatLanguage,
  type KnowledgeChunk,
} from './knowledgeBase';

export type PromptCategory =
  | 'All'
  | 'Money & Budgets'
  | '34 LGAs'
  | 'Projects (?)'
  | 'Travels & Overheads'
  | 'Security'
  | '2027 Election & Civic'
  | 'TSA & Simple Guide';

export interface SmartPromptItem {
  id: string;
  category: Exclude<PromptCategory, 'All'>;
  categoryHa: string;
  tag: string;
  en: string;
  ha: string;
  answerEn?: string;
  answerHa?: string;
  sourceIds?: string[];
  followUpsEn?: string[];
  followUpsHa?: string[];
}

export interface SmartOfflineReply {
  reply: string;
  sourceIds: string[];
  matchedChunks: KnowledgeChunk[];
  resolvedLang: 'en' | 'ha';
  followUps: string[];
  matchedPromptId?: string;
}

export const SMART_PROMPT_CATEGORIES: { id: PromptCategory; labelEn: string; labelHa: string }[] = [
  { id: 'All', labelEn: 'All Prompts', labelHa: 'Duka Tambayoyi' },
  { id: 'Money & Budgets', labelEn: 'Money & Budgets', labelHa: 'Kuɗi da Kasafi' },
  { id: '34 LGAs', labelEn: '34 LGAs', labelHa: 'Ƙananan Hukumomi 34' },
  { id: 'Projects (?)', labelEn: '26 Projects (?)', labelHa: 'Ayyuka 26 (?)' },
  { id: 'Travels & Overheads', labelEn: 'Travels & Overheads', labelHa: 'Tafiye-tafiye' },
  { id: 'Security', labelEn: 'Security', labelHa: 'Tsaro' },
  { id: '2027 Election & Civic', labelEn: '2027 Election & FOI', labelHa: 'Zaɓen 2027 da FOI' },
  { id: 'TSA & Simple Guide', labelEn: 'TSA & Simple Guide', labelHa: 'TSA da Bayani' },
];

function buildLgaAnswer(lgaName: string, lang: 'en' | 'ha'): { text: string; sourceIds: string[]; followUps: string[] } {
  const lga = LEDGER_DATA.lgas.find((l) => l.name.toLowerCase() === lgaName.toLowerCase());
  if (!lga) {
    return {
      text: lang === 'ha' ? 'Ba a sami wannan ƙaramar hukumar ba.' : 'Local Government not found in ledger.',
      sourceIds: ['SRC-25'],
      followUps: [],
    };
  }
  const insight = buildLgaInsight(lga);
  const projectListEn =
    insight.projects.length > 0
      ? insight.projects
          .map(
            (p) =>
              `- **${p.name}** (${p.disclosed_cost_bn !== null ? `₦${p.disclosed_cost_bn.toFixed(2)}B` : 'Cost undisclosed'} · ${p.verification})`
          )
          .join('\n')
      : `- **0 individually itemized capital projects** found in published Katsina State BPRs despite receiving **₦${lga.cum_38m_net_bn.toFixed(2)}B** in Abuja FAAC allocations.`;

  const projectListHa =
    insight.projects.length > 0
      ? insight.projects
          .map(
            (p) =>
              `- **${p.name}** (${p.disclosed_cost_bn !== null ? `₦${p.disclosed_cost_bn.toFixed(2)}B` : 'Ba a bayyana kuɗi ba'} · ${p.verification})`
          )
          .join('\n')
      : `- **Babu ayyuka 0 da aka rubuta daki-daki** a rahotannin BPR da aka buga duk da karɓar **₦${lga.cum_38m_net_bn.toFixed(2)}B** daga Abuja.`;

  if (lang === 'ha') {
    return {
      text: [
        `## Ƙaramar Hukumar ${lga.name} (${lga.zone})`,
        `Ga cikakken bayanin kuɗin FAAC da ayyukan **${lga.name} LGA** daga Mayu 2023 zuwa Yuli 2026 [SRC-25] [SRC-21]:`,
        '',
        `- **Jimillar Kuɗin FAAC (Watanni 38):** \`₦${lga.cum_38m_net_bn.toFixed(2)} Biliyan\` (Matsayi na **#${insight.rank} cikin 34** a jihar Katsina)`,
        `- **Matsakaicin Kuɗi a Kowane Wata (2025–2026):** \`₦${lga.avg_monthly_25_26_m.toFixed(1)} Miliyan / wata\``,
        `- **Rabo Ga Kowane Ɗan Gari:** \`~₦${insight.perResidentNgn.toLocaleString()}\` (Yawan jama'a ~${(lga.pop_proj / 1000).toFixed(0)}k · Mazabu **${lga.wards}**)`,
        `- **Shirin CDP (Kashi na 1):** \`₦${lga.cdp_phase1_m}M\` (₦10M a kowace mazaba)`,
        `- **Matsayin Tsaro:** ${lga.security_tier}`,
        '',
        `### Ayyukan da Aka Rubuta a Rahotanni`,
        projectListHa,
        '',
        `### Abin da Kuɗin Zai Iya Ginawa (Misali)`,
        `Kuɗin \`₦${lga.cum_38m_net_bn.toFixed(2)}B\` daidai yake da rijiyoyin burtsatse masu hasken rana **${insight.equivalents.boreholes.toLocaleString()}** (₦${UNIT_COSTS_M.borehole}M kowanne), ko ajujuwan firamare **${insight.equivalents.classrooms.toLocaleString()}** (₦${UNIT_COSTS_M.classroom}M), ko cibiyoyin lafiya **${insight.equivalents.phcs.toLocaleString()}** (₦${UNIT_COSTS_M.phc}M).`,
        '',
        `> **Matakin Ɗan Ƙasa:** 0 cikin ƙananan hukumomi 34 ne ke wallafa kasafin kuɗinsu a yanar gizo. Kuna iya buɗe shafin **Overview → Check My LGA** don sauke takardar **FOI Act 2011** ta kwanaki 7 zuwa ga Ciyaman.`,
      ].join('\n'),
      sourceIds: Array.from(new Set(['SRC-25', 'SRC-21', ...lga.source_ids])).slice(0, 6),
      followUps: [
        `Waɗanne ƙananan hukumomi 13 ne ba su da ayyuka a rubuce?`,
        `Ta yaya zan rubuta takardar FOI zuwa ga Ciyaman?`,
        `Fassara Tiriliyan ₦2.09 na kuɗin shiga kamar ₦100 ne kacal`,
      ],
    };
  }

  return {
    text: [
      `## ${lga.name} Local Government Area (${lga.zone})`,
      `Here is the verified public finance dossier for **${lga.name} LGA** (June 2023 – July 2026 actuals) [SRC-25] [SRC-21]:`,
      '',
      `- **Cumulative Abuja FAAC Inflow (38m):** \`₦${lga.cum_38m_net_bn.toFixed(2)} Billion\` (Ranked **#${insight.rank} of 34** LGAs)`,
      `- **Average Monthly FAAC (2025–2026):** \`₦${lga.avg_monthly_25_26_m.toFixed(1)} Million / month\``,
      `- **Per-Resident Share:** \`~₦${insight.perResidentNgn.toLocaleString()}\` across ~${(lga.pop_proj / 1000).toFixed(0)}k projected residents (**${lga.wards} wards**)`,
      `- **Ward CDP Phase 1 Floor:** \`₦${lga.cdp_phase1_m}M\` (₦10M/ward baseline)`,
      `- **Security Tier:** ${lga.security_tier}`,
      '',
      `### Itemized Projects in Published State Reports`,
      projectListEn,
      '',
      `### Illustrative Civic Purchasing Power`,
      `\`₦${lga.cum_38m_net_bn.toFixed(2)}B\` is equivalent to **${insight.equivalents.boreholes.toLocaleString()} solar boreholes** (₦${UNIT_COSTS_M.borehole}M each), **${insight.equivalents.classrooms.toLocaleString()} primary classrooms** (₦${UNIT_COSTS_M.classroom}M), or **${insight.equivalents.phcs.toLocaleString()} Primary Health Centres** (₦${UNIT_COSTS_M.phc}M).`,
      '',
      `> **Transparency Note:** 0 out of 34 Katsina LGAs publish quarterly budget implementation reports online. Open **Overview → Check My LGA** to generate a ready-to-send 7-day **FOI Act 2011** letter for ${lga.name} Council.`,
    ].join('\n'),
    sourceIds: Array.from(new Set(['SRC-25', 'SRC-21', ...lga.source_ids])).slice(0, 6),
    followUps: [
      'Which 13 Katsina LGAs have zero itemized capital projects?',
      'How do I file a 7-day FOI request to my Local Government Chairman?',
      'Compare Katsina, Daura, and Funtua LGA FAAC allocations',
    ],
  };
}

function buildProjectAnswer(projId: string, lang: 'en' | 'ha'): { text: string; sourceIds: string[]; followUps: string[] } {
  const p = LEDGER_DATA.projects.find((x) => x.id === projId);
  if (!p) {
    return {
      text: lang === 'ha' ? 'Ba a sami wannan aikin ba.' : 'Project not found.',
      sourceIds: ['SRC-03'],
      followUps: [],
    };
  }
  const costTxt = p.disclosed_cost_bn !== null ? `₦${p.disclosed_cost_bn.toFixed(2)} Billion` : 'Not publicly itemized';
  const unitTxt = p.implied_unit_cost_bn !== null ? `₦${p.implied_unit_cost_bn.toFixed(2)}B (${p.unit_label})` : 'Undisclosed';
  const qs = p.open_questions.map((q, i) => `${i + 1}. ${q}`).join('\n');

  if (lang === 'ha') {
    return {
      text: [
        `## ${p.id}: ${p.name}`,
        `Bayanan bincike daga ma'ajiyar **KudinKatsina** (${p.sector} · ${p.zone}) [${p.source_ids[0] ?? 'SRC-03'}]:`,
        '',
        `- **Kuɗin da Aka Bayyana:** \`${costTxt}\``,
        `- **Farashi a Kowane Ma'auni:** \`${unitTxt}\``,
        `- **Ɗan Kwangila / Hukuma:** ${p.contractor}`,
        `- **Matsayi:** ${p.status} (${p.year}) · **Tabbaci:** ${p.verification}`,
        `- **Ƙananan Hukumomi:** ${p.lgas.join(', ')}`,
        '',
        `### Dalilin Gwamnati da Faɗin Aiki`,
        p.official_rationale,
        '',
        `### Tambayoyin da ke Buƙatar Bayani (${p.open_questions.length})`,
        qs,
      ].join('\n'),
      sourceIds: [...p.source_ids],
      followUps: [
        'Me ya sa farashin tituna ya bambanta tsakanin ₦0.53B/km da ₦2.43B/km?',
        'Yi bayani kan bambancin rufe asusu na ₦143.97B da ayyuka 6 masu bambancin farashi (₦12.56B)?',
        'Yaya matsayin Katsina a BudgIT e-Procurement (5/11)?',
      ],
    };
  }

  return {
    text: [
      `## ${p.id}: ${p.name}`,
      `Verified audit dossier (${p.sector} · ${p.zone}) [${p.source_ids[0] ?? 'SRC-03'}]:`,
      '',
      `- **Disclosed Cost:** \`${costTxt}\` (${p.figure_type})`,
      `- **Implied Unit Rate:** \`${unitTxt}\``,
      `- **Contractor / Agency:** ${p.contractor}`,
      `- **Status:** ${p.status} (${p.year}) · **Evidence Tier:** ${p.evidence_status}`,
      `- **LGAs Covered:** ${p.lgas.join(', ')}`,
      ...(p.cost_analysis &&
      p.cost_analysis.has_defensible_benchmark &&
      p.cost_analysis.realistic_low_bn !== null &&
      p.cost_analysis.realistic_high_bn !== null &&
      p.cost_analysis.highest_reasonable_bn !== null &&
      p.cost_analysis.potential_discrepancy_bn !== null
        ? [
            '',
            `### Evidence-Based Market Cost Analysis`,
            `- **Realistic Market Range:** \`₦${p.cost_analysis.realistic_low_bn.toFixed(2)}B – ₦${p.cost_analysis.realistic_high_bn.toFixed(2)}B\``,
            `- **Highest Reasonable Ceiling:** \`₦${p.cost_analysis.highest_reasonable_bn.toFixed(2)}B\``,
            `- **Estimated Potential Discrepancy:** \`₦${p.cost_analysis.potential_discrepancy_bn.toFixed(2)}B\` *(apparent cost discrepancy requiring BOQ verification — not an allegation of wrongdoing)*`,
          ]
        : []),
      '',
      `### Official Rationale & Scope`,
      p.official_rationale,
      '',
      `### Documented Open Questions (${p.open_questions.length})`,
      qs,
    ].join('\n'),
    sourceIds: [...p.source_ids],
    followUps: [
      'Why do Katsina road prices range from ₦0.53B/km to ₦2.43B/km?',
      'Explain the ₦143.97B carryover variance and ₦12.56B project cost discrepancies',
      'What is Katsina’s BudgIT e-Procurement (OCDS) score?',
    ],
  };
}

const EXTRA_CURATED_PROMPTS: SmartPromptItem[] = [
  {
    id: 'p-election-2027',
    category: '2027 Election & Civic',
    categoryHa: 'Zaɓen 2027 da FOI',
    tag: 'INEC 2027',
    en: 'When is the 2027 Katsina Governorship & Presidential election according to INEC?',
    ha: 'Yaushe za a yi zaɓen Gwamnan Katsina da na Shugaban Ƙasa a 2027 bisa jadawalin INEC?',
    answerEn: [
      '## Official INEC 2027 Election Timetable',
      `According to INEC’s official 2027 general election schedule [SRC-01]:`,
      '',
      `- **Presidential & National Assembly:** **${INEC_2027_ELECTIONS.presidential.displayDateEn}** (${INEC_2027_ELECTIONS.presidential.pollingWindow})`,
      `- **Katsina Governorship & State House of Assembly:** **${INEC_2027_ELECTIONS.governorship.displayDateEn}** (${INEC_2027_ELECTIONS.governorship.pollingWindow})`,
      '',
      `You can open the **Daily Decide** tab to download auto-dated green African Unity countdown posters synced live to the INEC timer.`,
    ].join('\n'),
    answerHa: [
      '## Jadawalin Zaɓen 2027 na Hukumar INEC',
      `Bisa jadawalin hukumar zaɓe ta ƙasa (INEC) [SRC-01]:`,
      '',
      `- **Zaɓen Shugaban Ƙasa da Majalisar Tarayya:** **${INEC_2027_ELECTIONS.presidential.displayDateHa}** (${INEC_2027_ELECTIONS.presidential.pollingWindow})`,
      `- **Zaɓen Gwamnan Jihar Katsina da Majalisar Jiha:** **${INEC_2027_ELECTIONS.governorship.displayDateHa}** (${INEC_2027_ELECTIONS.governorship.pollingWindow})`,
      '',
      `Kuna iya buɗe sashen **Daily Decide** don sauke koren kati na ƙidayar kwanakin da suka rage zuwa ranar zaɓe.`,
    ].join('\n'),
    sourceIds: ['SRC-01'],
    followUpsEn: [
      'Break down Katsina’s ₦2.09T de-duplicated inflows as if it were ₦100',
      'Which 13 Katsina LGAs have zero itemized capital projects?',
      'How do I file a 7-day FOI request to my Local Government Chairman?',
    ],
    followUpsHa: [
      'Fassara Tiriliyan ₦2.09 na kuɗin shiga kamar ₦100 ne kacal',
      'Waɗanne ƙananan hukumomi 13 ne ba su da ayyuka a rubuce?',
      'Ta yaya zan rubuta takardar FOI zuwa ga Ciyaman?',
    ],
  },
  {
    id: 'p-naira-100',
    category: 'TSA & Simple Guide',
    categoryHa: 'TSA da Bayani',
    tag: '₦100 Guide',
    en: 'Break down Katsina’s ₦2.09T de-duplicated public inflows as if it were just ₦100.',
    ha: 'Fassara Tiriliyan ₦2.09 na kuɗin shigar Katsina kamar ₦100 ne kacal a sauƙaƙe.',
    answerEn: [
      '## If Katsina’s ₦2.09T De-Duplicated Inflows Were Just ₦100',
      'Between May 2023 and Q3 2026, **₦2,089.78 Billion** in de-duplicated post-inauguration public **INFLOWS** (excluding ₦80.36B Opening Balances & pre-Radda H1 2023) entered Katsina State and its 34 LGAs — distinct from **₦1,249.61B** verified FY24–Q3 26 State Cash Expenditure (**₦1,323.81B** post-inaug) [SRC-03] [SRC-27] [SRC-24] [SRC-21]:',
      '',
      '### Where Every ₦100 Came From (De-Duplicated Inflows)',
      '- **₦46** — Federal FAAC to Katsina State Govt (`₦960.03B`)',
      '- **₦27** — Federal Net FAAC for the 34 Local Councils (`₦555.66B`)',
      '- **₦21** — Grants, Aid & Capital Receipts (`₦435.92B`, excl. Opening Balances)',
      '- **₦6** — Internal Katsina BPR Revenue — IGR (`₦138.17B`)',
      '',
      '### Where Every ₦100 Mapped (Verified Cash vs. Unverified ?)',
      '- **₦44** — State Capital Cash Actuals (`₦913.28B` post-inaug; `₦892.49B` FY24–Q3 26 primary PDFs)',
      '- **₦26** — Unverified 34-LGA Allocations (`₦555.66B` Net; `0/34` councils publish quarterly BPRs)',
      '- **₦20** — Salaries, Overheads & Debt Service (`₦410.53B` post-inaug; `₦357.12B` FY24–Q3 26)',
      '- **₦10** — Cash Balances & Carryover Variances (`₦210.31B`, incl. `₦143.97B` two-year Closing→Opening gap)',
    ].join('\n'),
    answerHa: [
      '## Idan Tiriliyan ₦2.09 na Kuɗin Shigar Katsina ₦100 Ne Kacal',
      'Tsakanin Mayu 2023 zuwa Q3 2026, sabbin kuɗin shiga na **₦2,089.78 Biliyan** (ba tare da maimaita Opening Balances ba) sun shiga Jihar Katsina da LGAs 34, yayin da ainihin kashewar Jiha a BPR ta kai **₦1,249.61B** (FY24–Q3 26; **₦1,323.81B** bayan rantsuwa) [SRC-03] [SRC-27]:',
      '',
      '### Inda Kowane ₦100 Ya Fito',
      '- **₦46** — Kuɗin FAAC na Gwamnatin Jiha (`₦960.03B`)',
      '- **₦27** — Kuɗin Net FAAC na Ƙananan Hukumomi 34 (`₦555.66B`)',
      '- **₦21** — Tallafi da Kuɗin Ayyuka (`₦435.92B`, ba Opening Balances)',
      '- **₦6** — Harajin Cikin Gida a BPR — IGR (`₦138.17B`)',
      '',
      '### Inda Kowane ₦100 Ya Tafi',
      '- **₦44** — Ainihin Kashewar Manyan Ayyukan Jiha (`₦913.28B` bayan rantsuwa)',
      '- **₦26** — Kuɗin Ƙananan Hukumomi 34 da ba a buga BPR ba (`₦555.66B`, `0/34 ?`)',
      '- **₦20** — Albashi, Overheads da Biyan Bashi (`₦410.53B`)',
      '- **₦10** — Ragowar Kuɗi da Bambancin Rufe Asusu (`₦210.31B`, har da `₦143.97B` carryover gap)',
    ].join('\n'),
    sourceIds: ['SRC-03', 'SRC-27', 'SRC-24', 'SRC-21'],
    followUpsEn: [
      'How much is ₦2.09 Trillion in inflows per Katsina citizen and per family of 6?',
      'Which 13 Katsina LGAs have zero itemized capital projects?',
      'Explain the ₦143.97B carryover variance and ₦12.56B project cost discrepancies',
    ],
    followUpsHa: [
      'Nawa ne Tiriliyan ₦2.09 ga kowane ɗan Katsina da magidanci mai iyali 6?',
      'Waɗanne ƙananan hukumomi 13 ne ba su da ayyuka a rubuce?',
      'Yi bayani kan bambancin rufe asusu na ₦143.97B da ayyuka 6 masu bambancin farashi (₦12.56B)?',
    ],
  },
  {
    id: 'p-zero-project-lgas',
    category: '34 LGAs',
    categoryHa: 'Ƙananan Hukumomi 34',
    tag: '13 Zero-Project LGAs',
    en: 'Which 13 Katsina LGAs have zero itemized capital projects in published state BPRs?',
    ha: 'Waɗanne ƙananan hukumomi 13 ne a Katsina ba su da wani aiki da aka rubuta daki-daki a rahotannin gwamnati?',
    answerEn: [
      '## 13 LGAs With Zero Individually Itemized Capital Projects',
      'Across published Katsina State Budget Performance Reports (2023–Q3 2026), **13 out of 34 LGAs** have **zero individually named capital projects** listed, even though each received between **₦13.96B and ₦16.95B** in Abuja FAAC allocations [SRC-25] [SRC-03]:',
      '',
      '1. **Baure** (`₦16.95B`) · 2. **Malumfashi** (`₦16.81B`) · 3. **Mani** (`₦16.58B`)',
      '4. **Ingawa** (`₦16.34B`) · 5. **Zango** (`₦15.90B`) · 6. **Kankia** (`₦15.75B`)',
      '7. **Bindawa** (`₦15.74B`) · 8. **Bakori** (`₦15.68B`) · 9. **Sandamu** (`₦15.26B`)',
      '10. **Danja** (`₦14.87B`) · 11. **Dutsi** (`₦14.72B`) · 12. **Matazu** (`₦14.48B`) · 13. **Kusada** (`₦13.96B`)',
      '',
      '> **Important Clarification:** Having zero itemized projects in published state BPRs does *not* prove no work was done — it highlights a **disclosure gap** requiring LGAs to publish quarterly implementation reports and contract lists under the **FOI Act 2011**.',
    ].join('\n'),
    answerHa: [
      '## Ƙananan Hukumomi 13 Marasa Ayyuka a Rubuce a Rahotannin BPR',
      'Duk da kowace ƙaramar hukuma ta karɓi tsakanin **₦13.96B zuwa ₦16.95B** daga Abuja tsakanin 2023–2026, waɗannan **ƙananan hukumomi 13** ba su da ayyukan da aka lissafa da suna a rahotannin jiha da aka buga [SRC-25] [SRC-03]:',
      '',
      '1. **Baure** (`₦16.95B`) · 2. **Malumfashi** (`₦16.81B`) · 3. **Mani** (`₦16.58B`)',
      '4. **Ingawa** (`₦16.34B`) · 5. **Zango** (`₦15.90B`) · 6. **Kankia** (`₦15.75B`)',
      '7. **Bindawa** (`₦15.74B`) · 8. **Bakori** (`₦15.68B`) · 9. **Sandamu** (`₦15.26B`)',
      '10. **Danja** (`₦14.87B`) · 11. **Dutsi** (`₦14.72B`) · 12. **Matazu** (`₦14.48B`) · 13. **Kusada** (`₦13.96B`)',
      '',
      '> **Bayani:** Rashin sunan aiki a rahoton jiha ba yana nufin ba a yi komai ba ne — yana nuna **rashin bayyana bayanan kwangila** a fili wanda dokar **FOI Act 2011** ta ba ƴan ƙasa haƙƙin nema.',
    ].join('\n'),
    sourceIds: ['SRC-25', 'SRC-03', 'SRC-21'],
    followUpsEn: [
      'How do I file a 7-day FOI request to my Local Government Chairman?',
      'Give me the full FAAC breakdown for Bakori LGA',
      'Give me the full FAAC breakdown for Malumfashi LGA',
    ],
    followUpsHa: [
      'Ta yaya zan rubuta takardar FOI zuwa ga Ciyaman?',
      'Ba ni cikakken bayanin kuɗin FAAC na Ƙaramar Hukumar Bakori',
      'Ba ni cikakken bayanin kuɗin FAAC na Ƙaramar Hukumar Malumfashi',
    ],
  },
  {
    id: 'p-foi-guide',
    category: '2027 Election & Civic',
    categoryHa: 'Zaɓen 2027 da FOI',
    tag: 'FOI Act 2011',
    en: 'How can a Katsina citizen file a legal 7-day Freedom of Information (FOI) request?',
    ha: 'Ta yaya ɗan jihar Katsina zai rubuta takardar neman bayani (FOI Act 2011) ta kwanaki 7 bisa doka?',
    answerEn: [
      '## How to File a 7-Day FOI Act 2011 Request',
      'Under **Nigeria’s Freedom of Information Act, 2011 (Sections 1 & 4)**, every citizen has the legal right to request public financial records and receive a response within **7 calendar days**:',
      '',
      '1. **Generate Your Letter Instantly:** Open **Overview → Check My LGA**, choose your council, and click **Download FOI Request Letter** (available in English & Hausa).',
      '2. **What to Request:** Quarterly LGA cashbooks/BPRs, SJLGA deductions, ward CDP contractor lists, and Bills of Quantities (BOQs) for projects in your ward.',
      '3. **Submit & Keep Proof:** Deliver a signed copy to the LGA Chairman’s Secretariat or State Ministry of Finance and request a stamped *"Received"* copy with date.',
      '4. **Non-Partisan Standard:** Keep requests polite, factual, and strictly about public records.',
    ].join('\n'),
    answerHa: [
      '## Yadda Ake Rubuta Takardar Neman Bayani (FOI Act 2011)',
      'Ƙarƙashin **Dokar Ƴancin Neman Bayani ta 2011 (Sashi na 1 da 4)**, kowane ɗan Najeriya yana da haƙƙin neman takardun kashe kuɗin gwamnati kuma a ba shi amsa cikin **kwanaki 7**:',
      '',
      '1. **Sauke Takarda Kai-Tsaye:** Buɗe **Overview → Check My LGA**, zaɓi ƙaramar hukumarka, sannan ka latsa **FOI Request Letter**.',
      '2. **Abin da Za Ka Nema:** Rahotannin kasafin kuɗi na wata-wata, jerin ƴan kwangilar mazabu (CDP), da ainihin kuɗin ayyukan da aka yi a garinku.',
      '3. **Ajiye Shaida:** Mika takardar a ofishin Ciyaman ko Ma’aikatar Kuɗi sannan ka tabbata an buga maka tambarin *"Received"* tare da kwanan wata.',
    ].join('\n'),
    sourceIds: ['SRC-02', 'SRC-21'],
    followUpsEn: [
      'Which 13 Katsina LGAs have zero itemized capital projects?',
      'What is Katsina’s BudgIT SFTL transparency ranking?',
      'When is the 2027 Katsina Governorship election?',
    ],
    followUpsHa: [
      'Waɗanne ƙananan hukumomi 13 ne ba su da ayyuka a rubuce?',
      'Yaya matsayin Katsina a jadawalin BudgIT SFTL?',
      'Yaushe za a yi zaɓen Gwamnan Katsina a 2027?',
    ],
  },
  {
    id: 'p-per-person-family',
    category: 'Money & Budgets',
    categoryHa: 'Kuɗi da Kasafi',
    tag: 'Per Citizen Math',
    en: 'How much is Katsina’s ₦2.09 Trillion in inflows per resident and per family of 6?',
    ha: 'Nawa ne Tiriliyan ₦2.09 na kuɗin shigar Katsina ga kowane mutum ɗaya da magidanci mai iyali 6?',
    answerEn: [
      '## Per-Citizen & Per-Household Breakdown (Audited Inflows)',
      'Dividing Katsina’s **₦2,089.78 Billion** de-duplicated post-inauguration public inflows (H2 2023 – Q3 2026, excl. Opening Balances) across the NPC projected population of **10,368,600 residents** (~10.37M) [SRC-03] [SRC-23] [SRC-27]:',
      '',
      '- **Per Resident (De-Duplicated Inflows):** `~₦201,549` (~₦202k per man, woman, and child)',
      '- **Per Household (Family of 6):** `~₦1,209,294` (~₦1.21 Million per family)',
      '- **Verified State Cash Exp Share (`₦1,249.61B` FY24–Q3 26):** `~₦120,519` per resident',
      '- **LGA-Only Net Share (`₦555.66B`):** `~₦53,591` per resident (`~₦321,546` per family of 6)',
      '',
      '> *Note:* Public revenue funds shared infrastructure (roads, schools, clinics, water, security, salaries), not cash handouts — this metric simply helps citizens weigh public value delivered in their ward.',
    ].join('\n'),
    answerHa: [
      '## Rabon Tiriliyan ₦2.09 Ga Kowane Ɗan Gari da Iyali',
      'Idan aka raba jimillar sabbin kuɗin shigar Katsina (**₦2,089.78 Biliyan**, H2 2023 – Q3 2026) ga kimanin jama’a **10,368,600** (~Miliyan 10.37) [SRC-03] [SRC-23]:',
      '',
      '- **Ga Kowane Mutum Ɗaya:** `~₦201,549` (kusan ₦202,000)',
      '- **Ga Magidanci Mai Iyali 6:** `~₦1,209,294` (kusan Miliyan ₦1.21)',
      '- **Rabon Ƙananan Hukumomi Net (`₦555.66B`):** `~₦53,591` ga kowane mutum',
      '',
      '> *Lura:* Ba raba tsabar kuɗi ake nufi ba — kuɗin yana gina makarantu, asibitoci, ruwan sha, tituna, da tsaro ne.',
    ].join('\n'),
    sourceIds: ['SRC-03', 'SRC-23', 'SRC-27'],
    followUpsEn: [
      'Break down Katsina’s ₦2.09T de-duplicated inflows as if it were ₦100',
      'Compare Katsina’s 2023, 2024, 2025, and 2026 budgets',
      'How much did Daura LGA receive from Abuja?',
    ],
    followUpsHa: [
      'Fassara Tiriliyan ₦2.09 na kuɗin shiga kamar ₦100 ne kacal',
      'Kwatanta kasafin 2023, 2024, 2025 da 2026',
      'Nawa Ƙaramar Hukumar Daura ta karɓa daga Abuja?',
    ],
  },
  {
    id: 'p-unitemized-gap',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka 26 (?)',
    tag: 'Forensic Audit',
    en: 'Explain the ₦143.97B cash carryover variance, ₦12.56B project cost discrepancies, and BudgIT 5/11 gap.',
    ha: 'Yi bayani kan bambancin rufe asusu na ₦143.97B, ayyuka 6 masu bambancin farashi (₦12.56B), da makin BudgIT 5/11.',
    answerEn: [
      '## Forensic Transparency & Cost Discrepancy Findings (v3 Audit)',
      'Our Dec 1, 2026 audit retired the naive subtraction of multi-year contract awards (`₦275.27B` net) from annual BPR cash capital (`₦892.49B` FY24–Q3 26) and documented three concrete, court-defensible gaps [SRC-03] [SRC-27] [SRC-24] [SRC-02]:',
      '',
      '- **1. Two-Year Cash Carryover Variance (`₦143.97B` Disputed):** FY24 closed with `₦123.85B` yet FY25 opened with `₦39.11B` (`₦84.74B` gap); FY25 closed with `₦84.87B` yet FY26 opened with `₦25.64B` (`₦59.22B` gap).',
      '- **2. Quantified Market Cost Discrepancies (`₦12.56B` across 6 projects):** Apparent cost gaps above defensible Nigerian market ceilings on `PRJ-05` (`₦4.83B`), `PRJ-03` (`₦2.23B`), `PRJ-15` (`₦2.27B`), `PRJ-08` (`₦1.35B`), `PRJ-07` (`₦1.35B`), and `PRJ-06` (`₦0.53B`) — requiring public BOQs.',
      '- **3. Open Contracting Blindspot (`5 / 11` BudgIT e-Procurement):** BudgIT SFTL Q2 2026 (`44/54 · 81%`) confirmed *"no contracts were available"* on Katsina’s e-Procurement portal, alongside `0/34` LGAs publishing spending BPRs.',
    ].join('\n'),
    answerHa: [
      '## Babban Sakamakon Binciken Gaskiya da Bambancin Farashi (v3)',
      'Bincikenmu na Disamba 2026 ya tabbatar da manyan gibi guda uku daga takardun BPR na asali [SRC-03] [SRC-27] [SRC-24] [SRC-02]:',
      '',
      '- **1. Bambancin Rufe Asusu da Buɗewa (`₦143.97B`):** FY24→25 (`₦84.74B`) + FY25→26 (`₦59.22B`) ba tare da takardar sulhu ba.',
      '- **2. Bambancin Farashin Kasuwa (`₦12.56B` a ayyuka 6):** Ayyuka 6 sun wuce mafi girman farashin kasuwa na Najeriya — suna buƙatar wallafa BOQ (ba zargin sata ba).',
      '- **3. BudgIT e-Procurement (`5 / 11`):** Rahoton BudgIT Q2 2026 ya tabbatar babu kwangiloli a shafin e-Procurement, kuma `0/34` na LGAs ke wallafa BPR.',
    ].join('\n'),
    sourceIds: ['SRC-03', 'SRC-27', 'SRC-24', 'SRC-02'],
    followUpsEn: [
      'Why do Katsina road prices range from ₦0.53B/km to ₦2.43B/km?',
      'What is Katsina’s BudgIT SFTL transparency ranking?',
      'How can a Katsina citizen file a 7-day FOI request?',
    ],
    followUpsHa: [
      'Me ya sa farashin tituna ya bambanta tsakanin ₦0.53B/km da ₦2.43B/km?',
      'Yaya matsayin Katsina a jadawalin BudgIT SFTL?',
      'Ta yaya ɗan ƙasa zai rubuta takardar FOI?',
    ],
  },
  {
    id: 'p-road-price-comparison',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka 26 (?)',
    tag: 'Road ₦/km',
    en: 'Why do Katsina road prices range from ₦0.53B/km to ₦2.43B/km (Kofar Soro–Kofar Guga & Funtua–Sokoto)?',
    ha: 'Me ya sa farashin titunan Katsina ya bambanta daga ₦0.53B/km zuwa ₦2.43B/km (Kofar Soro–Kofar Guga da Funtua–Sokoto)?',
    answerEn: [
      '## Katsina Road Unit-Cost Comparison (₦/km · 8 Disclosed Roads)',
      'Comparing all 8 disclosed Katsina road contracts with verified lengths [SRC-12] [SRC-16] [SRC-28]:',
      '',
      '- **Kofar Soro–Kofar Guga & Galadanci Spur (1.45 km):** `₦3.53B` -> **`₦2.43B / km`** *(₦1.35B above ceiling)*',
      '- **Funtua–Sokoto Dualization (5.9 km):** `₦12.80B` -> **`₦2.17B / km`** *(₦4.83B above ceiling)*',
      '- **Mashi–Daura Township Dualization (3.0 km):** `₦5.40B` -> **`₦1.80B / km`** *(₦1.35B above ceiling)*',
      '- **Funtua–Katsina Reconstruction (3.9 km):** `₦5.80B` -> **`₦1.49B / km`** *(₦0.53B above ceiling)*',
      '- **Katsina Metropolis Urban Renewal (>55 km, CCECC):** `₦74.55B` -> **`₦1.36B / km`** *(incl. Eastern Bypass)*',
      '- **Daura Western Bypass (14.43 km / 11.43 km BPR):** `₦19.55B` -> **`₦1.35B–₦1.71B / km`** *(₦2.23B–₦4.12B above ceiling)*',
      '- **Rafin Iwa–Tashar Bawa–Sabuwa (27.6 km):** `₦18.50B` -> **`₦0.67B / km`**',
      '- **Tsohuwar Kasuwa Rehab, Funtua (1.2 km):** `₦0.637B` -> **`₦0.53B / km`** *(benchmark-consistent)*',
      '',
      'Dual carriageways with concrete drainage, streetlights, and urban right-of-way compensation legitimately cost more than single-lane asphalt (`~₦0.50B/km`), but **publishing full BOQs** is required to substantiate costs above `₦1.35B–₦1.50B/km`.',
    ].join('\n'),
    answerHa: [
      '## Kwatanta Farashin Titunan Katsina a Kowane Kilomita (₦/km)',
      'Daga kwangilolin tituna 8 da aka bayyana tsawonsu [SRC-12] [SRC-16] [SRC-28]:',
      '',
      '- **Kofar Soro–Kofar Guga (1.45 km):** `₦3.53B` -> **`₦2.43B / km`**',
      '- **Funtua–Sokoto (5.9 km):** `₦12.80B` -> **`₦2.17B / km`**',
      '- **Mashi–Daura (3.0 km):** `₦5.40B` -> **`₦1.80B / km`**',
      '- **Funtua–Katsina (3.9 km):** `₦5.80B` -> **`₦1.49B / km`**',
      '- **Katsina Metropolis (>55 km, CCECC):** `₦74.55B` -> **`₦1.36B / km`**',
      '- **Daura Western Bypass (14.43/11.43 km):** `₦19.55B` -> **`₦1.35B–₦1.71B / km`**',
      '- **Rafin Iwa–Sabuwa (27.6 km):** `₦18.50B` -> **`₦0.67B / km`**',
      '- **Tsohuwar Kasuwa, Funtua (1.2 km):** `₦0.637B` -> **`₦0.53B / km`**',
      '',
      'Titin hannu biyu mai magudanar ruwa da fitilu yana da tsada fiye da titin hannu ɗaya (`₦0.50B/km`), amma **wallafa takardar BOQ** ne kawai zai tabbatar da dalilin bambancin.',
    ].join('\n'),
    sourceIds: ['SRC-12', 'SRC-16', 'SRC-28', 'SRC-02'],
    followUpsEn: [
      'Tell me about PRJ-01 Katsina Metropolis Urban Renewal (₦74.55B)',
      'Explain the ₦143.97B carryover variance and ₦12.56B project cost discrepancies',
      'What is Katsina’s BudgIT e-Procurement score?',
    ],
    followUpsHa: [
      'Ba ni bayani kan PRJ-01 Katsina Metropolis Urban Renewal (₦74.55B)',
      'Yi bayani kan bambancin rufe asusu na ₦143.97B da ayyuka 6 masu bambancin farashi (₦12.56B)?',
      'Yaya matsayin Katsina a BudgIT e-Procurement?',
    ],
  },
  {
    id: 'p-travel-vs-water',
    category: 'Travels & Overheads',
    categoryHa: 'Tafiye-tafiye',
    tag: 'Travel vs Water',
    en: 'Compare Governor’s travel (₦6.86B / 33m), catering (₦6.66B), and vehicles against RUWASSA rural water (₦1.52B).',
    ha: 'Kwatanta kuɗin tafiye-tafiyen Gwamna (₦6.86B / 33m), abinci (₦6.66B), da motoci da ruwan RUWASSA (₦1.52B).',
    answerEn: [
      '## Primary BPR Table 9 Audit: Executive Overheads vs. Water & Social Capital',
      'Direct extractions from Katsina’s official Q4 2024, Q4 2025 & Q3 2026 BPR PDFs show [SRC-24] [SRC-27] [SRC-03]:',
      '',
      '- **H.E. Official Travel (33-Mo Actual):** `₦6.86 Billion` (`₦2.41B` FY24 + `₦2.61B` FY25 + `₦1.84B` 9M26; ~₦208M/mo · FY26 revised budget `₦2.852B`)',
      '- **Foodstuffs & Refreshments (33-Mo Actual):** `₦6.66 Billion` (`₦2.28B` FY24 + `₦2.32B` FY25 + `₦2.06B` 9M26) — **4.4×** RUWASSA’s entire 33-month rural water capital (`₦1.52B`)',
      '- **OHCS Official Vehicles (FY26 Revised):** Revised 3.7× from `₦2.50B` to `₦9.30 Billion` (`₦2.50B` spent in 9M26, Table 20)',
      '- **Corrected FY 2025 NCOA 2202 Overheads:** `₦38.37 Billion` (`83.1%` execution; total Class 22 Other Recurrent incl. debt & transfers was `₦76.11B`)',
      '- **Public Debt Charges (33-Mo Actual):** `₦62.01 Billion` (`₦18.16B` FY24 + `₦19.61B` FY25 + `₦24.24B` 9M26 = 55.3% of 9M26 BPR IGR).',
    ].join('\n'),
    answerHa: [
      '## Binciken BPR Table 9: Kashe-Kashen Ofis vs. Ruwan Sha da Lafiya',
      'Takardun BPR na asali (Q4 2024, Q4 2025, Q3 2026) sun tabbatar [SRC-24] [SRC-27] [SRC-03]:',
      '',
      '- **Tafiye-tafiyen Gwamna (Watanni 33):** `₦6.86 Biliyan` (`₦2.41B` FY24 + `₦2.61B` FY25 + `₦1.84B` 9M26)',
      '- **Abinci da Liƙafa (Watanni 33):** `₦6.66 Biliyan` — **ninki 4.4** na kuɗin ruwan karkara na RUWASSA (`₦1.52B`)',
      '- **Motocin OHCS (FY 2026 Revised):** An ƙara zuwa `₦9.30 Biliyan` (an kashe `₦2.50B` a 9M26)',
      '- **Overheads 2202 (FY 2025):** `₦38.37 Biliyan` (`83.1%` aiwatarwa; Class 22 gaba ɗaya = `₦76.11B`)',
      '- **Biyan Bashi (Watanni 33):** `₦62.01 Biliyan` (`₦24.24B` a 9M26 = 55.3% na IGR).',
    ].join('\n'),
    sourceIds: ['SRC-24', 'SRC-27', 'SRC-03', 'SRC-22'],
    followUpsEn: [
      'How much did Katsina spend on security (₦36.87B) and what did it buy?',
      'Why did debt servicing take 55.3% of Katsina IGR in 9M 2026?',
      'Tell me about the Zobe Water Supply Project (₦31B)',
    ],
    followUpsHa: [
      'Nawa Katsina ta kashe a tsaro (₦36.87B) kuma me aka saya?',
      'Me ya sa biyan bashi ya cinye 55.3% na harajin IGR a 2026?',
      'Ba ni bayani kan aikin ruwan Zobe (₦31B)',
    ],
  },
  {
    id: 'p-security-audit',
    category: 'Security',
    categoryHa: 'Tsaro',
    tag: '₦36.87B Security',
    en: 'What did Katsina’s ₦36.87 Billion security spending buy, and what is the frontline reality?',
    ha: 'Me kuɗin tsaro na ₦36.87 Biliyan a Katsina ya saya, kuma yaya halin ƙananan hukumomin gaba?',
    answerEn: [
      '## Katsina Security Spend (`₦36.87B`) vs. Frontline Reality',
      'Official state briefings confirm cumulative State + 34-LGA security outlays of **₦36.87 Billion** [SRC-09] [SRC-10]:',
      '',
      '### Disclosed Assets & Training',
      '- **10 Armoured Personnel Carriers (APCs)**',
      '- **65–70 Hilux utility pickup trucks**',
      '- **700+ patrol motorcycles** + surveillance drones & comms gear',
      '- **2,000+ trained Community Watch Corps (KSCWC)** operatives + perimeter upgrades for 14 General Hospitals (`₦703M`)',
      '',
      '### Independent Frontline Tracking & Open Questions (?)',
      '- Independent incident trackers (**ACLED & SBM Intelligence**) continue to record deadly bandit raids and ambushes across the **8 frontline LGAs** (*Batsari, Jibia, Safana, Dan Musa, Kankara, Sabuwa, Faskari, Dandume*).',
      '- No line-item public audit splits hardware unit prices vs. recurring security votes or LGA deductions.',
    ].join('\n'),
    answerHa: [
      '## Kuɗin Tsaro (`₦36.87B`) vs. Halin Ƙananan Hukumomin Gaba',
      'Bayanan gwamnati sun tabbatar da kashe **₦36.87 Biliyan** (Jiha + Ƙananan Hukumomi 34) [SRC-09] [SRC-10]:',
      '',
      '- **Motocin Yaƙi Masu Sulke (APCs):** 10',
      '- **Motocin Hilux:** 65–70 · **Babura:** 700+',
      '- **Jami’an KSCWC:** Sama da 2,000 da aka horar + katangar tsaro ga asibitoci 14 (`₦703M`)',
      '',
      '### Tambayoyi da Halin Gaba (?)',
      '- Rahotannin **ACLED da SBM Intelligence** na ci gaba da nuna hare-hare a ƙananan hukumomi 8 na gaba (*Batsari, Jibia, Safana, Dan Musa, Kankara, Sabuwa, Faskari, Dandume*), kuma babu cikakken raba kuɗin kayan aiki da *security votes*.',
    ].join('\n'),
    sourceIds: ['SRC-09', 'SRC-10', 'SRC-15'],
    followUpsEn: [
      'How much FAAC did Batsari LGA receive?',
      'How much FAAC did Jibia LGA receive?',
      'How much FAAC did Kankara LGA receive?',
    ],
    followUpsHa: [
      'Nawa Ƙaramar Hukumar Batsari ta karɓa?',
      'Nawa Ƙaramar Hukumar Jibia ta karɓa?',
      'Nawa Ƙaramar Hukumar Kankara ta karɓa?',
    ],
  },
  {
    id: 'p-budgit-tsa',
    category: 'TSA & Simple Guide',
    categoryHa: 'TSA da Bayani',
    tag: 'BudgIT 44/54',
    en: 'Explain Katsina’s BudgIT SFTL Q2 2026 rank (30th/36 · 44/54), e-Procurement score (5/11), and TSA promise.',
    ha: 'Yi bayani kan matsayin Katsina a BudgIT Q2 2026 (30/36 · 44/54), maki 5/11 a e-Procurement, da asusun TSA.',
    answerEn: [
      '## BudgIT SFTL Q2 2026 Transparency & The TSA Promise',
      'BudgIT’s official Q2 2026 SFTL PDF shows strong aggregate reporting alongside a major contract-level blindspot [SRC-02] [SRC-11]:',
      '',
      '- **Overall BudgIT SFTL Q2 2026 Rank:** **30th out of 36 states** (`44 / 54` · `81%`)',
      '- **Quarterly BPR Publication:** `16 / 16` (Strong — published on time)',
      '- **Citizens’ Budget:** `13 / 15` · **State Fiscal Website:** `10 / 12` *(corrected from legacy 11/12)*',
      '- **e-Procurement / Open Contracting (OCDS):** **`5 / 11` (Major Gap)** — BudgIT noted *"no contracts were available"* on Katsina’s portal',
      '- **Treasury Single Account (TSA):** Signed July 3, 2023; helped lift IGR (`₦46.60B` BPR / `₦64.29B` NBS in 2025), but functions as an internal treasury pool rather than a public citizen-facing live payment portal.',
    ].join('\n'),
    answerHa: [
      '## Matsayin BudgIT SFTL Q2 2026 da Asusun Bai Ɗaya (TSA)',
      'Rahoton BudgIT Q2 2026 na asali ya nuna Katsina tana buga rahoton gama-gari amma tana da gibi wajen bayyana kwangiloli [SRC-02] [SRC-11]:',
      '',
      '- **Matsayi Gaba Ɗaya:** **Na 30 cikin jihohi 36** (`44 / 54` · `81%`)',
      '- **Wallafa Rahoton BPR:** `16 / 16` · **Kasafin Ƴan Ƙasa:** `13 / 15` · **Website:** `10 / 12`',
      '- **Bayyana Kwangiloli (OCDS e-Procurement):** **`5 / 11` (Babban Gibi)** — BudgIT ta ce babu kwangiloli a shafin intanet',
      '- **Asusun TSA:** An sa hannu ranar 3 ga Yuli, 2023, amma na cikin gida ne kawai — ƴan ƙasa ba sa ganin kuɗin kai-tsaye a yanar gizo.',
    ].join('\n'),
    sourceIds: ['SRC-02', 'SRC-11', 'SRC-27'],
    followUpsEn: [
      'Explain the ₦143.97B carryover variance and ₦12.56B project cost discrepancies',
      'How can a Katsina citizen file a 7-day FOI request?',
      'Break down Katsina’s ₦2.09T de-duplicated inflows as if it were ₦100',
    ],
    followUpsHa: [
      'Yi bayani kan bambancin rufe asusu na ₦143.97B da ayyuka 6 masu bambancin farashi (₦12.56B)?',
      'Ta yaya zan rubuta takardar FOI ta kwanaki 7?',
      'Fassara Tiriliyan ₦2.09 na kuɗin shiga kamar ₦100 ne kacal',
    ],
  },
];

let cachedLibrary: SmartPromptItem[] | null = null;

/**
 * Builds the full 114+ Pre-Built Bilingual Prompt Library:
 * - 10 rich flagship prompts (Election, ₦100 guide, 13 zero-project LGAs, FOI, Per-citizen, ₦595B gap, Roads, Travel vs Water, Security, BudgIT/TSA)
 * - 24 curated prompts from knowledgeBase.ts
 * - 34 dedicated LGA lookup prompts (every single Katsina LGA!)
 * - 26 dedicated Capital Project dossier prompts (PRJ-01 to PRJ-26)
 * - 20+ additional Hausa/English civic & comparative prompts
 * Total: 114 pre-configured prompts!
 */
export function getAllSmartPrompts(): SmartPromptItem[] {
  if (cachedLibrary) return cachedLibrary;

  const list: SmartPromptItem[] = [...EXTRA_CURATED_PROMPTS];

  // Add all 24 curated knowledgeBase prompts
  PREBUILT_PROMPTS.forEach((p) => {
    list.push({
      id: p.id,
      category: p.category,
      categoryHa: p.categoryHa,
      tag: p.tag,
      en: p.en,
      ha: p.ha,
    });
  });

  // Add all 34 Local Government prompts (alphabetical)
  const sortedLgas = [...LEDGER_DATA.lgas].sort((a, b) => a.name.localeCompare(b.name));
  sortedLgas.forEach((lga) => {
    list.push({
      id: `p-lga-${lga.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      category: '34 LGAs',
      categoryHa: 'Ƙananan Hukumomi 34',
      tag: `${lga.name} · ₦${lga.cum_38m_net_bn.toFixed(1)}B`,
      en: `How much Abuja FAAC did ${lga.name} LGA receive (2023–2026) and what projects are recorded?`,
      ha: `Nawa ne kuɗin FAAC da Ƙaramar Hukumar ${lga.name} ta samu (2023–2026) kuma waɗanne ayyuka aka rubuta?`,
    });
  });

  // Add all 26 Capital Project prompts
  LEDGER_DATA.projects.forEach((p) => {
    const costLabel = p.disclosed_cost_bn !== null ? `₦${p.disclosed_cost_bn.toFixed(2)}B` : 'Undisclosed';
    list.push({
      id: `p-proj-${p.id.toLowerCase()}`,
      category: 'Projects (?)',
      categoryHa: 'Ayyuka 26 (?)',
      tag: `${p.id} · ${costLabel}`,
      en: `Audit ${p.id}: ${p.name} — cost, contractor & open questions (?)`,
      ha: `Binciki ${p.id}: ${p.name} — kuɗi, ɗan kwangila da tambayoyi (?)`,
    });
  });

  // Add 20 additional high-impact comparative & Hausa civic prompts (bringing total to 114)
  const bonusPrompts: SmartPromptItem[] = [
    {
      id: 'p-bonus-igr-growth',
      category: 'Money & Budgets',
      categoryHa: 'Kuɗi da Kasafi',
      tag: 'IGR Surge',
      en: 'How did Katsina’s Internally Generated Revenue (IGR) grow from ₦20.80B in 2023 to ₦64.29B in 2025?',
      ha: 'Ta yaya harajin cikin gida (IGR) na Katsina ya ƙaru daga ₦20.80B a 2023 zuwa ₦64.29B a 2025?',
    },
    {
      id: 'p-bonus-debt-9m26',
      category: 'Money & Budgets',
      categoryHa: 'Kuɗi da Kasafi',
      tag: '9M 2026 Debt',
      en: 'How much did Katsina spend on debt servicing in the first 9 months of 2026 vs. IGR collected?',
      ha: 'Nawa Katsina ta biya wajen biyan bashi a watanni 9 na farkon 2026 idan aka kwatanta da IGR?',
    },
    {
      id: 'p-bonus-supplementary-2025',
      category: 'Money & Budgets',
      categoryHa: 'Kuɗi da Kasafi',
      tag: '₦137B Supp.',
      en: 'Explain Katsina’s October 2025 ₦137 Billion supplementary budget and total FY 2025 spending.',
      ha: 'Yi bayani kan ƙarin kasafin ₦137 Biliyan na Oktoba 2025 da jimillar kashe-kashen 2025.',
    },
    {
      id: 'p-bonus-faac-post-subsidy',
      category: 'Money & Budgets',
      categoryHa: 'Kuɗi da Kasafi',
      tag: 'Post-Subsidy FAAC',
      en: 'How much did fuel subsidy removal increase Katsina’s monthly FAAC inflows between 2023 and 2026?',
      ha: 'Yaya cire tallafin man fetur ya ƙara kuɗin FAAC na Jihar Katsina tsakanin 2023 da 2026?',
    },
    {
      id: 'p-bonus-compare-daura-funtua',
      category: '34 LGAs',
      categoryHa: 'Ƙananan Hukumomi 34',
      tag: 'Daura vs Funtua',
      en: 'Compare Abuja FAAC allocations, wards, and projects between Daura LGA and Funtua LGA.',
      ha: 'Kwatanta kuɗin FAAC, mazabu, da ayyuka tsakanin Ƙaramar Hukumar Daura da Funtua.',
    },
    {
      id: 'p-bonus-compare-katsina-malumfashi',
      category: '34 LGAs',
      categoryHa: 'Ƙananan Hukumomi 34',
      tag: 'Katsina vs Malumfashi',
      en: 'Compare Katsina LGA and Malumfashi LGA FAAC totals and itemized capital projects.',
      ha: 'Kwatanta jimillar kuɗin FAAC da ayyukan Ƙaramar Hukumar Katsina da Malumfashi.',
    },
    {
      id: 'p-bonus-sjlga-0-34',
      category: '34 LGAs',
      categoryHa: 'Ƙananan Hukumomi 34',
      tag: '0/34 LGAs',
      en: 'Why do 0 out of 34 Katsina Local Governments publish quarterly budget reports online?',
      ha: 'Me ya sa 0 cikin ƙananan hukumomi 34 na Katsina ba sa wallafa rahoton kasafin kuɗi a yanar gizo?',
    },
    {
      id: 'p-bonus-ward-cdp-math',
      category: '34 LGAs',
      categoryHa: 'Ƙananan Hukumomi 34',
      tag: '₦3.61B vs ₦7.61B',
      en: 'Explain the difference between Ward CDP Phase 1 (₦3.61B at ₦10M/ward) and cumulative Phases 1 & 2 (₦7.61B).',
      ha: 'Yi bayanin bambancin Kashi na 1 na CDP (₦3.61B) da jimillar Kashi na 1 da 2 (₦7.61B) a mazabu 361.',
    },
    {
      id: 'p-bonus-gov-travel-2026',
      category: 'Travels & Overheads',
      categoryHa: 'Tafiye-tafiye',
      tag: '₦6.86B (33m)',
      en: 'Break down the ₦6.86 Billion spent on H.E. official travel across 33 months (FY24–9M 2026) from primary BPR PDFs.',
      ha: 'Yi bayanin ₦6.86 Biliyan da aka kashe kan tafiye-tafiyen Gwamna a watanni 33 (FY24–9M 2026).',
    },
    {
      id: 'p-bonus-catering-water',
      category: 'Travels & Overheads',
      categoryHa: 'Tafiye-tafiye',
      tag: '4.4× Water',
      en: 'How does 33-month catering & refreshments spend (₦6.66B) compare to RUWASSA rural water capital (₦1.52B)?',
      ha: 'Yaya kuɗin abinci da liƙafa na watanni 33 (₦6.66B) ya kwatanta da kuɗin ruwan karkara na RUWASSA (₦1.52B)?',
    },
    {
      id: 'p-bonus-vehicles-lodges',
      category: 'Travels & Overheads',
      categoryHa: 'Tafiye-tafiye',
      tag: '₦9.30B OHCS',
      en: 'Why was the FY 2026 OHCS official vehicles line revised 3.7× from ₦2.50B to ₦9.30 Billion in Q3 2026 BPR Table 20?',
      ha: 'Me ya sa kasafin motocin OHCS na 2026 ya tashi daga ₦2.50B zuwa ₦9.30 Biliyan a Q3 2026 BPR?',
    },
    {
      id: 'p-bonus-overheads-76b',
      category: 'Travels & Overheads',
      categoryHa: 'Tafiye-tafiye',
      tag: '₦38.37B (2202)',
      en: 'Explain the forensic correction of FY 2025 NCOA 2202 Overheads to ₦38.37 Billion (83.1% execution) vs. total Class 22 (₦76.11B).',
      ha: 'Yi bayanin gyaran bincike kan Overheads 2202 na FY 2025 zuwa ₦38.37 Biliyan (83.1%) vs. Class 22 (₦76.11B).',
    },
    {
      id: 'p-bonus-kscwc-corps',
      category: 'Security',
      categoryHa: 'Tsaro',
      tag: '2,000+ KSCWC',
      en: 'How many Katsina Community Watch Corps (KSCWC) operatives were trained and what equipment was disclosed?',
      ha: 'Jami’an KSCWC nawa aka horar a Katsina kuma waɗanne kayan aiki aka bayyana an saya?',
    },
    {
      id: 'p-bonus-8-frontline',
      category: 'Security',
      categoryHa: 'Tsaro',
      tag: '8 Frontline LGAs',
      en: 'List the 8 frontline security LGAs in Katsina and summarize ACLED/SBM findings.',
      ha: 'Lissafa ƙananan hukumomi 8 na gaba a fannin tsaro a Katsina da rahotannin ACLED/SBM.',
    },
    {
      id: 'p-bonus-hospital-perimeters',
      category: 'Security',
      categoryHa: 'Tsaro',
      tag: '14 Hospitals',
      en: 'What was the ₦703 Million security perimeter upgrade for 14 General Hospitals?',
      ha: 'Mene ne aikin ₦703 Miliyan na gyaran katangar tsaro ga manyan asibitoci 14?',
    },
    {
      id: 'p-bonus-tracka-scope',
      category: 'TSA & Simple Guide',
      categoryHa: 'TSA da Bayani',
      tag: 'Tracka 85.84%',
      en: 'What does Tracka’s 85.84% completion report measure — federal constituency projects or state budget?',
      ha: 'Me rahoton Tracka na 85.84% ke aunawa — ayyukan tarayya ne ko na kasafin jiha?',
    },
    {
      id: 'p-bonus-open-questions-41',
      category: '2027 Election & Civic',
      categoryHa: 'Zaɓen 2027 da FOI',
      tag: '47 Questions (?)',
      en: 'Why does KudinKatsina log 47 open questions (?) and 5-tier evidence grades instead of making accusations?',
      ha: 'Me ya sa KudinKatsina take rubuta tambayoyi 47 (?) da tsarin tabbatar da hujja mai mataki 5 maimakon zargi?',
    },
    {
      id: 'p-bonus-sources-25',
      category: 'TSA & Simple Guide',
      categoryHa: 'TSA da Bayani',
      tag: '30 Direct Sources',
      en: 'What are the 30 direct primary PDFs and canonical sources powering KudinKatsina’s v3 ledger?',
      ha: 'Waɗanne majiyoyi 30 ne kai-tsaye da KudinKatsina ke amfani da su?',
    },
    {
      id: 'p-bonus-health-phc-solar',
      category: 'Projects (?)',
      categoryHa: 'Ayyuka 26 (?)',
      tag: '150+ PHCs',
      en: 'What is disclosed about the renovation and solarization of 150+ Primary Healthcare Centres (PHCs)?',
      ha: 'Me aka bayyana kan gyara da sanya hasken rana a cibiyoyin lafiya (PHCs) sama da 150?',
    },
    {
      id: 'p-bonus-tractors-400',
      category: 'Projects (?)',
      categoryHa: 'Ayyuka 26 (?)',
      tag: '400 Tractors',
      en: 'Audit the ₦21.76 Billion 400 Tractors & Agricultural Mechanisation Hub rollout.',
      ha: 'Yi bincike kan shirin taraktoci 400 da cibiya ta noma na ₦21.76 Biliyan.',
    },
  ];

  list.push(...bonusPrompts);
  cachedLibrary = list;
  return list;
}

/**
 * Smart Offline / Non-Live AI Responder:
 * Works seamlessly even when GEMINI_API_KEY is NOT configured or Gemini API is unavailable.
 * 1. Matches exact or high-similarity pre-configured prompts (114+ library)
 * 2. Detects specific LGAs (single or side-by-side comparison) & specific Capital Projects (PRJ-01..26)
 * 3. Detects key civic topics (2027 election, ₦100 guide, 13 zero-project LGAs, FOI, per-person, road prices, travel, security, TSA/BudgIT)
 * 4. Falls back to scored bilingual BM25 retrieval over the 70+ record Knowledge Base
 */
export function resolveSmartOfflineReply(
  query: string,
  lang: ChatLanguage,
  kb: KnowledgeChunk[],
  explicitPromptId?: string
): SmartOfflineReply {
  const resolvedLang: 'en' | 'ha' =
    lang === 'ha' ? 'ha' : lang === 'en' ? 'en' : detectHausa(query) ? 'ha' : 'en';
  const qNorm = query.toLowerCase().trim();
  const prompts = getAllSmartPrompts();

  // 1. Explicit prebuilt prompt ID or exact text match
  const exactPrompt =
    (explicitPromptId ? prompts.find((p) => p.id === explicitPromptId) : undefined) ??
    prompts.find((p) => p.en.toLowerCase() === qNorm || p.ha.toLowerCase() === qNorm);

  if (exactPrompt) {
    // LGA prompt
    if (exactPrompt.id.startsWith('p-lga-')) {
      const slug = exactPrompt.id.replace('p-lga-', '');
      const lga = LEDGER_DATA.lgas.find(
        (l) => l.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === slug
      );
      if (lga) {
        const res = buildLgaAnswer(lga.name, resolvedLang);
        return {
          reply: res.text,
          sourceIds: res.sourceIds,
          matchedChunks: [],
          resolvedLang,
          followUps: res.followUps,
          matchedPromptId: exactPrompt.id,
        };
      }
    }
    // Project prompt
    if (exactPrompt.id.startsWith('p-proj-')) {
      const pid = exactPrompt.id.replace('p-proj-', '').toUpperCase();
      const res = buildProjectAnswer(pid, resolvedLang);
      return {
        reply: res.text,
        sourceIds: res.sourceIds,
        matchedChunks: [],
        resolvedLang,
        followUps: res.followUps,
        matchedPromptId: exactPrompt.id,
      };
    }
    // Curated prompt with pre-configured answer
    if (exactPrompt.answerEn && exactPrompt.answerHa) {
      return {
        reply: resolvedLang === 'ha' ? exactPrompt.answerHa : exactPrompt.answerEn,
        sourceIds: exactPrompt.sourceIds ?? ['SRC-03'],
        matchedChunks: [],
        resolvedLang,
        followUps:
          (resolvedLang === 'ha' ? exactPrompt.followUpsHa : exactPrompt.followUpsEn) ?? [],
        matchedPromptId: exactPrompt.id,
      };
    }
  }

  // 2. Smart Intent & Entity Detection for free-typed questions!
  // 2a. Explicit Project ID mention (PRJ-01 .. PRJ-26)
  const prjIdMatch = qNorm.match(/\bprj[-\s]?(\d{1,2})\b/i);
  if (prjIdMatch) {
    const pid = `PRJ-${prjIdMatch[1].padStart(2, '0')}`;
    if (LEDGER_DATA.projects.some((p) => p.id === pid)) {
      const res = buildProjectAnswer(pid, resolvedLang);
      return { reply: res.text, sourceIds: res.sourceIds, matchedChunks: [], resolvedLang, followUps: res.followUps };
    }
  }

  // 2b. Detect 1 or 2 specific LGAs mentioned in user's prompt
  const mentionedLgas = LEDGER_DATA.lgas.filter((l) => {
    const n = l.name.toLowerCase();
    if (n === 'katsina') {
      return /\bkatsina\s+(lga|council|local government|karamar hukuma|ƙaramar hukuma)\b/i.test(qNorm);
    }
    const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(qNorm);
  });

  if (mentionedLgas.length === 1) {
    const res = buildLgaAnswer(mentionedLgas[0].name, resolvedLang);
    return { reply: res.text, sourceIds: res.sourceIds, matchedChunks: [], resolvedLang, followUps: res.followUps };
  }
  if (mentionedLgas.length >= 2) {
    const a = buildLgaInsight(mentionedLgas[0]);
    const b = buildLgaInsight(mentionedLgas[1]);
    const reply =
      resolvedLang === 'ha'
        ? [
            `## Kwatanta ${a.lga.name} LGA da ${b.lga.name} LGA`,
            `- **${a.lga.name} (${a.lga.zone}):** \`₦${a.lga.cum_38m_net_bn.toFixed(2)}B\` (Matsayi **#${a.rank}/34** · Mazabu ${a.lga.wards} · ~₦${a.perResidentNgn.toLocaleString()}/mutum · Ayyuka a rubuce: **${a.projects.length}**) [SRC-25]`,
            `- **${b.lga.name} (${b.lga.zone}):** \`₦${b.lga.cum_38m_net_bn.toFixed(2)}B\` (Matsayi **#${b.rank}/34** · Mazabu ${b.lga.wards} · ~₦${b.perResidentNgn.toLocaleString()}/mutum · Ayyuka a rubuce: **${b.projects.length}**) [SRC-25]`,
            '',
            `Bambancin kuɗin FAAC tsakaninsu ya kai \`₦${Math.abs(a.lga.cum_38m_net_bn - b.lga.cum_38m_net_bn).toFixed(2)} Biliyan\`. Dukansu ba sa wallafa rahoton kasafin kuɗi a yanar gizo (0/34).`,
          ].join('\n')
        : [
            `## Side-by-Side Comparison: ${a.lga.name} vs. ${b.lga.name} LGA`,
            `- **${a.lga.name} (${a.lga.zone}):** \`₦${a.lga.cum_38m_net_bn.toFixed(2)}B\` (Rank **#${a.rank}/34** · ${a.lga.wards} wards · ~₦${a.perResidentNgn.toLocaleString()}/resident · Itemized projects: **${a.projects.length}**) [SRC-25]`,
            `- **${b.lga.name} (${b.lga.zone}):** \`₦${b.lga.cum_38m_net_bn.toFixed(2)}B\` (Rank **#${b.rank}/34** · ${b.lga.wards} wards · ~₦${b.perResidentNgn.toLocaleString()}/resident · Itemized projects: **${b.projects.length}**) [SRC-25]`,
            '',
            `Cumulative 38-month FAAC difference: \`₦${Math.abs(a.lga.cum_38m_net_bn - b.lga.cum_38m_net_bn).toFixed(2)} Billion\`. Neither council publishes quarterly budget implementation reports online (0/34 LGAs).`,
          ].join('\n');
    return {
      reply,
      sourceIds: ['SRC-25', 'SRC-21', 'SRC-03'],
      matchedChunks: [],
      resolvedLang,
      followUps:
        resolvedLang === 'ha'
          ? [`Ba ni cikakken bayanin ${a.lga.name} LGA`, `Ba ni cikakken bayanin ${b.lga.name} LGA`, 'Waɗanne ƙananan hukumomi 13 ne ba su da ayyuka a rubuce?']
          : [`Full breakdown for ${a.lga.name} LGA`, `Full breakdown for ${b.lga.name} LGA`, 'Which 13 Katsina LGAs have zero itemized capital projects?'],
    };
  }

  // 2c. Smart Topic Keyword Matching against flagship pre-configured answers
  const topicRules: { pattern: RegExp; promptId: string }[] = [
    { pattern: /\b(election|inec|2027|ballot|february 6|feb 6|za[bɓ]e|kuri'a)\b/i, promptId: 'p-election-2027' },
    { pattern: /\b(100 naira|₦100|were 100|kamar 100|kamar ₦100)\b/i, promptId: 'p-naira-100' },
    { pattern: /\b(zero project|0 project|13 lga|13 local|ba su da ayyuka|marasa ayyuka)\b/i, promptId: 'p-zero-project-lgas' },
    { pattern: /\b(foi|freedom of information|7-day|7 day|takardar neman bayani)\b/i, promptId: 'p-foi-guide' },
    { pattern: /\b(per person|per citizen|per resident|family of 6|household|magidanci|iyali 6)\b/i, promptId: 'p-per-person-family' },
    { pattern: /\b(143\.97|carryover|12\.56|discrepanc|unitemized|disclosure gap|missing capital|ba a rubuta)\b/i, promptId: 'p-unitemized-gap' },
    { pattern: /\b(2\.43|2\.17|0\.53|tsohuwar kasuwa|road price|road cost|per km|farashin titi)\b/i, promptId: 'p-road-price-comparison' },
    { pattern: /\b(travel|catering|foodstuff|vehicle|lodge|tafiye|abinci|motoci)\b/i, promptId: 'p-travel-vs-water' },
    { pattern: /\b(security|kscwc|apc|hilux|bandit|frontline|tsaro)\b/i, promptId: 'p-security-audit' },
    { pattern: /\b(budgit|sftl|tsa|one account|e-procurement|ocds|asusun bai)\b/i, promptId: 'p-budgit-tsa' },
  ];

  for (const rule of topicRules) {
    if (rule.pattern.test(qNorm)) {
      const hit = EXTRA_CURATED_PROMPTS.find((p) => p.id === rule.promptId);
      if (hit && hit.answerEn && hit.answerHa) {
        return {
          reply: resolvedLang === 'ha' ? hit.answerHa : hit.answerEn,
          sourceIds: hit.sourceIds ?? ['SRC-03'],
          matchedChunks: [],
          resolvedLang,
          followUps: (resolvedLang === 'ha' ? hit.followUpsHa : hit.followUpsEn) ?? [],
          matchedPromptId: hit.id,
        };
      }
    }
  }

  // 2d. Keyword match for well-known projects (Zobe, Tractors, Dialysis, Ramadan, Solar, Smart Schools)
  const projKeywords: { pattern: RegExp; pid: string }[] = [
    { pattern: /\bzobe\b/i, pid: 'PRJ-10' },
    { pattern: /\b(tractor|tarakt|mechanis)/i, pid: 'PRJ-15' },
    { pattern: /\b(dialysis|amadi rimi)\b/i, pid: 'PRJ-19' },
    { pattern: /\b(ramadan|grain|palliative|abinci tallafi)\b/i, pid: 'PRJ-25' },
    { pattern: /\b(kofar soro|kofar guga|galadanci)\b/i, pid: 'PRJ-08' },
    { pattern: /\b(smart school|model school|secondary school)\b/i, pid: 'PRJ-18' },
    { pattern: /\b(craft village|kycv|kaseda|msme)\b/i, pid: 'PRJ-24' },
    { pattern: /\b(tsangaya|institutional solar|solar power)\b/i, pid: 'PRJ-26' },
    { pattern: /\b(150\+?\s*phc|primary healthcare centre|solarization)\b/i, pid: 'PRJ-21' },
  ];
  for (const pk of projKeywords) {
    if (pk.pattern.test(qNorm)) {
      const res = buildProjectAnswer(pk.pid, resolvedLang);
      return { reply: res.text, sourceIds: res.sourceIds, matchedChunks: [], resolvedLang, followUps: res.followUps };
    }
  }

  // 3. Fallback to verified bilingual Knowledge Base BM25 responder
  const local = generateLocalKnowledgeReply(query, lang, kb);
  return {
    ...local,
    followUps:
      resolvedLang === 'ha'
        ? [
            'Fassara Tiriliyan ₦2.09 na kuɗin shiga kamar ₦100 ne kacal',
            'Waɗanne ƙananan hukumomi 13 ne ba su da ayyuka a rubuce?',
            'Yaushe za a yi zaɓen Gwamnan Katsina a 2027?',
          ]
        : [
            'Break down Katsina’s ₦2.09T de-duplicated inflows as if it were ₦100',
            'Which 13 Katsina LGAs have zero itemized capital projects?',
            'When is the 2027 Katsina Governorship election?',
          ],
  };
}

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
        `Nawa ne kuɗin FAAC na Katsina gaba ɗaya (₦2.10T)?`,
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
        'Me ya sa farashin tituna ya bambanta tsakanin ₦0.53B/km da ₦2.17B/km?',
        'Nawa ne kuɗin ayyukan da ba a rubuta su daki-daki ba (₦595.64B)?',
        'Yaya matsayin Katsina a BudgIT e-Procurement (5/11)?',
      ],
    };
  }

  return {
    text: [
      `## ${p.id}: ${p.name}`,
      `Verified audit dossier (${p.sector} · ${p.zone}) [${p.source_ids[0] ?? 'SRC-03'}]:`,
      '',
      `- **Disclosed Cost:** \`${costTxt}\``,
      `- **Implied Unit Rate:** \`${unitTxt}\``,
      `- **Contractor / Agency:** ${p.contractor}`,
      `- **Status:** ${p.status} (${p.year}) · **Verification:** ${p.verification}`,
      `- **LGAs Covered:** ${p.lgas.join(', ')}`,
      '',
      `### Official Rationale & Scope`,
      p.official_rationale,
      '',
      `### Documented Open Questions (${p.open_questions.length})`,
      qs,
    ].join('\n'),
    sourceIds: [...p.source_ids],
    followUps: [
      'Why do Katsina road prices range from ₦0.53B/km to ₦2.17B/km?',
      'How much state capital spending is unitemized (₦595.64B gap)?',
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
      'Break down Katsina’s ₦2.10 Trillion as if it were ₦100',
      'Which 13 Katsina LGAs have zero itemized capital projects?',
      'How do I file a 7-day FOI request to my Local Government Chairman?',
    ],
    followUpsHa: [
      'Fassara Tiriliyan ₦2.10 kamar ₦100 ne kacal',
      'Waɗanne ƙananan hukumomi 13 ne ba su da ayyuka a rubuce?',
      'Ta yaya zan rubuta takardar FOI zuwa ga Ciyaman?',
    ],
  },
  {
    id: 'p-naira-100',
    category: 'TSA & Simple Guide',
    categoryHa: 'TSA da Bayani',
    tag: '₦100 Guide',
    en: 'Break down Katsina’s ₦2.10 Trillion public inflows as if it were just ₦100.',
    ha: 'Fassara Tiriliyan ₦2.10 na Jihar Katsina kamar ₦100 ne kacal a sauƙaƙe.',
    answerEn: [
      '## If Katsina’s ₦2.10 Trillion Were Just ₦100',
      'Between May 2023 and Q3 2026, **₦2,104.60 Billion** entered Katsina State and its 34 LGAs [SRC-03] [SRC-25] [SRC-21]:',
      '',
      '### Where Every ₦100 Came From',
      '- **₦40** — Federal FAAC to Katsina State Govt (`₦851.77B`)',
      '- **₦27** — Federal FAAC for the 34 Local Councils (`₦574.16B`)',
      '- **₦25** — Capital Receipts, Grants, Loans & Opening Balances (`₦518.15B`)',
      '- **₦8** — Internal Katsina Taxes — IGR (`₦160.52B`)',
      '',
      '### Where Every ₦100 Went (Tracked vs. Unitemized ?)',
      '- **₦30** — Unitemized State Capital Spending (`₦595.64B` spent in BPRs without contract-level BOQs)',
      '- **₦26** — Unpublished 34-LGA Spend (`0/34` councils publish quarterly BPRs online)',
      '- **₦22** — Salaries, Overheads & Debt Service (`₦459.7B`)',
      '- **₦15** — Named Disclosed Capital Projects (`₦352.74B` across 26 programs)',
      '- **₦5** — Carryover / Unreconciled Cash Balance (?)',
      '- **₦2** — Disclosed Security Architecture (`₦36.85B`)',
    ].join('\n'),
    answerHa: [
      '## Idan Tiriliyan ₦2.10 na Katsina ₦100 Ne Kacal',
      'Tsakanin Mayu 2023 zuwa Q3 2026, **₦2,104.60 Biliyan** ya shiga Jihar Katsina da ƙananan hukumomi 34 [SRC-03] [SRC-25]:',
      '',
      '### Inda Kowane ₦100 Ya Fito',
      '- **₦40** — Kuɗin FAAC na Gwamnatin Jiha (`₦851.77B`)',
      '- **₦27** — Kuɗin FAAC na Ƙananan Hukumomi 34 (`₦574.16B`)',
      '- **₦25** — Tallafi, Lamuni da Ragowar Kuɗin Asusu (`₦518.15B`)',
      '- **₦8** — Harajin Cikin Gida na Katsina — IGR (`₦160.52B`)',
      '',
      '### Inda Kowane ₦100 Ya Tafi',
      '- **₦30** — Ayyukan Jiha da ba a rubuta su daki-daki ba (`₦595.64B ?`)',
      '- **₦26** — Kashe-kashen Ƙananan Hukumomi 34 da ba a buga a yanar gizo ba (`0/34 ?`)',
      '- **₦22** — Albashi, Kashe-kashen Ofis da Biyan Bashi (`₦459.7B`)',
      '- **₦15** — Ayyukan da Aka Rubuta da Suna (`₦352.74B` a shirye-shirye 26)',
      '- **₦5** — Ragowar Kuɗi / Canjin Asusu (?)',
      '- **₦2** — Kuɗin Tsaro da Aka Bayyana (`₦36.85B`)',
    ].join('\n'),
    sourceIds: ['SRC-03', 'SRC-25', 'SRC-21', 'SRC-06'],
    followUpsEn: [
      'How much is ₦2.10 Trillion per Katsina citizen and per family of 6?',
      'Which 13 Katsina LGAs have zero itemized capital projects?',
      'Why is ₦595.64B of state capital spending unitemized?',
    ],
    followUpsHa: [
      'Nawa ne Tiriliyan ₦2.10 ga kowane ɗan Katsina da magidanci mai iyali 6?',
      'Waɗanne ƙananan hukumomi 13 ne ba su da ayyuka a rubuce?',
      'Me ya sa ₦595.64B na ayyukan jiha ba shi da cikakken bayanin kwangila?',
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
    en: 'How much is Katsina’s ₦2.10 Trillion per resident and per family of 6?',
    ha: 'Nawa ne Tiriliyan ₦2.10 na Jihar Katsina ga kowane mutum ɗaya da magidanci mai iyali 6?',
    answerEn: [
      '## Per-Citizen & Per-Household Breakdown',
      'Dividing Katsina’s **₦2,104.60 Billion** combined public inflow (May 2023 – Q3 2026) across the NPC projected population of **10,368,600 residents** (~10.37M) [SRC-03] [SRC-23] [SRC-25]:',
      '',
      '- **Per Resident:** `~₦202,978` (~₦203,000 per man, woman, and child)',
      '- **Per Household (Family of 6):** `~₦1,217,868` (~₦1.22 Million per family)',
      '- **LGA-Only Share (`₦574.16B`):** `~₦55,375` per resident (`~₦332,250` per family of 6)',
      '',
      '> *Note:* Public revenue funds shared infrastructure (roads, schools, clinics, water, security, salaries), not cash handouts — this metric simply helps citizens weigh public value delivered in their ward.',
    ].join('\n'),
    answerHa: [
      '## Rabon Tiriliyan ₦2.10 Ga Kowane Ɗan Gari da Iyali',
      'Idan aka raba jimillar kuɗin shigar Katsina (**₦2,104.60 Biliyan**, Mayu 2023 – Q3 2026) ga kimanin jama’a **10,368,600** (~Miliyan 10.37) [SRC-03] [SRC-23]:',
      '',
      '- **Ga Kowane Mutum Ɗaya:** `~₦202,978` (kusan ₦203,000)',
      '- **Ga Magidanci Mai Iyali 6:** `~₦1,217,868` (kusan Miliyan ₦1.22)',
      '- **Rabon Ƙananan Hukumomi Kaɗai (`₦574.16B`):** `~₦55,375` ga kowane mutum',
      '',
      '> *Lura:* Ba raba tsabar kuɗi ake nufi ba — kuɗin yana gina makarantu, asibitoci, ruwan sha, tituna, da tsaro ne. Wannan lissafin yana taimakawa ƴan ƙasa su auna darajar ayyukan da suka gani a garinsu.',
    ].join('\n'),
    sourceIds: ['SRC-03', 'SRC-23', 'SRC-25'],
    followUpsEn: [
      'Break down Katsina’s ₦2.10 Trillion as if it were ₦100',
      'Compare Katsina’s 2023, 2024, 2025, and 2026 budgets',
      'How much did Daura LGA receive from Abuja?',
    ],
    followUpsHa: [
      'Fassara Tiriliyan ₦2.10 kamar ₦100 ne kacal',
      'Kwatanta kasafin 2023, 2024, 2025 da 2026',
      'Nawa Ƙaramar Hukumar Daura ta karɓa daga Abuja?',
    ],
  },
  {
    id: 'p-unitemized-gap',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka 26 (?)',
    tag: '₦595.64B Gap (?)',
    en: 'Why is ₦595.64 Billion of Katsina State capital spending flagged as an unitemized disclosure gap (?)?',
    ha: 'Me ya sa ₦595.64 Biliyan na kuɗin ayyukan jiha yake da alamar tambaya (?)?',
    answerEn: [
      '## The ₦595.64 Billion Unitemized Capital Gap (?)',
      'From official Katsina State Budget Performance Reports (FY 2023 – Q3 2026) [SRC-03] [SRC-02]:',
      '',
      '- **Total State Capital Expenditure Actuals:** `₦948.38 Billion`',
      '- **26 Named & Disclosed Capital Programs:** `₦352.74 Billion` (`37.2%`)',
      '- **Unitemized Residual Capital Spending (?):** `₦595.64 Billion` (`62.8%`)',
      '',
      '### Why Is It Flagged Neutrally as `?`?',
      'Katsina scores **16/16** on publishing quarterly aggregate BPRs, but only **5/11** on BudgIT’s **e-Procurement / Open Contracting (OCDS)** indicator — meaning individual contractor names, Bills of Quantities (BOQs), and payment milestones for the remaining `₦595.64B` are not publicly itemized online.',
    ].join('\n'),
    answerHa: [
      '## Gibin Bayyana Kwangiloli na ₦595.64 Biliyan (?)',
      'Daga rahotannin kasafin kuɗi na Jihar Katsina (FY 2023 – Q3 2026) [SRC-03] [SRC-02]:',
      '',
      '- **Jimillar Kuɗin Ayyukan Jiha (Capital Actuals):** `₦948.38 Biliyan`',
      '- **Ayyuka 26 da Aka Bayyana da Suna:** `₦352.74 Biliyan` (`37.2%`)',
      '- **Ragowar da Ba a Lissafa Daki-Daki Ba (?):** `₦595.64 Biliyan` (`62.8%`)',
      '',
      'Katsina ta samu **16/16** a wallafa rahoton BPR na gama-gari, amma **5/11** kaɗai a fannin **e-Procurement (OCDS)** — wanda ya sa babu cikakken sunayen ƴan kwangila da farashin ayyuka a yanar gizo.',
    ].join('\n'),
    sourceIds: ['SRC-03', 'SRC-02', 'SRC-12'],
    followUpsEn: [
      'Why do Katsina road prices range from ₦0.53B/km to ₦2.17B/km?',
      'What is Katsina’s BudgIT SFTL transparency ranking?',
      'How can a Katsina citizen file a 7-day FOI request?',
    ],
    followUpsHa: [
      'Me ya sa farashin tituna ya bambanta tsakanin ₦0.53B/km da ₦2.17B/km?',
      'Yaya matsayin Katsina a jadawalin BudgIT SFTL?',
      'Ta yaya ɗan ƙasa zai rubuta takardar FOI?',
    ],
  },
  {
    id: 'p-road-price-comparison',
    category: 'Projects (?)',
    categoryHa: 'Ayyuka 26 (?)',
    tag: 'Road ₦/km',
    en: 'Why did Funtua–Sokoto road cost ₦2.17B/km while Tsohuwar Kasuwa road cost ₦0.53B/km?',
    ha: 'Me ya sa titin Funtua–Sokoto ya kai ₦2.17B/km yayin da titin Tsohuwar Kasuwa ya kai ₦0.53B/km?',
    answerEn: [
      '## Katsina Road Unit-Cost Comparison (₦/km)',
      'Comparing all 7 verified Katsina road contracts with disclosed lengths [SRC-12] [SRC-16]:',
      '',
      '- **Funtua–Sokoto Dualization (5.9 km):** `₦12.80B` -> **`₦2.17B / km`**',
      '- **Mashi–Daura Township Dualization (3.0 km):** `₦5.40B` -> **`₦1.80B / km`**',
      '- **Funtua–Katsina Reconstruction (3.9 km):** `₦5.80B` -> **`₦1.49B / km`**',
      '- **Katsina Metropolis Urban Renewal (>55 km):** `₦74.95B` -> **`₦1.36B / km`**',
      '- **Daura Western Bypass (14.43 km):** `₦19.55B` -> **`₦1.35B / km`**',
      '- **Katsina Eastern Bypass (24 km):** `₦30.00B` -> **`₦1.25B / km`**',
      '- **Tsohuwar Kasuwa Rehab, Funtua (1.2 km):** `₦0.637B` -> **`₦0.53B / km`**',
      '',
      'Dual carriageways with concrete drainage, streetlights, and urban right-of-way compensation legitimately cost more than single-lane asphalt (`~₦0.50B/km`), but **publishing full BOQs** is required so citizens can verify the 4.1× spread.',
    ].join('\n'),
    answerHa: [
      '## Kwatanta Farashin Titunan Katsina a Kowane Kilomita (₦/km)',
      'Daga kwangilolin tituna 7 da aka bayyana tsawonsu [SRC-12] [SRC-16]:',
      '',
      '- **Funtua–Sokoto (5.9 km):** `₦12.80B` -> **`₦2.17B / km`**',
      '- **Mashi–Daura (3.0 km):** `₦5.40B` -> **`₦1.80B / km`**',
      '- **Funtua–Katsina (3.9 km):** `₦5.80B` -> **`₦1.49B / km`**',
      '- **Katsina Metropolis (>55 km):** `₦74.95B` -> **`₦1.36B / km`**',
      '- **Daura Western Bypass (14.43 km):** `₦19.55B` -> **`₦1.35B / km`**',
      '- **Katsina Eastern Bypass (24 km):** `₦30.00B` -> **`₦1.25B / km`**',
      '- **Tsohuwar Kasuwa, Funtua (1.2 km):** `₦0.637B` -> **`₦0.53B / km`**',
      '',
      'Titin hannu biyu mai magudanar ruwa, fitilu, da diyyar gidaje yana da tsada fiye da titin hannu ɗaya (`₦0.50B/km`), amma **wallafa takardar BOQ** ita ce za ta tabbatar da dalilin bambancin ninki 4.1.',
    ].join('\n'),
    sourceIds: ['SRC-12', 'SRC-16', 'SRC-02'],
    followUpsEn: [
      'Tell me about PRJ-01 Katsina Metropolis Urban Renewal (₦74.95B)',
      'Why is ₦595.64B of state capital spending unitemized?',
      'What is Katsina’s BudgIT e-Procurement score?',
    ],
    followUpsHa: [
      'Ba ni bayani kan PRJ-01 Katsina Metropolis Urban Renewal (₦74.95B)',
      'Me ya sa ₦595.64B na ayyukan jiha yake da alamar tambaya?',
      'Yaya matsayin Katsina a BudgIT e-Procurement?',
    ],
  },
  {
    id: 'p-travel-vs-water',
    category: 'Travels & Overheads',
    categoryHa: 'Tafiye-tafiye',
    tag: 'Travel vs Water',
    en: 'Compare Governor’s travel, catering, and vehicles spending against rural water & primary health.',
    ha: 'Kwatanta kuɗin tafiye-tafiyen Gwamna, abinci, da motoci da kuɗin ruwan sha da asibitoci.',
    answerEn: [
      '## Executive Overheads vs. Water, Health & Education',
      'Independent audits of Katsina’s own official BPRs (SolaceBase & WikkiTimes) show [SRC-22] [SRC-04] [SRC-05]:',
      '',
      '- **Governor’s Travel (9M 2025 Actual):** `₦1.688 Billion` (`₦1.081B` local + `₦0.607B` foreign) · **FY 2026 Budget:** `₦3.00 Billion`',
      '- **Foodstuffs & Catering (FY 2024 Actual):** `₦1.80 Billion` — **4.6×** the Rural Water Supply Agency’s `₦390M` capital spend',
      '- **Vehicles, Furniture & Lodges (FY 2025 Budget):** `₦9.39 Billion` (`₦4.41B` OHCS actual in 10M 2024)',
      '- **Total FY 2025 Overheads Actual:** `₦76.15 Billion` (`84.8%` execution)',
      '- **Social Sector Capital Contrast:** Education, Health & Water capital execution lagged **below 25% in H1 2025**; 10M 2025 PHC Agency spent `₦4.6B` & SUBEB `₦6.2B` vs `₦16.0B` debt service.',
    ].join('\n'),
    answerHa: [
      '## Kashe-Kashen Ofis vs. Ruwan Sha, Lafiya da Ilimi',
      'Binciken SolaceBase da WikkiTimes kan rahotannin BPR na Jihar Katsina ya nuna [SRC-22] [SRC-04] [SRC-05]:',
      '',
      '- **Tafiye-tafiyen Gwamna (9M 2025):** `₦1.688 Biliyan` · **Kasafin 2026:** `₦3.00 Biliyan`',
      '- **Abinci da Liƙafa (FY 2024):** `₦1.80 Biliyan` — **ninki 4.6** na kuɗin aikin hukumar ruwan karkara (`₦390M`)',
      '- **Motoci da Gidajen Baƙi (FY 2025):** `₦9.39 Biliyan`',
      '- **Jimillar Overheads (FY 2025):** `₦76.15 Biliyan` (`84.8%` aiwatarwa)',
      '- **Kwatanci da Ilimi da Lafiya:** Aiwatar da ayyukan Ilimi, Lafiya da Ruwa bai kai **25% ba a H1 2025**.',
    ].join('\n'),
    sourceIds: ['SRC-22', 'SRC-04', 'SRC-05', 'SRC-03'],
    followUpsEn: [
      'How much did Katsina spend on security (₦36.85B) and what did it buy?',
      'Why did debt servicing take 55.3% of Katsina IGR in 9M 2026?',
      'Tell me about the Zobe Water Supply Project (₦31B)',
    ],
    followUpsHa: [
      'Nawa Katsina ta kashe a tsaro (₦36.85B) kuma me aka saya?',
      'Me ya sa biyan bashi ya cinye 55.3% na harajin IGR a 2026?',
      'Ba ni bayani kan aikin ruwan Zobe (₦31B)',
    ],
  },
  {
    id: 'p-security-audit',
    category: 'Security',
    categoryHa: 'Tsaro',
    tag: '₦36.85B Security',
    en: 'What did Katsina’s ₦36.85 Billion security spending buy, and what is the frontline reality?',
    ha: 'Me kuɗin tsaro na ₦36.85 Biliyan a Katsina ya saya, kuma yaya halin ƙananan hukumomin gaba?',
    answerEn: [
      '## Katsina Security Spend (`₦36.85B`) vs. Frontline Reality',
      'Official state briefings confirm cumulative State + 34-LGA security outlays of **₦36.85 Billion** [SRC-09] [SRC-10]:',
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
      '## Kuɗin Tsaro (`₦36.85B`) vs. Halin Ƙananan Hukumomin Gaba',
      'Bayanan gwamnati sun tabbatar da kashe **₦36.85 Biliyan** (Jiha + Ƙananan Hukumomi 34) [SRC-09] [SRC-10]:',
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
    tag: 'BudgIT 30/36',
    en: 'Explain Katsina’s BudgIT SFTL rank (30th/36), e-Procurement score (5/11), and TSA promise.',
    ha: 'Yi bayani kan matsayin Katsina na 30/36 a BudgIT, maki 5/11 a e-Procurement, da asusun TSA.',
    answerEn: [
      '## BudgIT SFTL Transparency & The TSA Promise',
      'Katsina’s transparency profile shows strong aggregate reporting alongside a major contract-level blindspot [SRC-02] [SRC-11]:',
      '',
      '- **Overall BudgIT SFTL Rank:** **30th out of 36 states** (`81%` overall score)',
      '- **Quarterly BPR Publication:** `16 / 16` (Strong — published on time)',
      '- **Citizens’ Budget:** `13 / 15` · **State Fiscal Website:** `11 / 12`',
      '- **e-Procurement / Open Contracting (OCDS):** **`5 / 11` (Major Gap)** — lacks live contractor identities, tender bids, BOQs, and payment milestones',
      '- **Treasury Single Account (TSA):** Signed July 3, 2023; boosted IGR to `₦64.29B` in 2025 via cashless POS taxes, but functions as an internal treasury pool rather than a public citizen-facing live payment portal.',
    ].join('\n'),
    answerHa: [
      '## Matsayin BudgIT SFTL da Asusun Bai Ɗaya (TSA)',
      'Rahoton BudgIT ya nuna Katsina tana buga rahoton gama-gari amma tana da gibi wajen bayyana kwangiloli [SRC-02] [SRC-11]:',
      '',
      '- **Matsayi Gaba Ɗaya:** **Na 30 cikin jihohi 36** (`81%`)',
      '- **Wallafa Rahoton BPR:** `16 / 16` · **Kasafin Ƴan Ƙasa:** `13 / 15`',
      '- **Bayyana Kwangiloli (OCDS e-Procurement):** **`5 / 11` (Babban Gibi)** — babu cikakken sunayen ƴan kwangila da farashin ayyuka a fili',
      '- **Asusun TSA:** An sa hannu ranar 3 ga Yuli, 2023 kuma ya haɓaka IGR zuwa `₦64.29B` a 2025, amma na cikin gida ne kawai — ƴan ƙasa ba sa ganin kuɗin kai-tsaye a yanar gizo.',
    ].join('\n'),
    sourceIds: ['SRC-02', 'SRC-11', 'SRC-06'],
    followUpsEn: [
      'Why is ₦595.64B of state capital spending unitemized?',
      'How can a Katsina citizen file a 7-day FOI request?',
      'Break down Katsina’s ₦2.10 Trillion as if it were ₦100',
    ],
    followUpsHa: [
      'Me ya sa ₦595.64B na ayyukan jiha yake da alamar tambaya?',
      'Ta yaya zan rubuta takardar FOI ta kwanaki 7?',
      'Fassara Tiriliyan ₦2.10 kamar ₦100 ne kacal',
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
      tag: '₦3.00B FY26',
      en: 'Why was Governor’s travel budgeted at ₦3.00 Billion in FY 2026 after ₦1.69B actual in 9M 2025?',
      ha: 'Me ya sa aka ware ₦3.00 Biliyan ga tafiye-tafiyen Gwamna a 2026 bayan kashe ₦1.69B a watanni 9 na 2025?',
    },
    {
      id: 'p-bonus-catering-water',
      category: 'Travels & Overheads',
      categoryHa: 'Tafiye-tafiye',
      tag: '4.6× Water',
      en: 'How does FY 2024 catering spend (₦1.80B) compare to the rural water supply agency (₦390M)?',
      ha: 'Yaya kuɗin abinci da liƙafa na 2024 (₦1.80B) ya kwatanta da kuɗin hukumar ruwan karkara (₦390M)?',
    },
    {
      id: 'p-bonus-vehicles-lodges',
      category: 'Travels & Overheads',
      categoryHa: 'Tafiye-tafiye',
      tag: '₦9.39B Vehicles',
      en: 'Break down the ₦9.39 Billion FY 2025 budget for official vehicles, furniture, and Abuja/state lodges.',
      ha: 'Yi bayanin kasafin ₦9.39 Biliyan na 2025 don motocin gwamnati, kayan ɗaki, da gidajen baƙi.',
    },
    {
      id: 'p-bonus-overheads-76b',
      category: 'Travels & Overheads',
      categoryHa: 'Tafiye-tafiye',
      tag: '₦76.15B Overheads',
      en: 'How did FY 2025 overheads reach ₦76.15 Billion (84.8% execution) while social capital lagged?',
      ha: 'Ta yaya kashe-kashen ofis (overheads) suka kai ₦76.15 Biliyan (84.8%) a 2025 yayin da ayyukan jama’a suka yi jinkiri?',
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
      tag: '41 Questions (?)',
      en: 'Why does KudinKatsina log 41 open questions (?) instead of making accusations?',
      ha: 'Me ya sa KudinKatsina take rubuta tambayoyi 41 (?) maimakon zargi?',
    },
    {
      id: 'p-bonus-sources-25',
      category: 'TSA & Simple Guide',
      categoryHa: 'TSA da Bayani',
      tag: '25 Sources',
      en: 'What are the 25 verified public sources powering KudinKatsina’s ledger?',
      ha: 'Waɗanne majiyoyi 25 ne tabbatattu da KudinKatsina ke amfani da su?',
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
    { pattern: /\b(595|unitemized|disclosure gap|missing capital|ba a rubuta)\b/i, promptId: 'p-unitemized-gap' },
    { pattern: /\b(2\.17|0\.53|tsohuwar kasuwa|road price|road cost|per km|farashin titi)\b/i, promptId: 'p-road-price-comparison' },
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
            'Fassara Tiriliyan ₦2.10 kamar ₦100 ne kacal',
            'Waɗanne ƙananan hukumomi 13 ne ba su da ayyuka a rubuce?',
            'Yaushe za a yi zaɓen Gwamnan Katsina a 2027?',
          ]
        : [
            'Break down Katsina’s ₦2.10 Trillion as if it were ₦100',
            'Which 13 Katsina LGAs have zero itemized capital projects?',
            'When is the 2027 Katsina Governorship election?',
          ],
  };
}

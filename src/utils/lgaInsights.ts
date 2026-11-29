import { LEDGER_DATA } from '../data/ledgerData';

export type LgaItem = (typeof LEDGER_DATA.lgas)[number];
export type ProjectItem = (typeof LEDGER_DATA.projects)[number];

export const SITE_HOST = 'www.kudinkatsina.vercel.app';
export const SITE_BASE = `https://${SITE_HOST}`;

/** Illustrative unit costs already used across the platform's Daily Decide / Share cards. */
export const UNIT_COSTS_M = { borehole: 15, classroom: 10, phc: 60 } as const;

export function lgaSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function findLgaBySlug(raw: string): LgaItem | undefined {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // keep raw
  }
  const s = lgaSlug(decoded);
  return LEDGER_DATA.lgas.find((l) => lgaSlug(l.name) === s);
}

export const lgaShareUrl = (name: string) => `${SITE_BASE}/lga/${lgaSlug(name)}`;

export const LGAS_BY_FAAC: LgaItem[] = [...LEDGER_DATA.lgas].sort(
  (a, b) => b.cum_38m_net_bn - a.cum_38m_net_bn
);

export const LGAS_BY_NAME: LgaItem[] = [...LEDGER_DATA.lgas].sort((a, b) => a.name.localeCompare(b.name));

const STATE_AVG_BN = LEDGER_DATA.lgas.reduce((a, l) => a + l.cum_38m_net_bn, 0) / LEDGER_DATA.lgas.length;

export const STATEWIDE_PROJECTS: ProjectItem[] = LEDGER_DATA.projects.filter((p) =>
  (p.lgas as readonly string[]).some((x) => /all 34/i.test(x))
);

export interface LgaYearRow {
  key: string;
  label: string;
  valueBn: number;
}

export interface LgaMonthRow {
  month: string;
  label: string;
  year: number;
  valueM: number;
}

export interface LgaInsight {
  lga: LgaItem;
  rank: number;
  total: number;
  stateAvgBn: number;
  vsAvgPct: number;
  perResidentNgn: number;
  perHouseholdNgn: number;
  perWardM: number;
  yearly: LgaYearRow[];
  monthly: LgaMonthRow[];
  peak: LgaMonthRow;
  latest: LgaMonthRow;
  first: LgaMonthRow;
  growthPct: number;
  projects: ProjectItem[];
  projectsTotalBn: number;
  openQuestions: number;
  equivalents: { boreholes: number; classrooms: number; phcs: number };
}

export function buildLgaInsight(lga: LgaItem): LgaInsight {
  const total = LEDGER_DATA.lgas.length;
  const rank = LGAS_BY_FAAC.findIndex((l) => l.name === lga.name) + 1;
  const vsAvgPct = ((lga.cum_38m_net_bn - STATE_AVG_BN) / STATE_AVG_BN) * 100;
  const perResidentNgn = Math.round((lga.cum_38m_net_bn * 1e9) / lga.pop_proj);
  const perWardM = (lga.cum_38m_net_bn * 1000) / lga.wards;

  const yearly: LgaYearRow[] = [
    { key: '2023', label: 'Jun–Dec 2023', valueBn: lga.est_jun_dec_2023_bn },
    { key: '2024', label: '2024', valueBn: lga.est_2024_net_bn },
    { key: '2025', label: '2025', valueBn: lga.est_2025_bn },
    { key: '2026', label: 'Jan–Jul 2026', valueBn: lga.est_2026_7m_bn },
  ];

  const monthly: LgaMonthRow[] = LEDGER_DATA.lga_monthly_series.map((m) => ({
    month: m.month,
    label: m.label,
    year: m.year,
    valueM: lga.monthly_inflows_m[m.month as keyof typeof lga.monthly_inflows_m] ?? 0,
  }));
  const peak = monthly.reduce((a, b) => (b.valueM > a.valueM ? b : a), monthly[0]);
  const first = monthly[0];
  const latest = monthly[monthly.length - 1];
  const growthPct = first.valueM > 0 ? ((latest.valueM - first.valueM) / first.valueM) * 100 : 0;

  const projects = LEDGER_DATA.projects.filter((p) => (p.lgas as readonly string[]).includes(lga.name));
  const projectsTotalBn = projects.reduce((a, p) => a + (p.disclosed_cost_bn ?? 0), 0);
  const openQuestions = projects.reduce((a, p) => a + p.open_questions.length, 0);

  const cumM = lga.cum_38m_net_bn * 1000;
  return {
    lga,
    rank,
    total,
    stateAvgBn: STATE_AVG_BN,
    vsAvgPct,
    perResidentNgn,
    perHouseholdNgn: perResidentNgn * 6,
    perWardM,
    yearly,
    monthly,
    peak,
    latest,
    first,
    growthPct,
    projects,
    projectsTotalBn,
    openQuestions,
    equivalents: {
      boreholes: Math.floor(cumM / UNIT_COSTS_M.borehole),
      classrooms: Math.floor(cumM / UNIT_COSTS_M.classroom),
      phcs: Math.floor(cumM / UNIT_COSTS_M.phc),
    },
  };
}

export const fmtNgn = (n: number) => `₦${Math.round(n).toLocaleString('en-NG')}`;

export function buildShareText(insight: LgaInsight, lang: 'en' | 'ha'): string {
  const { lga } = insight;
  const url = lgaShareUrl(lga.name);
  if (lang === 'ha') {
    return `Shin ka san nawa Abuja ta aika wa ƙaramar hukumar ${lga.name} tun tsakiyar 2023? ₦${lga.cum_38m_net_bn.toFixed(2)}B (kusan ${fmtNgn(insight.perResidentNgn)} ga kowane mutum). Duba abin da aka yi da shi 👉 ${url} #KudinKatsina`;
  }
  return `Do you know how much money Abuja sent ${lga.name} LGA since mid-2023? ₦${lga.cum_38m_net_bn.toFixed(2)}B (≈ ${fmtNgn(insight.perResidentNgn)} per resident, #${insight.rank} of ${insight.total} LGAs). See what has been done with it 👉 ${url} #KudinKatsina`;
}

export function buildFoiLetter(insight: LgaInsight, dateLabel: string): string {
  const { lga } = insight;
  const projectLines = insight.projects
    .slice(0, 5)
    .map((p) => `   - ${p.name}`)
    .join('\n');
  const tierLine =
    lga.security_tier === 'Frontline'
      ? '7. The amount and purpose of any security-related support (vehicles, allowances, community-watch contributions) funded by the council.\n'
      : '7. Any contributions made by the council to State-led security, health or education programmes since June 2023.\n';

  return [
    'FREEDOM OF INFORMATION ACT, 2011 — REQUEST FOR PUBLIC RECORDS',
    '',
    `Date: ${dateLabel}`,
    `To: The Chairman / Clerk to the Council, ${lga.name} Local Government Council, Katsina State`,
    `From: [Your full name], resident of [Your ward], ${lga.name} LGA`,
    '',
    'Dear Sir/Madam,',
    '',
    `Under Sections 1 and 4 of the Freedom of Information Act, 2011, I respectfully request copies of the following public records of ${lga.name} Local Government for June 2023 to date:`,
    '',
    `1. Monthly statutory allocation, VAT and other FAAC receipts credited to the council, showing gross, deductions and net amounts. (Public data estimates about ₦${lga.cum_38m_net_bn.toFixed(2)}B net inflow since mid-2023 — please confirm or correct this figure.)`,
    '2. The approved annual budgets and the quarterly / annual budget implementation reports for 2023, 2024, 2025 and 2026.',
    '3. A list of all contracts awarded (title, contractor, award sum, date, ward/location, completion status) with payment certificates.',
    `4. The Ward Community Development Programme (CDP) projects for each of the ${lga.wards} wards: amount, contractor and completion status. (Reported Phase 1 floor: ₦${lga.cdp_phase1_m}M.)`,
    projectLines
      ? `5. Status and completion records for projects tracked in this LGA:\n${projectLines}`
      : '5. A list of capital projects executed in this LGA since June 2023, with cost and completion status.',
    '6. The membership and mandate of the council’s procurement and audit committees.',
    tierLine.trimEnd(),
    '',
    'Section 4 of the Act requires a response within 7 days of receipt. If any part of this request is refused, I ask for the specific exemption relied upon and the name of the officer responsible, as the Act provides.',
    '',
    'This request is made in the public interest, in good faith and without accusation against any person. Thank you.',
    '',
    'Yours faithfully,',
    '[Your name]   [Phone / email]',
    '',
    `Prepared with data from ${SITE_HOST}/lga/${lgaSlug(lga.name)} (not legal advice).`,
  ].join('\n');
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/** Opens the native share sheet when available, otherwise copies the link. Returns what happened. */
export async function shareLgaNative(insight: LgaInsight, lang: 'en' | 'ha'): Promise<'shared' | 'copied' | 'failed'> {
  const text = buildShareText(insight, lang);
  const url = lgaShareUrl(insight.lga.name);
  try {
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title: `${insight.lga.name} LGA — KudinKatsina`, text, url });
      return 'shared';
    }
  } catch {
    return 'failed';
  }
  return (await copyText(text)) ? 'copied' : 'failed';
}

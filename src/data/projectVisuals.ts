import type React from 'react';
import {
  Building2,
  Droplets,
  GraduationCap,
  Landmark,
  Route,
  ShieldAlert,
  Stethoscope,
  Sun,
  Tractor,
  Wheat,
} from 'lucide-react';

export interface SectorVisualMeta {
  sector: string;
  shortLabel: string;
  image: string;
  alt: string;
  caption: string;
  icon: React.ComponentType<{ className?: string }>;
  chipClass: string;
  iconBgClass: string;
}

export const SITE_VISUALS = {
  katsinaHero: '/images/katsina-hero-banner.webp',
  roads: '/images/works-roads.webp',
  water: '/images/water-sanitation.webp',
  security: '/images/security-frontline.webp',
  agriculture: '/images/agriculture-tractors.webp',
  education: '/images/education-schools.webp',
  health: '/images/health-clinics.webp',
  grassroots: '/images/grassroots-wards.webp',
  economy: '/images/economy-solar.webp',
  social: '/images/social-relief.webp',
  dailyDecideBg: '/images/daily-decide-bg.webp',
  shareCardsBg: '/images/share-cards-bg.webp',
  executiveOverheadsBg: '/images/executive-overheads-bg.webp',
  transparencyBg: '/images/transparency-open-data-bg.webp',
} as const;

export const ALT_REALITY_VISUALS = {
  security: '/images/security-frontline.webp',
  solar: '/images/alt-reality/solar-minigrid.jpg',
  health: '/images/alt-reality/health-phc.jpg',
  education: '/images/alt-reality/education-school.jpg',
  water: '/images/alt-reality/water-irrigation.jpg',
  roads: '/images/alt-reality/roads-mobility.jpg',
  agro: '/images/alt-reality/agro-security.jpg',
} as const;

export const SECTOR_VISUALS: Record<string, SectorVisualMeta> = {
  'Works & Roads': {
    sector: 'Works & Roads',
    shortLabel: 'Roads',
    image: SITE_VISUALS.roads,
    alt: 'Illustrative Northern Nigerian asphalt dual carriageway with lined drainage and solar street lights',
    caption: 'Illustrative road infrastructure visual · Verified against Katsina BPRs',
    icon: Route,
    chipClass: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
    iconBgClass: 'bg-sky-600 text-white',
  },
  'Water & Sanitation': {
    sector: 'Water & Sanitation',
    shortLabel: 'Water',
    image: SITE_VISUALS.water,
    alt: 'Illustrative solar-powered community water supply tank and public taps in Northern Nigeria',
    caption: 'Illustrative water supply visual · Verified against Zobe & STOWASSA records',
    icon: Droplets,
    chipClass: 'bg-cyan-50 text-cyan-800 ring-1 ring-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-500/30',
    iconBgClass: 'bg-cyan-600 text-white',
  },
  'Security & Home Affairs': {
    sector: 'Security & Home Affairs',
    shortLabel: 'Security',
    image: SITE_VISUALS.security,
    alt: 'Illustrative frontline community safety outpost and patrol pickups in Northern Nigeria',
    caption: 'Illustrative frontline security visual · Verified against KSCWC & ACLED records',
    icon: ShieldAlert,
    chipClass: 'bg-rose-50 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30',
    iconBgClass: 'bg-rose-600 text-white',
  },
  'Agriculture & Food Security': {
    sector: 'Agriculture & Food Security',
    shortLabel: 'Agriculture',
    image: SITE_VISUALS.agriculture,
    alt: 'Illustrative mechanized farm tractors operating on irrigated farmland in Northern Nigeria',
    caption: 'Illustrative agricultural mechanisation visual · Verified BPR allocation data',
    icon: Tractor,
    chipClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
    iconBgClass: 'bg-[#008751] text-white',
  },
  Education: {
    sector: 'Education',
    shortLabel: 'Education',
    image: SITE_VISUALS.education,
    alt: 'Illustrative modern solar-powered public secondary school campus in Northern Nigeria',
    caption: 'Illustrative public school infrastructure visual · Verified BPR records',
    icon: GraduationCap,
    chipClass: 'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
    iconBgClass: 'bg-indigo-600 text-white',
  },
  Health: {
    sector: 'Health',
    shortLabel: 'Health',
    image: SITE_VISUALS.health,
    alt: 'Illustrative modern public hospital wing and solar-powered primary healthcare centre in Northern Nigeria',
    caption: 'Illustrative public healthcare visual · Verified against Katsina health records',
    icon: Stethoscope,
    chipClass: 'bg-teal-50 text-teal-800 ring-1 ring-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30',
    iconBgClass: 'bg-teal-600 text-white',
  },
  'Grassroots & LGA Dev': {
    sector: 'Grassroots & LGA Dev',
    shortLabel: 'Wards & LGAs',
    image: SITE_VISUALS.grassroots,
    alt: 'Illustrative Katsina ward civic square and modern community market stalls',
    caption: 'Illustrative ward development visual · Verified against 361-Ward CDP & FAAC data',
    icon: Building2,
    chipClass: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
    iconBgClass: 'bg-amber-600 text-white',
  },
  'Economy & Energy': {
    sector: 'Economy & Energy',
    shortLabel: 'Solar & MSME',
    image: SITE_VISUALS.economy,
    alt: 'Illustrative solar photovoltaic array beside a Northern Nigerian youth craft and innovation hub',
    caption: 'Illustrative clean energy & enterprise visual · Verified KASEDA/KYCV records',
    icon: Sun,
    chipClass: 'bg-yellow-50 text-yellow-800 ring-1 ring-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:ring-yellow-500/30',
    iconBgClass: 'bg-amber-500 text-white',
  },
  'Social Protection & Relief': {
    sector: 'Social Protection & Relief',
    shortLabel: 'Food Relief',
    image: SITE_VISUALS.social,
    alt: 'Illustrative community grain reserve depot and food relief distribution warehouse',
    caption: 'Illustrative social relief visual · Verified against Katsina palliative disclosures',
    icon: Wheat,
    chipClass: 'bg-orange-50 text-orange-800 ring-1 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30',
    iconBgClass: 'bg-orange-600 text-white',
  },
};

const FALLBACK_VISUAL: SectorVisualMeta = {
  sector: 'Public Sector',
  shortLabel: 'Public',
  image: SITE_VISUALS.katsinaHero,
  alt: 'Illustrative Katsina State civic skyline and Gobarau Minaret at golden hour',
  caption: 'Illustrative Katsina civic visual · Verified public finance records',
  icon: Landmark,
  chipClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  iconBgClass: 'bg-[#008751] text-white',
};

export function getSectorVisual(sector: string): SectorVisualMeta {
  return SECTOR_VISUALS[sector] ?? FALLBACK_VISUAL;
}

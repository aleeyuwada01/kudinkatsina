import { ALT_REALITY_VISUALS } from './projectVisuals';

export type AltRealityScenarioId = 'state_capex' | 'state_plus_lga';

export interface AltRealityLineItem {
  item: string;
  quantity: string;
  unitCost: string;
  amountBn: number;
  basis: string;
}

export interface AltRealitySector {
  id: 'security' | 'solar' | 'health' | 'education' | 'water' | 'roads' | 'agro';
  titleEn: string;
  titleHa: string;
  shortTitle: string;
  taglineEn: string;
  taglineHa: string;
  image: string;
  imageAlt: string;
  colorHex: string;
  badgeClass: string;
  allocationBn: number; // Exact sum across 7 sectors = ₦892.49B (Verified FY24–Q3 2026 State Capital Cash)
  lgaBonusBn: number; // Exact sum across 7 sectors = ₦222.26B (40% of ₦555.66B 34-LGA Net FAAC)
  headlineDeliverable: string;
  lgaBonusDeliverable: string;
  currentAuditedReality: {
    label: string;
    points: string[];
  };
  alternateRealityImpact: {
    label: string;
    points: string[];
  };
  lineItems: AltRealityLineItem[];
  sourceIds: string[];
}

export interface AltRealityTimelineStep {
  year: string;
  phase: string;
  titleEn: string;
  titleHa: string;
  summaryEn: string;
  summaryHa: string;
  capitalDeployedBn: number;
  milestones: string[];
  governanceShift: string;
}

export const ALT_REALITY_SCENARIOS: Record<
  AltRealityScenarioId,
  {
    id: AltRealityScenarioId;
    label: string;
    shortLabel: string;
    totalBn: number;
    subtitle: string;
    badge: string;
  }
> = {
  state_capex: {
    id: 'state_capex',
    label: 'Verified State Capital Cash Envelope (₦892.49B)',
    shortLabel: 'State Capex Only (₦892.49B)',
    totalBn: 892.49,
    subtitle:
      'Matches the verified FY24–Q3 2026 Katsina State BPR Capital Cash envelope (₦304.44B FY24 + ₦342.56B FY25 + ₦245.49B 9M 2026). Keeps salaries, pensions, debt service, and 34-LGA FAAC untouched.',
    badge: 'Exact Audited State Capex Envelope',
  },
  state_plus_lga: {
    id: 'state_plus_lga',
    label: 'State Capex + 40% of 34-LGA Net FAAC (₦1,114.75B)',
    shortLabel: 'State + 40% LGA FAAC (₦1.11T)',
    totalBn: 1114.75,
    subtitle:
      'Illustrates joint State–LGA capital co-investment by adding 40% (₦222.26B) of the 34 LGAs’ ₦555.66B Net FAAC (leaving 60% for council salaries & operations) under coordinated quarterly ward reporting.',
    badge: '+₦222.26B Coordinated LGA Co-Investment',
  },
};

export const ALT_REALITY_SECTORS: AltRealitySector[] = [
  {
    id: 'security',
    titleEn: 'Security, Frontline Mobility & Community Resilience',
    titleHa: 'Tsaro, Kayayyakin Sintiri da Kare Al’ummomin Ƙauyuka',
    shortTitle: 'Security',
    taglineEn:
      'A structured ₦120B state-level security logistics architecture — pairing frontline mobility, fortified solar outposts, early-warning comms, and vetted community watch welfare in coordination with federal forces.',
    taglineHa:
      'Tsarin raba ₦120B na kayan aikin tsaro: motocin sintiri, sansanonin tsaro 85 a ƙananan hukumomin iyaka, hasumiyar sadarwa 60, da albashi da inshorar jami’an tsaron al’umma.',
    image: ALT_REALITY_VISUALS.security,
    imageAlt:
      'Illustrative Katsina solar-lit frontline community safety outpost with patrol pickups and rural road access',
    colorHex: '#e11d48',
    badgeClass:
      'bg-rose-500/15 text-rose-800 ring-1 ring-rose-400/40 dark:bg-rose-500/15 dark:text-rose-300',
    allocationBn: 120.0,
    lgaBonusBn: 28.0,
    headlineDeliverable: '85 Frontline Outposts + 20 APCs + 180 Pickups + 60 Comms Masts + KSCWC Welfare',
    lgaBonusDeliverable: '+34 LGA solar market/perimeter security lighting, local radio handsets & community watch logistics',
    currentAuditedReality: {
      label: 'Published Baseline Context (2023–2026)',
      points: [
        'Katsina has committed substantial resources to frontline security (₦36.87B cumulative disclosed spend, KSCWC formation, 10 APCs, 70 Hilux pickups, and 700 motorcycles, SRC-09, SRC-10).',
        'Under Nigeria’s constitution, armed policing and military command remain federal responsibilities; state budgets primarily fund logistics, mobility, community watch stipends, and joint taskforce support.',
        '8 frontline LGAs (Batsari, Jibia, Safana, Danmusa, Kankara, Faskari, Dandume, Sabuwa) and 9 adjacent LGAs still experience rural telecom blind spots, displacement pressures, and multi-year logistics wear.',
      ],
    },
    alternateRealityImpact: {
      label: 'Modeled Allocation Scenario (₦120.00B)',
      points: [
        'Mobility & Maintenance (₦35B): 20 APCs, 180 rugged 4×4 patrol pickups, 1,500 off-road motorcycles, plus 3 zonal maintenance/spare depots so vehicles remain operational past year one.',
        'Outposts & Comms (₦49B): 85 fortified solar-lit forward outposts across frontline & adjacent LGAs, safe-school perimeter upgrades for 160 rural schools, and 60 solar VHF/UHF radio & emergency cellular masts in telecom blackspots.',
        'Welfare & Joint Ops (₦36B): Biometric-verified stipends, ballistic vests, and group life/injury insurance for ~4,500 vetted community watch personnel, alongside federal joint-taskforce logistics and displaced-farmer recovery.',
      ],
    },
    lineItems: [
      {
        item: 'Frontline Patrol Fleet & Zonal Maintenance Depots (20 APCs, 180 4×4 Pickups, 1,500 Motorcycles + 3 Workshops)',
        quantity: '1,700 assets + 3 depots',
        unitCost: '₦350M APC · ₦115M 4×4 · ₦2.2M bike',
        amountBn: 35.0,
        basis: '2024–2026 Nigerian security fleet & spares benchmarks (SRC-09, SRC-10); includes ₦4B dedicated spare-parts & workshop fund',
      },
      {
        item: '85 Fortified Solar-Lit Forward Outposts (Frontline & Adjacent LGAs) + 160 Safe-School Perimeter Upgrades',
        quantity: '85 outposts + 160 schools',
        unitCost: '₦180M outpost · ₦60M school fence',
        amountBn: 28.0,
        basis: 'Reinforced concrete/sandbagged perimeter watch posts with solar lighting + safe-school gates & rural bush-clearing reserve (₦3.1B)',
      },
      {
        item: '60 Solar Early-Warning Radio/Cellular Masts, Reconnaissance Drones, Night Optics & 3 Zonal Command Rooms',
        quantity: '60 masts + 3 dispatch hubs',
        unitCost: '₦160M / solar tower',
        amountBn: 21.0,
        basis: 'Off-grid rural VHF/UHF & emergency telecom repeaters (₦9.6B) + tactical recon drones, GPS fleet trackers & dispatch ops (₦11.4B)',
      },
      {
        item: 'Vetted Community Watch Stipends, Protective Gear, Training & Group Life/Injury Insurance (3 Years)',
        quantity: '~4,500 personnel (36 mos)',
        unitCost: '₦7.00B / year ring-fenced',
        amountBn: 21.0,
        basis: 'Biometric payroll, ballistic vests/helmets, refresher training, medical cover & family support for frontline personnel',
      },
      {
        item: 'Federal Joint-Taskforce Logistics Support (Police/Army/DSS/NSCDC) & Displaced-Community Recovery',
        quantity: 'Statewide coordination',
        unitCost: '₦9B joint ops · ₦6B recovery',
        amountBn: 15.0,
        basis: 'Operational fuel, rations, joint-barracks logistics, community peacebuilding & livelihood restart grants for affected rural households',
      },
    ],
    sourceIds: ['SRC-09', 'SRC-10', 'SRC-11', 'SRC-03'],
  },
  {
    id: 'solar',
    titleEn: 'Decentralized Community Solar & Productive-Use Power',
    titleHa: 'Wutar Sola ta Al’umma da Masana’antu (Tsarin Gaskiya)',
    shortTitle: 'Solar & Power',
    taglineEn:
      'Channeling Katsina’s strong Sahelian solar irradiance into 520 community hybrid mini-grids (12–16 hrs/day metered power), critical-load hospital backup, and 20 MWp daytime agro-solar hubs.',
    taglineHa:
      'Amfani da hasken ranar Katsina don gina tashoshin wutar sola 520 (awa 12–16 a rana), wutar gaggawa ga asibitoci 395, da tashoshin masana’antu na rana 20 MWp.',
    image: ALT_REALITY_VISUALS.solar,
    imageAlt:
      'Illustrative Katsina community solar mini-grid powering daytime grain mills, water pumps, and evening lighting',
    colorHex: '#f59e0b',
    badgeClass:
      'bg-amber-500/15 text-amber-800 ring-1 ring-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300',
    allocationBn: 175.0,
    lgaBonusBn: 42.0,
    headlineDeliverable: '520 Ward Mini-Grids (12–16 hr/day) + 395 Clinic Backups + 20 MWp Daytime Agro-Solar',
    lgaBonusDeliverable: '+180 extra ward mini-grids (700 total) & solar streetlights across 34 LGA markets',
    currentAuditedReality: {
      label: 'Published Baseline Context (2023–2026)',
      points: [
        'Households, clinics, and SMEs across Katsina rely heavily on an intermittent national grid (KEDCO/TCN) and high-cost petrol/diesel generators.',
        'State institutional solar projects (such as clinic and Tsangaya solarization, PRJ-21 & PRJ-26) have initiated off-grid adoption, though statewide ward-level capacity maps remain limited.',
        'Realistic rural electrification cannot guarantee unlimited 24/7 power overnight: battery bank sizing, Harmattan dust maintenance, and private operator tariff recovery govern sustainable uptime.',
      ],
    },
    alternateRealityImpact: {
      label: 'Modeled Allocation Scenario (₦175.00B)',
      points: [
        '520 × 100 kWp hybrid solar + LiFePO4 mini-grids (~1.4 per ward across 361 wards) delivering realistic 12–16 hrs/day of metered daytime productive power (mills, welders, cold rooms) and evening residential lighting under cost-recovery private O&M.',
        'Dedicated critical-load solar-battery backup on all 34 General Hospitals and 361 Ward PHCs — protecting maternity rooms, surgical lights, labs, and vaccine cold chains while cutting diesel runtime by ~65–75% (grid/generator kept as secondary backup).',
        '3 Zonal Daytime Agro-Industrial Solar-Hybrid Parks (20 MWp total across Katsina, Funtua, and Daura) synchronized with existing feeders to lower daytime SME energy bills, plus a ₦6.52B transformer & maintenance reserve.',
      ],
    },
    lineItems: [
      {
        item: '520 Community Hybrid Solar Mini-Grids (100 kWp + LiFePO4 Battery + Poles/Smart Meters — 12–16 hr/day service)',
        quantity: '520 mini-grids (52.0 MWp)',
        unitCost: '₦230M / 100 kWp turnkey',
        amountBn: 119.6,
        basis: 'Nigerian REA / World Bank NEP 2024–2026 hybrid mini-grid EPC benchmark (~$145k–$160k per 100 kWp + distribution & smart meters)',
      },
      {
        item: 'Critical-Load Health Solar-Battery Backup (34 General Hospitals @ ₦260M + 361 Ward PHCs @ ₦40M)',
        quantity: '395 public health facilities',
        unitCost: '₦40M PHC · ₦260M Hospital',
        amountBn: 23.28,
        basis: 'Sized for critical loads (maternity, cold chain, lab, theatre lighting: 15 kWp/PHC, 80–100 kWp/Hospital) per REA/EnergyMall rates',
      },
      {
        item: '3 Zonal Daytime Agro-Industrial Solar-Hybrid Parks (20 MWp Total: Katsina Central, Funtua South, Daura North)',
        quantity: '20 MWp daytime agro-power',
        unitCost: '₦1.28B per MWp hybrid',
        amountBn: 25.6,
        basis: 'IFC / REA commercial solar-hybrid EPC benchmark (~$0.82M/MWp at ₦1,550/$), synchronized with grid/backup for daytime processing',
      },
      {
        item: '11kV/33kV Distribution Transformers, Feeder Upgrades & 3-Year Local Solar O&M / Dust-Cleaning Reserve',
        quantity: 'Statewide grid & O&M',
        unitCost: 'Co-investment reserve',
        amountBn: 6.52,
        basis: 'Targeted transformer replacements to stabilize existing KEDCO feeders plus technician upkeep & inverter spare parts',
      },
    ],
    sourceIds: ['SRC-28', 'SRC-19', 'SRC-03'],
  },
  {
    id: 'health',
    titleEn: 'Primary & Secondary Healthcare Network',
    titleHa: 'Tsarin Kiwon Lafiya na Matakin Farko da Manyan Asibitoci',
    shortTitle: 'Healthcare',
    taglineEn:
      'Expanding maternal, emergency, and primary care reach by upgrading all 361 ward PHCs, modernizing all 34 General Hospitals, and fielding 102 rural 4×4 ambulances.',
    taglineHa:
      'Inganta asibitocin matakin farko 361, gyaran manyan asibitocin ƙananan hukumomi 34, da samar da motocin ɗaukar marasa lafiya 102.',
    image: ALT_REALITY_VISUALS.health,
    imageAlt:
      'Illustrative modernized solar-backed Katsina ward primary healthcare clinic and diagnostic facility',
    colorHex: '#0d9488',
    badgeClass:
      'bg-teal-500/15 text-teal-800 ring-1 ring-teal-400/40 dark:bg-teal-500/15 dark:text-teal-300',
    allocationBn: 140.0,
    lgaBonusBn: 32.0,
    headlineDeliverable: '361 Upgraded Ward PHCs + 34 General Hospitals + 3 Zonal Centres + 102 Ambulances',
    lgaBonusDeliverable: '+34 LGA maternal waiting homes, 1,200 community midwives & essential blood-bank kits',
    currentAuditedReality: {
      label: 'Published Baseline Context (2023–2026)',
      points: [
        'Recent public health initiatives include the ₦761M Amadi Rimi Dialysis Centre, perimeter security for 14 hospitals (₦703M), and ongoing upgrades across 150+ PHCs (PRJ-21).',
        'Multi-year hospital projects face phased cash-release schedules (for example, Q3 2026 BPR listed ₦0.00 9M disbursement against the ₦12.4B Mai’adua General Hospital line).',
        'Rapid population growth and long rural distances continue to strain emergency obstetric care, blood-bank access, and rural health-worker retention across all 34 LGAs.',
      ],
    },
    alternateRealityImpact: {
      label: 'Modeled Allocation Scenario (₦140.00B)',
      points: [
        'All 361 wards receive a standardized, fenced, water-connected Model PHC with maternity beds, rapid malaria/typhoid diagnostics, and routine immunization cold chains.',
        'All 34 LGA General Hospitals receive phased theatre, digital X-ray, ultrasound, piped oxygen, and neonatal unit upgrades.',
        '3 Senatorial Zonal Diagnostic, Dialysis & Trauma Centres (Katsina, Funtua, Daura) plus 102 rural 4×4 ambulances and a 3-year clinician retention & essential-medicines fund.',
      ],
    },
    lineItems: [
      {
        item: '361 Standardized Ward Primary Healthcare Centres (Rebuilt, Equipped, Fenced & Water-Connected)',
        quantity: '361 ward PHCs (1/ward)',
        unitCost: '₦45M / PHC turnkey',
        amountBn: 16.25,
        basis: 'Benchmarked against Nigeria NPHCDA/UBEC-tier ward PHC upgrade range (₦25M–₦70M, SRC-28)',
      },
      {
        item: '34 Modernized LGA General Hospitals (Surgical Theatres, Labs, Oxygen Plants & Maternity Wings)',
        quantity: '34 LGA hospitals (1/LGA)',
        unitCost: '₦2.05B / hospital avg',
        amountBn: 69.7,
        basis: 'Phased secondary hospital rehabilitation, diagnostic imaging & theatre equipment benchmark',
      },
      {
        item: '3 Senatorial Zonal Diagnostic, Dialysis & Trauma Centres (Katsina, Funtua, Daura)',
        quantity: '3 regional referral centres',
        unitCost: '₦11.00B / centre',
        amountBn: 33.0,
        basis: 'Comparable to Katsina’s published Mai’adua General Hospital budget line (₦12.4B, Q3 2026 BPR)',
      },
      {
        item: '102 Rural 4×4 Emergency Ambulances (3 per LGA) w/ Radio Dispatch & Paramedic Kits',
        quantity: '102 ambulances',
        unitCost: '₦45M / outfitted 4×4',
        amountBn: 4.59,
        basis: '2024–2026 Nigerian commercial 4×4 chassis + medical ambulance conversion market rate',
      },
      {
        item: '3-Year Ring-Fenced Maternal/Child Essential Medicines & Rural Clinician Retention Fund',
        quantity: '36 months coverage',
        unitCost: '₦5.49B / year',
        amountBn: 16.46,
        basis: 'Pooled bulk procurement of essential drugs + rural hardship stipends to retain doctors & midwives',
      },
    ],
    sourceIds: ['SRC-13', 'SRC-15', 'SRC-28', 'SRC-03'],
  },
  {
    id: 'education',
    titleEn: 'Public Schools, 10,800 Classrooms & Vocational Skills',
    titleHa: 'Makarantu na Zamani, Ajujuwa 10,800 da Sana’o’in Fasaha',
    shortTitle: 'Education',
    taglineEn:
      'Tackling classroom congestion and out-of-school gaps across 34 LGAs with 3,600 UBEC classroom blocks, 275,000 annual bursaries, and 34 LGA STEM & technical hubs.',
    taglineHa:
      'Rage cunkoso a makarantu da sabbin ajujuwa 10,800, tallafin karatu ga ɗalibai 275,000 a shekara, da cibiyoyin koyon sana’o’in zamani 34.',
    image: ALT_REALITY_VISUALS.education,
    imageAlt:
      'Illustrative modern solar-roofed Katsina public school campus with furnished classrooms and students',
    colorHex: '#4f46e5',
    badgeClass:
      'bg-indigo-500/15 text-indigo-800 ring-1 ring-indigo-400/40 dark:bg-indigo-500/15 dark:text-indigo-300',
    allocationBn: 155.0,
    lgaBonusBn: 38.0,
    headlineDeliverable: '10,800 Furnished Classrooms + 34 STEM Hubs + 275k Annual Bursaries',
    lgaBonusDeliverable: '+1,520 extra 3-classroom blocks (4,560 rooms) & targeted rural school feeding support',
    currentAuditedReality: {
      label: 'Published Baseline Context (2023–2026)',
      points: [
        'Ongoing initiatives include World Bank AGILE secondary upgrades, Smart Schools, and verified undergraduate bursaries reaching 19,318 students (₦689.79M = ₦35,707/student, SRC-29).',
        'A state payroll verification audit identified 3,488 unqualified or irregular LGA/LEA entries (SRC-18), highlighting the value of payroll hygiene alongside capital building.',
        'Demographic growth continues to outpace existing basic classroom supply, requiring sustained multi-year capital investment and teacher development.',
      ],
    },
    alternateRealityImpact: {
      label: 'Modeled Allocation Scenario (₦155.00B)',
      points: [
        '3,600 standardized UBEC “Whole-School” 3-classroom blocks = 10,800 desk-equipped classrooms (~106 blocks per LGA), seating ~432,000 pupils in safer learning spaces.',
        '34 LGA STEM, Solar-Installation, Coding & Agro-Mechanics Vocational Hubs equipping youth with practical, employable skills across every council.',
        '275,000 students receive annual bursaries or WAEC/NECO/JAMB exam-fee coverage over 3 academic years, paired with 1.4M core textbooks and teacher retraining.',
      ],
    },
    lineItems: [
      {
        item: '3,600 UBEC “Whole-School” 3-Classroom Blocks (10,800 Classrooms w/ Desks, Toilets & Fences)',
        quantity: '3,600 blocks (10,800 rooms)',
        unitCost: '₦25M / 3-classroom block',
        amountBn: 90.0,
        basis: 'UBEC 2024–2026 standard 3-classroom block benchmark (₦15M–₦35M range, SRC-28)',
      },
      {
        item: '34 LGA Digital, STEM, Solar-Installation & Vocational Training Centres (1 per LGA)',
        quantity: '34 equipped hubs',
        unitCost: '₦450M / LGA hub',
        amountBn: 15.3,
        basis: 'Solar workshop, 50-PC lab, welding/agro-mechanics bay & technical training fit-out',
      },
      {
        item: '275,000 Annual Student Bursaries & WAEC/NECO/JAMB Fee Coverage (3 Academic Years)',
        quantity: '825,000 student-years',
        unitCost: '₦40,000 / student / yr',
        amountBn: 33.0,
        basis: 'Calibrated slightly above Katsina’s published 2025/2026 average bursary (₦35,707, SRC-29)',
      },
      {
        item: 'Continuous Teacher Training, Secondary Science Labs & 1.4M Core Textbooks (Hausa/EN/STEM)',
        quantity: 'Statewide basic & secondary',
        unitCost: 'Open-tender publishing',
        amountBn: 16.7,
        basis: 'Competitive textbook printing + secondary science lab kit distribution across all 34 LGAs',
      },
    ],
    sourceIds: ['SRC-28', 'SRC-29', 'SRC-18', 'SRC-19'],
  },
  {
    id: 'water',
    titleEn: 'Clean Drinking Water & Solar Drip Irrigation',
    titleHa: 'Tsaftataccen Ruwan Sha da Noman Rani na Sola',
    shortTitle: 'Water & Farms',
    taglineEn:
      'Pairing urban trunk water completion (Zobe Phase 1B + reticulation) with 3,249 ward solar motorized boreholes (9 per ward) and 34 small-town water & irrigation schemes.',
    taglineHa:
      'Kammala aikin ruwan Zobe, haɗa bututun birane, da samar da rijiyoyin burtsatse na sola 3,249 (9 a kowace gunduma) da ƙananan madatsun noman rani 34.',
    image: ALT_REALITY_VISUALS.water,
    imageAlt:
      'Illustrative Katsina solar-powered clean water tower, community standpipes, and irrigated farmland',
    colorHex: '#0284c7',
    badgeClass:
      'bg-sky-500/15 text-sky-800 ring-1 ring-sky-400/40 dark:bg-sky-500/15 dark:text-sky-300',
    allocationBn: 105.0,
    lgaBonusBn: 28.0,
    headlineDeliverable: 'Completed Zobe + 3,249 Solar Boreholes (9/Ward) + 34 Small-Town Schemes',
    lgaBonusDeliverable: '+1,860 extra rural solar boreholes & 34 community earth-dam desilting projects',
    currentAuditedReality: {
      label: 'Published Baseline Context (2023–2026)',
      points: [
        'Major urban trunk investment is underway on Zobe Dam Phase 1B (₦31.8B contract; ₦11.15B cash disbursed in 9M 2026 BPR, SRC-13).',
        'Rural water capital through RUWASSA totaled ₦1.52B across FY24–9M 2026 BPR records (₦0.39B + ₦0.46B + ₦0.67B, SRC-03, SRC-27, SRC-24), indicating high room for expanded rural allocation.',
        'Semi-arid northern LGAs experience seasonal groundwater stress, making motorized solar water points and earth-dam retention critical for households and dry-season farming.',
      ],
    },
    alternateRealityImpact: {
      label: 'Modeled Allocation Scenario (₦105.00B)',
      points: [
        'Full completion of Zobe Dam Phase 1B (₦31.8B) plus ₦10.2B dedicated to last-mile urban distribution pipes and flow metering into Katsina and Dutsin-Ma neighborhoods.',
        '9 solar motorized boreholes with overhead tanks and standpipes in every ward (3,249 stations statewide) at the BPR benchmark of ₦15M/unit.',
        '34 small-town waterworks rehabilitations & micro-earth-dam solar drip-irrigation schemes supporting year-round dry-season agriculture.',
      ],
    },
    lineItems: [
      {
        item: 'Zobe Dam Phase 1B Full Completion (₦31.8B) + Last-Mile Urban Pipe Reticulation (₦10.2B)',
        quantity: '88.7 km trunk + urban grid',
        unitCost: 'Full completion + meters',
        amountBn: 42.0,
        basis: 'Anchored directly to Katsina’s verified ₦31.8B Zobe Phase 1B contract (SRC-13) plus last-mile reticulation reserve',
      },
      {
        item: '3,249 Solar Motorized Boreholes w/ Overhead Tanks & Standpipes (9 per Ward × 361 Wards)',
        quantity: '3,249 water stations',
        unitCost: '₦15M / solar borehole',
        amountBn: 48.74,
        basis: 'Anchored to Katsina Q3 2026 BPR institutional solar borehole rate (₦15M, code 052110400100, SRC-03)',
      },
      {
        item: '34 Small-Town Waterworks Rehabilitations & Community Solar Drip-Irrigation Earth Dams',
        quantity: '34 LGA water & farm schemes',
        unitCost: '₦419M average / LGA',
        amountBn: 14.26,
        basis: 'Small-town treatment pump upgrades + community earth-dam irrigation retention basins',
      },
    ],
    sourceIds: ['SRC-03', 'SRC-13', 'SRC-22'],
  },
  {
    id: 'roads',
    titleEn: 'Farm-to-Market Roads & Urban Mobility',
    titleHa: 'Titunan Noma da Kasuwa (180 km) da Titunan Birni',
    shortTitle: 'Roads & Mobility',
    taglineEn:
      'Balancing 180 km of rural farm-to-market asphalt feeder roads with 38.3 km of urban dual carriageways benchmarked against published Northern Nigerian market unit rates.',
    taglineHa:
      'Daidaita gina titunan ƙauyuka zuwa kasuwa kilomita 180 da titunan birni mai hasken sola kilomita 38.3 bisa farashin kasuwa na Arewa.',
    image: ALT_REALITY_VISUALS.roads,
    imageAlt:
      'Illustrative engineered Katsina asphalt boulevard with concrete lined drainage, solar street lights, and safe walkways',
    colorHex: '#008751',
    badgeClass:
      'bg-emerald-500/15 text-[#006b3f] ring-1 ring-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300',
    allocationBn: 137.49,
    lgaBonusBn: 34.26,
    headlineDeliverable: '180 km Rural Farm-to-Market Asphalt + 38.3 km Urban Dual Boulevards',
    lgaBonusDeliverable: '+64 km of inter-ward feeder roads & reinforced concrete rural box culverts',
    currentAuditedReality: {
      label: 'Published Baseline Context (2023–2026)',
      points: [
        'Road construction represents a major share of state capital outlays, with completed benchmarks like Mothercat’s Tsohuwar Kasuwa road (₦0.53B/km, PRJ-09) and Sabuwa–Rafin Iwa (₦0.67B/km, PRJ-04).',
        'Urban dualizations carry higher costs due to right-of-way compensation, utilities relocation, and drainage (published awards range up to ₦1.80B–₦2.43B/km); publishing itemized BOQs helps citizens compare unit scopes clearly.',
        'Connecting agricultural LGAs to major trading hubs reduces crop transport losses and opens safer rapid-response corridors for rural communities.',
      ],
    },
    alternateRealityImpact: {
      label: 'Modeled Allocation Scenario (₦137.49B)',
      points: [
        'Standardized open-contracting BOQs benchmark rural feeder asphalt at ₦530M/km and urban dual carriageways at ₦1.10B/km (excluding extraordinary bridge/flyover structures).',
        '180 km of farm-to-market asphalt roads link major grain, cotton, and livestock belts across Daura, Katsina Central, and Funtua senatorial zones directly to markets.',
        '38.3 km of urban dual boulevards in Katsina, Funtua, and Daura incorporate lined stormwater drains, pedestrian walkways, and solar street lighting.',
      ],
    },
    lineItems: [
      {
        item: '180 km of Farm-to-Market Rural Asphalt Feeder Roads (w/ Concrete Culverts & Shoulders)',
        quantity: '180 km across 34 LGAs',
        unitCost: '₦530M / km',
        amountBn: 95.4,
        basis: 'Benchmarked on Katsina’s completed Mothercat Tsohuwar Kasuwa road (PRJ-09, ₦530M/km, SRC-12) & Prioni guide (SRC-16)',
      },
      {
        item: '38.3 km of Urban Dual Carriageways (Asphalt, Lined Stormwater Drains & Solar Street Lights)',
        quantity: '38.3 km urban boulevards',
        unitCost: '₦1.10B / km',
        amountBn: 42.09,
        basis: 'Prioni 2024–2026 upper Northern Nigerian urban asphalt dual-carriageway market benchmark (₦0.60B–₦1.20B/km, SRC-16)',
      },
    ],
    sourceIds: ['SRC-12', 'SRC-16', 'SRC-02', 'SRC-03'],
  },
  {
    id: 'agro',
    titleEn: 'Agro-Processing Hubs, Youth MSMEs & Open-Data Systems',
    titleHa: 'Cibiyoyin Sarrafa Amfanin Gona, Sana’o’in Matasa da Bayanan Kasafi',
    shortTitle: 'Agro & MSMEs',
    taglineEn:
      'Building value-added cold storage, mechanized cooperatives, youth/women productive MSME grants, veterinary hubs, and open-data budget transparency portals.',
    taglineHa:
      'Gina cibiyoyin sarrafa amfanin gona 68, tarakta 500, tallafin kayan sana’a ga matasa da mata 75,000, da shafin bayanan kasafi na jama’a.',
    image: ALT_REALITY_VISUALS.agro,
    imageAlt:
      'Illustrative Katsina solar-assisted agro-processing and cold-storage cooperative hub with tractors and farmers',
    colorHex: '#16a34a',
    badgeClass:
      'bg-green-500/15 text-green-800 ring-1 ring-green-400/40 dark:bg-green-500/15 dark:text-green-300',
    allocationBn: 60.0,
    lgaBonusBn: 20.0,
    headlineDeliverable: '68 Agro/Cold-Storage Hubs + 500 Tractors + 75k MSME Kits + Open Budget Portal',
    lgaBonusDeliverable: '+34 LGA ward market cold-lockers, cooperative seed banks & agro-extension officers',
    currentAuditedReality: {
      label: 'Published Baseline Context (2023–2026)',
      points: [
        'Katsina has made notable investments in agricultural mechanization (400 tractors + implements, ₦21.77B, SRC-14) and launched an internal Treasury Single Account (TSA) in July 2023.',
        'Post-harvest losses across tomatoes, onions, peppers, and grains remain a major structural bottleneck across Northern Nigeria (typically 30–40% without cold chain or local processing).',
        'Expanding open-contracting data (BudgIT e-Procurement 5/11) and quarterly 34-LGA BPR publishing strengthens citizen feedback and investor confidence.',
      ],
    },
    alternateRealityImpact: {
      label: 'Modeled Allocation Scenario (₦60.00B)',
      points: [
        '500 open-tender 75HP tractors + full implements + 34 LGA cooperative mechanics bays (₦21.00B) paired with 68 solar-assisted agro-processing & cold-storage hubs (2 per LGA, ₦17.00B) to curb crop spoilage.',
        '75,000 biometrically verified youth & women artisans/traders receive productive equipment grants (₦12.00B), plus 34 LGA veterinary clinics & grain buffer silos (₦8.00B).',
        'A ₦2.00B public digital budget, OCDS e-Procurement & 34-LGA quarterly BPR portal makes capital tracking accessible statewide.',
      ],
    },
    lineItems: [
      {
        item: '500 Open-Tender 75HP Tractors w/ Implements & 34 LGA Cooperative Maintenance Bays',
        quantity: '500 tractors + spares',
        unitCost: '₦42M / tractor turnkey',
        amountBn: 21.0,
        basis: 'Upper open-market 75–85HP tractor + full implements distributor benchmark (₦28M–₦42M, SRC-28)',
      },
      {
        item: '68 Solar-Assisted Agro-Processing, Grain-Milling & Cold-Storage Hubs (2 per LGA)',
        quantity: '68 agro hubs (2/LGA)',
        unitCost: '₦250M / hub',
        amountBn: 17.0,
        basis: 'Modular solar-assisted cold room (20–30 MT) + electric grain/tomato/groundnut processing mill & warehouse',
      },
      {
        item: 'Youth & Women Productive MSME Equipment Fund (75,000 Verified Micro-Enterprises)',
        quantity: '75,000 artisans/traders',
        unitCost: '₦160,000 avg kit',
        amountBn: 12.0,
        basis: 'Biometrically verified cooperative equipment grants (sewing, welding, solar-repair, agro-trading)',
      },
      {
        item: '34 LGA Livestock/Veterinary Clinics & Community Grain Buffer Silos',
        quantity: '34 LGA resilience hubs',
        unitCost: '₦235M average / LGA',
        amountBn: 8.0,
        basis: 'Animal health vaccination hubs, dairy cold points & local grain storage buffers against seasonal price spikes',
      },
      {
        item: 'Public Digital Budget, 100% OCDS e-Procurement & 34-LGA Quarterly BPR Portal',
        quantity: 'State + all 34 LGAs',
        unitCost: 'Open-source gov-tech',
        amountBn: 2.0,
        basis: 'Public contract BOQ registry & automated quarterly BPR publishing for State and all 34 LGAs (SRC-02)',
      },
    ],
    sourceIds: ['SRC-14', 'SRC-28', 'SRC-02', 'SRC-11'],
  },
];

export const ALT_REALITY_TIMELINE: AltRealityTimelineStep[] = [
  {
    year: 'Year 1 · 2023–2024',
    phase: 'Frontline Security Surge & Open-Data Foundation',
    titleEn: 'Mobility & Comms Deployment, Zobe Acceleration & First 150 Ward Mini-Grids',
    titleHa: 'Shekara ta 1: Kayan Tsaro, Hanzarta Aikin Zobe da Tashoshin Sola 150 na Farko',
    summaryEn:
      'Year 1 prioritizes immediate rural safety (patrol fleet, first 35 frontline outposts, and emergency comms masts), establishes open-contracting BOQ & LGA BPR workflows, accelerates Zobe Phase 1B, and commissions the first 150 ward solar mini-grids.',
    summaryHa:
      'Shekara ta farko ta mayar da hankali kan tsaron ƙauyuka, buɗe tsarin bayanan kwangila da BPR na ƙananan hukumomi 34, hanzarta aikin ruwan Zobe, da tashoshin sola 150 na farko.',
    capitalDeployedBn: 195.0,
    governanceShift: 'Open BOQ registry & quarterly 34-LGA BPR reporting integrated into budget cycle.',
    milestones: [
      'Initial security surge: 20 APCs, 90 pickups, 35 frontline outposts & 30 solar radio/cellular masts deployed.',
      'Open-contracting BOQ & 34-LGA digital ledger portal commissioned (₦2B) with biometric KSCWC payroll.',
      'First 150 community solar mini-grids (12–16 hr/day metered) + critical-load solar backup on 120 ward PHCs.',
      '900 solar motorized boreholes drilled + 250 open-tender tractors deployed to cooperative maintenance hubs.',
    ],
  },
  {
    year: 'Year 2 · 2024–2025',
    phase: 'Core Infrastructure & Safe Corridors Scale-Up',
    titleEn: '85 Frontline Outposts Active, 5,400 Classrooms, Zobe Taps & 17 Hospitals',
    titleHa: 'Shekara ta 2: Sansanonin Tsaro 85, Sabbin Ajujuwa 5,400, Ruwan Zobe da Asibitoci 17',
    summaryEn:
      'Frontline security coverage reaches all 85 outposts and 160 safe-school perimeters so rural farming and schooling stabilize; Zobe trunk water connects to urban pipes while 1,800 UBEC classroom blocks and 17 General Hospitals open.',
    summaryHa:
      'Sansanonin tsaro 85 da katangar makarantu 160 sun fara aiki, ruwan Zobe ya iso birane, an buɗe sabbin ajujuwa 5,400, kuma an gyara manyan asibitoci 17.',
    capitalDeployedBn: 255.0,
    governanceShift: 'Joint State–Federal taskforce logistics & quarterly asset maintenance audits active.',
    milestones: [
      'All 85 frontline outposts, 60 early-warning comms masts & 160 safe-school perimeter upgrades operational.',
      'Zobe Phase 1B trunk pipeline & urban reticulation completed; cumulative ward solar boreholes reach 2,100.',
      '320 cumulative ward solar mini-grids active under private O&M cost-recovery tariffs; 17 General Hospitals upgraded.',
      '1,800 three-classroom blocks (5,400 classrooms), 90 km farm-to-market roads & 34 agro-storage hubs active.',
    ],
  },
  {
    year: 'Year 3 · 2025–2026',
    phase: 'Full 361-Ward Service Reach & Agro-Processing Takeoff',
    titleEn: '520 Ward Mini-Grids, 20 MWp Daytime Agro-Solar, 398 Health Centres & 180 km Roads',
    titleHa: 'Shekara ta 3: Tashoshin Sola 520, Asibitoci 398, Titunan Noma 180 km da Cibiyoyin Noma 68',
    summaryEn:
      'Every ward now connects to solar-backed healthcare, motorized water stations, and metered community solar; 20 MWp daytime agro-solar parks in Katsina, Funtua, and Daura lower processing costs for local mills and cold chains.',
    summaryHa:
      'Dukkan gundumomi 361 sun samu asibitin matakin farko da rijiyoyin sola; tashoshin sola na rana 20 MWp a Katsina, Funtua da Daura sun rage kuɗin man dizal ga masana’antu.',
    capitalDeployedBn: 270.0,
    governanceShift: 'Independent third-party verification of physical works across all 34 LGAs.',
    milestones: [
      '520 ward hybrid mini-grids + critical-load solar backup on all 395 public clinics & hospitals operational.',
      '20 MWp daytime agro-industrial solar parks live in Katsina, Funtua & Daura; 68 cold-storage hubs active.',
      'All 34 General Hospitals & 3 Senatorial Diagnostic/Trauma Centres operational with 102 rural ambulances.',
      '180 km farm-to-market roads & 38.3 km urban dualizations completed with published engineering BOQs.',
    ],
  },
  {
    year: 'Year 4 · 2026–2027',
    phase: 'Sustained Operations, Maintenance & Organic Growth',
    titleEn: 'Transitioning from Capital Buildout to Long-Term Maintenance & IGR Resilience',
    titleHa: 'Shekara ta 4 (2027): Ɗorewar Ayyuka, Kulawa da Haɓakar Tattalin Arziƙin Al’umma',
    summaryEn:
      'Final capital tranches complete 10,800 classrooms, 3,249 solar boreholes, and 75,000 MSME equipment kits while locking in battery/fleet maintenance reserves and community O&M handovers so infrastructure endures beyond 2027.',
    summaryHa:
      'Kammala sabbin ajujuwa 10,800, rijiyoyin sola 3,249, da tallafin kayan sana’a 75,000 tare da kafa asusun gyara da kulawa don ayyukan su ɗore bayan 2027.',
    capitalDeployedBn: 172.49,
    governanceShift: 'Ring-fenced O&M reserves for patrol fleets, mini-grid batteries & rural water schemes.',
    milestones: [
      '3,600 UBEC 3-classroom blocks (10,800 rooms) & 34 LGA STEM/solar hubs training 30,000+ youth annually.',
      '3,249 ward solar boreholes + 34 small-town waterworks & earth-dam irrigation schemes sustained locally.',
      '75,000 youth & women MSMEs plus 34 LGA veterinary & grain-silo hubs strengthening rural household incomes.',
      'Full ₦892.49B capital scenario reconciled across 7 sectors with ongoing frontline security welfare funded.',
    ],
  },
];

// Neutral sensitivity illustration: what a single ₦20.00B capital slice (~2.2% of ₦892.49B) can fund
export const REALLOCATION_SLICE_BN = 20.0;
export const REALLOCATION_SLICE_EQUIVALENTS = [
  { label: 'Frontline Outposts + Patrol Fleet', count: '65 Outposts + 72 Pickups', unit: '@ ₦180M outpost / ₦115M 4×4' },
  { label: '100 kWp Ward Solar Mini-Grids', count: '86 Communities', unit: '@ ₦230M turnkey (12–16 hr/day)' },
  { label: 'UBEC 3-Classroom Blocks', count: '800 Blocks (2,400 Rooms)', unit: '@ ₦25M each' },
  { label: 'Institutional Solar Boreholes', count: '1,333 Boreholes', unit: '@ ₦15M each' },
];

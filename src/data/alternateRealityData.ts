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
  id: 'solar' | 'health' | 'education' | 'water' | 'roads' | 'agro';
  titleEn: string;
  titleHa: string;
  shortTitle: string;
  taglineEn: string;
  taglineHa: string;
  image: string;
  imageAlt: string;
  colorHex: string;
  badgeClass: string;
  allocationBn: number; // Exact sum across 6 sectors = ₦892.49B (Verified FY24–Q3 2026 State Capital Cash)
  lgaBonusBn: number; // Exact sum across 6 sectors = ₦222.26B (40% of ₦555.66B 34-LGA Net FAAC)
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
    label: 'Verified State Capital Cash Only (₦892.49B)',
    shortLabel: 'State Capex Only (₦892.49B)',
    totalBn: 892.49,
    subtitle:
      'Exact verified FY24–Q3 2026 Katsina State BPR Capital Cash (₦304.44B FY24 + ₦342.56B FY25 + ₦245.49B 9M 2026). Does NOT touch recurrent salaries, pensions, debt service, or 34-LGA FAAC.',
    badge: 'Zero Extra Borrowing · Exact Audited Cash',
  },
  state_plus_lga: {
    id: 'state_plus_lga',
    label: 'State Capex + 40% of 34-LGA Net FAAC (₦1,114.75B)',
    shortLabel: 'State + 40% LGA FAAC (₦1.11T)',
    totalBn: 1114.75,
    subtitle:
      'Combines State Capital Cash (₦892.49B) with 40% capital investment (₦222.26B) from Katsina’s 34 Local Governments’ ₦555.66B Net FAAC (leaving 60% for LGA salaries & operations) under transparent quarterly LGA budgets.',
    badge: '+₦222.26B Grassroots Ward Multiplier',
  },
};

export const ALT_REALITY_SECTORS: AltRealitySector[] = [
  {
    id: 'solar',
    titleEn: 'Community Solar Mini-Grids & 24/7 Clean Electricity',
    titleHa: 'Wutar Sola ta Al’umma da Masana’antu Awa 24',
    shortTitle: 'Solar & Power',
    taglineEn:
      'Turning Katsina’s world-class Sahelian sunshine into community-owned 100 kWp hybrid mini-grids across all 361 wards, 24/7 hospital solar, and 30 MW agro-industrial solar parks.',
    taglineHa:
      'Mayar da zafin ranar Katsina ya zama tashoshin wutar sola 722 a dukkan gundumomi 361, asibitoci 395, da tashoshin masana’antu 3.',
    image: ALT_REALITY_VISUALS.solar,
    imageAlt:
      'Illustrative Katsina community solar mini-grid powering homes, grain mills, cold storage, and evening commerce',
    colorHex: '#f59e0b',
    badgeClass:
      'bg-amber-500/15 text-amber-800 ring-1 ring-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300',
    allocationBn: 220.0,
    lgaBonusBn: 55.0,
    headlineDeliverable: '722 Ward Solar Mini-Grids + 395 Solar Clinics/Hospitals + 30 MW Agro-Parks',
    lgaBonusDeliverable: '+250 extra ward mini-grids (972 total) & solar streetlights across 34 LGA markets',
    currentAuditedReality: {
      label: 'Current Audited Reality (2023–2026)',
      points: [
        'Katsina households and SMEs rely heavily on an unreliable national grid and expensive petrol/diesel generators.',
        'Solar interventions remain fragmented across scattered small grants and unbundled institutional lines without published ward-by-ward kWp maps or BOQs.',
        'Small-scale grain millers, welders, tailors, and pharmacies lose 40–60% of profit margins to generator fuel.',
      ],
    },
    alternateRealityImpact: {
      label: 'Alternate Reality Under Transparent Leadership',
      points: [
        '2 × 100 kWp hybrid solar + LiFePO4 battery mini-grids in EVERY single one of Katsina’s 361 wards (722 mini-grids), powering ~280,000 homes, grain mills, water pumps, and shops.',
        '100% of Katsina’s 34 General Hospitals and 361 Ward PHCs run 24/7 uninterrupted solar-battery electricity for night deliveries, surgical theatres, and vaccine cold chains.',
        '3 × 10 MW utility solar-hybrid agro-industrial parks (Katsina, Funtua, Daura) slash industrial energy costs by >50% and attract private cotton, tomato, and grain processors.',
      ],
    },
    lineItems: [
      {
        item: '722 Community Hybrid Solar Mini-Grids (100 kWp + LiFePO4 storage — 2 per ward × 361 wards)',
        quantity: '722 mini-grids (72.2 MWp)',
        unitCost: '₦220M / 100 kWp turnkey',
        amountBn: 158.84,
        basis: 'Nigerian REA / World Bank NEP 2024–2026 isolated hybrid mini-grid EPC cost (~$140k–$160k per 100 kWp + poles/meters)',
      },
      {
        item: '24/7 Hospital & Clinic Solar Backup (34 General Hospitals @ ₦260M + 361 Ward PHCs @ ₦40M)',
        quantity: '395 public health facilities',
        unitCost: '₦40M PHC · ₦260M Hospital',
        amountBn: 23.28,
        basis: 'Commercial solar + lithium storage sizing (15–20 kWp per PHC; 80–120 kWp per General Hospital) per EnergyMall/REA rates',
      },
      {
        item: '3 × 10 MW Solar-Hybrid Agro-Industrial Power Parks (Katsina Central, Funtua South, Daura North)',
        quantity: '30 MWp utility-scale',
        unitCost: '₦12.63B per 10 MW park',
        amountBn: 37.88,
        basis: 'IFC / REA utility-scale solar + BESS EPC benchmark (~$0.80M/MWp at ₦1,550/$)',
      },
    ],
    sourceIds: ['SRC-28', 'SRC-19', 'SRC-03'],
  },
  {
    id: 'health',
    titleEn: 'Universal Primary & Secondary Healthcare Network',
    titleHa: 'Cikakken Tsarin Kiwon Lafiya a Dukkan Gundumomi 361',
    shortTitle: 'Healthcare',
    taglineEn:
      'Ending preventable maternal and child deaths by rebuilding every ward PHC, modernizing all 34 General Hospitals, and deploying 102 rural 4×4 ambulances.',
    taglineHa:
      'Gina da inganta asibitocin matakin farko 361, manyan asibitocin ƙananan hukumomi 34, da motocin ɗaukar marasa lafiya 102.',
    image: ALT_REALITY_VISUALS.health,
    imageAlt:
      'Illustrative modernized solar-powered Katsina ward primary healthcare clinic and diagnostic facility',
    colorHex: '#0d9488',
    badgeClass:
      'bg-teal-500/15 text-teal-800 ring-1 ring-teal-400/40 dark:bg-teal-500/15 dark:text-teal-300',
    allocationBn: 150.0,
    lgaBonusBn: 35.0,
    headlineDeliverable: '361 Model Ward PHCs + 34 Modern General Hospitals + 102 Ambulances',
    lgaBonusDeliverable: '+34 LGA maternal waiting homes, 1,200 community midwives & free blood-bank kits',
    currentAuditedReality: {
      label: 'Current Audited Reality (2023–2026)',
      points: [
        'Positive projects exist (₦761M Amadi Rimi Dialysis Centre, ₦703M perimeter security for 14 hospitals), yet rural PHC coverage and 24/7 obstetric readiness remain severely stretched.',
        'Official Q3 2026 BPR records ₦0.00 disbursed in 9M 2026 on flagship lines like the ₦12.4B Mai’adua General Hospital project.',
        'Hundreds of rural mothers still travel 20–50 km at night to reach an equipped operating theatre or blood bank.',
      ],
    },
    alternateRealityImpact: {
      label: 'Alternate Reality Under Transparent Leadership',
      points: [
        'Every single one of Katsina’s 361 wards receives a clean, fenced, solar-lit Model PHC with maternity beds, malaria/typhoid diagnostics, and stocked essential drugs.',
        'All 34 LGA General Hospitals receive full surgical theatre, digital X-ray, ultrasound, piped oxygen, and neonatal intensive care upgrades.',
        '3 Senatorial Zonal Specialist & Dialysis/Trauma Centres (Katsina, Funtua, Daura) plus 102 rural 4×4 ambulances ensure emergency response within 30 minutes across every LGA.',
      ],
    },
    lineItems: [
      {
        item: '361 Model 24/7 Ward Primary Healthcare Centres (Rebuilt, Equipped, Fenced & Water-Connected)',
        quantity: '361 ward PHCs (1/ward)',
        unitCost: '₦45M / PHC turnkey',
        amountBn: 16.25,
        basis: 'Benchmarked against Nigeria NPHCDA/UBEC-tier ward PHC upgrade range (₦25M–₦70M, SRC-28)',
      },
      {
        item: '34 Modernized LGA General Hospitals (Surgical Theatres, Labs, Oxygen Plants & Maternity Wings)',
        quantity: '34 LGA hospitals (1/LGA)',
        unitCost: '₦2.20B / hospital',
        amountBn: 74.8,
        basis: 'Full secondary hospital rehabilitation, diagnostic imaging & theatre equipment benchmark',
      },
      {
        item: '3 Senatorial Zonal Diagnostic, Dialysis & Trauma Centres (Katsina, Funtua, Daura)',
        quantity: '3 regional referral centres',
        unitCost: '₦12.00B / centre',
        amountBn: 36.0,
        basis: 'Comparable to Katsina’s own Mai’adua General Hospital budget line (₦12.4B, Q3 2026 BPR)',
      },
      {
        item: '102 Rural 4×4 Emergency Ambulances (3 per LGA) w/ Radio Dispatch & Paramedic Kits',
        quantity: '102 ambulances',
        unitCost: '₦45M / outfitted 4×4',
        amountBn: 4.59,
        basis: '2024–2026 Nigerian commercial 4×4 chassis + medical ambulance conversion market rate',
      },
      {
        item: '3-Year Ring-Fenced Free Maternal/Child Essential Medicines & Rural Doctor/Nurse Retention Fund',
        quantity: '36 months coverage',
        unitCost: '₦6.12B / year',
        amountBn: 18.36,
        basis: 'Direct bulk pooled procurement of essential medicines + rural hardship allowances',
      },
    ],
    sourceIds: ['SRC-13', 'SRC-15', 'SRC-28', 'SRC-03'],
  },
  {
    id: 'education',
    titleEn: 'Modern Public Schools, 12,000 Classrooms & STEM Skills',
    titleHa: 'Makarantu na Zamani, Ajujuwa 12,000 da Sana’o’in Fasaha',
    shortTitle: 'Education',
    taglineEn:
      'Eliminating floor-sitting and overcrowded classrooms across all 34 LGAs while equipping 300,000 students with bursaries and 34 LGA STEM/solar vocational hubs.',
    taglineHa:
      'Kawar da zaman ƙasa a makarantu da sabbin ajujuwa 12,000, tallafin karatu ga ɗalibai 300,000, da cibiyoyin koyon sana’o’in zamani 34.',
    image: ALT_REALITY_VISUALS.education,
    imageAlt:
      'Illustrative modern solar-roofed Katsina public school campus with furnished classrooms and students',
    colorHex: '#4f46e5',
    badgeClass:
      'bg-indigo-500/15 text-indigo-800 ring-1 ring-indigo-400/40 dark:bg-indigo-500/15 dark:text-indigo-300',
    allocationBn: 170.0,
    lgaBonusBn: 42.0,
    headlineDeliverable: '12,000 Furnished Classrooms + 34 STEM Hubs + 300k Annual Bursaries',
    lgaBonusDeliverable: '+1,680 extra 3-classroom blocks (5,040 classrooms) & free daily school meals for rural wards',
    currentAuditedReality: {
      label: 'Current Audited Reality (2023–2026)',
      points: [
        'Katsina remains among states with acute classroom overcrowding and high out-of-school child counts despite World Bank AGILE co-financing.',
        'Verified undergraduate bursaries reached 19,318 students (₦689.79M = ₦35,707/student, SRC-29) — positive progress, yet far below total tertiary and exam-fee need.',
        '3,488 ghost/unqualified LGA & LEA payroll entries were uncovered (SRC-18), showing deep governance leaks in local basic education.',
      ],
    },
    alternateRealityImpact: {
      label: 'Alternate Reality Under Transparent Leadership',
      points: [
        '4,000 brand-new/rebuilt UBEC “Whole-School” 3-classroom blocks = 12,000 bright, desk-equipped classrooms (~118 blocks per LGA), seating 480,000 additional pupils off the floor.',
        '34 LGA STEM, Solar-Technician, Coding & Agro-Mechanics Vocational Hubs train 34,000 youth annually for paid technical careers.',
        '300,000 students receive guaranteed annual bursaries / WAEC-NECO-JAMB sponsorships for 3 full academic years, backed by 1.5M core textbooks and teacher retraining.',
      ],
    },
    lineItems: [
      {
        item: '4,000 UBEC “Whole-School” 3-Classroom Blocks (12,000 Classrooms w/ Desks, Toilets & Fences)',
        quantity: '4,000 blocks (12,000 rooms)',
        unitCost: '₦25M / 3-classroom block',
        amountBn: 100.0,
        basis: 'UBEC 2024–2026 standard 3-classroom block benchmark (₦15M–₦35M range, SRC-28)',
      },
      {
        item: '34 LGA Digital, STEM, Solar-Installation & Vocational Training Centres (1 per LGA)',
        quantity: '34 fully equipped hubs',
        unitCost: '₦450M / LGA hub',
        amountBn: 15.3,
        basis: 'Solar workshop, 50-PC lab, welding/agro-mechanics bay & smart classroom turnkey fit-out',
      },
      {
        item: '300,000 Annual Student Bursaries & WAEC/NECO/JAMB Fee Coverage (3 Academic Years)',
        quantity: '900,000 student-years',
        unitCost: '₦40,000 / student / yr',
        amountBn: 36.0,
        basis: 'Calibrated conservatively above Katsina’s verified 2025/2026 average bursary (₦35,707, SRC-29)',
      },
      {
        item: 'Continuous Teacher Training, Secondary Science Labs & 1.5M Core Textbooks (Hausa/EN/STEM)',
        quantity: 'Statewide basic & secondary',
        unitCost: 'Direct open-tender print',
        amountBn: 18.7,
        basis: 'Open-tender publishing + secondary lab kit distribution across all 34 LGAs',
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
      'Ending the ₦1.52B rural water famine by completing Zobe Phase 1B + urban pipes and installing 10 solar motorized boreholes in every single ward (3,610 total).',
    taglineHa:
      'Kammala aikin ruwan Zobe, haɗa bututun birane, da tona rijiyoyin burtsatse na sola 3,610 (10 a kowace gunduma) a dukkan ƙananan hukumomi 34.',
    image: ALT_REALITY_VISUALS.water,
    imageAlt:
      'Illustrative Katsina solar-powered clean water tower, community standpipes, and green drip-irrigated farmland',
    colorHex: '#0284c7',
    badgeClass:
      'bg-sky-500/15 text-sky-800 ring-1 ring-sky-400/40 dark:bg-sky-500/15 dark:text-sky-300',
    allocationBn: 110.0,
    lgaBonusBn: 30.0,
    headlineDeliverable: 'Completed Zobe + 3,610 Solar Boreholes (10/Ward) + 34 Small-Town Schemes',
    lgaBonusDeliverable: '+2,000 extra rural solar boreholes & 34 community earth-dam desilting projects',
    currentAuditedReality: {
      label: 'Current Audited Reality (2023–2026)',
      points: [
        'Primary Katsina BPRs prove RUWASSA (Rural Water) received ONLY ₦1.52B cumulative capital across 33 months (FY24 ₦0.39B + FY25 ₦0.46B + 9M 2026 ₦0.67B) — LESS than a quarter of Governor travel (₦6.86B)!',
        'Zobe Phase 1B (₦31.8B contract) had ₦11.15B cash disbursed in 9M 2026, leaving dry urban neighborhoods still buying jerrycans from water vendors.',
        'Women and schoolchildren across arid northern LGAs spend hours daily hauling untreated water.',
      ],
    },
    alternateRealityImpact: {
      label: 'Alternate Reality Under Transparent Leadership',
      points: [
        '72× more rural water capital than actual RUWASSA spending: 10 solar motorized boreholes with overhead tanks and standpipes in EVERY ward (3,610 stations statewide).',
        'Zobe Dam Phase 1B fully paid, completed, and reticulated into Katsina, Dutsin-Ma, and connecting town pipelines with transparent flow-meter telemetry.',
        '34 small-town waterworks & micro-earth-dam solar drip-irrigation schemes expand year-round dry-season vegetable, wheat, and tomato farming.',
      ],
    },
    lineItems: [
      {
        item: 'Zobe Dam Phase 1B Full Completion (₦31.8B) + Last-Mile Urban Pipe Reticulation (₦10.2B)',
        quantity: '88.7 km trunk + urban grid',
        unitCost: 'Full completion + meters',
        amountBn: 42.0,
        basis: 'Anchored directly to Katsina’s verified ₦31.8B Zobe Phase 1B award (SRC-13) plus reticulation reserve',
      },
      {
        item: '3,610 Solar Motorized Boreholes w/ Overhead Tanks & Standpipes (10 per Ward × 361 Wards)',
        quantity: '3,610 water stations',
        unitCost: '₦15M / solar borehole',
        amountBn: 54.15,
        basis: 'Directly anchored to Katsina Q3 2026 BPR institutional solar borehole rate (₦15M, code 052110400100, SRC-03)',
      },
      {
        item: '34 Small-Town Waterworks Rehabilitations & Community Solar Drip-Irrigation Earth Dams',
        quantity: '34 LGA water & farm schemes',
        unitCost: '₦407M average / LGA',
        amountBn: 13.85,
        basis: 'Small-town treatment pump upgrades + community earth-dam irrigation retention basins',
      },
    ],
    sourceIds: ['SRC-03', 'SRC-13', 'SRC-22'],
  },
  {
    id: 'roads',
    titleEn: 'Farm-to-Market Roads & Open-Tender Urban Mobility',
    titleHa: 'Titunan Noma da Kasuwa (220 km) da Titunan Birni Masu Gaskiya',
    shortTitle: 'Roads & Mobility',
    taglineEn:
      'Replacing un-BOQ’d ₦2.17B–₦2.43B/km urban awards with open-tender OCDS procurement — building 220 km of rural farm-to-market roads plus 41.7 km of modern urban dualizations.',
    taglineHa:
      'Gina titunan ƙauyuka zuwa kasuwa kilomita 220 da titunan birni mai hasken sola kilomita 41.7 akan farashin gasa a fili.',
    image: ALT_REALITY_VISUALS.roads,
    imageAlt:
      'Illustrative engineered Katsina asphalt boulevard with concrete lined drainage, solar street lights, and safe walkways',
    colorHex: '#008751',
    badgeClass:
      'bg-emerald-500/15 text-[#006b3f] ring-1 ring-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300',
    allocationBn: 162.49,
    lgaBonusBn: 38.26,
    headlineDeliverable: '220 km Rural Farm-to-Market Asphalt + 41.7 km Open-Tender Dual Boulevards',
    lgaBonusDeliverable: '+72 km of inter-ward feeder roads & reinforced concrete rural box culverts',
    currentAuditedReality: {
      label: 'Current Audited Reality (2023–2026)',
      points: [
        'Urban road awards reached ₦2.17B/km (Funtua–Sokoto), ₦2.43B/km (Kofar Soro–Kofar Guga), and ₦1.80B/km (Mashi) — yet 0 public BOQs exist on Katsina’s e-Procurement portal (BudgIT 5/11).',
        'Meanwhile, Katsina’s OWN completed Mothercat Tsohuwar Kasuwa road (PRJ-09) proved standard asphalt + concrete drains + solar lights costs ₦0.53B/km, and Sabuwa–Rafin Iwa (PRJ-04) was awarded at ₦0.67B/km.',
        'At least ₦12.56B in quantified road & procurement cost discrepancies arose across 6 flagged projects exceeding generous market ceilings.',
      ],
    },
    alternateRealityImpact: {
      label: 'Alternate Reality Under Transparent Leadership',
      points: [
        'Mandatory published Bills of Quantities (BOQs) and open competitive bidding cap urban dual carriageways at ₦1.10B/km and rural feeder asphalt at ₦0.53B/km.',
        '220 km of brand-new farm-to-market asphalt roads connect grain, cotton, and livestock belts in Dandume, Faskari, Bakori, Mai’adua, Zango, and Baure directly to major markets.',
        '41.7 km of urban dual boulevards in Katsina, Funtua, and Daura feature lined stormwater drains, safe pedestrian walkways, and solar street lighting — with zero unexplained price premiums.',
      ],
    },
    lineItems: [
      {
        item: '220 km of Farm-to-Market Rural Asphalt Feeder Roads (w/ Concrete Culverts & Shoulders)',
        quantity: '220 km across 34 LGAs',
        unitCost: '₦530M / km',
        amountBn: 116.6,
        basis: 'Directly benchmarked on Katsina’s own completed Mothercat Tsohuwar Kasuwa road (PRJ-09, ₦530M/km, SRC-12) & Prioni guide (SRC-16)',
      },
      {
        item: '41.7 km of Competitively Tendered Urban Dual Carriageways (Asphalt, Lined Drains & Solar Lights)',
        quantity: '41.7 km urban boulevards',
        unitCost: '₦1.10B / km',
        amountBn: 45.89,
        basis: 'Prioni 2024–2026 upper Northern Nigerian urban asphalt dual-carriageway market benchmark (₦0.60B–₦1.20B/km, SRC-16)',
      },
    ],
    sourceIds: ['SRC-12', 'SRC-16', 'SRC-02', 'SRC-03'],
  },
  {
    id: 'agro',
    titleEn: 'Agro-Processing Hubs, Open-Data TSA & Frontline Safety',
    titleHa: 'Cibiyoyin Sarrafa Amfanin Gona, Buɗaɗɗen TSA da Tsaron Manoma',
    shortTitle: 'Agro & Safety',
    taglineEn:
      'Transforming Katsina from raw-crop exporter into Northern Nigeria’s cold-chain agro-processing powerhouse, protected by audited frontline safety and a live public TSA.',
    taglineHa:
      'Gina cibiyoyin sarrafa amfanin gona 68, tarakta 500 akan farashin gasa, tsaron manoma mai gaskiya, da shafin TSA na jama’a.',
    image: ALT_REALITY_VISUALS.agro,
    imageAlt:
      'Illustrative Katsina solar-powered agro-processing and cold-storage cooperative hub with tractors and farmers',
    colorHex: '#16a34a',
    badgeClass:
      'bg-green-500/15 text-green-800 ring-1 ring-green-400/40 dark:bg-green-500/15 dark:text-green-300',
    allocationBn: 80.0,
    lgaBonusBn: 22.0,
    headlineDeliverable: '68 Solar Agro/Cold-Storage Hubs + 500 Tractors + Audited Frontline Safety + Live TSA',
    lgaBonusDeliverable: '+34 LGA veterinary & livestock clinics + 34 ward grain buffer silos',
    currentAuditedReality: {
      label: 'Current Audited Reality (2023–2026)',
      points: [
        '400 tractors + implements cost ₦21.77B (₦54.4M implied unit incl. extras) without published vendor invoices or HP specs, while post-harvest losses destroy 30–40% of Katsina tomatoes, onions, and peppers.',
        '₦36.87B security spend lacks line-item procurement disclosure or State/LGA joint-account breakdown while frontline farmers still face displacement (SRC-09, SRC-10).',
        'Internal TSA exists (Jul 2023), yet zero live public transaction portal exists, 0/34 LGAs publish BPRs, and ₦143.97B in year-end cash carryover variances remain unexplained.',
      ],
    },
    alternateRealityImpact: {
      label: 'Alternate Reality Under Transparent Leadership',
      points: [
        '500 open-tender 75HP tractors + full implements + LGA maintenance bays for ₦21.00B (100 MORE tractors for ₦0.77B LESS than the actual 400-tractor package!).',
        '68 solar-powered agro-processing & walk-in cold-storage hubs (2 per LGA) cut post-harvest tomato, onion, pepper, and grain spoilage in half and triple farmer off-season income.',
        '₦32B audited frontline early-warning radio/tower corridors, protected farm-access routes, and ring-fenced KSCWC welfare/life-insurance — paired with a ₦2B real-time public Citizen TSA + 100% OCDS e-Procurement portal.',
      ],
    },
    lineItems: [
      {
        item: '500 Open-Tender 75HP Tractors w/ Full Implements & 34 LGA Cooperative Mechanics Bays',
        quantity: '500 tractors + spares',
        unitCost: '₦42M / tractor turnkey',
        amountBn: 21.0,
        basis: 'Upper open-market 75–85HP tractor + full implements distributor benchmark (₦28M–₦42M, SRC-28)',
      },
      {
        item: '68 Solar-Powered Agro-Processing, Grain-Milling & Cold-Storage Hubs (2 per LGA)',
        quantity: '68 agro hubs (2/LGA)',
        unitCost: '₦250M / solar hub',
        amountBn: 17.0,
        basis: 'Modular solar walk-in cold room (20–30 MT) + electric grain/tomato/groundnut processing mill & warehouse',
      },
      {
        item: 'Audited Frontline Early-Warning Comms, Safe Farm Corridors & Ring-Fenced KSCWC Welfare/Insurance',
        quantity: '8+ frontline LGAs + state',
        unitCost: 'Audited line-item security',
        amountBn: 32.0,
        basis: 'Transparent hardware registries, solar telecom repeaters, farm patrol corridors & verified KSCWC stipends/life cover (SRC-09, SRC-10)',
      },
      {
        item: 'Youth & Women Productive MSME Zero-Interest Equipment Fund (50,000 verified micro-enterprises)',
        quantity: '50,000 artisans/traders',
        unitCost: '₦160,000 avg productive kit',
        amountBn: 8.0,
        basis: 'Biometrically verified cooperative equipment grants (sewing, welding, solar-repair, agro-trading)',
      },
      {
        item: 'Real-Time Public Citizen TSA Portal, 100% OCDS e-Procurement & 34-LGA Digital Ledger',
        quantity: 'State + all 34 LGAs',
        unitCost: 'Open-source gov-tech',
        amountBn: 2.0,
        basis: 'Public payment dashboard, BOQ contract registry & automated quarterly BPR publishing for all 34 LGAs (BudgIT 54/54 target, SRC-02)',
      },
    ],
    sourceIds: ['SRC-14', 'SRC-28', 'SRC-09', 'SRC-10', 'SRC-02', 'SRC-11'],
  },
];

export const ALT_REALITY_TIMELINE: AltRealityTimelineStep[] = [
  {
    year: 'Year 1 · 2023–2024',
    phase: 'Foundation & Radical Transparency',
    titleEn: 'Day-One Open TSA, Published BOQs & Emergency Water/Power Launch',
    titleHa: 'Shekara ta 1: Buɗaɗɗen TSA, Dokar BOQ da Fara Aikin Ruwa da Sola',
    summaryEn:
      'Leadership launches a real-time Citizen TSA portal, publishes every contract BOQ on an OCDS e-Procurement site, brings all 34 LGAs onto quarterly BPR reporting, and breaks ground on Zobe completion plus the first 200 ward solar mini-grids.',
    summaryHa:
      'Gwamnati ta buɗe shafin TSA na jama’a, ta wallafa dukkan BOQ na kwangiloli a fili, ta sanya ƙananan hukumomi 34 su wallafa BPR kowane kwata, kuma ta fara tashoshin sola 200 na farko.',
    capitalDeployedBn: 195.0,
    governanceShift: 'BudgIT e-Procurement jumps from 5/11 → 11/11; 34/34 LGAs publish Q1 budgets.',
    milestones: [
      'Live Citizen TSA dashboard & 100% OCDS e-Procurement portal live within 120 days (₦2B).',
      'First 200 community solar mini-grids commissioned in rural market towns + 120 ward PHCs solarized.',
      '1,000 solar motorized boreholes drilled across water-scarce northern and central wards.',
      '500 open-tender 75HP tractors deployed with GPS cooperative tracking & published vendor invoices.',
    ],
  },
  {
    year: 'Year 2 · 2024–2025',
    phase: 'Universal Basic Infrastructure Surge',
    titleEn: 'Every Ward Gets Solar, Clean Water, Rebuilt PHCs & Classroom Blocks',
    titleHa: 'Shekara ta 2: Sola, Ruwan Sha, Asibitoci da Ajujuwa a Kowane Ƙauye',
    summaryEn:
      'Audited capital deployment accelerates without price inflation: Zobe Phase 1B water reaches urban taps, 2,000 UBEC 3-classroom blocks open, and 17 General Hospitals plus 250 more ward mini-grids come online.',
    summaryHa:
      'Ruwan Zobe ya iso famfunan birni, an buɗe sabbin ajujuwa 6,000, an gyara manyan asibitoci 17, kuma ƙarin tashoshin wutar sola 250 sun fara aiki.',
    capitalDeployedBn: 260.0,
    governanceShift: 'Zero unexplained year-end cash carryover gaps; executive travel & catering capped at -50%.',
    milestones: [
      'Zobe Phase 1B trunk pipeline & urban pipe reticulation completed; total solar boreholes reach 2,400.',
      '450 cumulative ward solar mini-grids active — rural SME diesel spending drops by >55%.',
      '2,000 three-classroom blocks (6,000 classrooms) + 17 modernized General Hospitals & 68 ambulances active.',
      '110 km of farm-to-market feeder roads + 34 solar agro-processing & cold-storage hubs launched.',
    ],
  },
  {
    year: 'Year 3 · 2025–2026',
    phase: 'Agro-Industrial Takeoff & Full 361-Ward Coverage',
    titleEn: '30 MW Agro-Solar Parks, 100% Ward Mini-Grids & Safe Farm Corridors',
    titleHa: 'Shekara ta 3: Tashoshin Sola 30 MW, Kammala Gundumomi 361 da Tsaron Manoma',
    summaryEn:
      'All 361 wards now operate 2 solar mini-grids, 10 solar boreholes, and a 24/7 solar Model PHC. Three 10 MW industrial solar parks in Katsina, Funtua, and Daura attract agro-processors and cut youth unemployment sharply.',
    summaryHa:
      'Dukkan gundumomi 361 sun mallaki tashoshin sola 2, rijiyoyin sola 10, da asibitin zamani mai wuta awa 24. Tashoshin 30 MW sun jawo masana’antu zuwa Katsina, Funtua da Daura.',
    capitalDeployedBn: 275.0,
    governanceShift: 'Katsina climbs from 30th/36 to Top 3 in BudgIT States Fiscal Transparency League.',
    milestones: [
      '722 community solar mini-grids + all 395 public clinics & hospitals running 24/7 solar-battery power.',
      '3 × 10 MW agro-industrial solar parks live in Katsina, Funtua & Daura; 68 cold-storage hubs operating.',
      'All 34 General Hospitals & 3 Senatorial Diagnostic/Trauma Centres operational; 102 ambulances active.',
      '220 km farm-to-market roads + 41.7 km open-tender urban boulevards completed with published BOQs.',
    ],
  },
  {
    year: 'Year 4 · 2026–2027',
    phase: 'Self-Sustaining Modern Katsina',
    titleEn: 'From FAAC-Dependent State to Northern Nigeria’s Clean-Energy & Agro Hub',
    titleHa: 'Shekara ta 4 (2027): Katsina Mai Dogaro da Kai — Cibiyar Sola da Noma ta Arewa',
    summaryEn:
      'By election year 2027, citizens judge leadership not by billboards or press releases, but by lights that stay on, taps that flow, 12,000 new classrooms, booming agro-exports, and rising organic IGR driven by thriving SMEs.',
    summaryHa:
      'Zuwa 2027, al’ummar Katsina suna ganin wutar lantarki mai ɗorewa, ruwan sha a kowace gunduma, sabbin ajujuwa 12,000, da haɓakar tattalin arziƙi ba tare da ƙarin bashi ba.',
    capitalDeployedBn: 162.49,
    governanceShift: 'Organic IGR doubles from genuine agro-industrial & SME growth — zero hidden accounts.',
    milestones: [
      '4,000 UBEC 3-classroom blocks (12,000 classrooms) & 34 LGA STEM/solar hubs graduating 34k youth/yr.',
      '3,610 solar boreholes + Zobe urban network cut waterborne clinic visits and free girls for school.',
      '50,000 youth & women MSMEs powered by clean ward electricity + zero-interest productive equipment.',
      'Exact ₦892.49B verified capital budget accounted for to the kobo on open citizen ledgers.',
    ],
  },
];

// Bonus highlight: Even saving JUST the audited ₦12.56B cost discrepancies + trimming ₦8.00B in executive overheads
export const EFFICIENCY_DIVIDEND_BN = 20.56;
export const EFFICIENCY_DIVIDEND_EQUIVALENTS = [
  { label: '100 kWp Ward Solar Mini-Grids', count: '93 Communities', unit: '@ ₦220M each' },
  { label: 'UBEC 3-Classroom Blocks', count: '822 Blocks (2,466 Rooms)', unit: '@ ₦25M each' },
  { label: 'Institutional Solar Boreholes', count: '1,370 Boreholes', unit: '@ ₦15M each' },
  { label: 'Model Solar Ward PHCs', count: '456 Clinics Upgraded', unit: '@ ₦45M each' },
];

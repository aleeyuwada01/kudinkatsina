export type CartoonTopic = 'random' | 'lgas' | 'water' | 'receipts' | 'roads' | 'security' | 'ballot';

export interface CartoonScenario {
  id: string;
  topic: Exclude<CartoonTopic, 'random'>;
  titleEn: string;
  titleHa: string;
  statBadge: string;
  sourceIds: string[];
  /** Visual scene description tailored to Northern Nigerian hand-inked editorial satire */
  scenePrompt: string;
  bubble1En: string;
  bubble2En: string;
  bubble1Ha: string;
  bubble2Ha: string;
  /** Which 2 reference images (1..6) best match this composition */
  refIds: [number, number];
}

export const CARTOON_SCENARIOS: CartoonScenario[] = [
  {
    id: 'kt-lga-zero-online',
    topic: 'lgas',
    titleEn: '0 Out of 34 LGAs Online',
    titleHa: '0 Cikin LGAs 34 a Yanar Gizo',
    statBadge: '₦574.16B · 0/34 Online',
    sourceIds: ['SRC-25', 'SRC-21'],
    scenePrompt:
      'Two everyday Katsina citizens in traditional Hausa kaftan and embroidered hula caps standing outside a dusty Local Government Secretariat noticeboard in Katsina that is completely blank except a huge sign reading "₦574.2B FAAC RECEIVED — RECEIPTS: 0/34 ONLINE", while an acacia tree shades the sandy ground.',
    bubble1En: 'ABUJA SENT ₦574 BILLION TO OUR 34 LGAs SINCE 2023!',
    bubble2En: 'AND NOT EVEN ONE COUNCIL POSTED ITS RECEIPT ONLINE?',
    bubble1Ha: 'ABUJA TA TURA ₦574 BILIYAN GA LGAs 34 TUN 2023!',
    bubble2Ha: 'AMMA BABU KO ƊAYA DA YA MANNA RASIT A YANAR GIZO?',
    refIds: [1, 5],
  },
  {
    id: 'kt-catering-vs-water',
    topic: 'water',
    titleEn: '₦1.80B Catering vs ₦390M Rural Water',
    titleHa: '₦1.80B Abinci vs ₦390M Ruwan Karkara',
    statBadge: '4.6× Catering > Rural Water',
    sourceIds: ['SRC-22', 'SRC-03'],
    scenePrompt:
      'Split Northern Nigerian village scene inspired by classic editorial satire: on the left, a dry rusting rural hand-pump borehole labeled "RURAL WATER: ₦390M" with empty plastic jerrycans waiting; on the right, a giant overflowing silver banquet pot labeled "2024 OFFICIAL CATERING: ₦1.80 BILLION" steaming under a warm Sahel sky.',
    bubble1En: 'OUR RURAL WATER AGENCY GOT ₦390 MILLION ALL YEAR...',
    bubble2En: 'WHILE OFFICIAL FOOD & CATERING COST ₦1.80 BILLION (4.6× HIGHER)!',
    bubble1Ha: 'HUKUMAR RUWAN KARKARA TA SAMU ₦390M NE A SHEKARA...',
    bubble2Ha: 'AMMA ABINCI DA LIƘAFA YA CI ₦1.80 BILIYAN (NINKI 4.6)!',
    refIds: [4, 5],
  },
  {
    id: 'kt-unitemized-cloud',
    topic: 'receipts',
    titleEn: 'The ₦595.64B Missing Receipt Cloud',
    titleHa: 'Gajimaren Rasit na ₦595.64B',
    statBadge: '₦595.64B Unitemized (?)',
    sourceIds: ['SRC-03', 'SRC-02'],
    scenePrompt:
      'Two curious Katsina citizens holding magnifying glasses in front of a massive towering paper receipt scroll labeled "₦948.38B CAPITAL SPENT" where the top small piece says "₦352.74B NAMED" and the giant lower half is just a huge question mark "₦595.64B UNITEMIZED (?)" under a soft blue sky with Gobarau Minaret silhouette in the background.',
    bubble1En: 'THEY SPENT ₦948 BILLION ON CAPITAL PROJECTS!',
    bubble2En: 'GREAT — NOW PLEASE SHOW US THE RECEIPTS FOR THE OTHER ₦595 BILLION!',
    bubble1Ha: 'AN KASHE ₦948 BILIYAN A AYYUKAN GINI!',
    bubble2Ha: 'MADALLA — YANZU A NUNA MANA RASIT ƊIN RAGOWAR ₦595 BILIYAN!',
    refIds: [1, 4],
  },
  {
    id: 'kt-road-cost-gap',
    topic: 'roads',
    titleEn: '₦0.53B/km vs ₦2.17B/km Road Gap',
    titleHa: 'Bambancin Farashin Titi a Kilomita',
    statBadge: '4× Road Price Gap · Publish BOQ',
    sourceIds: ['SRC-12', 'SRC-16'],
    scenePrompt:
      'Two Katsina motorists in Hausa caps standing beside two side-by-side 1-kilometer road signs on a Sahel highway: the left sign reads "1 KM ROAD = ₦0.53B" and the right identical-looking road sign reads "1 KM ROAD = ₦2.17B", with a small sign asking "WHERE IS THE BOQ?".',
    bubble1En: 'SAME KATSINA SOIL, SAME ASPHALT — WHY IS ONE ₦0.53B/KM AND ANOTHER ₦2.17B/KM?',
    bubble2En: 'THAT IS WHY CITIZENS DEMAND PUBLIC BILLS OF QUANTITIES (BOQs)!',
    bubble1Ha: 'ƘASA ƊAYA, KWALTA ƊAYA — ME YA SA WANI ₦0.53B/KM WANI ₦2.17B/KM?',
    bubble2Ha: 'SHI YA SA AL’UMMA KE NEMAN A WALLAFA TAKARDAR BOQ!',
    refIds: [1, 2],
  },
  {
    id: 'kt-thirteen-zero-lgas',
    topic: 'lgas',
    titleEn: '13 LGAs Waiting for Named Projects',
    titleHa: 'Ƙananan Hukumomi 13 Marasa Sunan Aiki',
    statBadge: '13/34 LGAs · 0 Itemized in BPR',
    sourceIds: ['SRC-03', 'SRC-25'],
    scenePrompt:
      'A cheerful but puzzled Hausa farmer in a woven hat and a young student holding a checklist titled "STATE BPR PROJECT LIST" standing beside a wooden signpost pointing to "MALUMFASHI · MANI · KANKIA · BAKORI · BAURE · ZANGO · INGAWA (13 LGAs)", with an empty clipboard reading "0 NAMED PROJECTS".',
    bubble1En: 'WE CHECKED THE STATE REPORT FOR OUR 13 LOCAL GOVERNMENTS...',
    bubble2En: 'OVER ₦14B EACH IN FAAC — YET NOT ONE PROJECT NAMED IN THE BPR!',
    bubble1Ha: 'MUN DUBA RAHOTON JIHA GA ƘANANAN HUKUMOMI 13...',
    bubble2Ha: 'KOWANNE YA SAMU FIYE DA ₦14B — AMMA BABU SUNAN AIKI KO ƊAYA!',
    refIds: [3, 6],
  },
  {
    id: 'kt-debt-vs-igr',
    topic: 'receipts',
    titleEn: '55.3% of Local Taxes Going to Debt',
    titleHa: '55.3% na Harajin IGR na Biyan Bashi',
    statBadge: '₦24.24B Debt = 55.3% of IGR',
    sourceIds: ['SRC-04', 'SRC-08'],
    scenePrompt:
      'A Katsina market trader in traditional Northern attire pouring coins into a bucket labeled "KATSINA LOCAL TAXES (IGR: ₦43.82B)", while a giant pipe on the side immediately siphons more than half out into a box labeled "DEBT SERVICING: ₦24.24B (55.3%)".',
    bubble1En: 'KATSINA TRADERS WORKED HARD TO TRIPLE LOCAL TAXES (IGR)!',
    bubble2En: 'YET OVER HALF (55.3%) WENT STRAIGHT INTO DEBT SERVICING IN 9M 2026!',
    bubble1Ha: 'YAN KASUWAR KATSINA SUN NINKA HARAJIN IGR SAU UKU!',
    bubble2Ha: 'AMMA FIYE DA RABI (55.3%) YA TAFI BIYAN BASHI A WATANNI 9 NA 2026!',
    refIds: [4, 5],
  },
  {
    id: 'kt-budgit-rank',
    topic: 'receipts',
    titleEn: 'BudgIT 16/16 BPR vs 5/11 Contracts',
    titleHa: 'BudgIT 16/16 BPR vs 5/11 Kwangiloli',
    statBadge: 'BudgIT 30th/36 · 5/11 OCDS',
    sourceIds: ['SRC-02'],
    scenePrompt:
      'A Katsina teacher in a crisp kaftan and glasses holding a school report card titled "BUDGIT TRANSPARENCY REPORT: 30TH OF 36" showing two big grades: "SUMMARY PDF: 16/16 (A+)" and "OPEN CONTRACTS (OCDS): 5/11 (F)", speaking to a curious student.',
    bubble1En: 'WE SCORED 16/16 FOR POSTING SUMMARY REPORTS ON TIME!',
    bubble2En: 'TRUE — BUT ONLY 5/11 ON WHO WON THE CONTRACTS! PUBLISH OCDS!',
    bubble1Ha: 'MUN CI 16/16 WAJEN WALLAFA RAHOTON GAMA-GARI!',
    bubble2Ha: 'GASKIYA NE — AMMA 5/11 KAƊAI A BAYYANA KWANGILOLI!',
    refIds: [1, 5],
  },
  {
    id: 'kt-security-frontline',
    topic: 'security',
    titleEn: '₦36.85B Security vs 8 Frontline LGAs',
    titleHa: '₦36.85B Tsaro da LGAs 8 na Gaba',
    statBadge: '₦36.85B Security · 8 Frontline LGAs',
    sourceIds: ['SRC-09', 'SRC-10'],
    scenePrompt:
      'Two concerned Katsina elders in traditional Hausa caps standing under a savannah tree looking at a signboard reading "₦36.85B SECURITY SPEND: 10 APCs · 70 HILUX · 2,000+ WATCH CORPS" while pointing peacefully toward a distant village horizon labeled "8 FRONTLINE LGAs NEED LASTING PEACE".',
    bubble1En: '₦36.85 BILLION WAS SPENT ON WATCH CORPS, TRUCKS & APCs...',
    bubble2En: 'OUR FARMERS IN THE 8 FRONTLINE LGAs JUST WANT SAFE FARMS & REAL RESULTS!',
    bubble1Ha: 'AN KASHE ₦36.85 BILIYAN KAN JAMI’AN TSARO DA MOTOCI...',
    bubble2Ha: 'MANOMANMU A LGAs 8 NA GABA ZAMAN LAFIYA A GONA SUKE BUƘATA!',
    refIds: [2, 3],
  },
  {
    id: 'kt-zobe-water',
    topic: 'water',
    titleEn: '₦31B Zobe Water — When Does the Tap Flow?',
    titleHa: '₦31B Aikin Ruwan Zobe',
    statBadge: '₦31.0B Zobe Phase 1B',
    sourceIds: ['SRC-12'],
    scenePrompt:
      'Two Katsina residents holding clean buckets next to a giant water pipe labeled "ZOBE WATER PROJECT: ₦31 BILLION" stretching across Katsina’s red savannah earth with Gobarau Minaret in the far distance, waiting for clean water to flow.',
    bubble1En: '₦31 BILLION WAS DISCLOSED FOR THE ZOBE WATER PIPELINE!',
    bubble2En: 'LET’S TRACK EVERY KILOMETER UNTIL CLEAN WATER FLOWS IN EVERY HOME!',
    bubble1Ha: 'AN BAYYANA ₦31 BILIYAN DON BABBAN AIKIN RUWAN ZOBE!',
    bubble2Ha: 'MU BIBIYI KOWANE KILOMITA HAR SAI RUWA MAI TSAFTA YA ISA KOWANE GIDA!',
    refIds: [4, 6],
  },
  {
    id: 'kt-ballot-2027',
    topic: 'ballot',
    titleEn: 'Bring Verified Facts to Feb 6, 2027',
    titleHa: 'Zo da Sahihan Bayanai Ranar 6 Fabrairu 2027',
    statBadge: 'INEC Ballot · Feb 6, 2027',
    sourceIds: ['SRC-01', 'SRC-02'],
    scenePrompt:
      'Three Katsina citizens (an elder in embroidered cap, a young woman in hijab, and a youth holding a smartphone showing "₦2.10T VERIFIED FACTS") standing peacefully beside a polling table under a big shade tree labeled "KATSINA POLLING UNIT · FEB 6, 2027", inspired by classic Nigerian civic election cartoons.',
    bubble1En: 'IN 2027 WE ARE NOT VOTING ON RUMOURS — WE CHECKED OUR LGA’S NUMBERS!',
    bubble2En: 'PEACEFUL FACTS + FOI RECEIPTS = STRONG KATSINA DEMOCRACY!',
    bubble1Ha: 'A 2027 BA ZA MU YI ZAƁE DA JITA-JITA BA — MUN DUBA KUƊIN LGA ƊINMU!',
    bubble2Ha: 'SAHIHAN BAYANAI + DOKAR FOI = ƘARFIN DIMOKURAƊIYYAR KATSINA!',
    refIds: [1, 6],
  },
];

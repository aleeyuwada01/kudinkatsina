export interface FeynmanQuiz {
  questionEn: string;
  questionHa: string;
  optionsEn: string[];
  optionsHa: string[];
  correctIndex: number;
  feedbackCorrectEn: string;
  feedbackCorrectHa: string;
  feedbackWrongEn: string;
  feedbackWrongHa: string;
}

export interface FeynmanStation {
  index: number;
  letters: string;
  id: string;
  titleEn: string;
  titleHa: string;
  badgeText: string;
  heritageTagEn: string;
  heritageTagHa: string;
  headlineStat: string;
  accentHex: string;
  /** 3D scene landmark type rendered in Three.js */
  landmark: 'vault' | 'pipes' | 'home' | 'councils' | 'builders' | 'fog' | 'detour' | 'ballot';
  /** Normalized progress along the 3D spline road (0..1) */
  roadT: number;
  analogyEn: string;
  analogyHa: string;
  realKatsinaEn: string;
  realKatsinaHa: string;
  teachBackEn: string;
  teachBackHa: string;
  sourceIds: string[];
  quiz: FeynmanQuiz;
}

export interface FeynmanAzItem {
  letter: string;
  termEn: string;
  termHa: string;
  analogyEn: string;
  analogyHa: string;
  factEn: string;
  factHa: string;
  sourceIds: string[];
}

export const FEYNMAN_STATIONS: FeynmanStation[] = [
  {
    index: 0,
    letters: 'A–C',
    id: 'station-vault',
    titleEn: 'Abuja Treasury Vault',
    titleHa: 'Ma’ajiyar Kuɗi ta Abuja',
    badgeText: 'Stop 1 · The Big Bucket',
    heritageTagEn: 'Kofar Soro · Emir’s Palace Gate',
    heritageTagHa: 'Kofar Soro · Ƙofar Gidan Sarki',
    headlineStat: '₦2.10 Trillion (₦2,104.60B)',
    accentHex: '#10b981',
    landmark: 'vault',
    roadT: 0.04,
    analogyEn:
      'Imagine your whole town shares ONE giant piggy bank. Between mid-2023 and late 2026, Nigeria poured ₦2,104.60 Billion into Katsina’s piggy bank. To make that huge number easy to picture, let’s shrink the entire ₦2.10 Trillion down into a single ₦100 note!',
    analogyHa:
      'Ka yi tunanin garinku gaba ɗaya yana da babban asusu guda ɗaya. Tsakanin 2023 zuwa 2026, ₦2,104.60 Biliyan ya shiga asusun Jihar Katsina. Don mu gane shi a sauƙaƙe, mu maida wannan Tiriliyan ₦2.10 kamar takardar ₦100 guda ɗaya kacal!',
    realKatsinaEn:
      'Official Katsina State BPRs + OAGF monthly FAAC schedules confirm ₦1,530.44B entered the State Government and ₦574.16B was allocated for the 34 Local Governments.',
    realKatsinaHa:
      'Rahotannin BPR na Jihar Katsina da jadawalin FAAC sun tabbatar da ₦1,530.44B ga Gwamnatin Jiha da ₦574.16B ga Ƙananan Hukumomi 34.',
    teachBackEn: 'Explain it in 1 sentence: “₦2.10 Trillion is like ₦100 entering Katsina’s shared family piggy bank since mid-2023.”',
    teachBackHa: 'Faɗa a jimla 1: “Tiriliyan ₦2.10 kamar ₦100 ne da ya shiga asusun al’ummar Katsina tun tsakiyar 2023.”',
    sourceIds: ['SRC-03', 'SRC-25', 'SRC-21'],
    quiz: {
      questionEn: 'How much total public money entered Katsina State + 34 LGAs from May 2023 to Q3 2026?',
      questionHa: 'Nawa ne jimillar kuɗin al’umma da suka shiga Jihar Katsina da ƙananan hukumomi 34?',
      optionsEn: ['₦500 Billion', '₦2.10 Trillion (₦2,104.60B)', '₦100 Million'],
      optionsHa: ['₦500 Biliyan', 'Tiriliyan ₦2.10 (₦2,104.60B)', '₦100 Miliyan'],
      correctIndex: 1,
      feedbackCorrectEn: 'Spot on! ₦2,104.60 Billion entered State + 34 LGAs combined.',
      feedbackCorrectHa: 'Daidai ne! ₦2,104.60 Biliyan ya shiga Jiha da Ƙananan Hukumomi 34.',
      feedbackWrongEn: 'Almost! The verified combined inflow is ₦2.10 Trillion (₦2,104.60B).',
      feedbackWrongHa: 'Kusa! Jimillar da aka tabbatar ita ce Tiriliyan ₦2.10 (₦2,104.60B).',
    },
  },
  {
    index: 1,
    letters: 'D–F',
    id: 'station-pipes',
    titleEn: 'The 4 Money Pipes',
    titleHa: 'Bututun Kuɗi Huɗu (4)',
    badgeText: 'Stop 2 · Where ₦100 Came From',
    heritageTagEn: 'Zobe Waters & Ancient City Gates',
    heritageTagHa: 'Ruwan Zobe da Ƙofofin Katsina',
    headlineStat: '₦40 + ₦27 + ₦25 + ₦8 = ₦100',
    accentHex: '#0ea5e9',
    landmark: 'pipes',
    roadT: 0.17,
    analogyEn:
      'Picture 4 water pipes filling Katsina’s ₦100 bucket: the two biggest pipes come straight from Abuja (₦40 for the State + ₦27 for the 34 Local Councils = ₦67!). A third pipe brings grants & loans (₦25), and the smallest pipe is taxes paid inside Katsina (₦8).',
    analogyHa:
      'Ka yi tunanin bututu 4 da ke cika bokitin ₦100 na Katsina: manya biyu daga Abuja suke (₦40 na Jiha + ₦27 na Ƙananan Hukumomi = ₦67!). Na uku tallafi da lamuni ne (₦25), na huɗu harajin cikin gida na Katsina ne (₦8).',
    realKatsinaEn:
      'State FAAC = ₦851.77B (40%) · 34-LGA FAAC = ₦574.16B (27%) · Capital Receipts & Balances = ₦518.15B (25%) · Katsina IGR = ₦160.52B (8%).',
    realKatsinaHa:
      'FAAC na Jiha = ₦851.77B (40%) · FAAC na LGAs 34 = ₦574.16B (27%) · Tallafi/Lamuni = ₦518.15B (25%) · Harajin IGR = ₦160.52B (8%).',
    teachBackEn: 'Explain it in 1 sentence: “Two-thirds (₦67 of every ₦100) of Katsina’s money comes from Abuja federal sharing.”',
    teachBackHa: 'Faɗa a jimla 1: “Kusan kashi biyu cikin uku (₦67 cikin ₦100) na kuɗin Katsina daga Abuja yake fitowa.”',
    sourceIds: ['SRC-01', 'SRC-06', 'SRC-25'],
    quiz: {
      questionEn: 'Out of every ₦100 that entered Katsina, how much came from Abuja Federal FAAC (State + LGAs)?',
      questionHa: 'Cikin kowane ₦100 da ya shiga Katsina, nawa ya fito daga FAAC na Abuja (Jiha + LGAs)?',
      optionsEn: ['₦8', '₦25', '₦67 (₦40 State + ₦27 LGAs)'],
      optionsHa: ['₦8', '₦25', '₦67 (₦40 Jiha + ₦27 LGAs)'],
      correctIndex: 2,
      feedbackCorrectEn: 'Boom! ₦40 (State) + ₦27 (34 LGAs) = ₦67 out of every ₦100!',
      feedbackCorrectHa: 'Madalla! ₦40 (Jiha) + ₦27 (LGAs 34) = ₦67 cikin kowane ₦100!',
      feedbackWrongEn: 'Look at the two biggest pipes: ₦40 (State FAAC) + ₦27 (LGA FAAC) = ₦67!',
      feedbackWrongHa: 'Duba manyan bututu biyu: ₦40 (Jiha) + ₦27 (LGAs) = ₦67!',
    },
  },
  {
    index: 2,
    letters: 'G–I',
    id: 'station-home',
    titleEn: 'Your Family’s Share',
    titleHa: 'Rabon Gidanku da Iyalinku',
    badgeText: 'Stop 3 · Human Scale',
    heritageTagEn: 'Hausa Tubali Home & Rumbu Granary',
    heritageTagHa: 'Gidan Tubali da Rumbun Katsina',
    headlineStat: '~₦203k / person · ~₦1.22M / family',
    accentHex: '#22c55e',
    landmark: 'home',
    roadT: 0.30,
    analogyEn:
      '“Trillion” sounds like an alien number until you divide it by real people! If you split Katsina’s ₦2.10 Trillion across all 10.37 million residents, that’s ~₦203,000 for every baby, student, parent, and grandparent — or ~₦1.22 Million for a family of 6. Not cash to hand out, but value meant to show up as clean water, good schools, clinics, and safe roads!',
    analogyHa:
      'Kalmar “Tiriliyan” tana da girma sosai har sai an raba ta ga mutane! Idan aka raba Tiriliyan ₦2.10 ga mutanen Katsina miliyan 10.37, kowane mutum yana da ~₦203,000 — ko ~₦1.22M ga iyali mai mutane 6. Ba raba tsabar kuɗi ba ne — amma ya kamata a gan shi a makarantu, ruwan sha, asibiti, da tsaro!',
    realKatsinaEn:
      '₦2,104.60B ÷ 10,368,600 projected residents (NPC) = ₦202,978 per resident (₦1,217,868 per household of 6).',
    realKatsinaHa:
      '₦2,104.60B ÷ jama’a 10,368,600 = ₦202,978 ga kowane mutum (₦1,217,868 ga magidanci mai iyali 6).',
    teachBackEn: 'Explain it in 1 sentence: “Every family of 6 in Katsina represents about ₦1.22 Million of public money spent since 2023.”',
    teachBackHa: 'Faɗa a jimla 1: “Kowane iyali mai mutane 6 a Katsina yana wakiltar kusan ₦1.22M na kuɗin al’umma tun 2023.”',
    sourceIds: ['SRC-03', 'SRC-23'],
    quiz: {
      questionEn: 'Roughly how much public inflow does a family of 6 in Katsina represent (2023–2026)?',
      questionHa: 'Kimanin nawa ne rabon iyali mai mutane 6 a Katsina (2023–2026)?',
      optionsEn: ['~₦120,000', '~₦1.22 Million', '~₦50 Million'],
      optionsHa: ['~₦120,000', '~Miliyan ₦1.22', '~Miliyan ₦50'],
      correctIndex: 1,
      feedbackCorrectEn: 'Yes! ~₦203,000 × 6 = ~₦1.22 Million in shared public value per household.',
      feedbackCorrectHa: 'Haka ne! ~₦203,000 × 6 = kusan Miliyan ₦1.22 ga kowane iyali.',
      feedbackWrongEn: 'Multiply ~₦203,000 per person × 6 people = ~₦1.22 Million!',
      feedbackWrongHa: 'Ninka ~₦203,000 × 6 = kusan Miliyan ₦1.22!',
    },
  },
  {
    index: 3,
    letters: 'J–L',
    id: 'station-councils',
    titleEn: 'The 34 Local Council Fork',
    titleHa: 'Rarrabuwar Ƙananan Hukumomi 34',
    badgeText: 'Stop 4 · Your Own LGA',
    heritageTagEn: '34-LGA Traditional Zaure Ring',
    heritageTagHa: 'Zauren Ƙananan Hukumomi 34',
    headlineStat: '₦574.2B · 0/34 Publish Online',
    accentHex: '#8b5cf6',
    landmark: 'councils',
    roadT: 0.44,
    analogyEn:
      'Here the Money Road splits into 34 smaller roads — one for every Local Government from Bakori to Zango! Abuja sent ₦574.2 Billion down these 34 roads. Imagine 34 class captains each getting ₦14B–₦19B for class supplies, yet ZERO of the 34 hang their receipt sheet on the wall — and 13 classes don’t even have a single project named in the state report!',
    analogyHa:
      'A nan hanyar kuɗin ta rabu gida 34 — kowace Ƙaramar Hukuma daga Bakori zuwa Zango tana da nata! Abuja ta tura ₦574.2 Biliyan. Ka yi tunanin shugabannin aji 34 kowanne ya karɓi ₦14B–₦19B, amma BABU KO ƊAYA (0/34) da ya manna takardar kashe kuɗi a bango — kuma 13 ba su da sunan aiki ko ɗaya a rahoton jiha!',
    realKatsinaEn:
      '0 out of 34 LGAs publish quarterly budgets online. 13 LGAs (Baure, Malumfashi, Mani, Ingawa, Zango, Kankia, Bindawa, Bakori, Sandamu, Danja, Dutsi, Matazu, Kusada) have 0 itemized capital projects in published state BPRs.',
    realKatsinaHa:
      '0 cikin 34 ne ke wallafa kasafi a yanar gizo. Ƙananan hukumomi 13 ba su da aikin da aka lissafa da suna a rahotannin BPR.',
    teachBackEn: 'Explain it in 1 sentence: “₦574.2B went to Katsina’s 34 Local Councils, yet 0 out of 34 publish their spending online.”',
    teachBackHa: 'Faɗa a jimla 1: “₦574.2B ya tafi ga Ƙananan Hukumomi 34, amma 0 cikin 34 ne ke wallafa rahoto a yanar gizo.”',
    sourceIds: ['SRC-25', 'SRC-21', 'SRC-05'],
    quiz: {
      questionEn: 'How many of Katsina’s 34 Local Governments currently publish quarterly budget reports online?',
      questionHa: 'Nawa cikin ƙananan hukumomi 34 na Katsina ke wallafa rahoton kasafin kuɗi a yanar gizo?',
      optionsEn: ['0 out of 34', '17 out of 34', 'All 34'],
      optionsHa: ['0 cikin 34', '17 cikin 34', 'Duka 34'],
      correctIndex: 0,
      feedbackCorrectEn: 'Exactly right — 0 out of 34! That is why citizens use KudinKatsina’s FOI letter.',
      feedbackCorrectHa: 'Daidai ne — 0 cikin 34! Shi ya sa ƴan ƙasa ke amfani da takardar FOI.',
      feedbackWrongEn: 'Surprisingly, it is 0 out of 34 councils right now!',
      feedbackWrongHa: 'Abin mamaki, 0 cikin 34 ne a halin yanzu!',
    },
  },
  {
    index: 4,
    letters: 'M–P',
    id: 'station-builders',
    titleEn: 'The Builders’ Yard',
    titleHa: 'Fagen Gina Ayyuka (26)',
    badgeText: 'Stop 5 · Visible Projects',
    heritageTagEn: 'Katsina Farm Heartland & Zobe Works',
    heritageTagHa: 'Noma da Aikin Ruwan Zobe',
    headlineStat: '₦352.74B · 26 Named Programs',
    accentHex: '#008751',
    landmark: 'builders',
    roadT: 0.58,
    analogyEn:
      'Now we reach the bright construction yard! Here are the 26 real-world projects we CAN name and count: paved roads (like the ₦74.95B Katsina urban renewal and ₦30B Eastern Bypass), the ₦31B Zobe water pipe, 400 green farm tractors (₦21.76B), 150+ solarized clinics, smart schools, and Ward CDP grants across all 361 wards.',
    analogyHa:
      'Yanzu mun iso fagen gina ayyuka! Ga ayyuka 26 da aka rubuta da suna: tituna (kamar ₦74.95B na birnin Katsina da ₦30B Eastern Bypass), aikin ruwan Zobe (₦31B), taraktoci 400 (₦21.76B), cibiyoyin lafiya 150+, makarantu, da shirin CDP a mazabu 361.',
    realKatsinaEn:
      '26 verified programs total ₦352.74B disclosed. Road prices vary widely — from ₦0.53B/km (Tsohuwar Kasuwa) to ₦2.17B/km (Funtua–Sokoto dualization) — which is why publishing Bills of Quantities (BOQs) matters.',
    realKatsinaHa:
      'Ayyuka 26 da aka rubuta sun kai ₦352.74B. Farashin tituna ya bambanta daga ₦0.53B/km zuwa ₦2.17B/km — shi ya sa wallafa BOQ yake da muhimmanci.',
    teachBackEn: 'Explain it in 1 sentence: “We can verify 26 named capital programs totaling ₦352.74B — from Zobe water to tractors and roads.”',
    teachBackHa: 'Faɗa a jimla 1: “Akwai ayyuka 26 da aka rubuta da suna na ₦352.74B — daga ruwan Zobe zuwa taraktoci da tituna.”',
    sourceIds: ['SRC-03', 'SRC-12', 'SRC-16'],
    quiz: {
      questionEn: 'Why do citizens ask for Bills of Quantities (BOQs) on Katsina road contracts?',
      questionHa: 'Me ya sa ƴan ƙasa ke neman takardar BOQ kan kwangilolin titunan Katsina?',
      optionsEn: [
        'To check why road costs range from ₦0.53B/km to ₦2.17B/km',
        'To change the color of the asphalt',
        'Because roads don’t cost money',
      ],
      optionsHa: [
        'Don gano dalilin bambancin farashi daga ₦0.53B/km zuwa ₦2.17B/km',
        'Don canza launin kwalta',
        'Saboda titi ba ya cin kuɗi',
      ],
      correctIndex: 0,
      feedbackCorrectEn: 'Smart thinking! BOQs show every ton of asphalt, drainage, and streetlight so prices can be verified.',
      feedbackCorrectHa: 'Wayo sosai! BOQ tana nuna kowane kaya da farashinsa don tabbatar da gaskiya.',
      feedbackWrongEn: 'BOQs let everyone verify why one road costs ₦0.53B/km while another costs ₦2.17B/km!',
      feedbackWrongHa: 'BOQ tana taimakawa a gane dalilin bambancin farashin titi daga ₦0.53B/km zuwa ₦2.17B/km!',
    },
  },
  {
    index: 5,
    letters: 'Q–S',
    id: 'station-fog',
    titleEn: 'The Mystery Receipt Cloud (?)',
    titleHa: 'Gajimaren Tambaya (?)',
    badgeText: 'Stop 6 · The Missing Receipts',
    heritageTagEn: 'Harmattan Dust Cloud (?)',
    heritageTagHa: 'Hazon Hunturu da Tambaya (?)',
    headlineStat: '₦595.64B Unitemized · BudgIT 5/11',
    accentHex: '#f59e0b',
    landmark: 'fog',
    roadT: 0.72,
    analogyEn:
      'Whoa — why is there a giant glowing "?" cloud floating over this stretch of road? Because Katsina spent ₦948.38B on capital projects, yet only ₦352.74B has named project details online. That leaves ₦595.64B inside the cloud! It’s like someone telling you “I spent ₦100 at the market” without showing the itemized shopping receipt.',
    analogyHa:
      'Kai — me ya sa babban gajimaren “?” yake kan wannan titin? Domin Katsina ta kashe ₦948.38B a ayyukan jiha, amma ₦352.74B kaɗai aka rubuta daki-daki. Ragowar ₦595.64B yana cikin gajimare! Kamar a ce maka “na kashe ₦100 a kasuwa” ba tare da nuna rasit ɗin abin da aka saya ba.',
    realKatsinaEn:
      'BudgIT gave Katsina 16/16 for publishing summary BPRs on time, but only 5/11 on Open Contracting (OCDS e-Procurement) — ranking the state 30th of 36.',
    realKatsinaHa:
      'BudgIT ta ba Katsina 16/16 wajen wallafa rahoton gama-gari, amma 5/11 kaɗai a bayyana kwangiloli (OCDS) — matsayi na 30 cikin 36.',
    teachBackEn: 'Explain it in 1 sentence: “A `?` doesn’t accuse anyone — it simply asks: please post the receipts for the remaining ₦595.64B!”',
    teachBackHa: 'Faɗa a jimla 1: “Alamar `?` ba zargi ba ce — tana cewa ne kawai: a bayyana rasit ɗin ragowar ₦595.64B!”',
    sourceIds: ['SRC-02', 'SRC-03'],
    quiz: {
      questionEn: 'What does an Open Question (?) mean on KudinKatsina?',
      questionHa: 'Me alamar tambaya (?) take nufi a KudinKatsina?',
      optionsEn: [
        'A court conviction',
        'A polite FOI request to publish missing contract receipts & BOQs',
        'That the computer forgot the number',
      ],
      optionsHa: [
        'Hukuncin kotu',
        'Buƙatar neman bayani (FOI) don wallafa rasit da cikakken bayanin kwangila',
        'Na’urar ta manta lambar',
      ],
      correctIndex: 1,
      feedbackCorrectEn: '100% right! Open questions are non-partisan requests for public receipts under the FOI Act.',
      feedbackCorrectHa: 'Daidai 100%! Alamar tambaya buƙatar bayyana rasit ce ƙarƙashin dokar FOI.',
      feedbackWrongEn: 'Remember: KudinKatsina never accuses — `?` simply asks for missing public receipts!',
      feedbackWrongHa: 'Ka tuna: KudinKatsina ba ta zargi — `?` tana neman rasit ɗin kwangila ne kawai!',
    },
  },
  {
    index: 6,
    letters: 'T–W',
    id: 'station-detour',
    titleEn: 'Planes, Pots & Patrols',
    titleHa: 'Tafiye-tafiye, Abinci da Tsaro',
    badgeText: 'Stop 7 · Priorities Check',
    heritageTagEn: 'Durbar Route & Spending Choices',
    heritageTagHa: 'Hanyar Hawan Sallah da Zaɓin Kuɗi',
    headlineStat: '₦1.80B Catering · ₦36.85B Security',
    accentHex: '#f43f5e',
    landmark: 'detour',
    roadT: 0.85,
    analogyEn:
      'Along the side road we see how choices compete for the same ₦100: in 2024, official food & catering cost ₦1.80B (4.6× what the rural water agency got for waterworks — ₦390M!). Governor’s travel took ₦1.69B in 9 months of 2025 (₦3B budgeted for 2026), while ₦36.85B went to security (10 APCs, 70 Hilux, 700 bikes, 2,000+ Watch Corps) even as 8 frontline LGAs still face attacks.',
    analogyHa:
      'A gefen titin muna ganin yadda zaɓin kashe kuɗi ke gogayya: a 2024 abinci da liƙafa ya ci ₦1.80B (ninki 4.6 na kuɗin ruwan karkara ₦390M!). Tafiye-tafiyen Gwamna ya ci ₦1.69B a watanni 9 na 2025 (₦3B a kasafin 2026), yayin da ₦36.85B ya tafi tsaro (APCs 10, Hilux 70, KSCWC 2,000+) amma ƙananan hukumomi 8 na gaba na ci gaba da fuskantar hare-hare.',
    realKatsinaEn:
      'Also in Jan–Sep 2026, debt servicing took ₦24.24B — equal to 55.3% of all internal taxes (₦43.82B IGR) collected in those 9 months.',
    realKatsinaHa:
      'Haka kuma a watanni 9 na 2026, biyan bashi ya cinye ₦24.24B — kashi 55.3% na dukkan harajin cikin gida (₦43.82B IGR).',
    teachBackEn: 'Explain it in 1 sentence: “Every Naira spent on travel, catering, or debt is a Naira that can’t build a clinic or borehole.”',
    teachBackHa: 'Faɗa a jimla 1: “Kowace Naira da ta tafi tafiye-tafiye ko liƙafa ba za ta iya gina asibiti ko rijiya ba.”',
    sourceIds: ['SRC-22', 'SRC-09', 'SRC-04'],
    quiz: {
      questionEn: 'In FY 2024, how did official foodstuffs & catering (₦1.80B) compare to the rural water agency’s capital spend (₦390M)?',
      questionHa: 'A 2024, yaya kuɗin abinci da liƙafa (₦1.80B) ya kwatanta da kuɗin hukumar ruwan karkara (₦390M)?',
      optionsEn: ['Half as much', 'About equal', '4.6× higher than rural water'],
      optionsHa: ['Rabi ne', 'Daidai suke', 'Ninki 4.6 fiye da ruwan karkara'],
      correctIndex: 2,
      feedbackCorrectEn: 'Sharp eyes! ₦1.80B catering was 4.6× the rural water agency’s ₦390M capital spend.',
      feedbackCorrectHa: 'Ka gano! ₦1.80B na abinci ninki 4.6 ne na ₦390M na ruwan karkara.',
      feedbackWrongEn: 'Divide ₦1,800M by ₦390M — catering was 4.6× higher than rural waterworks!',
      feedbackWrongHa: 'Raba ₦1,800M da ₦390M — abinci ya fi ruwan karkara ninki 4.6!',
    },
  },
  {
    index: 7,
    letters: 'X–Z',
    id: 'station-ballot',
    titleEn: 'Citizen Power Hall (FOI & 2027)',
    titleHa: 'Ƙarfin Ɗan Ƙasa (FOI da 2027)',
    badgeText: 'Stop 8 · Finish Line!',
    heritageTagEn: 'Gobarau Minaret (1348) & Kusugu Well',
    heritageTagHa: 'Hasumiyar Gobarau (1348) da Rijiyar Kusugu',
    headlineStat: '7-Day FOI · Feb 6, 2027 Ballot',
    accentHex: '#10b981',
    landmark: 'ballot',
    roadT: 0.96,
    analogyEn:
      'You made it from A to Z! In a democracy, YOU are the owner of the piggy bank. You have two peaceful superpowers: (1) Ask politely for receipts using Nigeria’s 7-day FOI Act 2011 letter, and (2) Bring facts — not rumours — to the Katsina Governorship ballot on Saturday, February 6, 2027!',
    analogyHa:
      'Ka kammala tafiyar A zuwa Z! A dimokuraɗiyya, KAI ne mai asusun kuɗin. Kana da ƙarfin zaman lafiya guda biyu: (1) Neman rasit bisa doka ta hanyar takardar FOI ta kwanaki 7, da (2) Zuwa rumfar zaɓen Gwamnan Katsina ranar Asabar, 6 ga Fabrairu, 2027 da sahihan bayanai!',
    realKatsinaEn:
      'INEC 2027 Timetable: Presidential & NASS = January 16, 2027 · Katsina Governorship & State Assembly = Saturday, February 6, 2027 (8:30 AM – 2:30 PM WAT).',
    realKatsinaHa:
      'Jadawalin INEC 2027: Shugaban Ƙasa = 16 ga Janairu, 2027 · Gwamnan Katsina = Asabar, 6 ga Fabrairu, 2027 (8:30 AM – 2:30 PM WAT).',
    teachBackEn: 'Explain it in 1 sentence: “Public money belongs to citizens — check your LGA, ask with FOI, and decide with facts on Feb 6, 2027!”',
    teachBackHa: 'Faɗa a jimla 1: “Kuɗin gwamnati na al’umma ne — duba ƙaramar hukumarka, yi tambaya da FOI, ka yanke shawara da gaskiya ranar 6 ga Fabrairu, 2027!”',
    sourceIds: ['SRC-01', 'SRC-02'],
    quiz: {
      questionEn: 'When is the official INEC Katsina Governorship & State Assembly election?',
      questionHa: 'Yaushe ce ranar zaɓen Gwamnan Jihar Katsina bisa jadawalin INEC?',
      optionsEn: ['Saturday, February 6, 2027', 'December 25, 2026', 'May 29, 2028'],
      optionsHa: ['Asabar, 6 ga Fabrairu, 2027', '25 ga Disamba, 2026', '29 ga Mayu, 2028'],
      correctIndex: 0,
      feedbackCorrectEn: 'Champion! You completed the entire A–Z Katsina Money Journey!',
      feedbackCorrectHa: 'Gwarzo! Ka kammala dukkan tafiyar fahimtar Kuɗin Katsina daga A zuwa Z!',
      feedbackWrongEn: 'Mark your calendar: Saturday, February 6, 2027 (8:30 AM – 2:30 PM WAT)!',
      feedbackWrongHa: 'Ka tuna ranar: Asabar, 6 ga Fabrairu, 2027 (8:30 AM – 2:30 PM WAT)!',
    },
  },
];

export const FEYNMAN_AZ_GLOSSARY: FeynmanAzItem[] = [
  { letter: 'A', termEn: 'Abuja FAAC', termHa: 'Kuɗin FAAC daga Abuja', analogyEn: 'The monthly allowance Nigeria shares from oil & national taxes to every state and council.', analogyHa: 'Kuɗin da Abuja ke raba wa jihohi da ƙananan hukumomi kowane wata.', factEn: '₦1,425.93B total (₦851.77B State + ₦574.16B 34 LGAs, 67% of all Katsina inflows).', factHa: '₦1,425.93B gaba ɗaya (67% na dukkan kuɗin Katsina).', sourceIds: ['SRC-01', 'SRC-25'] },
  { letter: 'B', termEn: 'BPR (Report Card)', termHa: 'BPR (Rahoton Aiwatarwa)', analogyEn: 'Government’s quarterly report card showing what was ACTUALLY spent — not just promised.', analogyHa: 'Katin sakamako na gwamnati da ke nuna abin da aka kashe a zahiri.', factEn: 'Katsina scores 16/16 on publishing quarterly BPRs on time.', factHa: 'Katsina tana da maki 16/16 wajen wallafa BPR akan lokaci.', sourceIds: ['SRC-02', 'SRC-03'] },
  { letter: 'C', termEn: 'Capital vs. Recurrent', termHa: 'Ayyukan Gini vs. Gudanarwa', analogyEn: 'Capital = building a lasting house or school. Recurrent = paying electricity, fuel & salaries every month.', analogyHa: 'Capital = gina makaranta ko titi. Recurrent = albashi, man fetur da tafiye-tafiye.', factEn: '₦948.38B state capital actuals vs ₦459.74B recurrent & debt (2023–Q3 2026).', factHa: '₦948.38B ayyukan gini vs ₦459.74B gudanarwa da bashi.', sourceIds: ['SRC-03'] },
  { letter: 'D', termEn: 'Debt Servicing', termHa: 'Biyan Bashi', analogyEn: 'Paying back borrowed money + interest before you can buy new groceries.', analogyHa: 'Mayar da tsohon bashi da ruwa kafin a sayi sabbin kaya.', factEn: '₦24.24B paid in Jan–Sep 2026 = 55.3% of all 9-month Katsina taxes (IGR).', factHa: '₦24.24B a watanni 9 na 2026 = 55.3% na harajin IGR.', sourceIds: ['SRC-04', 'SRC-08'] },
  { letter: 'E', termEn: 'e-Procurement (OCDS)', termHa: 'Shafin Bayyana Kwangiloli', analogyEn: 'A public noticeboard showing who won every contract and how much each brick cost.', analogyHa: 'Allon sanarwa a yanar gizo da ke nuna wanda ya ci kwangila da farashinta.', factEn: 'BudgIT scored Katsina only 5 out of 11 here — the biggest transparency gap.', factHa: 'BudgIT ta ba Katsina 5/11 kacal — babban gibi.', sourceIds: ['SRC-02'] },
  { letter: 'F', termEn: 'FOI Act 2011', termHa: 'Dokar Ƴancin Neman Bayani', analogyEn: 'Your legal permission slip to ask any council or ministry for receipts — answered in 7 days.', analogyHa: 'Takardar doka da ta ba ka damar neman rasit a kowace ma’aikata cikin kwanaki 7.', factEn: 'KudinKatsina generates a free 7-day FOI letter for all 34 LGAs.', factHa: 'KudinKatsina tana rubuta takardar FOI kyauta ga dukkan LGAs 34.', sourceIds: ['SRC-02'] },
  { letter: 'G', termEn: 'Grants & Opening Balances', termHa: 'Tallafi da Ragowar Asusu', analogyEn: 'Extra gift money from partners (like World Bank) plus leftover savings from last year.', analogyHa: 'Ƙarin tallafi daga ƙungiyoyi da ragowar kuɗin shekarar da ta wuce.', factEn: '₦518.15B (25% of Katsina’s ₦2.10T envelope).', factHa: '₦518.15B (25% na jimillar kuɗin Katsina).', sourceIds: ['SRC-03'] },
  { letter: 'H', termEn: 'Health & Clinics (PHCs)', termHa: 'Lafiya da Cibiyoyin PHC', analogyEn: 'Your neighborhood clinic with solar power, clean beds, and medicine when kids get sick.', analogyHa: 'Asibitin unguwarku mai hasken rana da magani.', factEn: '150+ PHCs renovated/solarized & ₦761M Amadi Rimi Dialysis Centre; H1 25 social capex <25%.', factHa: 'Cibiyoyin lafiya 150+ da cibiyar wankin ƙoda ta ₦761M.', sourceIds: ['SRC-04', 'SRC-13'] },
  { letter: 'I', termEn: 'IGR (Local Taxes)', termHa: 'Harajin Cikin Gida (IGR)', analogyEn: 'Money Katsina raises inside the state from markets, businesses, and worker taxes.', analogyHa: 'Kuɗin haraji da jihar take tarawa a cikin gida.', factEn: 'Tripled from ₦20.80B (2023) to ₦64.29B (2025) after cashless POS reform.', factHa: 'Ya ninka daga ₦20.80B (2023) zuwa ₦64.29B (2025).', sourceIds: ['SRC-06', 'SRC-11'] },
  { letter: 'J', termEn: 'Joint Account (SJLGA)', termHa: 'Asusun Haɗin Gwiwa (SJLGA)', analogyEn: 'A shared hallway where federal money for all 34 Local Councils passes before reaching towns.', analogyHa: 'Asusun haɗin gwiwa inda kuɗin ƙananan hukumomi 34 ke wucewa.', factEn: '₦574.16B passed through for 34 LGAs with 0/34 publishing quarterly statements online.', factHa: '₦574.16B ya wuce amma 0/34 ne ke wallafa rahoto.', sourceIds: ['SRC-21', 'SRC-25'] },
  { letter: 'K', termEn: 'KSCWC (Watch Corps)', termHa: 'Jami’an Tsaron Al’umma', analogyEn: 'Trained local community guards helping protect villages alongside the military & police.', analogyHa: 'Matasan garuruwa da aka horar don taimakawa tsaron ƙauyuka.', factEn: '2,000+ operatives trained with 700+ bikes & 65–70 Hilux pickups inside ₦36.85B security spend.', factHa: 'Jami’ai 2,000+ da babura 700+ cikin kuɗin tsaro na ₦36.85B.', sourceIds: ['SRC-09', 'SRC-10'] },
  { letter: 'L', termEn: 'LGA (Local Government)', termHa: 'Ƙaramar Hukuma (LGA)', analogyEn: 'The government closest to your house — responsible for primary schools, boreholes & markets.', analogyHa: 'Gwamnatin da ta fi kusa da gidanku.', factEn: 'Katsina has 34 LGAs and 361 Wards receiving ~₦14B–₦21B each (2023–2026).', factHa: 'Katsina tana da LGAs 34 da mazabu 361.', sourceIds: ['SRC-25'] },
  { letter: 'M', termEn: 'Mechanisation (Tractors)', termHa: 'Noman Zamani (Taraktoci)', analogyEn: 'Giving farmers machines instead of hoes so harvests grow bigger and faster.', analogyHa: 'Samar da taraktoci don haɓaka amfanin gona.', factEn: '₦21.76B disclosed for 400 tractors + ₦36B wet-season fertilizer & inputs.', factHa: '₦21.76B don taraktoci 400 da ₦36B na taki.', sourceIds: ['SRC-13'] },
  { letter: 'N', termEn: 'NCOA Budget Codes', termHa: 'Lambobin Kasafin Kuɗi', analogyEn: 'Standard labels on every jar of money (Travel, Catering, Roads) so auditors can compare states.', analogyHa: 'Alamar kowane fannin kasafin kuɗi don sauƙin bincike.', factEn: 'Used across Katsina’s official 2023–2026 BPR spreadsheets.', factHa: 'Ana amfani da su a dukkan rahotannin BPR na Katsina.', sourceIds: ['SRC-03'] },
  { letter: 'O', termEn: 'Overheads', termHa: 'Kashe-kashen Ofis', analogyEn: 'Day-to-day running bills for offices — travel, catering, fuel, stationery, and lodges.', analogyHa: 'Kuɗin gudanar da ofisoshi, tafiye-tafiye da liƙafa.', factEn: '₦76.15B spent in FY 2025 (84.8% execution), outpacing social capital.', factHa: '₦76.15B a 2025 (84.8% aiwatarwa).', sourceIds: ['SRC-03', 'SRC-22'] },
  { letter: 'P', termEn: 'Per-Resident Share', termHa: 'Rabo Ga Kowane Mutum', analogyEn: 'Dividing the giant state cake evenly to see how big one slice is per person.', analogyHa: 'Raba jimillar kuɗin jiha ga yawan jama’a don fahimtar girman kuɗin.', factEn: '~₦202,978 per resident (~₦1.22M per family of 6).', factHa: '~₦202,978 ga kowane mutum (~₦1.22M ga iyali 6).', sourceIds: ['SRC-23', 'SRC-03'] },
  { letter: 'Q', termEn: 'Questions (?)', termHa: 'Tambayoyin Bincike (?)', analogyEn: 'Curiosity badges asking for missing receipts — never an accusation.', analogyHa: 'Tambayar neman rasit da hujja — ba zargi ba.', factEn: '41 documented open verification questions logged across 26 projects.', factHa: 'Tambayoyi 41 da aka rubuta kan ayyuka 26.', sourceIds: ['SRC-02'] },
  { letter: 'R', termEn: 'Road Cost per km', termHa: 'Farashin Titi a Kilomita', analogyEn: 'Checking how much 1 kilometer of road costs so you know if you got fair value.', analogyHa: 'Duba kuɗin kilomita 1 na titi don kwatanta farashi.', factEn: 'Ranges from ₦0.53B/km (Tsohuwar Kasuwa) to ₦2.17B/km (Funtua–Sokoto).', factHa: 'Daga ₦0.53B/km zuwa ₦2.17B/km.', sourceIds: ['SRC-12', 'SRC-16'] },
  { letter: 'S', termEn: 'SFTL (BudgIT League)', termHa: 'Jadawalin BudgIT SFTL', analogyEn: 'Nigeria’s national transparency scoreboard ranking all 36 states every year.', analogyHa: 'Ma’aunin gaskiya da riƙon amana na jihohi 36 a Najeriya.', factEn: 'Katsina ranked 30th out of 36 states (81% overall, dragged down by 5/11 OCDS).', factHa: 'Katsina ta zo ta 30 cikin 36 (81%).', sourceIds: ['SRC-02'] },
  { letter: 'T', termEn: 'TSA (One Account)', termHa: 'Asusun Bai Ɗaya (TSA)', analogyEn: 'Putting all government cash into one master safe instead of scattered bank accounts.', analogyHa: 'Haɗa dukkan asusun gwamnati wuri guda.', factEn: 'Signed July 3, 2023; boosted IGR internally, but has no live public citizen viewer.', factHa: 'An sa hannu 3 ga Yuli, 2023; amma ƴan ƙasa ba sa ganin sa kai-tsaye.', sourceIds: ['SRC-11'] },
  { letter: 'U', termEn: 'Unitemized Gap', termHa: 'Kuɗin da Ba a Lissafa Ba', analogyEn: 'The part of the shopping bill that just says “Miscellaneous” without listing items.', analogyHa: 'Kuɗin da aka kashe ba tare da lissafa takamaiman ayyukan ba.', factEn: '₦595.64B (62.8%) of ₦948.38B state capital actuals lacks itemized online BOQs.', factHa: '₦595.64B (62.8%) na ayyukan jiha ba shi da cikakken BOQ.', sourceIds: ['SRC-03', 'SRC-02'] },
  { letter: 'V', termEn: 'Vehicles & Lodges', termHa: 'Motoci da Gidajen Baƙi', analogyEn: 'Money spent buying official SUVs, furniture, and government guest houses.', analogyHa: 'Kuɗin sayen motocin ofis da gyaran gidajen baƙi.', factEn: '₦9.39B budgeted in FY 2025 (₦4.41B OHCS actual in 10M 2024).', factHa: '₦9.39B a kasafin 2025.', sourceIds: ['SRC-05', 'SRC-03'] },
  { letter: 'W', termEn: 'Ward CDP (361 Wards)', termHa: 'Shirin Mazabu 361 (CDP)', analogyEn: 'A neighborhood mini-fund where each ward picks a small local project it needs most.', analogyHa: 'Asusun ƙananan ayyukan kowace mazaba 361.', factEn: '₦3.61B Phase 1 floor (₦10M/ward) · ₦7.61B cumulative Phases 1 & 2 disclosed.', factHa: '₦3.61B Kashi na 1 (₦10M/mazaba) · ₦7.61B Kashi 1 da 2.', sourceIds: ['SRC-07'] },
  { letter: 'X', termEn: 'X-Ray Open Data', termHa: 'Buɗaɗɗen Bayani (Open Data)', analogyEn: 'Giving citizens X-ray glasses to download raw JSON & CSV ledgers and verify every kobo.', analogyHa: 'Bawa ƴan ƙasa damar sauke bayanan JSON da CSV don bincike da kansu.', factEn: 'Every table on KudinKatsina is downloadable in JSON/CSV with 25 primary sources.', factHa: 'Dukkan bayanai a KudinKatsina ana iya sauke su a JSON/CSV.', sourceIds: ['SRC-01', 'SRC-02'] },
  { letter: 'Y', termEn: 'Youth & Smart Schools', termHa: 'Matasa da Makarantun Zamani', analogyEn: 'Equipping young people with modern classrooms, vocational crafts, and MSME grants.', analogyHa: 'Koya wa matasa sana’o’i da gina makarantun zamani.', factEn: '₦7.40B KYCV/KASEDA MSME fund + 3 Special Model Smart Secondary Schools.', factHa: '₦7.40B KYCV/KASEDA da makarantun zamani 3.', sourceIds: ['SRC-13', 'SRC-14'] },
  { letter: 'Z', termEn: 'Zobe Water & Zero-Project LGAs', termHa: 'Ruwan Zobe da LGAs 13', analogyEn: 'One giant water pipe (₦31B Zobe) vs. 13 councils still waiting for a single named project in BPRs.', analogyHa: 'Babban aikin ruwan Zobe (₦31B) da ƙananan hukumomi 13 marasa sunan aiki a BPR.', factEn: 'Zobe Phase 1B = ₦31.0B · 13 LGAs have 0 itemized capital projects in state BPRs.', factHa: 'Zobe = ₦31.0B · Ƙananan hukumomi 13 ba su da sunan aiki a BPR.', sourceIds: ['SRC-12', 'SRC-25'] },
];

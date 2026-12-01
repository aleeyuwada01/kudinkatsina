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
    badgeText: 'Stop 1 · Inflows vs. Spending',
    heritageTagEn: 'Kofar Soro · Emir’s Palace Gate',
    heritageTagHa: 'Kofar Soro · Ƙofar Gidan Sarki',
    headlineStat: '₦2.09T Inflows · ₦1.25T Verified State Exp',
    accentHex: '#10b981',
    landmark: 'vault',
    roadT: 0.04,
    analogyEn:
      'Imagine your whole town shares ONE giant piggy bank. Between May 2023 and Q3 2026, ₦2,089.78 Billion (₦2.09T) in new public money entered Katsina’s State + 34-LGA piggy bank (after removing double-counted Opening Balances!). Primary BPR PDFs verify ₦1.25 Trillion in actual State cash spent in FY24–Q3 2026 (₦1.32T post-inauguration). Let’s shrink the ₦2.09T inflow down to a single ₦100 note!',
    analogyHa:
      'Ka yi tunanin garinku gaba ɗaya yana da babban asusu guda ɗaya. Tsakanin Mayu 2023 zuwa Q3 2026, sabbin kuɗin shiga na ₦2,089.78B (₦2.09T) sun shiga asusun Jihar Katsina da LGAs 34 (ba tare da maimaita Opening Balances ba), yayin da BPR suka tabbatar da ₦1.25T na kashewar Jiha a FY24–Q3 26. Mu maida ₦2.09T kamar takardar ₦100!',
    realKatsinaEn:
      'Primary Katsina BPR PDFs + OAGF FAAC tables confirm ₦1,534.12B in post-inauguration State New Revenue and ₦555.66B in Net 34-LGA FAAC (₦1.79T strictly verified + ₦303.42B partial residuals). Verified FY24–Q3 26 State Cash Exp = ₦1,249.61B.',
    realKatsinaHa:
      'Takardun BPR na asali da jadawalin FAAC sun tabbatar da ₦1,534.12B sabon kuɗin shigar Jiha da ₦555.66B Net FAAC na LGAs 34. Ainihin kashewar Jiha a FY24–Q3 26 = ₦1,249.61B.',
    teachBackEn: 'Explain it in 1 sentence: “₦2.09 Trillion entered Katsina State + 34 LGAs in new public inflows, while ₦1.25T is strictly verified State cash spending in FY24–Q3 26.”',
    teachBackHa: 'Faɗa a jimla 1: “Tiriliyan ₦2.09 ne sabbin kuɗin shiga a Katsina da LGAs 34, yayin da ₦1.25T ne tabbataccen kashewar Jiha a FY24–Q3 26.”',
    sourceIds: ['SRC-03', 'SRC-27', 'SRC-24', 'SRC-21'],
    quiz: {
      questionEn: 'How much de-duplicated post-inauguration public INFLOW entered Katsina State + 34 LGAs (excluding Opening Balances)?',
      questionHa: 'Nawa ne sabbin kuɗin shiga (inflows) da suka shiga Jihar Katsina da LGAs 34 ba tare da maimaita Opening Balances ba?',
      optionsEn: ['₦500 Billion', '₦2.09 Trillion (₦2,089.78B)', '₦100 Million'],
      optionsHa: ['₦500 Biliyan', 'Tiriliyan ₦2.09 (₦2,089.78B)', '₦100 Miliyan'],
      correctIndex: 1,
      feedbackCorrectEn: 'Spot on! ₦2,089.78B in de-duplicated inflows (₦1.79T strictly verified + ₦303.4B partial), distinct from ₦1.25T verified FY24–Q3 26 State expenditure.',
      feedbackCorrectHa: 'Daidai ne! ₦2,089.78B ne sabbin kuɗin shiga (ba tare da Opening Balances ba), daban da ₦1.25T na kashewar Jiha.',
      feedbackWrongEn: 'Almost! De-duplicated post-inauguration public inflows total ₦2.09 Trillion (₦2,089.78B).',
      feedbackWrongHa: 'Kusa! Jimillar sabbin kuɗin shiga ita ce Tiriliyan ₦2.09 (₦2,089.78B).',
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
    headlineStat: '₦46 + ₦27 + ₦21 + ₦6 = ₦100',
    accentHex: '#0ea5e9',
    landmark: 'pipes',
    roadT: 0.17,
    analogyEn:
      'Picture 4 water pipes filling Katsina’s ₦100 bucket (excluding carried-over cash): the two biggest pipes come straight from Abuja (₦46 for the State + ₦27 Net for the 34 Local Councils = ₦73!). A third pipe brings grants & capital receipts (₦21), and the fourth pipe is BPR local taxes raised inside Katsina (₦6).',
    analogyHa:
      'Ka yi tunanin bututu 4 da ke cika bokitin ₦100 na Katsina (ba tare da maimaita Opening Balances ba): manya biyu daga Abuja suke (₦46 na Jiha + ₦27 Net na LGAs 34 = ₦73!). Na uku tallafi da kuɗin ayyuka ne (₦21), na huɗu harajin BPR na cikin gida ne (₦6).',
    realKatsinaEn:
      'State FAAC = ₦960.03B (46%) · 34-LGA Net FAAC = ₦555.66B (27%) · Grants & CDF = ₦435.92B (21%) · Katsina BPR IGR = ₦138.17B (6%).',
    realKatsinaHa:
      'FAAC na Jiha = ₦960.03B (46%) · Net FAAC na LGAs 34 = ₦555.66B (27%) · Tallafi & CDF = ₦435.92B (21%) · Harajin BPR IGR = ₦138.17B (6%).',
    teachBackEn: 'Explain it in 1 sentence: “Nearly three-quarters (₦73 of every ₦100) of Katsina’s new public money comes from Abuja federal sharing.”',
    teachBackHa: 'Faɗa a jimla 1: “Kusan kashi uku cikin huɗu (₦73 cikin ₦100) na sabbin kuɗin Katsina daga Abuja yake fitowa.”',
    sourceIds: ['SRC-24', 'SRC-27', 'SRC-03', 'SRC-21'],
    quiz: {
      questionEn: 'Out of every ₦100 of new public money entering Katsina, how much came from Abuja Federal FAAC (State + LGAs)?',
      questionHa: 'Cikin kowane ₦100 na sabbin kuɗin shiga a Katsina, nawa ya fito daga FAAC na Abuja (Jiha + LGAs)?',
      optionsEn: ['₦6', '₦21', '₦73 (₦46 State + ₦27 LGAs)'],
      optionsHa: ['₦6', '₦21', '₦73 (₦46 Jiha + ₦27 LGAs)'],
      correctIndex: 2,
      feedbackCorrectEn: 'Boom! ₦46 (State) + ₦27 (34 LGAs) = ₦73 out of every ₦100!',
      feedbackCorrectHa: 'Madalla! ₦46 (Jiha) + ₦27 (LGAs 34) = ₦73 cikin kowane ₦100!',
      feedbackWrongEn: 'Look at the two biggest pipes: ₦46 (State FAAC) + ₦27 (LGA Net FAAC) = ₦73!',
      feedbackWrongHa: 'Duba manyan bututu biyu: ₦46 (Jiha) + ₦27 (LGAs) = ₦73!',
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
    headlineStat: '~₦202k / person · ~₦1.21M / family',
    accentHex: '#22c55e',
    landmark: 'home',
    roadT: 0.30,
    analogyEn:
      '“Trillion” sounds like an alien number until you divide it by real people! If you split Katsina’s ₦2.09 Trillion in de-duplicated inflows across all 10.37 million residents, that’s ~₦202,000 for every baby, student, parent, and grandparent — or ~₦1.21 Million for a family of 6. Not cash to hand out, but value meant to show up as clean water, good schools, clinics, and safe roads!',
    analogyHa:
      'Kalmar “Tiriliyan” tana da girma sosai har sai an raba ta ga mutane! Idan aka raba Tiriliyan ₦2.09 na kuɗin shiga ga mutanen Katsina miliyan 10.37, kowane mutum yana da ~₦202,000 — ko ~₦1.21M ga iyali mai mutane 6. Ba raba tsabar kuɗi ba ne — amma ya kamata a gan shi a makarantu, ruwan sha, asibiti, da tsaro!',
    realKatsinaEn:
      '₦2,089.78B ÷ 10,368,600 projected residents (NPC) = ₦201,549 per resident (₦1,209,294 per household of 6).',
    realKatsinaHa:
      '₦2,089.78B ÷ jama’a 10,368,600 = ₦201,549 ga kowane mutum (₦1,209,294 ga magidanci mai iyali 6).',
    teachBackEn: 'Explain it in 1 sentence: “Every family of 6 in Katsina represents about ₦1.21 Million of public inflows since May 2023.”',
    teachBackHa: 'Faɗa a jimla 1: “Kowane iyali mai mutane 6 a Katsina yana wakiltar kusan ₦1.21M na kuɗin al’umma tun Mayu 2023.”',
    sourceIds: ['SRC-03', 'SRC-23'],
    quiz: {
      questionEn: 'Roughly how much public inflow does a family of 6 in Katsina represent (May 2023–Q3 2026)?',
      questionHa: 'Kimanin nawa ne rabon iyali mai mutane 6 a Katsina (Mayu 2023–Q3 2026)?',
      optionsEn: ['~₦120,000', '~₦1.21 Million', '~₦50 Million'],
      optionsHa: ['~₦120,000', '~Miliyan ₦1.21', '~Miliyan ₦50'],
      correctIndex: 1,
      feedbackCorrectEn: 'Yes! ~₦201,549 × 6 = ~₦1.21 Million in shared public value per household.',
      feedbackCorrectHa: 'Haka ne! ~₦201,549 × 6 = kusan Miliyan ₦1.21 ga kowane iyali.',
      feedbackWrongEn: 'Multiply ~₦201,549 per person × 6 people = ~₦1.21 Million!',
      feedbackWrongHa: 'Ninka ~₦201,549 × 6 = kusan Miliyan ₦1.21!',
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
    headlineStat: '₦555.66B Net · 0/34 Publish BPRs',
    accentHex: '#8b5cf6',
    landmark: 'councils',
    roadT: 0.44,
    analogyEn:
      'Here the Money Road splits into 34 smaller roads — one for every Local Government from Bakori to Zango! Abuja sent ₦555.66 Billion Net (₦574.16B Gross-inclusive) down these 34 roads. Imagine 34 class captains each getting ₦14B–₦19B for class supplies, yet ZERO of the 34 hang their spending report on the wall — meaning ₦0 of LGA expenditure is independently verified!',
    analogyHa:
      'A nan hanyar kuɗin ta rabu gida 34 — kowace Ƙaramar Hukuma daga Bakori zuwa Zango tana da nata! Abuja ta tura ₦555.66 Biliyan Net (₦574.16B Gross). Ka yi tunanin shugabannin aji 34 kowanne ya karɓi ₦14B–₦19B, amma BABU KO ƊAYA (0/34) da ya manna rahoton kashe kuɗi (BPR) a yanar gizo!',
    realKatsinaEn:
      '0 out of 34 LGAs publish quarterly BPRs online (₦555.66B Net inflows = Unverified as expenditure). 13 LGAs have 0 itemized flagship capital projects in tracked state disclosures.',
    realKatsinaHa:
      '0 cikin 34 ne ke wallafa BPR a yanar gizo (₦555.66B ba a san yadda aka kashe ba). Ƙananan hukumomi 13 ba su da babban aiki da aka lissafa da suna.',
    teachBackEn: 'Explain it in 1 sentence: “₦555.66B Net went to Katsina’s 34 Local Councils, yet 0 out of 34 publish their spending online.”',
    teachBackHa: 'Faɗa a jimla 1: “₦555.66B Net ya tafi ga Ƙananan Hukumomi 34, amma 0 cikin 34 ne ke wallafa rahoton kashe kuɗi.”',
    sourceIds: ['SRC-20', 'SRC-21', 'SRC-07'],
    quiz: {
      questionEn: 'How many of Katsina’s 34 Local Governments currently publish quarterly spending BPRs online?',
      questionHa: 'Nawa cikin ƙananan hukumomi 34 na Katsina ke wallafa rahoton kashe kuɗi (BPR) a yanar gizo?',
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
    badgeText: 'Stop 5 · Audited Projects',
    heritageTagEn: 'Katsina Farm Heartland & Zobe Works',
    heritageTagHa: 'Noma da Aikin Ruwan Zobe',
    headlineStat: '₦275.27B Net Awards · ₦12.56B Cost Flags',
    accentHex: '#008751',
    landmark: 'builders',
    roadT: 0.58,
    analogyEn:
      'Now we reach the construction yard! After removing ₦77.94B in overlapping announcements (like Eastern Bypass inside the CCECC urban contract), we track 26 de-duplicated projects totaling ₦275.27B Net — from Zobe water (₦31B) and 400 farm tractors (₦21.77B) to dualized roads. Six projects exceed defensible Nigerian market cost ceilings by ₦12.56B!',
    analogyHa:
      'Yanzu mun iso fagen gina ayyuka! Bayan cire ₦77.94B na ayyukan da suka maimaita juna, muna bin diddigin ayyuka 26 na ₦275.27B Net — daga ruwan Zobe (₦31B) da taraktoci 400 (₦21.77B) zuwa tituna. Ayyuka 6 sun wuce farashin kasuwa da ₦12.56B!',
    realKatsinaEn:
      'Road costs span ₦0.53B/km (Tsohuwar Kasuwa) to ₦2.43B/km (Kofar Soro–Kofar Guga 1.45 km dualization). Our Cost Discrepancy panel shows what ₦12.56B could alternatively fund (e.g., ~502 3-classroom blocks or ~837 solar boreholes).',
    realKatsinaHa:
      'Farashin tituna ya bambanta daga ₦0.53B/km zuwa ₦2.43B/km (Kofar Soro–Kofar Guga). Bincikenmu ya nuna abin da bambancin ₦12.56B zai iya ginawa a makarantu ko rijiyoyin burtsatse.',
    teachBackEn: 'Explain it in 1 sentence: “After de-duplicating ₦77.94B in overlaps, 6 flagship projects show ₦12.56B in market cost discrepancies requiring public BOQs.”',
    teachBackHa: 'Faɗa a jimla 1: “Bayan cire maimaitawa na ₦77.94B, ayyuka 6 suna da bambancin farashin kasuwa na ₦12.56B da ke buƙatar takardar BOQ.”',
    sourceIds: ['SRC-03', 'SRC-12', 'SRC-16', 'SRC-28'],
    quiz: {
      questionEn: 'Why do citizens ask for Bills of Quantities (BOQs) on Katsina road contracts?',
      questionHa: 'Me ya sa ƴan ƙasa ke neman takardar BOQ kan kwangilolin titunan Katsina?',
      optionsEn: [
        'To check why road costs range from ₦0.53B/km to ₦2.43B/km',
        'To change the color of the asphalt',
        'Because roads don’t cost money',
      ],
      optionsHa: [
        'Don gano dalilin bambancin farashi daga ₦0.53B/km zuwa ₦2.43B/km',
        'Don canza launin kwalta',
        'Saboda titi ba ya cin kuɗi',
      ],
      correctIndex: 0,
      feedbackCorrectEn: 'Smart thinking! BOQs show every ton of asphalt, drainage, and streetlight so apparent cost discrepancies can be verified.',
      feedbackCorrectHa: 'Wayo sosai! BOQ tana nuna kowane kaya da farashinsa don tabbatar da gaskiya.',
      feedbackWrongEn: 'BOQs let everyone verify why one road costs ₦0.53B/km while another costs ₦2.43B/km!',
      feedbackWrongHa: 'BOQ tana taimakawa a gane dalilin bambancin farashin titi daga ₦0.53B/km zuwa ₦2.43B/km!',
    },
  },
  {
    index: 5,
    letters: 'Q–S',
    id: 'station-fog',
    titleEn: 'The Mystery Carryover Cloud (?)',
    titleHa: 'Gajimaren Bambancin Asusu (?)',
    badgeText: 'Stop 6 · Cash & Contract Gaps',
    heritageTagEn: 'Harmattan Dust Cloud (?)',
    heritageTagHa: 'Hazon Hunturu da Tambaya (?)',
    headlineStat: '₦143.97B Carryover Gap · BudgIT 5/11',
    accentHex: '#f59e0b',
    landmark: 'fog',
    roadT: 0.72,
    analogyEn:
      'Whoa — why is there a glowing "?" cloud here? Look at Katsina’s own official PDFs: FY24 closed with ₦123.85B unspent cash, yet FY25 opened with only ₦39.11B (₦84.74B variance!). Then FY25 closed with ₦84.87B, yet FY26 opened with ₦25.64B (₦59.22B variance!). Together that’s ₦143.97B in unexplained carryover variances — plus BudgIT found "no contracts available" on the e-Procurement portal (5/11)!',
    analogyHa:
      'Kai — me ya sa wannan gajimaren “?” yake nan? Takardun BPR na gwamnati sun nuna FY24 ta rufe da ₦123.85B, amma FY25 ta buɗe da ₦39.11B (bambancin ₦84.74B!), kuma FY25 ta rufe da ₦84.87B amma FY26 ta buɗe da ₦25.64B (₦59.22B!). Jimillar bambanci = ₦143.97B — tare da maki 5/11 a BudgIT e-Procurement!',
    realKatsinaEn:
      'BudgIT SFTL Q2 2026 scored Katsina 44/54 (81%, 30th/36): 16/16 on BIR timeliness, 13/15 Citizens’ Budget, 10/12 Fiscal Website, and only 5/11 on e-Procurement ("no contracts were available").',
    realKatsinaHa:
      'BudgIT SFTL Q2 2026 ta ba Katsina 44/54 (81%, 30/36): 16/16 BIR, 13/15 Citizens’ Budget, 10/12 Website, da 5/11 kaɗai kan e-Procurement.',
    teachBackEn: 'Explain it in 1 sentence: “A `?` doesn’t accuse anyone — it asks for audited cashflow notes on ₦143.97B carryover variances and public OCDS contracts!”',
    teachBackHa: 'Faɗa a jimla 1: “Alamar `?` ba zargi ba ce — tana neman bayanin bambancin ₦143.97B da wallafa kwangiloli a intanet!”',
    sourceIds: ['SRC-02', 'SRC-24', 'SRC-27', 'SRC-03'],
    quiz: {
      questionEn: 'What does an Open Question (?) or Cost Discrepancy flag mean on KudinKatsina?',
      questionHa: 'Me alamar tambaya (?) ko bambancin farashi take nufi a KudinKatsina?',
      optionsEn: [
        'A court conviction of fraud',
        'A non-partisan FOI request for BOQs, receipts & audited reconciliation notes',
        'That the computer forgot the number',
      ],
      optionsHa: [
        'Hukuncin kotu na laifi',
        'Buƙatar neman bayani (FOI) don wallafa BOQ, rasit da takardun sulhun asusu',
        'Na’urar ta manta lambar',
      ],
      correctIndex: 1,
      feedbackCorrectEn: '100% right! Apparent cost discrepancies and disclosure gaps are evidentiary prompts for documentary verification — never judicial accusations.',
      feedbackCorrectHa: 'Daidai 100%! Alamar tambaya buƙatar bayyana hujja da rasit ce ƙarƙashin dokar FOI.',
      feedbackWrongEn: 'Remember: KudinKatsina distinguishes apparent discrepancies from proven wrongdoing — `?` requests public receipts!',
      feedbackWrongHa: 'Ka tuna: KudinKatsina ba ta zargi — `?` tana neman rasit da takardun hujja ne kawai!',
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
    headlineStat: '₦6.86B Travel · ₦6.66B Catering · ₦36.87B Security',
    accentHex: '#f43f5e',
    landmark: 'detour',
    roadT: 0.85,
    analogyEn:
      'Along the side road, primary BPR Table 9 PDFs show how priorities compete for the same Naira across 33 months (FY24–9M 2026): H.E. official travel took ₦6.86B (~₦208M/mo), official foodstuffs & refreshments took ₦6.66B (4.4× RUWASSA’s entire ₦1.52B rural water capital!), while ₦36.87B went to security across 8 frontline LGAs.',
    analogyHa:
      'Takardun BPR Table 9 na watanni 33 (FY24–9M 2026) sun nuna: tafiye-tafiyen Gwamna sun ci ₦6.86B (~₦208M/wata), abinci da liƙafa ya ci ₦6.66B (ninki 4.4 na kuɗin ruwan karkara na RUWASSA ₦1.52B!), yayin da ₦36.87B ya tafi tsaro a LGAs 8 na gaba.',
    realKatsinaEn:
      'Also in Jan–Sep 2026, debt servicing took ₦24.24B (55.3% of ₦43.82B 9M26 BPR IGR), bringing 33-month debt servicing to ₦62.01B. FY25 2202 Overheads = ₦38.37B (83.1%).',
    realKatsinaHa:
      'A watanni 9 na 2026, biyan bashi ya ci ₦24.24B (55.3% na IGR), inda jimillar biyan bashi a watanni 33 ya kai ₦62.01B. Overheads (2202) na FY25 = ₦38.37B.',
    teachBackEn: 'Explain it in 1 sentence: “Across 33 months, ₦6.66B on catering was 4.4× RUWASSA’s ₦1.52B rural water capital.”',
    teachBackHa: 'Faɗa a jimla 1: “A watanni 33, ₦6.66B na abinci da liƙafa ya ninka ₦1.52B na ruwan karkara na RUWASSA sau 4.4.”',
    sourceIds: ['SRC-24', 'SRC-27', 'SRC-03', 'SRC-09'],
    quiz: {
      questionEn: 'Across 33 months (FY24–9M 2026), how did foodstuffs & refreshments (₦6.66B) compare to RUWASSA rural water capital (₦1.52B)?',
      questionHa: 'A watanni 33 (FY24–9M 2026), yaya abinci da liƙafa (₦6.66B) ya kwatanta da kuɗin ruwan karkara na RUWASSA (₦1.52B)?',
      optionsEn: ['Half as much', 'About equal', '4.4× higher than rural water capital'],
      optionsHa: ['Rabi ne', 'Daidai suke', 'Ninki 4.4 fiye da ruwan karkara'],
      correctIndex: 2,
      feedbackCorrectEn: 'Sharp eyes! ₦6.66B catering/refreshments was 4.4× RUWASSA’s ₦1.52B 33-month rural water capital.',
      feedbackCorrectHa: 'Ka gano! ₦6.66B na abinci ninki 4.4 ne na ₦1.52B na ruwan karkara.',
      feedbackWrongEn: 'Divide ₦6.66B by ₦1.52B — catering & meals was 4.4× higher than rural waterworks!',
      feedbackWrongHa: 'Raba ₦6.66B da ₦1.52B — abinci ya fi ruwan karkara ninki 4.4!',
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
      'You made it from A to Z! In a democracy, YOU are the owner of the piggy bank. You have two peaceful superpowers: (1) Ask politely for receipts using Nigeria’s 7-day FOI Act 2011 letter, and (2) Bring audited primary facts — not rumours — to the Katsina Governorship ballot on Saturday, February 6, 2027!',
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
  { letter: 'A', termEn: 'Abuja FAAC', termHa: 'Kuɗin FAAC daga Abuja', analogyEn: 'The monthly allowance Nigeria shares from oil & national taxes to every state and council.', analogyHa: 'Kuɗin da Abuja ke raba wa jihohi da ƙananan hukumomi kowane wata.', factEn: '₦1,515.69B post-inauguration total (₦960.03B State + ₦555.66B 34 LGAs Net, 73% of new inflows).', factHa: '₦1,515.69B bayan Mayu 2023 (73% na sabbin kuɗin shiga).', sourceIds: ['SRC-24', 'SRC-27', 'SRC-03', 'SRC-21'] },
  { letter: 'B', termEn: 'BPR (Report Card)', termHa: 'BPR (Rahoton Aiwatarwa)', analogyEn: 'Government’s quarterly report card showing what was ACTUALLY spent — not just promised.', analogyHa: 'Katin sakamako na gwamnati da ke nuna abin da aka kashe a zahiri.', factEn: 'Katsina scores 16/16 on publishing quarterly BPRs on time (primary PDFs verify ₦1.25T FY24–Q3 26 State exp).', factHa: 'Katsina tana da maki 16/16 wajen wallafa BPR akan lokaci (₦1.25T a FY24–Q3 26).', sourceIds: ['SRC-02', 'SRC-03', 'SRC-27'] },
  { letter: 'C', termEn: 'Capital vs. Recurrent', termHa: 'Ayyukan Gini vs. Gudanarwa', analogyEn: 'Capital = building a lasting house or school. Recurrent = paying electricity, fuel & salaries every month.', analogyHa: 'Capital = gina makaranta ko titi. Recurrent = albashi, man fetur da tafiye-tafiye.', factEn: '₦892.49B Capital vs ₦357.12B Recurrent verified in primary FY24–Q3 26 PDFs (₦913.28B vs ₦410.53B post-inaug).', factHa: '₦892.49B ayyukan gini vs ₦357.12B gudanarwa a FY24–Q3 26.', sourceIds: ['SRC-03', 'SRC-27', 'SRC-24'] },
  { letter: 'D', termEn: 'Debt Servicing', termHa: 'Biyan Bashi', analogyEn: 'Paying back borrowed money + interest before you can buy new groceries.', analogyHa: 'Mayar da tsohon bashi da ruwa kafin a sayi sabbin kaya.', factEn: '₦62.01B paid across 33 mos (FY24 ₦18.16B + FY25 ₦19.61B + 9M26 ₦24.24B = 55.3% of 9M26 IGR).', factHa: '₦62.01B a watanni 33 (₦24.24B a 9M26 = 55.3% na harajin IGR).', sourceIds: ['SRC-03', 'SRC-27', 'SRC-08'] },
  { letter: 'E', termEn: 'e-Procurement (OCDS)', termHa: 'Shafin Bayyana Kwangiloli', analogyEn: 'A public noticeboard showing who won every contract and how much each brick cost.', analogyHa: 'Allon sanarwa a yanar gizo da ke nuna wanda ya ci kwangila da farashinta.', factEn: 'BudgIT Q2 2026 scored Katsina 5/11 ("no contracts were available") — the biggest transparency gap.', factHa: 'BudgIT Q2 2026 ta ba Katsina 5/11 kacal ("babu kwangiloli a shafin").', sourceIds: ['SRC-02'] },
  { letter: 'F', termEn: 'FOI Act 2011', termHa: 'Dokar Ƴancin Neman Bayani', analogyEn: 'Your legal permission slip to ask any council or ministry for receipts — answered in 7 days.', analogyHa: 'Takardar doka da ta ba ka damar neman rasit a kowace ma’aikata cikin kwanaki 7.', factEn: 'KudinKatsina generates a free 7-day FOI letter for all 34 LGAs.', factHa: 'KudinKatsina tana rubuta takardar FOI kyauta ga dukkan LGAs 34.', sourceIds: ['SRC-02'] },
  { letter: 'G', termEn: 'Grants & CDF (Excl. OB)', termHa: 'Tallafi & CDF (Ba Opening Bal)', analogyEn: 'Extra gift money from partners (like World Bank) without double-counting leftover cash from last year.', analogyHa: 'Ƙarin tallafi daga ƙungiyoyi ba tare da maimaita ragowar kuɗin shekarar baya ba.', factEn: '₦435.92B post-inauguration (21% of ₦2.09T inflows; ₦80.36B Opening Balances strictly stripped).', factHa: '₦435.92B (21% na sabbin kuɗin shiga; an cire ₦80.36B na Opening Balances).', sourceIds: ['SRC-03', 'SRC-27', 'SRC-24'] },
  { letter: 'H', termEn: 'Health & Clinics (PHCs)', termHa: 'Lafiya da Cibiyoyin PHC', analogyEn: 'Your neighborhood clinic with solar power, clean beds, and medicine when kids get sick.', analogyHa: 'Asibitin unguwarku mai hasken rana da magani.', factEn: '150+ PHCs renovated/solarized & ₦761M Amadi Rimi Dialysis Centre; ₦45M sourced PHC unit cost.', factHa: 'Cibiyoyin lafiya 150+ da cibiyar wankin ƙoda ta ₦761M.', sourceIds: ['SRC-04', 'SRC-13'] },
  { letter: 'I', termEn: 'IGR (Local Taxes)', termHa: 'Harajin Cikin Gida (IGR)', analogyEn: 'Money Katsina raises inside the state from markets, businesses, and worker taxes.', analogyHa: 'Kuɗin haraji da jihar take tarawa a cikin gida.', factEn: 'FY25 BPR recorded ₦46.60B Independent Rev vs NBS ₦64.29B consolidated IGR (₦17.69B disputed variance).', factHa: 'FY25 BPR = ₦46.60B vs NBS = ₦64.29B (bambancin ₦17.69B).', sourceIds: ['SRC-27', 'SRC-06', 'SRC-11'] },
  { letter: 'J', termEn: 'Joint Account (SJLGA)', termHa: 'Asusun Haɗin Gwiwa (SJLGA)', analogyEn: 'A shared hallway where federal money for all 34 Local Councils passes before reaching towns.', analogyHa: 'Asusun haɗin gwiwa inda kuɗin ƙananan hukumomi 34 ke wucewa.', factEn: '₦555.66B Net (₦574.16B Gross-incl.) passed through for 34 LGAs with 0/34 publishing quarterly BPRs.', factHa: '₦555.66B Net ya wuce amma 0/34 ne ke wallafa rahoto.', sourceIds: ['SRC-20', 'SRC-21'] },
  { letter: 'K', termEn: 'KSCWC (Watch Corps)', termHa: 'Jami’an Tsaron Al’umma', analogyEn: 'Trained local community guards helping protect villages alongside the military & police.', analogyHa: 'Matasan garuruwa da aka horar don taimakawa tsaron ƙauyuka.', factEn: '2,000+ operatives trained with 700+ bikes & 65–70 Hilux pickups inside ₦36.87B security spend.', factHa: 'Jami’ai 2,000+ da babura 700+ cikin kuɗin tsaro na ₦36.87B.', sourceIds: ['SRC-09', 'SRC-10'] },
  { letter: 'L', termEn: 'LGA (Local Government)', termHa: 'Ƙaramar Hukuma (LGA)', analogyEn: 'The government closest to your house — responsible for primary schools, boreholes & markets.', analogyHa: 'Gwamnatin da ta fi kusa da gidanku.', factEn: 'Katsina has 34 LGAs and 361 Wards receiving ~₦14B–₦21B each (Jun 2023–Jul 2026).', factHa: 'Katsina tana da LGAs 34 da mazabu 361.', sourceIds: ['SRC-20', 'SRC-21'] },
  { letter: 'M', termEn: 'Mechanisation (Tractors)', termHa: 'Noman Zamani (Taraktoci)', analogyEn: 'Giving farmers machines instead of hoes so harvests grow bigger and faster.', analogyHa: 'Samar da taraktoci don haɓaka amfanin gona.', factEn: '₦21.77B disclosed for 400 tractors (₦54.4M/unit; flagged ₦2.27B above ₦48.75M market ceiling).', factHa: '₦21.77B don taraktoci 400 (₦54.4M kowace; bambancin ₦2.27B sama da farashin kasuwa).', sourceIds: ['SRC-13', 'SRC-29'] },
  { letter: 'N', termEn: 'NCOA Budget Codes', termHa: 'Lambobin Kasafin Kuɗi', analogyEn: 'Standard labels on every jar of money (Travel, Catering, Roads) so auditors can compare states.', analogyHa: 'Alamar kowane fannin kasafin kuɗi don sauƙin bincike.', factEn: 'Direct Table 9 & Table 20 NCOA codes verified across Katsina’s Q4 2024, Q4 2025 & Q3 2026 BPR PDFs.', factHa: 'An binciki lambobin NCOA Table 9 da 20 a takardun BPR na asali.', sourceIds: ['SRC-03', 'SRC-27', 'SRC-24'] },
  { letter: 'O', termEn: 'Overheads (2202)', termHa: 'Kashe-kashen Ofis (2202)', analogyEn: 'Day-to-day running bills for offices — travel, catering, fuel, stationery, and lodges.', analogyHa: 'Kuɗin gudanar da ofisoshi, tafiye-tafiye da liƙafa.', factEn: 'Corrected FY25 NCOA 2202 Overheads = ₦38.37B (83.1%); 33-mo H.E. travel = ₦6.86B, catering = ₦6.66B.', factHa: 'FY25 Overheads (2202) = ₦38.37B (83.1%); tafiye-tafiye ₦6.86B, abinci ₦6.66B.', sourceIds: ['SRC-27', 'SRC-24', 'SRC-03'] },
  { letter: 'P', termEn: 'Per-Resident Share', termHa: 'Rabo Ga Kowane Mutum', analogyEn: 'Dividing the giant state cake evenly to see how big one slice is per person.', analogyHa: 'Raba jimillar kuɗin jiha ga yawan jama’a don fahimtar girman kuɗin.', factEn: '~₦201,549 per resident (~₦1.21M per family of 6) across ₦2.09T de-duplicated inflows.', factHa: '~₦201,549 ga kowane mutum (~₦1.21M ga iyali 6).', sourceIds: ['SRC-23', 'SRC-03'] },
  { letter: 'Q', termEn: 'Questions (?) & 5 Tiers', termHa: 'Tambayoyin Bincike (?)', analogyEn: 'Evidence badges separating verified facts from disputed gaps and market cost discrepancies.', analogyHa: 'Alamar raba tabbatattun hujjoji da tambayoyin bincike — ba zargi ba.', factEn: '47 documented open verification questions & 6 projects with ₦12.56B quantified cost discrepancies.', factHa: 'Tambayoyi 47 da ayyuka 6 masu bambancin farashi na ₦12.56B.', sourceIds: ['SRC-02', 'SRC-28'] },
  { letter: 'R', termEn: 'Road Cost per km', termHa: 'Farashin Titi a Kilomita', analogyEn: 'Checking how much 1 kilometer of road costs so you know if you got fair value.', analogyHa: 'Duba kuɗin kilomita 1 na titi don kwatanta farashi.', factEn: 'Ranges from ₦0.53B/km (Tsohuwar Kasuwa) to ₦2.43B/km (Kofar Soro–Kofar Guga 1.45 km).', factHa: 'Daga ₦0.53B/km zuwa ₦2.43B/km (Kofar Soro–Kofar Guga).', sourceIds: ['SRC-12', 'SRC-16', 'SRC-28'] },
  { letter: 'S', termEn: 'SFTL (BudgIT League)', termHa: 'Jadawalin BudgIT SFTL', analogyEn: 'Nigeria’s national transparency scoreboard ranking all 36 states every year.', analogyHa: 'Ma’aunin gaskiya da riƙon amana na jihohi 36 a Najeriya.', factEn: 'Katsina ranked 30th/36 in Q2 2026 (44/54 · 81%; BIR 16/16, Website 10/12, e-Procurement 5/11).', factHa: 'Katsina ta zo ta 30/36 a Q2 2026 (44/54 · 81%).', sourceIds: ['SRC-02'] },
  { letter: 'T', termEn: 'TSA (One Account)', termHa: 'Asusun Bai Ɗaya (TSA)', analogyEn: 'Putting all government cash into one master safe instead of scattered bank accounts.', analogyHa: 'Haɗa dukkan asusun gwamnati wuri guda.', factEn: 'Signed July 3, 2023; boosted IGR internally, but has no live public citizen viewer.', factHa: 'An sa hannu 3 ga Yuli, 2023; amma ƴan ƙasa ba sa ganin sa kai-tsaye.', sourceIds: ['SRC-11'] },
  { letter: 'U', termEn: 'Unreconciled Carryover', termHa: 'Bambancin Rufe Asusu', analogyEn: 'When your December wallet has ₦124 left, but January starts with only ₦39 and no bank note explaining why.', analogyHa: 'Lokacin da asusun Disamba ya rufe da kuɗi mai yawa amma Janairu ya buɗe da ƙasa da haka.', factEn: '₦143.97B two-year Closing→Opening carryover variance across FY24→25 (₦84.74B) & FY25→26 (₦59.22B).', factHa: 'Bambancin ₦143.97B tsakanin Closing da Opening Balance a FY24–26.', sourceIds: ['SRC-24', 'SRC-27', 'SRC-03'] },
  { letter: 'V', termEn: 'Vehicles & Lodges', termHa: 'Motoci da Gidajen Baƙi', analogyEn: 'Money spent buying official SUVs, furniture, and government guest houses.', analogyHa: 'Kuɗin sayen motocin ofis da gyaran gidajen baƙi.', factEn: 'FY26 OHCS vehicles revised 3.7× to ₦9.30B (₦2.50B spent in 9M26) + ₦608.5M Katsina House Abuja.', factHa: 'Motocin OHCS na FY26 sun tashi zuwa ₦9.30B (an kashe ₦2.50B a 9M26).', sourceIds: ['SRC-03', 'SRC-05'] },
  { letter: 'W', termEn: 'Ward CDP (361 Wards)', termHa: 'Shirin Mazabu 361 (CDP)', analogyEn: 'A neighborhood mini-fund where each ward picks a small local project it needs most.', analogyHa: 'Asusun ƙananan ayyukan kowace mazaba 361.', factEn: '₦3.61B Phase 1 floor (₦10M/ward) · ₦7.61B cumulative Phases 1 & 2 disclosed.', factHa: '₦3.61B Kashi na 1 (₦10M/mazaba) · ₦7.61B Kashi 1 da 2.', sourceIds: ['SRC-07'] },
  { letter: 'X', termEn: 'X-Ray Open Data', termHa: 'Buɗaɗɗen Bayani (Open Data)', analogyEn: 'Giving citizens X-ray glasses to download raw JSON & CSV ledgers and verify every kobo.', analogyHa: 'Bawa ƴan ƙasa damar sauke bayanan JSON da CSV don bincike da kansu.', factEn: 'Every table on KudinKatsina is downloadable in JSON/CSV with 30 direct primary PDFs & URLs.', factHa: 'Dukkan bayanai a KudinKatsina ana iya sauke su tare da tushe 30 kai-tsaye.', sourceIds: ['SRC-01', 'SRC-02', 'SRC-03'] },
  { letter: 'Y', termEn: 'Youth & Smart Schools', termHa: 'Matasa da Makarantun Zamani', analogyEn: 'Equipping young people with modern classrooms, vocational crafts, and MSME grants.', analogyHa: 'Koya wa matasa sana’o’i da gina makarantun zamani.', factEn: '₦7.40B KYCV/KASEDA MSME fund + 3 Special Model Smart Secondary Schools (Q3 2026 BPR verified).', factHa: '₦7.40B KYCV/KASEDA da makarantun zamani 3.', sourceIds: ['SRC-13', 'SRC-14', 'SRC-03'] },
  { letter: 'Z', termEn: 'Zobe Water & Zero-Project LGAs', termHa: 'Ruwan Zobe da LGAs 13', analogyEn: 'One giant water pipe (₦31B Zobe) vs. 13 councils still waiting for a single named project in state disclosures.', analogyHa: 'Babban aikin ruwan Zobe (₦31B) da ƙananan hukumomi 13 marasa sunan aiki.', factEn: 'Zobe Phase 1B = ₦31.0B (₦5.74B 9M26 BPR cash paid) · 0/34 LGAs publish quarterly BPRs.', factHa: 'Zobe = ₦31.0B (₦5.74B an biya a 9M26) · 0/34 LGAs na wallafa BPR.', sourceIds: ['SRC-12', 'SRC-03', 'SRC-21'] },
];

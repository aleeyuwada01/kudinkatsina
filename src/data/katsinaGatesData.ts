export interface KatsinaGateInfo {
  id: 'kofar-soro' | 'kofar-kaura' | 'kofar-kwaya' | 'kofar-guga';
  name: string;
  hausaTitle: string;
  directionEn: string;
  directionHa: string;
  cultureNoteEn: string;
  cultureNoteHa: string;
  accentHex: string;
  /** Road spline position (0..1) where this 3D gate arch stands */
  roadT: number;
  lgas: string[];
}

/**
 * Historic Ancient Gates of Katsina (Ƙofofin Katsina) mapped to the 34 Local Governments
 * along their traditional regional corridors.
 */
export const KATSINA_GATES: KatsinaGateInfo[] = [
  {
    id: 'kofar-soro',
    name: 'Kofar Soro',
    hausaTitle: 'Ƙofar Soro · Gidan Sarki',
    directionEn: 'Central Katsina & Heartlands',
    directionHa: 'Tsakiyar Katsina da Kewaye',
    cultureNoteEn:
      'The iconic royal palace gate of the Emir of Katsina and site of the grand Hawan Sallah Durbar salute.',
    cultureNoteHa:
      'Shahararriyar ƙofar Gidan Sarkin Katsina inda ake gudanar da Hawan Sallah da gaisuwar gargajiya.',
    accentHex: '#008751',
    roadT: 0.11,
    lgas: ['Katsina', 'Batagarawa', 'Rimi', 'Charanchi', 'Kurfi', 'Dutsin-Ma'],
  },
  {
    id: 'kofar-kaura',
    name: 'Kofar Kaura',
    hausaTitle: 'Ƙofar Kaura · Hanyar Daura',
    directionEn: 'Daura Emirate & North-East',
    directionHa: 'Masarautar Daura da Arewa maso Gabas',
    cultureNoteEn:
      'Historic eastern gateway connecting Katsina City to Daura’s ancient Kusugu Well, Mani, Kankia, and the eastern borderlands.',
    cultureNoteHa:
      'Ƙofar gabas mai tarihi da ta haɗa birnin Katsina da Rijiyar Kusugu ta Daura, Mani, Kankia da sauran garuruwan gabas.',
    accentHex: '#d97706',
    roadT: 0.37,
    lgas: [
      'Daura',
      "Mai'Adua",
      'Baure',
      'Zango',
      'Sandamu',
      'Mashi',
      'Mani',
      'Bindawa',
      'Ingawa',
      'Dutsi',
      'Kankia',
      'Kusada',
    ],
  },
  {
    id: 'kofar-kwaya',
    name: 'Kofar Kwaya',
    hausaTitle: 'Ƙofar Kwaya · Hanyar Funtua',
    directionEn: 'Funtua & Southern Farm Belt',
    directionHa: 'Funtua da Kudancin Katsina',
    cultureNoteEn:
      'Southern trade & grain corridor leading from Katsina to Malumfashi, Funtua, Bakori, and Katsina’s rich cotton and maize heartland.',
    cultureNoteHa:
      'Hanyar kasuwanci da noma ta kudu da ta nufi Malumfashi, Funtua, Bakori, da manyan gonakin auduga da masara.',
    accentHex: '#0ea5e9',
    roadT: 0.65,
    lgas: [
      'Funtua',
      'Malumfashi',
      'Bakori',
      'Danja',
      'Dandume',
      'Kafur',
      'Sabuwa',
      'Faskari',
      'Kankara',
      'Musawa',
      'Matazu',
    ],
  },
  {
    id: 'kofar-guga',
    name: 'Kofar Guga',
    hausaTitle: 'Ƙofar Guga · Hanyar Jibia',
    directionEn: 'North-West & Border Corridor',
    directionHa: 'Arewa maso Yamma da Iyakar Jibia',
    cultureNoteEn:
      'Legendary western gate linked to the ancient trans-Saharan caravan route through Jibia, Kaita, Batsari, and Safana.',
    cultureNoteHa:
      'Tsohuwar ƙofar yamma mai tarihin fatake da ta bi ta Jibia, Kaita, Batsari, Safana da Dan Musa.',
    accentHex: '#8b5cf6',
    roadT: 0.9,
    lgas: ['Jibia', 'Kaita', 'Batsari', 'Safana', 'Dan Musa'],
  },
];

export function findGateForLga(lgaName: string): KatsinaGateInfo {
  return (
    KATSINA_GATES.find((g) => g.lgas.includes(lgaName)) ?? KATSINA_GATES[0]
  );
}

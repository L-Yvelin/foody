export interface NutrientInfo {
  label: string
  unit: string
  definition: string
}

export const NUTRIENTS = {
  energy: {
    label: 'Énergie',
    unit: 'kcal',
    definition: 'Énergie calculée selon le règlement (UE) n° 1169/2011',
  },
  protein: { label: 'Protéines', unit: 'g', definition: 'Azote total × 6,25' },
  carbs: { label: 'Glucides', unit: 'g', definition: 'Glucides disponibles, hors fibres' },
  sugars: { label: 'Sucres totaux', unit: 'g', definition: 'Mono- et disaccharides' },
  fiber: { label: 'Fibres', unit: 'g', definition: 'Fibres alimentaires' },
  fat: { label: 'Lipides', unit: 'g', definition: 'Lipides totaux' },
  saturatedFat: { label: 'Acides gras saturés', unit: 'g', definition: 'Somme des acides gras saturés' },
  linoleicAcid: {
    label: 'Acide linoléique (oméga-6)',
    unit: 'g',
    definition: 'Acide gras 18:2 n-6',
  },
  alphaLinolenicAcid: {
    label: 'Acide α-linolénique (oméga-3)',
    unit: 'g',
    definition: 'Acide gras 18:3 n-3',
  },
  salt: { label: 'Sel', unit: 'g', definition: 'Chlorure de sodium, soit sodium × 2,5' },
  calcium: { label: 'Calcium', unit: 'mg', definition: 'Calcium' },
  iron: { label: 'Fer', unit: 'mg', definition: 'Fer total' },
  magnesium: { label: 'Magnésium', unit: 'mg', definition: 'Magnésium' },
  potassium: { label: 'Potassium', unit: 'mg', definition: 'Potassium' },
  zinc: { label: 'Zinc', unit: 'mg', definition: 'Zinc' },
  vitaminA: {
    label: 'Vitamine A',
    unit: 'µg ER',
    definition: 'Équivalents rétinol : rétinol + β-carotène ÷ 6',
  },
  folate: {
    label: 'Folates B9',
    unit: 'µg EFA',
    definition: 'Équivalents folates alimentaires',
  },
  vitaminC: { label: 'Vitamine C', unit: 'mg', definition: 'Vitamine C' },
  vitaminK1: { label: 'Vitamine K1', unit: 'µg', definition: 'Phylloquinone' },
  vitaminB12: { label: 'Vitamine B12', unit: 'µg', definition: 'Cobalamine' },
  vitaminD: { label: 'Vitamine D', unit: 'µg', definition: 'Vitamine D totale (D2 + D3)' },
  iodine: { label: 'Iode', unit: 'µg', definition: 'Iode' },
  selenium: { label: 'Sélénium', unit: 'µg', definition: 'Sélénium' },
  epaDha: {
    label: 'Oméga-3 à longue chaîne (EPA + DHA)',
    unit: 'mg',
    definition: 'Somme des acides gras 20:5 n-3 et 22:6 n-3',
  },
} as const satisfies Record<string, NutrientInfo>

export type NutrientKey = keyof typeof NUTRIENTS

export type NutrientAmounts = Record<NutrientKey, number>

export type NutrientValues = Record<NutrientKey, number | null>

export const NUTRIENT_KEYS = Object.keys(NUTRIENTS) as NutrientKey[]

export function emptyNutrientAmounts(): NutrientAmounts {
  return Object.fromEntries(NUTRIENT_KEYS.map((key) => [key, 0])) as NutrientAmounts
}

export const PROFILES = {
  man: 'Homme',
  premenopausalWoman: 'Femme non ménopausée',
  postmenopausalWoman: 'Femme ménopausée',
} as const

export type Profile = keyof typeof PROFILES

export const PHYTATE_LEVELS = [300, 600, 900, 1200] as const

export type PhytateLevel = (typeof PHYTATE_LEVELS)[number]

export const COVERABLE_NUTRIENTS = {
  vitaminB12: 'Vitamine B12 (complément ou aliments enrichis)',
  vitaminD: 'Vitamine D (complément ou exposition régulière au soleil)',
  iodine: 'Iode (complément)',
  selenium: 'Sélénium (complément)',
  epaDha: "Oméga-3 EPA + DHA (complément, par exemple huile d'algues)",
  calcium: 'Calcium (complément)',
  iron: 'Fer (complément)',
  zinc: 'Zinc (complément)',
} as const

export type CoverableNutrient = keyof typeof COVERABLE_NUTRIENTS

export const PROTEIN_PRESETS = [
  { label: 'Référence EFSA', situation: 'Je fais peu ou pas de sport', proteinPerKg: 0.83 },
  {
    label: 'Sport, bas de la fourchette ISSN',
    situation: 'Je m’entraîne régulièrement',
    proteinPerKg: 1.4,
  },
  {
    label: 'Sport, haut de la fourchette ISSN',
    situation: 'Je m’entraîne beaucoup ou je cherche à prendre du muscle',
    proteinPerKg: 2,
  },
] as const

export const MEAL_SHARES = [
  { mealDivisor: 2, label: 'La moitié', situation: 'Deux repas principaux par jour' },
  { mealDivisor: 3, label: 'Un tiers', situation: 'Trois repas par jour' },
  { mealDivisor: 4, label: 'Un quart', situation: 'Trois repas et des collations' },
] as const

export const SPORT_PROTEIN_RANGE = { min: 1.4, max: 2 } as const

export interface Settings {
  weightKg: number
  profile: Profile
  proteinPerKg: number
  dailyEnergyKcal: number
  mealDivisor: number
  phytateMgPerDay: PhytateLevel
  coveredNutrients: CoverableNutrient[]
}

export const REFERENCE_PROTEIN_PER_KG = 0.83

export const DEFAULT_SETTINGS: Settings = {
  weightKg: 70,
  profile: 'man',
  proteinPerKg: REFERENCE_PROTEIN_PER_KG,
  dailyEnergyKcal: 2000,
  mealDivisor: 2,
  phytateMgPerDay: 1200,
  coveredNutrients: ['vitaminB12'],
}

export interface NumericBounds {
  min: number
  max: number
  step: number
}

export type NumericSettingKey =
  | 'weightKg'
  | 'proteinPerKg'
  | 'dailyEnergyKcal'
  | 'mealDivisor'

export const SETTINGS_BOUNDS: Record<NumericSettingKey, NumericBounds> = {
  weightKg: { min: 30, max: 200, step: 1 },
  proteinPerKg: { min: 0.5, max: 3, step: 0.01 },
  dailyEnergyKcal: { min: 1000, max: 5000, step: 50 },
  mealDivisor: { min: 1, max: 6, step: 0.5 },
}

export function clampSetting(key: NumericSettingKey, value: number): number {
  const { min, max } = SETTINGS_BOUNDS[key]
  if (!Number.isFinite(value) || value === 0) return DEFAULT_SETTINGS[key]
  return Math.min(max, Math.max(min, value))
}

export function dailyProteinGrams(settings: Settings): number {
  return settings.proteinPerKg * settings.weightKg
}

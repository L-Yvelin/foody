import type { NutrientKey } from './nutrients'
import {
  REFERENCE_PROTEIN_PER_KG,
  SPORT_PROTEIN_RANGE,
  dailyProteinGrams,
  type PhytateLevel,
  type Profile,
  type Settings,
} from './settings'
import type { GoalReference } from './sources'
import type { Target } from './target'

export type GoalMeasure = 'dailyAmount' | 'energyShare'

export interface NutrientGoal {
  nutrient: NutrientKey
  measure: GoalMeasure
  target: Target
  reference: GoalReference
}

export const KCAL_PER_GRAM_OF_CARBOHYDRATE = 4
export const KCAL_PER_GRAM_OF_FAT = 9
export const ENERGY_TOLERANCE = 0.15

export const KCAL_PER_GRAM: Partial<Record<NutrientKey, number>> = {
  carbs: KCAL_PER_GRAM_OF_CARBOHYDRATE,
  fat: KCAL_PER_GRAM_OF_FAT,
  saturatedFat: KCAL_PER_GRAM_OF_FAT,
}

type Sex = 'male' | 'female'

const SEX_OF_PROFILE: Record<Profile, Sex> = {
  man: 'male',
  premenopausalWoman: 'female',
  postmenopausalWoman: 'female',
}

const MINERAL_TABLE: Record<Sex, string> = {
  male: 'tableau 5, p. 45',
  female: 'tableau 7, p. 47',
}

const VITAMIN_TABLE: Record<Sex, string> = {
  male: 'tableau 9, p. 72',
  female: 'tableau 11, p. 74',
}

const MACRONUTRIENT_TABLE = 'tableau 2, p. 23'

const IRON_MG: Record<Profile, number> = {
  man: 11,
  premenopausalWoman: 16,
  postmenopausalWoman: 11,
}

const ZINC_MG: Record<Sex, Record<PhytateLevel, number>> = {
  male: { 300: 9.4, 600: 11.7, 900: 14, 1200: 16.3 },
  female: { 300: 7.5, 600: 9.3, 900: 11, 1200: 12.7 },
}

const MAGNESIUM_MG: Record<Sex, number> = { male: 350, female: 300 }
const VITAMIN_A_MICROGRAMS: Record<Sex, number> = { male: 750, female: 650 }
const VITAMIN_C_MG: Record<Sex, number> = { male: 110, female: 95 }
const LINOLEIC_ACID_ENERGY_SHARE = 0.04
const ALPHA_LINOLENIC_ACID_ENERGY_SHARE = 0.005

const efsa = (kind: GoalReference['kind'], locator: string, note?: string): GoalReference => ({
  kind,
  source: 'efsa2017',
  locator,
  note,
})

const atLeast = (nutrient: NutrientKey, amount: number, reference: GoalReference): NutrientGoal => ({
  nutrient,
  measure: 'dailyAmount',
  target: { kind: 'atLeast', amount },
  reference,
})

const atMost = (nutrient: NutrientKey, amount: number, reference: GoalReference): NutrientGoal => ({
  nutrient,
  measure: 'dailyAmount',
  target: { kind: 'atMost', amount },
  reference,
})

const energyShare = (nutrient: NutrientKey, target: Target, reference: GoalReference): NutrientGoal => ({
  nutrient,
  measure: 'energyShare',
  target,
  reference,
})

function energyGoal(settings: Settings): NutrientGoal {
  return {
    nutrient: 'energy',
    measure: 'dailyAmount',
    target: {
      kind: 'between',
      min: (1 - ENERGY_TOLERANCE) * settings.dailyEnergyKcal,
      max: (1 + ENERGY_TOLERANCE) * settings.dailyEnergyKcal,
    },
    reference: {
      kind: 'personal',
      note: `Énergie journalière visée dans les réglages, à ± ${ENERGY_TOLERANCE * 100} %`,
    },
  }
}

function proteinReference(proteinPerKg: number): GoalReference {
  if (proteinPerKg === REFERENCE_PROTEIN_PER_KG) {
    return efsa('populationReferenceIntake', 'tableau 3, p. 24', '0,83 g par kg de poids corporel')
  }
  const chosen = `${String(proteinPerKg).replace('.', ',')} g par kg choisis dans les réglages`
  if (proteinPerKg >= SPORT_PROTEIN_RANGE.min && proteinPerKg <= SPORT_PROTEIN_RANGE.max) {
    return {
      kind: 'expertPosition',
      source: 'issn2017',
      note: `${chosen}, dans la fourchette de 1,4 à 2,0 g par kg proposée pour les personnes qui s'entraînent`,
    }
  }
  return { kind: 'personal', note: `${chosen} ; la RNP de l'EFSA est de 0,83 g par kg` }
}

function fattyAcidGoal(
  nutrient: NutrientKey,
  shareOfEnergy: number,
  settings: Settings,
): NutrientGoal {
  return atLeast(
    nutrient,
    (shareOfEnergy * settings.dailyEnergyKcal) / KCAL_PER_GRAM_OF_FAT,
    efsa(
      'adequateIntake',
      MACRONUTRIENT_TABLE,
      `${String(shareOfEnergy * 100).replace('.', ',')} % de l'énergie journalière visée, à 9 kcal par gramme`,
    ),
  )
}

function ironGoal(settings: Settings, sex: Sex): NutrientGoal {
  return atLeast(
    'iron',
    IRON_MG[settings.profile],
    efsa('populationReferenceIntake', MINERAL_TABLE[sex]),
  )
}

export function dailyGoals(settings: Settings): NutrientGoal[] {
  const sex = SEX_OF_PROFILE[settings.profile]
  const minerals = MINERAL_TABLE[sex]
  const vitamins = VITAMIN_TABLE[sex]
  return [
    energyGoal(settings),
    atLeast('protein', dailyProteinGrams(settings), proteinReference(settings.proteinPerKg)),
    energyShare(
      'carbs',
      { kind: 'between', min: 45, max: 60 },
      efsa('referenceIntakeRange', MACRONUTRIENT_TABLE),
    ),
    atLeast('fiber', 25, efsa('adequateIntake', MACRONUTRIENT_TABLE)),
    energyShare(
      'fat',
      { kind: 'between', min: 20, max: 35 },
      efsa('referenceIntakeRange', MACRONUTRIENT_TABLE),
    ),
    energyShare(
      'saturatedFat',
      { kind: 'atMost', amount: 10 },
      {
        kind: 'guideline',
        source: 'who2023SaturatedFat',
        note: "L'EFSA ne chiffre pas de plafond : « aussi bas que possible » (2017, p. 16)",
      },
    ),
    fattyAcidGoal('linoleicAcid', LINOLEIC_ACID_ENERGY_SHARE, settings),
    fattyAcidGoal('alphaLinolenicAcid', ALPHA_LINOLENIC_ACID_ENERGY_SHARE, settings),
    atLeast('epaDha', 250, efsa('adequateIntake', MACRONUTRIENT_TABLE)),
    atMost('salt', 5, {
      kind: 'guideline',
      source: 'who2012Sodium',
      note: 'Moins de 2 g de sodium par jour, soit 5 g de sel',
    }),
    atLeast(
      'calcium',
      950,
      efsa('populationReferenceIntake', minerals, 'À partir de 25 ans ; 1 000 mg de 18 à 24 ans'),
    ),
    ironGoal(settings, sex),
    atLeast('magnesium', MAGNESIUM_MG[sex], efsa('adequateIntake', minerals)),
    atLeast('potassium', 3500, efsa('adequateIntake', minerals)),
    atLeast(
      'zinc',
      ZINC_MG[sex][settings.phytateMgPerDay],
      efsa(
        'populationReferenceIntake',
        minerals,
        `Pour un apport en phytates de ${settings.phytateMgPerDay.toLocaleString('fr-FR')} mg par jour`,
      ),
    ),
    atLeast('iodine', 150, efsa('adequateIntake', minerals)),
    atLeast('selenium', 70, efsa('adequateIntake', minerals)),
    atLeast('vitaminA', VITAMIN_A_MICROGRAMS[sex], efsa('populationReferenceIntake', vitamins)),
    atLeast('folate', 330, efsa('populationReferenceIntake', vitamins)),
    atLeast('vitaminB12', 4, efsa('adequateIntake', vitamins)),
    atLeast('vitaminC', VITAMIN_C_MG[sex], efsa('populationReferenceIntake', vitamins)),
    atLeast(
      'vitaminD',
      15,
      efsa(
        'adequateIntake',
        vitamins,
        'Établi en supposant une synthèse cutanée minimale ; le besoin alimentaire est moindre avec une exposition au soleil',
      ),
    ),
    atLeast(
      'vitaminK1',
      70,
      efsa('adequateIntake', vitamins, 'Établi pour la phylloquinone seule'),
    ),
  ]
}

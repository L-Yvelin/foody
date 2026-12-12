export interface Source {
  short: string
  citation: string
  url: string
}

export const SOURCES = {
  ciqual2025: {
    short: 'Anses, Ciqual 2025',
    citation:
      'Du Chaffaut, L., Oseredczuk, M., Gauvreau-Béziat, J. (Anses), 2025. Table de composition nutritionnelle des aliments Ciqual 2025. Recherche Data Gouv, V1. doi:10.57745/RDMHWY. Licence Ouverte Etalab 2.0.',
    url: 'https://doi.org/10.57745/RDMHWY',
  },
  usdaSrLegacy: {
    short: 'USDA, SR Legacy',
    citation:
      'U.S. Department of Agriculture, Agricultural Research Service, 2019. FoodData Central : USDA National Nutrient Database for Standard Reference, Legacy Release (SR Legacy, avril 2018). Domaine public.',
    url: 'https://fdc.nal.usda.gov/',
  },
  usdaFndds: {
    short: 'USDA, FNDDS 2021-2023',
    citation:
      'U.S. Department of Agriculture, Agricultural Research Service, 2024. USDA Food and Nutrient Database for Dietary Studies 2021-2023. Food Surveys Research Group. Domaine public.',
    url: 'https://fdc.nal.usda.gov/',
  },
  anses2025Vegetarian: {
    short: 'Anses, 2025',
    citation:
      'Anses, 13 mars 2025. Régimes végétariens : effets sur la santé et repères alimentaires. Présentation des deux expertises de l’agence.',
    url: 'https://www.anses.fr/fr/content/regimes-vegetariens-effets-sur-la-sante-et-reperes-alimentaires',
  },
  efsa2017: {
    short: 'EFSA, 2017',
    citation:
      'EFSA (European Food Safety Authority), 2017. Dietary reference values for nutrients: Summary report. EFSA supporting publication 2017:e15121. 92 pp. doi:10.2903/sp.efsa.2017.e15121',
    url: 'https://doi.org/10.2903/sp.efsa.2017.e15121',
  },
  who2012Sodium: {
    short: 'OMS, 2012',
    citation:
      'World Health Organization, 2012. Guideline: sodium intake for adults and children. WHO/NMH/NHD/13.2. ISBN 978-92-4-150483-6.',
    url: 'https://www.who.int/publications/i/item/9789241504836',
  },
  who2023SaturatedFat: {
    short: 'OMS, 2023',
    citation:
      'World Health Organization, 2023. Saturated fatty acid and trans-fatty acid intake for adults and children: WHO guideline. ISBN 978-92-4-007363-0.',
    url: 'https://www.who.int/publications/i/item/9789240073630',
  },
  issn2017: {
    short: 'ISSN, 2017',
    citation:
      'Jäger, R., Kerksick, C.M., Campbell, B.I., et al., 2017. International Society of Sports Nutrition Position Stand: protein and exercise. Journal of the International Society of Sports Nutrition 14:20. doi:10.1186/s12970-017-0177-8',
    url: 'https://doi.org/10.1186/s12970-017-0177-8',
  },
  pandiet2012: {
    short: 'Verger et al., 2012',
    citation:
      'Verger, E.O., Mariotti, F., Holmes, B.A., Paineau, D., Huneau, J.-F., 2012. Evaluation of a diet quality index based on the probability of adequate nutrient intake (PANDiet) using national French and US dietary surveys. PLoS ONE 7(8):e42155. doi:10.1371/journal.pone.0042155',
    url: 'https://doi.org/10.1371/journal.pone.0042155',
  },
} as const satisfies Record<string, Source>

export type SourceId = keyof typeof SOURCES

export const SOURCES_CONSULTED_ON = '12 décembre 2026'

export const REFERENCE_KINDS = {
  populationReferenceIntake: {
    label: 'RNP',
    description:
      'Référence nutritionnelle pour la population (Population Reference Intake) : apport couvrant les besoins de presque toute la population.',
  },
  adequateIntake: {
    label: 'AS',
    description:
      'Apport satisfaisant (Adequate Intake) : apport moyen observé jugé adéquat, utilisé quand une RNP ne peut pas être établie.',
  },
  referenceIntakeRange: {
    label: 'IR',
    description:
      "Intervalle de référence (Reference Intake range) : fourchette d'apport en macronutriment, en pourcentage de l'énergie.",
  },
  guideline: {
    label: 'Recommandation',
    description: "Plafond recommandé par une ligne directrice de l'OMS.",
  },
  expertPosition: {
    label: 'Avis de société savante',
    description:
      "Fourchette proposée par une société savante de nutrition du sport, sans statut de référence officielle.",
  },
  personal: {
    label: 'Réglage personnel',
    description: "Valeur choisie dans les réglages, qui ne provient pas d'une référence publiée.",
  },
} as const

export type ReferenceKind = keyof typeof REFERENCE_KINDS

export interface GoalReference {
  kind: ReferenceKind
  source?: SourceId
  locator?: string
  note?: string
}

import { foodById } from '../domain/catalog'
import type { FoodUsage, MealItem, SavedMeal } from '../domain/meal'
import { DEFAULT_THEME, THEMES, type Theme } from '../domain/theme'
import {
  COVERABLE_NUTRIENTS,
  DEFAULT_SETTINGS,
  PHYTATE_LEVELS,
  PROFILES,
  clampSetting,
  type CoverableNutrient,
  type NumericSettingKey,
  type PhytateLevel,
  type Profile,
  type Settings,
} from '../domain/settings'

export type JsonRecord = Record<string, unknown>

export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function parseSettings(value: unknown): Settings {
  const record = isRecord(value) ? value : {}
  const numeric = (key: NumericSettingKey): number => {
    const candidate = record[key]
    return isFiniteNumber(candidate) ? clampSetting(key, candidate) : DEFAULT_SETTINGS[key]
  }
  return {
    weightKg: numeric('weightKg'),
    profile:
      typeof record.profile === 'string' && record.profile in PROFILES
        ? (record.profile as Profile)
        : DEFAULT_SETTINGS.profile,
    proteinPerKg: numeric('proteinPerKg'),
    dailyEnergyKcal: numeric('dailyEnergyKcal'),
    mealDivisor: numeric('mealDivisor'),
    phytateMgPerDay: PHYTATE_LEVELS.includes(record.phytateMgPerDay as PhytateLevel)
      ? (record.phytateMgPerDay as PhytateLevel)
      : DEFAULT_SETTINGS.phytateMgPerDay,
    coveredNutrients: Array.isArray(record.coveredNutrients)
      ? (Object.keys(COVERABLE_NUTRIENTS) as CoverableNutrient[]).filter((nutrient) =>
          (record.coveredNutrients as unknown[]).includes(nutrient),
        )
      : [...DEFAULT_SETTINGS.coveredNutrients],
  }
}

export function parseFoodUsage(value: unknown): FoodUsage {
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] =>
        foodById(entry[0]) !== undefined && Number.isInteger(entry[1]) && (entry[1] as number) > 0,
    ),
  )
}

export function parseTheme(value: unknown): Theme {
  return typeof value === 'string' && value in THEMES ? (value as Theme) : DEFAULT_THEME
}

export function parseSetupDone(storedFlag: unknown, storedSettings: unknown): boolean {
  return typeof storedFlag === 'boolean' ? storedFlag : storedSettings !== undefined
}

function parseMealItem(value: unknown): MealItem | null {
  if (!isRecord(value)) return null
  const { foodId, grams, course } = value
  if (typeof foodId !== 'string' || !foodById(foodId)) return null
  if (!isFiniteNumber(grams) || grams < 0) return null
  return course === 'dessert' ? { foodId, grams, course } : { foodId, grams }
}

export function parseMealItems(value: unknown): MealItem[] {
  if (!Array.isArray(value)) return []
  return value.map(parseMealItem).filter((item) => item !== null)
}

function parseSavedMeal(value: unknown): SavedMeal | null {
  if (!isRecord(value)) return null
  const { id, name, savedAt, items } = value
  if (typeof id !== 'string' || typeof name !== 'string') return null
  if (typeof savedAt !== 'string' || Number.isNaN(Date.parse(savedAt))) return null
  return { id, name, savedAt, items: parseMealItems(items) }
}

export function parseSavedMeals(value: unknown): SavedMeal[] {
  if (!Array.isArray(value)) return []
  return value.map(parseSavedMeal).filter((meal) => meal !== null)
}

import { computed, effect, signal } from '@preact/signals'
import { foodById } from '../domain/catalog'
import { exampleMeals, isExampleMeal } from '../domain/example-meals'
import { usualPortion } from '../domain/food'
import {
  usageOfItems,
  withFoodUse,
  type Course,
  type FoodUsage,
  type MealItem,
  type SavedMeal,
} from '../domain/meal'
import { assessMeal } from '../domain/scoring'
import { DEFAULT_SETTINGS, type Settings } from '../domain/settings'
import { suggestImprovements } from '../domain/suggestions'
import { DEFAULT_THEME, type Theme } from '../domain/theme'
import { parseBackup, serializeBackup } from '../storage/backup'
import {
  parseFoodUsage,
  parseMealItems,
  parseSavedMeals,
  parseSettings,
  parseSetupDone,
  parseTheme,
} from '../storage/codec'
import { readStored, writeStored } from '../storage/local-store'

const storedSettings = readStored('settings')
export const settings = signal<Settings>(parseSettings(storedSettings))
export const setupDone = signal(parseSetupDone(readStored('setup'), storedSettings))
export const theme = signal<Theme>(parseTheme(readStored('theme')))
export const draftItems = signal<MealItem[]>(parseMealItems(readStored('draft')))
const storedMeals = readStored('meals')
export const savedMeals = signal<SavedMeal[]>(
  storedMeals === undefined ? exampleMeals(new Date()) : parseSavedMeals(storedMeals),
)

const storedUsage = readStored('usage')
export const foodUsage = signal<FoodUsage>(
  storedUsage === undefined
    ? usageOfItems([
        ...savedMeals.value.filter((meal) => !isExampleMeal(meal)).flatMap((meal) => meal.items),
        ...draftItems.value,
      ])
    : parseFoodUsage(storedUsage),
)

effect(() => writeStored('usage', foodUsage.value))
effect(() => writeStored('settings', settings.value))
effect(() => {
  writeStored('theme', theme.value)
  document.documentElement.dataset.theme = theme.value
})
effect(() => writeStored('setup', setupDone.value))
effect(() => writeStored('draft', draftItems.value))
effect(() => writeStored('meals', savedMeals.value))

export const draftName = signal('')
export const hoveredItemIndex = signal<number | null>(null)
export const pinnedItemIndex = signal<number | null>(null)
export const highlightedItemIndex = computed(() => pinnedItemIndex.value ?? hoveredItemIndex.value)

export function togglePinnedItem(index: number): void {
  pinnedItemIndex.value = pinnedItemIndex.value === index ? null : index
}

function releaseHighlight(): void {
  pinnedItemIndex.value = null
  hoveredItemIndex.value = null
}

export const draftAssessment = computed(() => assessMeal(draftItems.value, settings.value))
export const draftSuggestions = computed(() => suggestImprovements(draftItems.value, settings.value))

export function addFood(foodId: string, grams?: number, course: Course = 'main'): void {
  const food = foodById(foodId)
  if (!food) return
  const item: MealItem = { foodId, grams: grams ?? usualPortion(food).grams }
  draftItems.value = [...draftItems.value, course === 'dessert' ? { ...item, course } : item]
  foodUsage.value = withFoodUse(foodUsage.value, foodId)
}

export function setItemCourse(index: number, course: Course): void {
  draftItems.value = draftItems.value.map((item, position) => {
    if (position !== index) return item
    const { foodId, grams } = item
    return course === 'dessert' ? { foodId, grams, course } : { foodId, grams }
  })
}

export function setItemGrams(index: number, grams: number): void {
  draftItems.value = draftItems.value.map((item, position) =>
    position === index ? { ...item, grams } : item,
  )
}

export function removeItem(index: number): void {
  releaseHighlight()
  draftItems.value = draftItems.value.filter((_, position) => position !== index)
}

export function replaceDraft(items: readonly MealItem[]): void {
  releaseHighlight()
  draftItems.value = items.map((item) => ({ ...item }))
}

export function clearDraft(): void {
  releaseHighlight()
  draftItems.value = []
}

export function saveDraft(name: string): boolean {
  if (draftItems.value.length === 0) return false
  const now = new Date()
  const meal: SavedMeal = {
    id: crypto.randomUUID(),
    name: name.trim() || `Repas du ${now.toLocaleDateString('fr-FR')}`,
    savedAt: now.toISOString(),
    items: draftItems.value.map((item) => ({ ...item })),
  }
  savedMeals.value = [meal, ...savedMeals.value]
  return true
}

export function loadMeal(id: string): void {
  const meal = savedMeals.value.find((candidate) => candidate.id === id)
  releaseHighlight()
  if (meal) draftItems.value = meal.items.map((item) => ({ ...item }))
}

export function deleteMeal(id: string): void {
  savedMeals.value = savedMeals.value.filter((meal) => meal.id !== id)
}

export function addExampleMeals(): void {
  const missing = exampleMeals(new Date()).filter(
    (example) => !savedMeals.value.some((meal) => meal.id === example.id),
  )
  savedMeals.value = [...missing, ...savedMeals.value]
}

export function updateSettings(patch: Partial<Settings>): void {
  settings.value = { ...settings.value, ...patch }
}

export function completeSetup(): void {
  setupDone.value = true
}

export function restartSetup(): void {
  setupDone.value = false
}

export function resetEverything(): void {
  savedMeals.value = []
  draftItems.value = []
  settings.value = { ...DEFAULT_SETTINGS }
  theme.value = DEFAULT_THEME
  foodUsage.value = {}
  setupDone.value = false
}

export function exportBackup(): string {
  return serializeBackup(settings.value, savedMeals.value)
}

export function importBackup(text: string): boolean {
  const backup = parseBackup(text, settings.value)
  if (!backup) return false
  if (backup.meals) savedMeals.value = backup.meals
  if (backup.settings) {
    settings.value = backup.settings
    setupDone.value = true
  }
  return true
}

import type { SavedMeal } from '../domain/meal'
import type { Settings } from '../domain/settings'
import { isRecord, parseSavedMeals, parseSettings } from './codec'

const BACKUP_FORMAT = 'foody'
const BACKUP_VERSION = 2

export const BACKUP_FILE_NAME = 'foody.json'

export interface Backup {
  settings?: Settings
  meals?: SavedMeal[]
}

export function serializeBackup(settings: Settings, meals: readonly SavedMeal[]): string {
  return JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, settings, meals })
}

export function parseBackup(text: string, currentSettings: Settings): Backup | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(data) || data.format !== BACKUP_FORMAT) return null
  const backup: Backup = {}
  if (isRecord(data.settings)) {
    backup.settings = parseSettings({ ...currentSettings, ...data.settings })
  }
  if (Array.isArray(data.meals)) {
    backup.meals = parseSavedMeals(data.meals)
  }
  return backup.settings || backup.meals ? backup : null
}

export const THEMES = {
  system: 'Système',
  light: 'Clair',
  dark: 'Sombre',
} as const

export type Theme = keyof typeof THEMES

export const DEFAULT_THEME: Theme = 'system'

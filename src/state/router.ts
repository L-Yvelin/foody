import { signal } from '@preact/signals'

export const ROUTES = [
  { id: 'repas', label: 'Repas' },
  { id: 'historique', label: 'Historique' },
  { id: 'aliments', label: 'Aliments' },
  { id: 'reglages', label: 'Réglages' },
  { id: 'methode', label: 'Méthode' },
] as const

export type RouteId = (typeof ROUTES)[number]['id']

const DEFAULT_ROUTE: RouteId = 'repas'

export function routeHref(route: RouteId): string {
  return `#/${route}`
}

function routeFromHash(hash: string): RouteId {
  const id = hash.replace(/^#\/?/, '').split('?')[0]
  return ROUTES.find((route) => route.id === id)?.id ?? DEFAULT_ROUTE
}

export function hashQuery(hash: string): string {
  return hash.split('?')[1] ?? ''
}

export const currentRoute = signal<RouteId>(routeFromHash(location.hash))

addEventListener('hashchange', () => {
  const route = routeFromHash(location.hash)
  if (route === currentRoute.value) return
  currentRoute.value = route
  scrollTo(0, 0)
})

export function navigate(route: RouteId): void {
  location.hash = routeHref(route)
}

import type { ComponentType } from 'preact'
import { SOURCES } from './domain/sources'
import { ROUTES, currentRoute, routeHref, type RouteId } from './state/router'
import { Logo } from './ui/components/logo'
import { FoodsView } from './ui/foods/foods-view'
import { HistoryView } from './ui/history/history-view'
import { MealView } from './ui/meal/meal-view'
import { MethodView } from './ui/method/method-view'
import { SettingsView } from './ui/settings/settings-view'

const VIEWS: Record<RouteId, ComponentType> = {
  repas: MealView,
  historique: HistoryView,
  aliments: FoodsView,
  reglages: SettingsView,
  methode: MethodView,
}

export function App() {
  const View = VIEWS[currentRoute.value]
  return (
    <>
      <header class="app-header">
        <h1 class="app-title">
          <Logo />
          Foody
        </h1>
        <nav class="app-nav" aria-label="Navigation principale">
          {ROUTES.map((route) => (
            <a
              key={route.id}
              href={routeHref(route.id)}
              class="app-nav-link"
              aria-current={route.id === currentRoute.value ? 'page' : undefined}
            >
              {route.label}
            </a>
          ))}
        </nav>
      </header>
      <main class="app-main">
        <View />
      </main>
      <footer class="app-footer">
        Composition des aliments :{' '}
        <a href={SOURCES.ciqual2025.url} target="_blank" rel="noreferrer">
          Anses, table Ciqual 2025
        </a>{' '}
        (Licence Ouverte 2.0), sauf mention contraire sur la fiche de l'aliment. Repères : EFSA 2017 et OMS. Indice indicatif, qui ne remplace pas un
        avis médical. <a href={routeHref('methode')}>Méthode et sources</a>
      </footer>
    </>
  )
}

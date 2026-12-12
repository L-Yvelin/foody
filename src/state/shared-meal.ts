import { signal } from '@preact/signals'
import { decodeSharedMeal, type SharedMeal } from '../domain/share-link'
import { hashQuery, routeHref } from './router'
import { draftItems, draftName, replaceDraft } from './store'

export const receivedMeal = signal<SharedMeal | null>(null)

function load(meal: SharedMeal): void {
  replaceDraft(meal.items)
  draftName.value = meal.name
}

function receiveFromAddress(): void {
  const meal = decodeSharedMeal(hashQuery(location.hash))
  if (!meal) return
  history.replaceState(null, '', routeHref('repas'))
  scrollTo(0, 0)
  if (draftItems.value.length === 0) load(meal)
  else receivedMeal.value = meal
}

export function acceptReceivedMeal(): void {
  if (receivedMeal.value) load(receivedMeal.value)
  receivedMeal.value = null
}

export function dismissReceivedMeal(): void {
  receivedMeal.value = null
}

receiveFromAddress()
addEventListener('hashchange', receiveFromAddress)

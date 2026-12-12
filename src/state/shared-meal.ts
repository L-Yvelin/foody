import { signal } from '@preact/signals'
import { SHARE_PARAMETER, decodeSharedMeal, type ReceivedMeal } from '../domain/share-link'
import { hashQuery, routeHref } from './router'
import { draftItems, draftName, replaceDraft } from './store'

export const receivedMeal = signal<ReceivedMeal | null>(null)

function load(meal: ReceivedMeal): void {
  replaceDraft(meal.items)
  draftName.value = meal.name
}

function receiveFromAddress(): void {
  const token = new URLSearchParams(hashQuery(location.hash)).get(SHARE_PARAMETER)
  const meal = token === null ? null : decodeSharedMeal(token)
  if (!meal) return
  history.replaceState(null, '', routeHref('repas'))
  scrollTo(0, 0)
  if (draftItems.value.length === 0 && meal.unknownCount === 0) load(meal)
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

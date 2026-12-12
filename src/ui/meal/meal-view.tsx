import { acceptReceivedMeal, dismissReceivedMeal, receivedMeal } from '../../state/shared-meal'
import { setupDone } from '../../state/store'
import { SetupView } from '../setup/setup-view'
import { FoodPicker } from './food-picker'
import { MealComposition } from './meal-composition'
import { MealScore } from './meal-score'
import { MealSuggestions } from './meal-suggestions'

function ReceivedMealNotice() {
  const meal = receivedMeal.value
  if (!meal) return null
  const count = meal.items.length
  return (
    <div class="notice" role="status">
      <p>
        <b>Repas reçu par lien{meal.name && ` : ${meal.name}`}</b> ({count} aliment
        {count > 1 && 's'}). Le charger remplace votre repas en cours.
        {meal.unknownCount > 0 &&
          ` Le lien contenait aussi ${meal.unknownCount} aliment${meal.unknownCount > 1 ? 's' : ''} qui ne figure${meal.unknownCount > 1 ? 'nt' : ''} plus dans la liste : il${meal.unknownCount > 1 ? 's seront ignorés' : ' sera ignoré'}.`}
      </p>
      <div class="toolbar">
        <button type="button" class="button" onClick={acceptReceivedMeal}>
          Charger ce repas
        </button>
        <button type="button" class="button button-ghost" onClick={dismissReceivedMeal}>
          Ignorer
        </button>
      </div>
    </div>
  )
}

export function MealView() {
  if (!setupDone.value) return <SetupView />
  return (
    <>
      <ReceivedMealNotice />
      <div class="workbench">
        <FoodPicker />
        <MealComposition />
        <MealScore />
        <MealSuggestions />
      </div>
    </>
  )
}

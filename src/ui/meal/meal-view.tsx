import { setupDone } from '../../state/store'
import { SetupView } from '../setup/setup-view'
import { FoodPicker } from './food-picker'
import { MealComposition } from './meal-composition'
import { MealScore } from './meal-score'
import { MealSuggestions } from './meal-suggestions'

export function MealView() {
  if (!setupDone.value) return <SetupView />
  return (
    <div class="workbench">
      <div>
        <FoodPicker />
        <MealComposition />
        <MealSuggestions />
      </div>
      <MealScore />
    </div>
  )
}

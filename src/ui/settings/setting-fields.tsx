import {
  COVERABLE_NUTRIENTS,
  PROTEIN_PRESETS,
  SETTINGS_BOUNDS,
  clampSetting,
  dailyProteinGrams,
  type CoverableNutrient,
  type NumericSettingKey,
} from '../../domain/settings'
import { SOURCES } from '../../domain/sources'
import { formatDecimal, formatNumber } from '../../format'
import { settings, updateSettings } from '../../state/store'
import { NumberField } from '../components/number-field'

export function SettingField({ setting, label }: { setting: NumericSettingKey; label: string }) {
  const id = `setting-${setting}`
  return (
    <>
      <label class="field-label" for={id}>
        {label}
      </label>
      <NumberField
        id={id}
        {...SETTINGS_BOUNDS[setting]}
        value={settings.value[setting]}
        normalize={(value) => clampSetting(setting, value)}
        onChange={(value) => updateSettings({ [setting]: value })}
      />
    </>
  )
}

export function ProteinTarget() {
  const { proteinPerKg, mealDivisor } = settings.value
  const dailyGrams = dailyProteinGrams(settings.value)
  return (
    <>
      <div class="chip-list chip-list-spaced">
        {PROTEIN_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            class="chip"
            aria-pressed={preset.proteinPerKg === proteinPerKg}
            onClick={() => updateSettings({ proteinPerKg: preset.proteinPerKg })}
          >
            {preset.label} · {formatDecimal(preset.proteinPerKg)} g/kg
          </button>
        ))}
      </div>
      <p>
        Cible : <b>{formatNumber(dailyGrams)} g/jour</b>, soit ≈{' '}
        {formatNumber(dailyGrams / mealDivisor)} g pour ce repas.
      </p>
    </>
  )
}

export function ProteinExplanation() {
  return (
    <p class="hint">
      0,83 g par kg et par jour est la référence de l'EFSA pour tous les adultes en bonne santé.
      L'EFSA n'en propose pas d'autre pour les sportifs : elle juge les données insuffisantes
      pour fonder une référence sur un apport supérieur, et considère comme sûr un apport allant
      jusqu'au double, soit 1,66 g par kg (2017, p. 19). La fourchette de 1,4 à 2,0 g par kg est
      celle que la Société internationale de nutrition du sport (ISSN, 2017) estime suffisante
      pour la plupart des personnes qui s'entraînent ; c'est un avis de société savante, pas une
      référence officielle.
    </p>
  )
}

export function CoveredNutrients() {
  const { coveredNutrients } = settings.value
  const toggle = (nutrient: CoverableNutrient, covered: boolean) =>
    updateSettings({
      coveredNutrients: covered
        ? [...coveredNutrients, nutrient]
        : coveredNutrients.filter((candidate) => candidate !== nutrient),
    })
  return (
    <fieldset class="fieldset">
      <legend>Apports couverts en dehors des repas saisis</legend>
      {(Object.entries(COVERABLE_NUTRIENTS) as [CoverableNutrient, string][]).map(
        ([nutrient, label]) => (
          <label key={nutrient} class="checkbox-label">
            <input
              type="checkbox"
              checked={coveredNutrients.includes(nutrient)}
              onChange={(event) => toggle(nutrient, event.currentTarget.checked)}
            />
            {label}
          </label>
        ),
      )}
      <p class="hint">
        Un nutriment coché est considéré comme couvert et sort du calcul du score. L'application ne
        vérifie ni la dose ni la régularité de la prise. Sans case cochée, le nutriment est noté sur
        le seul contenu des aliments : une alimentation végétale n'apporte par exemple presque pas
        de vitamine D ni d'EPA et de DHA.
      </p>
      <p class="hint">
        La vitamine B12 est cochée par défaut. Aucun aliment végétal non enrichi n'en apporte, et
        l'
        <a href={SOURCES.anses2025Vegetarian.url} target="_blank" rel="noreferrer">
          Anses (2025)
        </a>{' '}
        la compte parmi les besoins difficiles à couvrir en alimentation végétalienne :
        l'application suppose donc que vous prenez un complément ou des aliments enrichis.
        Décochez-la si ce n'est pas le cas. Parlez de vos compléments à un professionnel de santé.
      </p>
    </fieldset>
  )
}

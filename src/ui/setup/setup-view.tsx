import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import {
  MEAL_SHARES,
  PROFILES,
  PROTEIN_PRESETS,
  dailyProteinGrams,
  type Profile,
} from '../../domain/settings'
import { formatDecimal, formatNumber } from '../../format'
import { routeHref } from '../../state/router'
import { completeSetup, settings, updateSettings } from '../../state/store'
import { CoveredNutrients, ProteinExplanation, SettingField } from '../settings/setting-fields'

interface ChoiceProps {
  selected: boolean
  onSelect: () => void
  title: string
  children?: ComponentChildren
}

function Choice({ selected, onSelect, title, children }: ChoiceProps) {
  return (
    <button type="button" class="choice" aria-pressed={selected} onClick={onSelect}>
      <b>{title}</b>
      {children && <small>{children}</small>}
    </button>
  )
}

function ProfileStep() {
  const { profile } = settings.value
  return (
    <>
      <p class="hint">
        Le poids sert à calculer la cible de protéines. Le profil fixe les repères qui diffèrent
        selon le sexe et la ménopause : fer, zinc, magnésium, vitamines A et C.
      </p>
      <SettingField setting="weightKg" label="Votre poids (kg)" />
      <span class="field-label">Votre profil (adulte)</span>
      <div class="choice-list">
        {(Object.entries(PROFILES) as [Profile, string][]).map(([value, label]) => (
          <Choice
            key={value}
            title={label}
            selected={value === profile}
            onSelect={() => updateSettings({ profile: value })}
          />
        ))}
      </div>
    </>
  )
}

function ActivityStep() {
  const { proteinPerKg } = settings.value
  return (
    <>
      <span class="field-label">Votre activité physique, pour la cible de protéines</span>
      <div class="choice-list">
        {PROTEIN_PRESETS.map((preset) => (
          <Choice
            key={preset.label}
            title={preset.situation}
            selected={preset.proteinPerKg === proteinPerKg}
            onSelect={() => updateSettings({ proteinPerKg: preset.proteinPerKg })}
          >
            {formatDecimal(preset.proteinPerKg)} g par kg et par jour · {preset.label}
          </Choice>
        ))}
      </div>
      <p>
        Cible : <b>{formatNumber(dailyProteinGrams(settings.value))} g de protéines par jour</b>.
      </p>
      <ProteinExplanation />
      <SettingField setting="dailyEnergyKcal" label="Énergie journalière visée (kcal)" />
      <p class="hint">
        2 000 kcal est une valeur de départ courante. Le besoin réel dépend de l'âge, du sexe, du
        poids et de l'activité : ajustez-la si vous connaissez le vôtre.
      </p>
    </>
  )
}

function MealShareStep() {
  const { mealDivisor } = settings.value
  return (
    <>
      <span class="field-label">Quelle part de la journée représente un repas que vous saisissez ?</span>
      <div class="choice-list">
        {MEAL_SHARES.map((share) => (
          <Choice
            key={share.mealDivisor}
            title={share.label}
            selected={share.mealDivisor === mealDivisor}
            onSelect={() => updateSettings({ mealDivisor: share.mealDivisor })}
          >
            {share.situation}
          </Choice>
        ))}
      </div>
      <p class="hint">
        Les repères sont publiés pour une journée. Chaque repas est noté face à cette part des
        repères journaliers : avec votre choix, un repas vise environ{' '}
        {formatNumber(settings.value.dailyEnergyKcal / mealDivisor)} kcal.
      </p>
    </>
  )
}

function SupplementsStep() {
  return (
    <>
      <p class="hint">
        Cochez ce que vous couvrez déjà autrement : ces nutriments ne pénaliseront pas vos repas.
      </p>
      <CoveredNutrients />
    </>
  )
}

const STEPS = [
  { title: 'Vous', Content: ProfileStep },
  { title: 'Votre activité', Content: ActivityStep },
  { title: 'Vos repas', Content: MealShareStep },
  { title: 'Vos compléments', Content: SupplementsStep },
] as const

export function SetupView() {
  const [stepIndex, setStepIndex] = useState(0)
  const showStep = (index: number) => {
    setStepIndex(index)
    scrollTo(0, 0)
  }
  const step = STEPS[stepIndex] ?? STEPS[0]
  const isLast = stepIndex === STEPS.length - 1
  const { Content } = step
  return (
    <section class="card setup">
      <p class="setup-progress">
        Configuration · étape {stepIndex + 1} sur {STEPS.length}
      </p>
      <div class="meter" aria-hidden="true">
        <div class="meter-fill setup-meter-fill" style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }} />
      </div>
      <h2 class="setup-title">{step.title}</h2>
      {stepIndex === 0 && (
        <p>
          Bienvenue sur Foody. Quatre questions suffisent pour adapter les repères nutritionnels à votre
          situation. Vos réponses restent dans ce navigateur et se modifient à tout moment dans{' '}
          <a href={routeHref('reglages')}>Réglages</a>.
        </p>
      )}
      <Content />
      <div class="setup-actions">
        <button type="button" class="button button-ghost" onClick={completeSetup}>
          Passer
        </button>
        <span class="setup-actions-main">
          {stepIndex > 0 && (
            <button type="button" class="button button-ghost" onClick={() => showStep(stepIndex - 1)}>
              Précédent
            </button>
          )}
          <button
            type="button"
            class="button"
            onClick={isLast ? completeSetup : () => showStep(stepIndex + 1)}
          >
            {isLast ? 'Terminer' : 'Suivant'}
          </button>
        </span>
      </div>
    </section>
  )
}

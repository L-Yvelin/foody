import { PHYTATE_LEVELS, PROFILES, type PhytateLevel, type Profile } from '../../domain/settings'
import { formatNumber } from '../../format'
import { navigate, routeHref } from '../../state/router'
import { restartSetup, settings, updateSettings } from '../../state/store'
import { DataCard } from './data-card'
import {
  CoveredNutrients,
  ProteinExplanation,
  ProteinTarget,
  SettingField,
} from './setting-fields'

export function SettingsView() {
  const { profile, phytateMgPerDay } = settings.value
  return (
    <div class="card-grid">
      <section class="card">
        <h2>Profil</h2>
        <p class="hint">
          Les repères utilisés pour chaque réglage sont détaillés dans{' '}
          <a href={routeHref('methode')}>Méthode et sources</a>.
        </p>
        <button
          type="button"
          class="button button-ghost"
          onClick={() => {
            restartSetup()
            navigate('repas')
          }}
        >
          Relancer la configuration assistée
        </button>
        <SettingField setting="weightKg" label="Poids (kg)" />
        <label class="field-label" for="setting-profile">
          Profil de référence (adulte)
        </label>
        <select
          id="setting-profile"
          value={profile}
          onChange={(event) => updateSettings({ profile: event.currentTarget.value as Profile })}
        >
          {Object.entries(PROFILES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <label class="field-label" for="setting-phytate">
          Apport en phytates (mg par jour), dont dépend le repère en zinc
        </label>
        <select
          id="setting-phytate"
          value={phytateMgPerDay}
          onChange={(event) =>
            updateSettings({ phytateMgPerDay: Number(event.currentTarget.value) as PhytateLevel })
          }
        >
          {PHYTATE_LEVELS.map((level) => (
            <option key={level} value={level}>
              {formatNumber(level)}
            </option>
          ))}
        </select>
        <p class="hint">
          Les phytates des céréales complètes, légumineuses et oléagineux réduisent l'absorption du
          zinc : l'EFSA donne un repère par niveau d'apport. Le niveau le plus élevé est retenu par
          défaut, par prudence pour une alimentation végétale ; c'est une hypothèse de
          l'application.
        </p>
      </section>
      <section class="card">
        <h2>Protéines</h2>
        <SettingField
          setting="proteinPerKg"
          label="Protéines visées (g par kg de poids corporel et par jour)"
        />
        <ProteinTarget />
        <ProteinExplanation />
      </section>
      <section class="card">
        <h2>Repas</h2>
        <SettingField setting="dailyEnergyKcal" label="Énergie journalière visée (kcal)" />
        <SettingField
          setting="mealDivisor"
          label="Diviseur (2 = ce repas couvre la moitié d'une journée)"
        />
        <p class="hint">
          Chaque repère journalier est divisé par ce diviseur pour donner le repère du repas. L'énergie journalière dépend de
          l'âge, du sexe, du poids et de l'activité : 2 000 kcal n'est qu'une valeur de départ.
        </p>
      </section>
      <section class="card">
        <h2>Compléments</h2>
        <CoveredNutrients />
      </section>
      <DataCard />
    </div>
  )
}

import { useEffect, useState } from 'preact/hooks'
import { foodById } from '../../domain/catalog'
import { foodAmounts, type Food } from '../../domain/food'
import { itemShares } from '../../domain/meal'
import { SHARE_PARAMETER, encodeSharedMeal } from '../../domain/share-link'
import { NUTRIENTS, type NutrientAmounts, type NutrientValues } from '../../domain/nutrients'
import {
  scoreTone,
  type MealAssessment,
  type NutrientResult,
  type ScoreTone,
} from '../../domain/scoring'
import type { Target } from '../../domain/target'
import { formatDecimal, formatNumber } from '../../format'
import { navigate, routeHref } from '../../state/router'
import {
  clearDraft,
  draftAssessment,
  draftItems,
  draftName,
  highlightedItemIndex,
  pinnedItemIndex,
  saveDraft,
} from '../../state/store'
import { ReferenceTag } from '../components/reference-tag'
import { mealShareText } from './share-text'

function targetText(target: Target): string {
  switch (target.kind) {
    case 'atLeast':
      return `≥ ${formatNumber(target.amount)}`
    case 'atMost':
      return `≤ ${formatNumber(target.amount)}`
    case 'between':
      return `${formatNumber(target.min)}–${formatNumber(target.max)}`
  }
}

function missingText(foodIds: readonly string[]): string {
  const names = foodIds.map((id) => foodById(id)?.name ?? id).join(', ')
  return `Valeur absente de la source pour : ${names}. Le total affiché est un minimum.`
}

interface Highlight {
  food: Food
  grams: number
  amounts: NutrientValues
  shares: NutrientAmounts
}

function currentHighlight(): Highlight | null {
  const index = highlightedItemIndex.value
  const item = index === null ? undefined : draftItems.value[index]
  const food = item && foodById(item.foodId)
  if (index === null || !item || !food) return null
  return {
    food,
    grams: item.grams,
    amounts: foodAmounts(food, item.grams),
    shares: itemShares(draftItems.value, index),
  }
}

interface NutrientRowProps {
  result: NutrientResult
  highlight: Highlight | null
}

function NutrientRow({ result, highlight }: NutrientRowProps) {
  const { label, unit } = NUTRIENTS[result.nutrient]
  const ownAmount = highlight?.amounts[result.nutrient] ?? null
  const ownShare = highlight?.shares[result.nutrient] ?? 0
  const percent = result.score * 100
  const incomplete = result.missingFoodIds.length > 0 && !result.coveredElsewhere
  const shownUnit = result.measure === 'energyShare' ? "% de l'énergie" : unit
  return (
    <div class={`nutrient-row tone-${result.coveredElsewhere ? 'good' : scoreTone(percent)}`}>
      <span class="nutrient-row-label">
        <span class="nutrient-row-name">{label}</span>
        <ReferenceTag reference={result.reference} />
        {incomplete && (
          <span class="reference-tag reference-tag-warning" title={missingText(result.missingFoodIds)}>
            donnée partielle
          </span>
        )}
      </span>
      <span class="nutrient-row-value">
        {formatNumber(result.actual)} {shownUnit}
      </span>
      <span class="nutrient-row-target">
        <span class={highlight ? 'nutrient-row-replaced' : undefined}>
          {result.coveredElsewhere ? 'couvert par ailleurs' : targetText(result.target)}
        </span>
        {highlight && (
          <span class="nutrient-row-own">
            {ownAmount === null ? 'n.d.' : `${formatNumber(ownAmount)} ${unit}`}
          </span>
        )}
      </span>
      {!result.coveredElsewhere && (
        <div class="meter">
          <div class="meter-fill" style={{ width: `${percent}%` }} />
          <div class="meter-share" style={{ width: `${percent * ownShare}%` }} />
        </div>
      )}
    </div>
  )
}

interface NutrientGroupProps {
  title: string
  hint: string
  results: NutrientResult[]
  highlight: Highlight | null
}

function NutrientGroup({ title, hint, results, highlight }: NutrientGroupProps) {
  if (results.length === 0) return null
  return (
    <>
      <h3 class="group-title">
        {title} <small>{hint}</small>
      </h3>
      <div class="nutrient-list">
        {results.map((result) => (
          <NutrientRow key={result.nutrient} result={result} highlight={highlight} />
        ))}
      </div>
    </>
  )
}

function percentage(ratio: number): number {
  return Math.round(ratio * 100)
}

const SCORE_VERDICTS: Record<ScoreTone, string> = {
  good: 'Bon',
  fair: 'Moyen',
  poor: 'Faible',
}

interface ScorePartProps {
  assessment: MealAssessment
  highlight: Highlight | null
}

function ScoreHead({ assessment, highlight }: ScorePartProps) {
  const score = Math.round(assessment.score)
  const tone = scoreTone(score)
  return (
    <header class={`label-head tone-${tone}`}>
      <p class="label-score" role="img" aria-label={`Score : ${score} sur 100`}>
        {score}
        <span class="label-scale">/100</span>
      </p>
      <div class="label-summary">
        <b class="label-verdict">{SCORE_VERDICTS[tone]}</b>
        {highlight ? (
          <ul class="label-facts">
            <li class="label-focus">{highlight.food.name}</li>
            <li>
              part de {formatDecimal(highlight.grams)} g ·{' '}
              {pinnedItemIndex.value === null ? (
                'cliquer sur i pour garder'
              ) : (
                <button
                  type="button"
                  class="label-release"
                  onClick={() => {
                    pinnedItemIndex.value = null
                  }}
                >
                  retirer ✕ (Échap)
                </button>
              )}
            </li>
          </ul>
        ) : (
          <ul class="label-facts">
            <li title="Repères à atteindre">Adéquation {percentage(assessment.adequacy)}/100</li>
            <li title="Plafonds à respecter">Modération {percentage(assessment.moderation)}/100</li>
          </ul>
        )}
      </div>
    </header>
  )
}

function EmptyHead() {
  return (
    <header class="label-head">
      <p class="label-score" aria-hidden="true">
        –
      </p>
      <div class="label-summary">
        <b class="label-verdict">Score du repas</b>
        <ul class="label-facts">
          <li>Il apparaîtra ici.</li>
        </ul>
      </div>
    </header>
  )
}

function ScoreDetails({ assessment, highlight }: ScorePartProps) {
  const { nutrients } = assessment
  const incompleteCount = nutrients.filter(
    (result) => result.missingFoodIds.length > 0 && !result.coveredElsewhere,
  ).length
  const uncovered = nutrients.filter(
    (result) => result.target.kind === 'atLeast' && !result.coveredElsewhere && result.actual === 0,
  )
  return (
    <>
      <ul class="score-facts">
        <li>
          Énergie : {formatNumber(assessment.totals.energy)} kcal (cible ≈{' '}
          {formatNumber(assessment.energyTargetKcal)})
        </li>
        <li>
          Sucres totaux : {assessment.missing.sugars && 'au moins '}
          {formatNumber(assessment.totals.sugars)} g (non notés)
        </li>
        {incompleteCount > 0 && (
          <li class="warning-text">
            Données partielles pour {incompleteCount} nutriment
            {incompleteCount > 1 && 's'}
          </li>
        )}
      </ul>
      <p class="hint">
        Indice indicatif, non validé cliniquement. Score = adéquation × modération, chaque repère
        journalier étant divisé par le diviseur du repas.{' '}
        <a href={routeHref('methode')}>Méthode et sources</a>
      </p>
      {uncovered.length > 0 && (
        <p class="hint">
          Aucun apport dans ce repas : {uncovered.map((result) => NUTRIENTS[result.nutrient].label).join(', ')}.
          Si vous les couvrez autrement (complément, aliments enrichis, soleil pour la vitamine D),
          indiquez-le dans les <a href={routeHref('reglages')}>réglages</a>.
        </p>
      )}
      <NutrientGroup
        title="À atteindre"
        hint="comptent dans l'adéquation"
        highlight={highlight}
        results={nutrients.filter((result) => result.target.kind === 'atLeast')}
      />
      <NutrientGroup
        title="À équilibrer"
        hint="minimum dans l'adéquation, maximum dans la modération"
        highlight={highlight}
        results={nutrients.filter((result) => result.target.kind === 'between')}
      />
      <NutrientGroup
        title="À limiter"
        hint="comptent dans la modération"
        highlight={highlight}
        results={nutrients.filter((result) => result.target.kind === 'atMost')}
      />
    </>
  )
}

type CopyStatus = 'idle' | 'copied' | 'failed'

const COPY_LABELS: Record<CopyStatus, string> = {
  idle: 'Copier pour partager',
  copied: 'Copié',
  failed: 'Copie impossible',
}

const COPY_STATUS_DURATION_MS = 2500

export function MealScore() {
  const name = draftName.value
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')
  const hasItems = draftItems.value.length > 0
  const highlight = currentHighlight()
  const isPinned = pinnedItemIndex.value !== null
  useEffect(() => {
    if (!isPinned) return
    const releaseOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') pinnedItemIndex.value = null
    }
    addEventListener('keydown', releaseOnEscape)
    return () => removeEventListener('keydown', releaseOnEscape)
  }, [isPinned])
  const copy = async () => {
    const text = mealShareText({
      name,
      items: draftItems.value,
      assessment: draftAssessment.value,
      link: `${location.origin}${location.pathname}${routeHref('repas')}?${SHARE_PARAMETER}=${encodeSharedMeal({ name, items: draftItems.value })}`,
    })
    try {
      await navigator.clipboard.writeText(text)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
    setTimeout(() => setCopyStatus('idle'), COPY_STATUS_DURATION_MS)
  }
  const save = () => {
    if (!saveDraft(name)) return
    draftName.value = ''
    navigate('historique')
  }
  return (
    <section class={`label${highlight ? ' label-highlighting' : ''}`} aria-label="Score du repas">
      {hasItems ? <ScoreHead assessment={draftAssessment.value} highlight={highlight} /> : <EmptyHead />}
      <div class="label-body">
        {hasItems && <ScoreDetails assessment={draftAssessment.value} highlight={highlight} />}
        <div class="toolbar toolbar-spaced">
          <input
            placeholder="Nom du repas (optionnel)"
            aria-label="Nom du repas"
            value={name}
            onInput={(event) => {
              draftName.value = event.currentTarget.value
            }}
          />
          <button type="button" class="button" disabled={!hasItems} onClick={save}>
            Enregistrer
          </button>
          <button type="button" class="button button-ghost" onClick={clearDraft}>
            Vider
          </button>
        </div>
        <button
          type="button"
          class="button button-ghost button-wide"
          disabled={!hasItems}
          onClick={copy}
        >
          <span role="status">{COPY_LABELS[copyStatus]}</span>
        </button>
      </div>
    </section>
  )
}

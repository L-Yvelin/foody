import { FOOD_TABLE, FOODS } from '../../data/foods.generated'
import { ENERGY_TOLERANCE, dailyGoals, type NutrientGoal } from '../../domain/goals'
import { MISSING_DATA_MINIMUM_WEIGHT_SHARE } from '../../domain/meal'
import { NUTRIENTS, NUTRIENT_KEYS } from '../../domain/nutrients'
import { PROFILES } from '../../domain/settings'
import {
  REFERENCE_KINDS,
  SOURCES,
  SOURCES_CONSULTED_ON,
  type GoalReference,
} from '../../domain/sources'
import type { Target } from '../../domain/target'
import { formatInteger, formatNumber } from '../../format'
import { FoodSourceNote } from '../foods/food-source-note'
import { routeHref } from '../../state/router'
import { settings } from '../../state/store'

function targetBounds(target: Target): string {
  switch (target.kind) {
    case 'atLeast':
      return `au moins ${formatNumber(target.amount)}`
    case 'atMost':
      return `au plus ${formatNumber(target.amount)}`
    case 'between':
      return `${formatNumber(target.min)} à ${formatNumber(target.max)}`
  }
}

function goalText(goal: NutrientGoal): string {
  const unit =
    goal.measure === 'energyShare' ? "% de l'énergie" : `${NUTRIENTS[goal.nutrient].unit}/j`
  return `${targetBounds(goal.target)} ${unit}`
}

function ReferenceCell({ reference }: { reference: GoalReference }) {
  const source = reference.source && SOURCES[reference.source]
  return (
    <>
      {source && (
        <a href={source.url} target="_blank" rel="noreferrer">
          {source.short}
        </a>
      )}
      {reference.locator && `, ${reference.locator}`}
      {reference.note && (
        <>
          {source && <br />}
          <small>{reference.note}</small>
        </>
      )}
    </>
  )
}

const FOODS_OUTSIDE_CIQUAL = FOODS.filter((food) => food.source.kind !== 'ciqual')
const CIQUAL_FOOD_COUNT = FOODS.length - FOODS_OUTSIDE_CIQUAL.length

function FoodDataSection() {
  return (
    <section class="card prose">
      <h2>1. Composition des aliments</h2>
      <p>
        Les valeurs nutritionnelles proviennent de la{' '}
        <a href={SOURCES.ciqual2025.url} target="_blank" rel="noreferrer">
          {FOOD_TABLE.title}
        </a>{' '}
        de l'Anses, version {FOOD_TABLE.version}, pour {CIQUAL_FOOD_COUNT} des {FOODS.length}{' '}
        aliments proposés, choisis parmi les {formatInteger(FOOD_TABLE.foodCount)} de la table.
        Les {FOODS_OUTSIDE_CIQUAL.length} autres, absents de la table, sont décrits à la fin de cette section. Chaque aliment Ciqual conserve son code Ciqual et un lien vers sa fiche officielle, où figurent aussi les
        valeurs minimales et maximales et le code de confiance de chaque donnée (voir{' '}
        <a href={routeHref('aliments')}>Aliments</a>).
      </p>
      <p>
        L'extraction est automatisée et reproductible : le script{' '}
        <code>scripts/import-foods.mjs</code> du dépôt lit le fichier officiel, dont il vérifie
        l'empreinte MD5 (<code>{FOOD_TABLE.md5}</code>). Aucune valeur Ciqual n'est saisie à la
        main.
      </p>
      <div class="table-scroll">
      <table class="data-table">
        <thead>
          <tr>
            <th scope="col">Nutriment</th>
            <th scope="col">Définition retenue</th>
            <th scope="col">Unité</th>
          </tr>
        </thead>
        <tbody>
          {NUTRIENT_KEYS.map((key) => (
            <tr key={key}>
              <th scope="row">{NUTRIENTS[key].label}</th>
              <td>{NUTRIENTS[key].definition}</td>
              <td>{NUTRIENTS[key].unit}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <h3>Règles de conversion</h3>
      <ul>
        <li>
          <b>Valeur absente</b> (« - » dans la table) : affichée « n.d. ». Elle compte pour zéro
          dans les totaux, le nutriment concerné est signalé dans le repas et son total est alors
          un minimum. Le signalement est omis quand l'aliment pèse moins de{' '}
          {MISSING_DATA_MINIMUM_WEIGHT_SHARE * 100} % du repas, une pincée de sel par exemple.
        </li>
        <li>
          <b>« traces »</b> : comptées pour zéro.
        </li>
        <li>
          <b>« &lt; x »</b> (sous le seuil de quantification) : la vraie valeur est quelque part
          entre 0 et x. Le calcul retient le cas défavorable : 0 pour un repère à atteindre, x pour
          un plafond à respecter. Compter x ÷ 2 inventerait des apports quand le seuil est élevé :
          la carotte, par exemple, afficherait 150 mg d'EPA et de DHA pour 100 g.
        </li>
        <li>
          <b>Vitamine A</b> : recalculée en équivalents rétinol selon la convention de l'EFSA (1 µg
          ER = 1 µg de rétinol = 6 µg de β-carotène ; EFSA 2017, tableau 9, note c), à partir des
          colonnes « Rétinol » et « Beta-Carotène ». La colonne « Activité vitaminique A » de
          Ciqual n'est pas utilisée : ses valeurs correspondent à un facteur 12 pour le β-carotène
          et ne seraient pas comparables au repère EFSA. Les autres caroténoïdes provitaminiques ne
          figurent pas dans la table et ne sont pas comptés. Le rétinol non quantifié est considéré
          comme nul, les aliments étant tous végétaux.
        </li>
        <li>
          <b>Folates</b> : colonne « équivalents folates alimentaires » quand elle est renseignée,
          sinon « folates totaux » ou « folates intrinsèques », avec 1 µg = 1 µg EFA. C'est exact
          sans enrichissement en acide folique, et un minimum pour un produit enrichi.
        </li>
        <li>
          <b>Protéines</b> : azote × 6,25, la convention sur laquelle repose le repère de l'EFSA
          (2017, p. 18).
        </li>
        <li>
          <b>Parts de l'énergie</b> : calculées avec 4 kcal/g pour les glucides et 9 kcal/g pour
          les lipides et les acides gras, rapportés à l'énergie Ciqual du repas. Les repères en
          acides linoléique et α-linolénique, publiés en pourcentage de l'énergie, sont convertis
          en grammes à partir de l'énergie journalière visée.
        </li>
        <li>
          <b>Sec, cru ou cuit</b> : chaque valeur vaut pour l'état indiqué dans le nom de
          l'aliment, qui est celui dans lequel il faut le peser. « Sec » désigne un aliment de
          placard pesé avant cuisson (riz, pâtes, lentilles), « cru » un aliment frais non cuit,
          « cuit » l'aliment tel qu'il est dans l'assiette. Pour un aliment mangé cuit, la ligne
          « cuit » est la plus fidèle. La ligne « sec » ou « cru » reste utilisable quand on pèse
          avant cuisson, mais elle ne déduit pas ce que la cuisson détruit ou laisse dans l'eau :
          dans la table Ciqual, 100 g de brocoli passent de 91 mg de vitamine C crus à 18 mg cuits
          à l'eau, et de 321 à 90 mg de potassium. L'écart est moindre quand le liquide de cuisson
          est consommé, comme dans une sauce ou une soupe.
        </li>
        <li>
          <b>Portions proposées</b> : simples raccourcis de saisie, sans valeur de recommandation.
        </li>
      </ul>
      <h3>Aliments absents de la table Ciqual</h3>
      <p>
        Un aliment que la table ne décrit pas peut être ajouté de deux façons, signalées sur sa
        fiche et dans la liste ci-dessous.
      </p>
      <ul>
        <li>
          <b>Autre source citée.</b> Les valeurs viennent d'une autre table de composition, ici{' '}
          <a href={SOURCES.usdaSrLegacy.url} target="_blank" rel="noreferrer">
            {SOURCES.usdaSrLegacy.short}
          </a>
          , converties par <code>scripts/usda-food.mjs</code> : glucides = « carbohydrate, by
          difference » moins les fibres, pour retrouver les glucides disponibles de Ciqual ; sel =
          sodium × 2,5 ; vitamine A = rétinol + 2 × (RAE − rétinol), ce qui ramène les caroténoïdes
          au facteur 6 de l'EFSA ; folates en équivalents alimentaires ; EPA et DHA additionnés.
          L'énergie et les protéines sont reprises telles quelles : l'USDA applique des
          coefficients propres à chaque aliment (5,71 pour l'azote du soja au lieu de 6,25), ce qui
          donne des protéines de soja inférieures d'environ 9 % à la convention Ciqual. Cette table
          ne donne pas l'iode. Les produits du commerce y reflètent le marché américain. Les
          yaourts au lait de coco et au lait d'amande viennent de la base{' '}
          <a href={SOURCES.usdaFndds.url} target="_blank" rel="noreferrer">
            {SOURCES.usdaFndds.short}
          </a>
          , convertie de la même façon : ses valeurs sont estimées par l'USDA pour son enquête
          alimentaire, à partir de recettes et d'aliments proches, et non mesurées sur le produit.
          Elles décrivent des yaourts sucrés et enrichis en calcium, vitamine B12 et vitamine D,
          ce qui n'est pas le cas de tous les produits vendus en France.
        </li>
        <li>
          <b>Recette calculée.</b> Pour une préparation maison faite d'un aliment et d'eau, comme
          un tofu de lentilles, chaque valeur est celle des ingrédients rapportée au poids fini de
          la recette citée. C'est une estimation : elle ignore les pertes de vitamines à la cuisson
          et ce qui part avec l'eau de trempage, et elle dépend de la quantité d'eau réellement
          évaporée. Peser son propre bloc permet de la corriger.
        </li>
      </ul>
      <details>
        <summary>
          Les {FOODS_OUTSIDE_CIQUAL.length} aliments concernés et leur source
        </summary>
        <ul>
          {FOODS_OUTSIDE_CIQUAL.map((food) => (
            <li key={food.id}>
              <b>{food.name}</b> : <FoodSourceNote food={food} />
            </li>
          ))}
        </ul>
      </details>
    </section>
  )
}

function ReferenceSection() {
  const goals = dailyGoals(settings.value)
  return (
    <section class="card prose">
      <h2>2. Repères nutritionnels</h2>
      <p>
        Les repères sont les valeurs nutritionnelles de référence de l'Autorité européenne de
        sécurité des aliments (EFSA) pour l'adulte, lues dans son rapport de synthèse de 2017. Deux
        plafonds que ce rapport ne chiffre pas viennent de lignes directrices de l'OMS : le sel (le
        sodium n'y était pas encore évalué) et les acides gras saturés. L'énergie et, si vous
        l'avez modifiée, la cible en protéines sont vos propres réglages. Le tableau reflète vos{' '}
        <a href={routeHref('reglages')}>réglages</a> actuels (profil :{' '}
        {PROFILES[settings.value.profile].toLowerCase()}).
      </p>
      <div class="table-scroll">
      <table class="data-table data-table-wide">
        <thead>
          <tr>
            <th scope="col">Nutriment</th>
            <th scope="col">Repère journalier</th>
            <th scope="col">Type</th>
            <th scope="col">Source</th>
          </tr>
        </thead>
        <tbody>
          {goals.map((goal) => (
            <tr key={goal.nutrient}>
              <th scope="row">{NUTRIENTS[goal.nutrient].label}</th>
              <td>{goalText(goal)}</td>
              <td>{REFERENCE_KINDS[goal.reference.kind].label}</td>
              <td>
                <ReferenceCell reference={goal.reference} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <dl>
        {Object.values(REFERENCE_KINDS).map((kind) => (
          <div key={kind.label}>
            <dt>{kind.label}</dt>
            <dd>{kind.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function ScoreSection() {
  const tolerance = ENERGY_TOLERANCE * 100
  return (
    <section class="card prose">
      <h2>3. Calcul du score</h2>
      <p>
        La structure reprend celle de l'indice PANDiet (
        <a href={SOURCES.pandiet2012.url} target="_blank" rel="noreferrer">
          {SOURCES.pandiet2012.short}
        </a>
        ), conçu pour évaluer une alimentation à partir de repères nutritionnels : un sous-score
        d'adéquation pour ce qu'il faut atteindre, un sous-score de modération pour ce qu'il faut
        limiter, et un poids égal pour chaque nutriment faute de base scientifique pour les
        hiérarchiser. Elle est simplifiée pour s'appliquer à un repas.
      </p>
      <ol>
        <li>
          Les apports du repas sont la somme, pour chaque aliment, de sa valeur pour 100 g
          multipliée par la quantité saisie.
        </li>
        <li>
          Le repère du repas est le repère journalier divisé par le diviseur choisi dans les
          réglages (2 : le repas doit couvrir la moitié de la journée). Il ne dépend pas de ce qui
          est saisi. Les repères en pourcentage de l'énergie s'appliquent à l'énergie du repas.
        </li>
        <li>
          <b>Adéquation</b> : pour chaque repère à atteindre, apport ÷ repère, plafonné à 1.
          L'adéquation est la moyenne de ces notes.
        </li>
        <li>
          <b>Modération</b> : pour chaque plafond, 1 tant qu'il est respecté, puis une baisse
          linéaire jusqu'à 0 au double du plafond. La modération est la moyenne de ces notes.
        </li>
        <li>
          Un intervalle (énergie à ± {tolerance} % de la cible, glucides, lipides) compte deux
          fois : sa borne basse dans l'adéquation, sa borne haute dans la modération.
        </li>
        <li>
          Un nutriment déclaré « couvert en dehors des repas » dans les réglages sort du calcul.
          La vitamine B12 l'est par défaut : c'est une hypothèse de l'application, fondée sur son
          absence des aliments végétaux non enrichis (
          <a href={SOURCES.anses2025Vegetarian.url} target="_blank" rel="noreferrer">
            {SOURCES.anses2025Vegetarian.short}
          </a>
          ), que chacun peut décocher.
        </li>
        <li>Score = adéquation × modération × 100.</li>
      </ol>
      <p>
        Les suggestions essaient deux sortes de changements sur le repas saisi : ajouter un aliment
        absent, à celle de ses portions qui rapporte le plus, et modifier la quantité d'un aliment
        présent, à la hausse comme à la baisse. Chaque piste est notée par le gain de score
        obtenu, puis rangée sous le repère qu'elle améliore le plus, qu'il s'agisse d'un manque ou
        d'un plafond dépassé. Les repères sont présentés du gain le plus fort au plus faible ; un
        repère qu'aucune piste n'améliore en premier n'apparaît pas.
      </p>
      <h3>Choix de conception</h3>
      <p>
        Les repères sont publiés ; leur combinaison en une note reste un choix de cette
        application, qui n'a pas été validé. Écarts assumés par rapport à PANDiet : celui-ci
        estime une probabilité d'adéquation sur plusieurs jours, ce qu'un repas isolé ne permet
        pas, d'où de simples ratios ; et il fait la moyenne des deux sous-scores, alors qu'ils sont
        ici multipliés pour qu'un repas vide obtienne 0 et non 50. Sont arbitraires : la forme
        linéaire des notes, la tolérance de ± {tolerance} % sur l'énergie et le fait de demander à
        un seul repas sa part exacte de chaque repère journalier.
      </p>
    </section>
  )
}

function LimitsSection() {
  return (
    <section class="card prose">
      <h2>4. Limites</h2>
      <ul>
        <li>
          Ce score est un indice indicatif. Il n'a été validé par aucune étude et ne remplace pas
          l'avis d'un médecin ou d'un diététicien.
        </li>
        <li>
          Les repères valent pour des adultes en bonne santé, sur la journée et dans la durée. Un
          repas isolé n'a pas à les couvrir tous.
        </li>
        <li>
          Les limites supérieures de sécurité ne sont pas vérifiées : un apport très élevé, par
          exemple en iode, ne fait pas baisser le score.
        </li>
        <li>
          Les nutriments déclarés couverts par un complément sont crus sur parole, sans contrôle de
          la dose. C'est aussi vrai de la vitamine B12, cochée par défaut : sans complément ni
          aliment enrichi, le score surestime le repas.
        </li>
        <li>
          Le repère en vitamine D suppose une synthèse cutanée minimale (EFSA 2017, tableau 9,
          note f) ; il surestime le besoin alimentaire d'une personne régulièrement exposée au
          soleil.
        </li>
        <li>
          L'absorption réelle des nutriments n'est pas modélisée, sauf pour le zinc par le niveau
          de phytates. Le repère en fer de la femme non ménopausée, par exemple, suppose une
          absorption de 18 % (EFSA 2017, p. 32).
        </li>
        <li>
          Les sucres ne sont pas notés : la table donne les sucres totaux et le rapport EFSA ne
          fixe pas de repère chiffré pour eux.
        </li>
        <li>
          Les valeurs Ciqual sont des moyennes. Un produit donné peut s'en écarter selon la
          variété, la marque ou la cuisson, en particulier pour les produits enrichis.
        </li>
        <li>
          Les aliments hors Ciqual mêlent deux conventions de mesure et, pour les recettes
          calculées, une estimation. Leurs valeurs sont moins comparables entre elles que celles
          d'une table unique.
        </li>
        <li>
          Le repère en calcium retenu est celui de l'adulte de 25 ans et plus (950 mg par jour) ;
          il est de 1 000 mg entre 18 et 24 ans.
        </li>
      </ul>
    </section>
  )
}

function BibliographySection() {
  return (
    <section class="card prose">
      <h2>5. Références</h2>
      <ul>
        {Object.values(SOURCES).map((source) => (
          <li key={source.url}>
            {source.citation}{' '}
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.url}
            </a>
          </li>
        ))}
      </ul>
      <p class="hint">
        Sources consultées le {SOURCES_CONSULTED_ON}. Les valeurs EFSA ont été lues dans le rapport
        lui-même, comme la fourchette de l'ISSN et la construction de PANDiet dans leurs articles. Les deux plafonds de l'OMS sont repris tels que l'OMS les énonce dans les
        communiqués accompagnant ces lignes directrices. Les données Ciqual sont réutilisées sous
        Licence Ouverte 2.0 et converties comme décrit plus haut.
      </p>
    </section>
  )
}

export function MethodView() {
  return (
    <>
      <FoodDataSection />
      <ReferenceSection />
      <ScoreSection />
      <LimitsSection />
      <BibliographySection />
    </>
  )
}

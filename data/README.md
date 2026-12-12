# Données alimentaires

Ce dossier décide **quels aliments** l'application propose. Ajouter un aliment, c'est ajouter **une ligne** dans un fichier. Chaque aliment a exactement une origine :

| Origine | Clé | Quand l'utiliser |
| --- | --- | --- |
| Table Ciqual | `ciqualCode` | Toujours, si l'aliment figure dans la [table Ciqual 2025](https://doi.org/10.57745/RDMHWY) de l'Anses. L'import recopie les valeurs officielles, rien n'est saisi. |
| Recette calculée | `recipe` | Une préparation maison faite d'aliments déjà présents et d'eau : tofu de lentilles, par exemple. Les valeurs sont calculées à partir des ingrédients. |
| Autre source | `custom` | Un aliment absent de Ciqual, décrit par une autre source publiée : edamame, haricots noirs. Les valeurs sont écrites dans le fichier, avec la source. |

## Organisation

```text
data/foods/
  01-cereales-et-feculents.json
  02-legumineuses.json
  03-soja-et-proteines-vegetales.json
  04-legumes.json
  05-fruits.json
  06-oleagineux-et-graines.json
  07-boissons-et-alternatives-vegetales.json
  08-huiles-et-matieres-grasses.json
  09-condiments-et-divers.json
```

Un fichier par catégorie. Le préfixe numérique fixe l'ordre des catégories dans l'application, et l'ordre des lignes fixe l'ordre des aliments. Pour créer une catégorie, il suffit d'ajouter un fichier.

```json
{
  "category": "Légumineuses",
  "foods": [
    {"id": "lentilles-vertes-seches", "number": 52, "ciqualCode": 20585, "name": "Lentilles vertes (sèches)", "portions": [50, 75, 100]},
    {"id": "pain-complet", "number": 30, "ciqualCode": 7110, "name": "Pain complet", "portions": [{"label": "1 tranche", "grams": 40}, 80, 120]}
  ]
}
```

| Champ | Rôle |
| --- | --- |
| `id` | Identifiant stable, en minuscules sans accents, mots séparés par des tirets. Les repas enregistrés par les utilisateurs y font référence : **ne jamais le modifier ni le réutiliser**. |
| `number` | Numéro entier unique de l'aliment. Les liens de partage l'utilisent à la place de l'identifiant, pour rester courts : **ne jamais le modifier ni le réutiliser**, même après la suppression d'un aliment. Pour un nouvel aliment, prendre le « prochain "number" libre » qu'affiche `npm run import:foods`. |
| `name` | Nom affiché. Il précise entre parenthèses l'état dans lequel l'aliment se pèse : « sec » pour un aliment de placard avant cuisson (riz, pâtes, lentilles), « cru » pour un aliment frais non cuit, « cuit », « en conserve ». |
| `portions` | Raccourcis de quantité, du plus petit au plus grand. Un nombre est un poids en grammes ; `{"label": "1 c.s.", "grams": 10}` lui donne un libellé. La **deuxième** portion est la portion usuelle, celle qu'utilisent l'ajout rapide et les suggestions. |

## Ajouter un aliment de la table Ciqual

La ligne porte `"ciqualCode"`, le code de l'aliment dans la table (`alim_code`).

1. Chercher son code dans la table :

   ```shell
   npm run ciqual:search -- lentille corail
   ```

   La commande affiche le code, le nom officiel et les nutriments du score absents de la table pour cet aliment. Le premier lancement télécharge la table dans `.cache/` et vérifie son empreinte MD5. Le site [ciqual.anses.fr](https://ciqual.anses.fr) donne les mêmes codes.

2. Ajouter une ligne dans le fichier de la catégorie.

3. Régénérer les données et lancer les tests :

   ```shell
   npm run import:foods
   ```

   ```shell
   npm test
   ```

4. Proposer dans le même commit le fichier de `data/foods/` et `src/data/foods.generated.ts`.

L'import refuse, avec un message qui nomme le fichier et l'aliment : un identifiant, un code ou un nom en double, un code absent de la table, un aliment sans énergie, des portions mal rangées, une clé inconnue, une origine absente ou en double, une source sans adresse.

## Ajouter une recette calculée

```json
{"id": "tofu-de-lentilles-corail", "number": 92, "name": "Tofu de lentilles corail (maison)", "portions": [100, 150, 225], "recipe": {"ingredients": [{"food": "lentilles-corail-seches", "grams": 141}], "yieldGrams": 907, "source": "Power Hungry (Camilla Saulsbury), « Mind-Blowing Red Lentil Tofu »", "url": "https://www.powerhungry.com/2021/12/mind-blowing-red-lentil-tofu/"}}
```

- `ingredients` : des aliments de `data/foods` désignés par leur `id`, avec leur poids dans la recette. Un ingrédient ne peut pas être lui-même une recette. L'eau ne se déclare pas.
- `yieldGrams` : le poids du produit fini. Tout ce qui n'est pas ingrédient est compté comme de l'eau.
- `source` et `url` : la recette dont viennent les proportions et le poids fini.

Chaque valeur pour 100 g vaut : somme des apports des ingrédients ÷ poids fini × 100. Si une valeur manque pour un ingrédient, elle manque pour la recette.

C'est une estimation, et la fiche de l'aliment le dit : le calcul ignore les pertes de vitamines à la cuisson et ce qui part avec une eau de trempage jetée. Il ne convient donc pas à une préparation où l'on retire une partie de l'aliment : un tofu de soja, dont on écarte l'okara et le petit-lait, ou un tofu de légumineuses filtré. Pour ceux-là, il faut une valeur mesurée.

Le poids fini dépend de l'eau évaporée. Si vous pesez votre propre bloc, corrigez `yieldGrams` : c'est le seul chiffre à changer.

## Ajouter un aliment d'une autre source

```json
{"id": "edamame-cuit", "number": 89, "name": "Edamame (surgelé, cuit)", "portions": [50, 100, 150], "custom": {"source": "USDA FoodData Central, SR Legacy : « Edamame, frozen, prepared » (FDC 168411)", "url": "https://fdc.nal.usda.gov/food-details/168411/nutrients", "per100g": {"energy": 121, "protein": 11.9, "carbs": 3.71}}}
```

- `source` et `url` sont obligatoires et s'affichent sur la fiche de l'aliment. La source doit être publiée et vérifiable : une table de composition nationale, pas un blog ni une application.
- `per100g` reprend les clés et les unités de [nutrients.ts](../src/domain/nutrients.ts). Seule `energy` est obligatoire. Une valeur inconnue s'omet : elle sera affichée « n.d. ». Ne jamais écrire 0 pour une valeur inconnue.
- Attention aux conventions : les glucides s'entendent **hors fibres**, le sel vaut sodium × 2,5, la vitamine A est en équivalents rétinol avec 6 µg de β-carotène pour 1 µg.

Pour [FoodData Central](https://fdc.nal.usda.gov/) de l'USDA, la conversion est automatique :

```shell
npm run usda:food -- 168411
```

La commande affiche la ligne prête à coller, où il reste à choisir `id`, `name` et `portions`. Elle interroge l'API de l'USDA ; la clé de démonstration est limitée à quelques requêtes par heure, une clé gratuite se passe par la variable `FDC_API_KEY`. La page « Méthode et sources » de l'application décrit les conversions appliquées.

## Choisir la bonne ligne Ciqual

- **Végétal uniquement.** Pour les produits transformés, préférer les lignes marquées « convient aux véganes ou végétaliens » et écarter celles qui disent le contraire.
- **L'état compte.** 100 g de lentilles sèches et 100 g de lentilles cuites n'ont rien à voir. Quand les deux existent, proposer les deux, avec l'état dans le nom.
- **Préférer les lignes complètes.** À aliment équivalent, choisir celle qui a le moins de valeurs absentes : une valeur absente compte pour zéro dans le score et s'affiche comme « donnée partielle ». L'import liste les aliments qui en ont plus de quatre.
- **Les lignes « aliment moyen »** sont des moyennes calculées par l'Anses. Elles conviennent quand aucune ligne précise n'existe.
- **Un produit du commerce est une moyenne de marché.** La recette d'une marque donnée peut s'en écarter.
- **Pas d'aliment très concentré en un nutriment à risque.** Le score ne vérifie pas les limites supérieures de sécurité ; c'est pourquoi les algues très riches en iode, comme le kombu, ne sont pas proposées.

## Retirer un aliment

Supprimer sa ligne ne suffit pas : des repas enregistrés et des liens partagés le désignent encore par son `id` et son `number`. Pour qu'aucun nouvel aliment ne reprenne l'un ou l'autre, les inscrire dans [retired-foods.json](retired-foods.json) :

```json
[
  {"id": "ancien-aliment", "number": 42}
]
```

L'import refuse ensuite tout aliment qui réutiliserait cet identifiant ou ce numéro, et le « prochain "number" libre » en tient compte. Un repas ou un lien qui contenait l'aliment retiré s'ouvre sans lui.

## Ce qu'il ne faut pas faire

- Modifier `src/data/foods.generated.ts` à la main : il est écrasé à chaque import.
- Utiliser `custom` pour un aliment que Ciqual décrit déjà, ou y saisir une valeur relevée sur un emballage, un blog ou une application.
- Renommer un `id` existant. Pour corriger un nom, changer `name`.

## Licence des données

Table Ciqual 2025, Anses, [Licence Ouverte Etalab 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Les données de l'USDA sont dans le domaine public. La citation complète et les règles de conversion figurent dans la page « Méthode et sources » de l'application.

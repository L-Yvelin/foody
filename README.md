# foody

Foody is a vegan nutrition score: compose a vegan meal, get an indicative nutrition score out of 100 and suggestions for what to add. Everything runs in the browser and is stored in `localStorage`; there is no backend.

The score is a heuristic. It has not been validated and is not medical advice. The in-app page "Méthode et sources" documents every value, rule and limitation.

## Data and sources

| What | Source |
| --- | --- |
| Food composition | Anses, *Table de composition nutritionnelle des aliments Ciqual 2025*, [doi:10.57745/RDMHWY](https://doi.org/10.57745/RDMHWY), Licence Ouverte Etalab 2.0 |
| Foods missing from Ciqual | USDA, *FoodData Central*, SR Legacy release, public domain; each such food names its record |
| Reference intakes | EFSA, 2017. *Dietary reference values for nutrients: Summary report*, [doi:10.2903/sp.efsa.2017.e15121](https://doi.org/10.2903/sp.efsa.2017.e15121) |
| Salt ceiling | WHO, 2012. *Guideline: sodium intake for adults and children* |
| Saturated fat ceiling | WHO, 2023. *Saturated fatty acid and trans-fatty acid intake for adults and children* |
| Sport protein range | Jäger et al., 2017. *ISSN Position Stand: protein and exercise*, [doi:10.1186/s12970-017-0177-8](https://doi.org/10.1186/s12970-017-0177-8) |
| Score structure | Verger et al., 2012. *PANDiet*, [doi:10.1371/journal.pone.0042155](https://doi.org/10.1371/journal.pone.0042155) |

The score is adequacy × moderation. Adequacy is the mean of intake ÷ reference (capped at 1) over the references to reach; moderation is the mean of the ceiling ratings. Each daily reference is divided by the meal divisor. Nutrients the user declares as covered outside meals (supplements, sun for vitamin D) are left out; vitamin B12 is declared covered by default, since unfortified plant foods provide none.

No Ciqual value is typed by hand:

- `data/foods/` holds one JSON file per category. Each line is a food offered in the app: a stable id, a display name, portion shortcuts and one origin. The origin is a Ciqual food code, a recipe computed from other foods (homemade legume tofu), or values from another published source with its citation (foods Ciqual lacks, such as edamame).
- `npm run import:foods` validates those files, downloads the official spreadsheet into `.cache/` (or reads the path given as argument or in `CIQUAL_XLSX`), checks its MD5 against the one published by the repository, and regenerates `src/data/foods.generated.ts`.
- `npm run ciqual:search -- <words>` looks a food up in the table and prints its code and the scored nutrients the table lacks for it.
- `npm run usda:food -- <FDC id>` converts a USDA FoodData Central record to the app's units and prints the line to paste.
- Missing values stay `null` and are surfaced in the interface. A value below the quantification limit is stored as that limit and counted as 0 towards a reference to reach, and as the limit against a ceiling.
- Each reference intake in `src/domain/goals.ts` carries its source, table and page.

To add a food, follow [data/README.md](data/README.md): find its Ciqual code, or describe a recipe or another source, add one line to the category file and run the import.

## Develop

```shell
npm install
npm run dev
```

| Script                  | What it does                                    |
| ----------------------- | ----------------------------------------------- |
| `npm run dev`           | dev server with hot reload                      |
| `npm test`              | unit tests (Vitest)                             |
| `npm run typecheck`     | TypeScript in strict mode                       |
| `npm run build`         | static site in `dist/`                          |
| `npm run preview`       | serve the built `dist/` locally                 |
| `npm run import:foods`  | regenerate the food data from `data/foods`      |
| `npm run ciqual:search` | find a food and its code in the Ciqual table    |
| `npm run usda:food`     | convert a USDA FoodData Central record          |

## Architecture

Vite, TypeScript and Preact. The build output is plain static files with relative asset paths, so it works from any sub-path.

```text
data/foods/         which foods the app offers, one file per category (see data/README.md)
scripts/            food import, Ciqual search, USDA conversion
src/
  data/             food values per 100 g, generated from data/foods
  domain/           pure logic, no DOM: nutrients, sources, goals, targets, scoring, suggestions, settings
  storage/          localStorage access, validation of stored data, backup import and export
  state/            signals holding settings, the draft meal and saved meals, plus the hash router
  ui/               Preact components, one folder per screen
  styles/           design tokens, base element styles, component styles
```

Dependencies point one way: `ui` → `state` → `storage` → `domain` → `data`. The scoring rules live in `domain/goals.ts` (daily reference intakes with their citations) and `domain/scoring.ts` (how a meal is rated against them).

Screens are addressed by hash (`#/repas`, `#/historique`, `#/aliments`, `#/reglages`, `#/methode`), so deep links and the back button work on a static host without rewrite rules.

## Deploy

`.github/workflows/deploy.yml` typechecks, tests, builds and publishes `dist/` to GitHub Pages on every push to `main`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions** once.

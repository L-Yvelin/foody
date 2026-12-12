import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
export const foodsDirectory = resolve(root, 'data/foods')
export const retiredFoodsFile = resolve(root, 'data/retired-foods.json')
export const generatedFile = resolve(root, 'src/data/foods.generated.ts')

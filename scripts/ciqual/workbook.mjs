import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { strFromU8, unzipSync } from 'fflate'
import { root } from './paths.mjs'

export const TABLE = {
  title: 'Table de composition nutritionnelle des aliments Ciqual 2025',
  version: '2025 (fichier du 03/11/2025, publié le 19/11/2025)',
  doi: '10.57745/RDMHWY',
  fileName: 'Table Ciqual 2025_FR_2025_11_03.xlsx',
  downloadUrl: 'https://entrepot.recherche.data.gouv.fr/api/access/datafile/666260',
  md5: '0d9758ce23f3f13dd63a005bc1bb4f2c',
}

async function loadWorkbook(pathArgument) {
  const path = pathArgument ? resolve(pathArgument) : resolve(root, '.cache', TABLE.fileName)
  if (!existsSync(path)) {
    if (pathArgument) throw new Error(`Fichier introuvable : ${path}`)
    const response = await fetch(TABLE.downloadUrl)
    if (!response.ok) throw new Error(`Téléchargement impossible (${response.status})`)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, Buffer.from(await response.arrayBuffer()))
  }
  const bytes = readFileSync(path)
  const md5 = createHash('md5').update(bytes).digest('hex')
  if (md5 !== TABLE.md5) {
    throw new Error(`Empreinte MD5 inattendue pour ${path} : ${md5} (attendu ${TABLE.md5})`)
  }
  return unzipSync(bytes, {
    filter: (file) => file.name === 'xl/sharedStrings.xml' || file.name === 'xl/worksheets/sheet1.xml',
  })
}

function decodeXml(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, '&')
}

function textOf(xml) {
  return decodeXml([...xml.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((match) => match[1]).join(''))
}

function columnIndex(reference) {
  let index = 0
  for (const letter of reference.match(/^[A-Z]+/)[0]) {
    index = index * 26 + letter.charCodeAt(0) - 64
  }
  return index - 1
}

function readRows(workbook) {
  const sharedStrings = [
    ...strFromU8(workbook['xl/sharedStrings.xml']).matchAll(/<si>([\s\S]*?)<\/si>/g),
  ].map((match) => textOf(match[1]))
  const sheet = strFromU8(workbook['xl/worksheets/sheet1.xml'])
  return [...sheet.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((rowMatch) => {
    const cells = []
    for (const cell of rowMatch[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const reference = cell[1].match(/r="([A-Z]+\d+)"/)[1]
      const type = cell[1].match(/t="(\w+)"/)?.[1]
      const body = cell[2] ?? ''
      const raw = body.match(/<v>([^<]*)<\/v>/)?.[1]
      let value = ''
      if (type === 's' && raw !== undefined) value = sharedStrings[Number(raw)]
      else if (type === 'inlineStr') value = textOf(body)
      else if (raw !== undefined) value = decodeXml(raw)
      cells[columnIndex(reference)] = value.replace(/\s+/g, ' ').trim()
    }
    return cells
  })
}

export async function loadTable(pathArgument = process.env.CIQUAL_XLSX) {
  const [header, ...rows] = readRows(await loadWorkbook(pathArgument))
  const column = (name) => {
    const index = header.indexOf(name)
    if (index < 0) throw new Error(`Colonne absente de la table Ciqual : ${name}`)
    return index
  }
  const cell = (row, name) => row[column(name)]
  return {
    rows,
    cell,
    rowsByCode: new Map(rows.map((row) => [Number(cell(row, 'alim_code')), row])),
  }
}

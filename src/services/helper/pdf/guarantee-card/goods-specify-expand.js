// ขยายชื่อสินค้าตัวย่อ (product_name_en) บนใบรับประกัน เช่น "9K RING YG DI" → "9K Yellow Gold Ring with Diamond"

export const GOODS_SPECIFY_STYLES = { SHORT: 'short', WITH_GEMS: 'withGems', RAW: 'raw' }

const TYPE_WORDS = {
  RING: 'Ring',
  PENDANT: 'Pendant',
  EARRING: 'Earring',
  BRACELET: 'Bracelet',
  NECKLACE: 'Necklace',
  BANGLE: 'Bangle',
  STUD: 'Stud',
  CHAIN: 'Chain',
  CHARM: 'Charm',
  BROOCH: 'Brooch',
  EPENDANT: 'Earring & Pendant Set'
}

const TYPE_TYPOS = { NECKLACT: 'NECKLACE', EARRINGN: 'EARRING' }
const GLUED_GOLD_RE = /^([A-Z]+?)(YG|WG|PG|MG|NG|SV)$/
const TWO_TONE_WORD = { YG: 'Yellow', WG: 'White', PG: 'Pink' }


const EXTRA_WORDS = { FANCY: 'Fancy', STONE: 'Stone' }

const GOLD_FALLBACK = {
  WG: 'White Gold',
  YG: 'Yellow Gold',
  PG: 'Pink Gold',
  MG: 'White/Pink Gold',
  NG: 'Yellow/Pink Gold',
  SV: 'Silver'
}

const GEM_ALIAS_CODE = { D: 'DI', DIA: 'DI', R: 'RU', S: 'SA', E: 'EM', Y: 'YS' }

const GEM_FALLBACK = {
  DI: 'Diamond',
  RU: 'Ruby',
  SA: 'Sapphire',
  EM: 'Emerald',
  YS: 'Yellow Sapphire',
  PS: 'Pink Sapphire',
  MS: 'Moon Stone',
  MIX: 'Mixed Stones',
  BZ: 'Brown Zircon',
  CE: "Cat's Eye",
  WP: 'White Pearl',
  LQ: 'Lemon Quartz',
  TS: 'Tsavorite',
  PT: 'Pink Tourmaline',
  WT: 'White Topaz',
  TOUR: 'Tourmaline',
  BR: 'Brown Sapphire'
}

const KARAT_RE = /^\d+K$/i

function titleCase(text) {
  return String(text)
    .toLowerCase()
    .replace(/(^|[\s/&-])([a-z])/g, (_m, sep, ch) => sep + ch.toUpperCase())
}

function isCleanLatinName(name) {
  if (!name || typeof name !== 'string') return false
  const trimmed = name.trim()
  if (!trimmed || !/^[\x20-\x7E]+$/.test(trimmed)) return false
  return !/\d\s*K\b/i.test(trimmed)
}

function indexByCode(list) {
  const map = new Map()
  ;(Array.isArray(list) ? list : []).forEach((row) => {
    if (row && row.code) map.set(String(row.code).trim().toUpperCase(), row)
  })
  return map
}

function masterName(map, code) {
  const row = map.get(code)
  return row && isCleanLatinName(row.nameEn) ? titleCase(row.nameEn.trim()) : ''
}

function resolveGold(token, goldMap) {
  const code = token.toUpperCase()
  return masterName(goldMap, code) || GOLD_FALLBACK[code] || ''
}

function isKnownGemCode(code, gemMap) {
  return !!(GEM_ALIAS_CODE[code] || GEM_FALLBACK[code] || gemMap.has(code))
}

function lookupGem(code, gemMap) {
  const resolved = GEM_ALIAS_CODE[code] || code
  return masterName(gemMap, resolved) || GEM_FALLBACK[resolved] || ''
}

function resolveGem(rawGem, gemMap) {
  let gem = rawGem.trim()
  if (!gem) return ''

  let ceylon = false
  let songea = false
  const suffix = gem.match(/^(.*?)\s*\((cyl|so)\)$/i)
  if (suffix) {
    gem = suffix[1].trim()
    if (suffix[2].toLowerCase() === 'cyl') ceylon = true
    else songea = true
  }
  if (!gem) return ''

  const upper = gem.toUpperCase()
  let name
  if (songea || upper === 'RU(SO)') {
    name = masterName(gemMap, 'RU(SO)') || lookupGem('RU', gemMap)
  } else {
    name = lookupGem(upper, gemMap)
    if (!name) name = /\s/.test(gem) || /[a-z]/.test(gem) ? titleCase(gem) : upper
  }
  return ceylon ? `Ceylon ${name}` : name
}

function splitGemSegment(text, gemMap) {
  const cleaned = text
    .replace(/\(NET\)/gi, ' ')
    .replace(/\s*\(\s*/g, '(')
    .replace(/\s*\)\s*/g, ') ')
    .replace(/\s+/g, ' ')
    .trim()
  const out = []
  cleaned.split('/').forEach((part) => {
    const p = part.trim()
    if (!p) return
    const words = p.split(' ')
    const allCodes =
      words.length > 1 &&
      words.every((w) => w === w.toUpperCase() && (w.length <= 3 || isKnownGemCode(w.toUpperCase(), gemMap)))
    if (allCodes) out.push(...words)
    else out.push(p)
  })
  return out
}

function joinGems(names) {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`
}

function normalizeTokens(original) {
  const spaced = original.trim().replace(/\b(\d+)\s+K\b/gi, '$1K').replace(/\s+/g, ' ')
  const tokens = spaced.split(' ').flatMap((token) => {
    const upper = token.toUpperCase()
    const glued = upper.match(GLUED_GOLD_RE)
    if (glued && (TYPE_WORDS[glued[1]] || TYPE_TYPOS[glued[1]])) return [glued[1], glued[2]]
    return [token]
  })
  return { spaced, tokens }
}

export function expandGoodsSpecify(nameEn, { style = 'short', gems = [], golds = [] } = {}) {
  const original = nameEn === null || nameEn === undefined ? '' : String(nameEn)
  if (style === GOODS_SPECIFY_STYLES.RAW || !original.trim()) return original

  const goldMap = indexByCode(golds)
  const gemMap = indexByCode(gems)
  const { spaced, tokens } = normalizeTokens(original)

  let i = 0
  let karat = ''
  if (KARAT_RE.test(tokens[i])) {
    karat = tokens[i].toUpperCase()
    i += 1
  }

  const typeParts = []
  while (i < tokens.length) {
    const upper = TYPE_TYPOS[tokens[i].toUpperCase()] || tokens[i].toUpperCase()
    if (!TYPE_WORDS[upper]) break
    typeParts.push(TYPE_WORDS[upper])
    i += 1
  }
  if (!typeParts.length) return spaced

  const extras = []
  let gold = ''
  let goldCode = ''
  const gemParts = []

  while (i < tokens.length) {
    const token = tokens[i]
    const upper = token.toUpperCase()

    if (EXTRA_WORDS[upper]) {
      extras.push(EXTRA_WORDS[upper])
      i += 1
      continue
    }

    const parts = upper.split('/')
    if (parts.length > 1 && parts.every((p) => TWO_TONE_WORD[p]) && !goldCode) {
      gold = `${TWO_TONE_WORD[parts[0]]} & ${TWO_TONE_WORD[parts[1]]} Gold`
      goldCode = parts.join('/')
      i += 1
      continue
    }

    if (parts.length > 1 && resolveGold(parts[0], goldMap) && !goldCode) {
      gold = resolveGold(parts[0], goldMap)
      goldCode = parts[0]
      gemParts.push(tokens[i].slice(parts[0].length + 1))
      i += 1
      break
    }

    if (resolveGold(upper, goldMap)) {
      if (goldCode === upper) {
        i += 1
        continue
      }
      if (goldCode) return spaced
      gold = resolveGold(upper, goldMap)
      goldCode = upper
      i += 1
      continue
    }

    if (!goldCode && /^[A-Z][GL]$/.test(upper) && !isKnownGemCode(upper, gemMap)) return spaced
    break
  }

  gemParts.push(...tokens.slice(i))

  const base = [karat, gold, ...typeParts, ...extras].filter(Boolean).join(' ')
  if (style === GOODS_SPECIFY_STYLES.WITH_GEMS) {
    const gemNames = []
    splitGemSegment(gemParts.join(' '), gemMap).forEach((part) => {
      const name = resolveGem(part, gemMap)
      if (name && !gemNames.includes(name)) gemNames.push(name)
    })
    if (gemNames.length) return `${base} with ${joinGems(gemNames)}`
  }
  return base
}

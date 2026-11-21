/**
 * Seeds are short readable phrases like "amber-harbor-417" rather than
 * numbers: easier to say out loud, nicer in a filename, and any typed text
 * (a date, a name) is also a valid seed.
 */
const ADJECTIVES = [
  'amber', 'ashen', 'blue', 'bright', 'calm', 'cedar', 'clear', 'coral',
  'dawn', 'deep', 'dusky', 'early', 'faint', 'fern', 'gilded', 'golden',
  'hazy', 'hollow', 'idle', 'ivory', 'jade', 'late', 'linen', 'lunar',
  'misty', 'mossy', 'muted', 'night', 'olive', 'opal', 'pale', 'quiet',
  'rosy', 'rust', 'salt', 'silent', 'silver', 'slow', 'soft', 'still',
  'sunny', 'tidal', 'velvet', 'warm', 'wild', 'winter', 'woven', 'young',
] as const

const NOUNS = [
  'arch', 'bay', 'bloom', 'brook', 'cloud', 'coast', 'dune', 'ember',
  'field', 'fjord', 'flame', 'glade', 'grove', 'harbor', 'haze', 'hill',
  'isle', 'lagoon', 'lake', 'lantern', 'leaf', 'marsh', 'meadow', 'mesa',
  'moon', 'moor', 'orchard', 'peak', 'pine', 'pond', 'reef', 'ridge',
  'river', 'sand', 'shore', 'sky', 'slope', 'spring', 'stone', 'storm',
  'thread', 'tide', 'vale', 'wave', 'willow', 'wind', 'wood', 'yarn',
] as const

const MAX_SEED_LENGTH = 64

function randomIndex(n: number): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0] % n
}

export function randomSeed(): string {
  const adj = ADJECTIVES[randomIndex(ADJECTIVES.length)]
  const noun = NOUNS[randomIndex(NOUNS.length)]
  const num = String(randomIndex(1000)).padStart(3, '0')
  return `${adj}-${noun}-${num}`
}

/** Trims and caps user-provided seeds. Returns null if nothing usable is left. */
export function cleanSeed(raw: string | null | undefined): string | null {
  const s = (raw ?? '').trim().slice(0, MAX_SEED_LENGTH)
  return s.length > 0 ? s : null
}

/** Today's seed is the local date (2026-11-21), so everyone gets the same wallpaper on a given day. */
export function todaySeed(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

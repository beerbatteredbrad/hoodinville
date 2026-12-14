import { sites, type Spot } from './map.ts'
import { rides, type Ride } from './rides.ts'

export type Progress = {
  cleared: number; ducks: number; muted: boolean
  dog: boolean; hat: boolean; quacks: boolean
  best: Partial<Record<Ride, number>>
}
export const complete = (s: Progress) => s.cleared === 7 && s.ducks === 7
export const collected = (s: Progress, spot: Spot) => !!((spot.gate ? s.cleared : s.ducks) & (1 << spot.index))
export const count = (mask: number) => sites.filter((_, i) => mask & (1 << i)).length
export const fresh = (): Progress => ({ cleared: 0, ducks: 0, muted: false, dog: false, hat: false, quacks: false, best: {} })

// Keep saves made before the HoodinVille rename.
const key = 'pineshift-v1'

export function load(): Progress {
  const data = localStorage.getItem(key)
  if (data === null) return fresh()
  const s = JSON.parse(data)
  const valid = (n: number) => Number.isInteger(n) && n >= 0 && n <= 7
  if (!s || !valid(s.cleared) || !valid(s.ducks) || typeof s.muted !== 'boolean') {
    throw new Error('Invalid HoodinVille progress')
  }
  const progress = { ...fresh(), cleared: s.cleared, ducks: s.ducks, muted: s.muted }
  for (const flag of ['dog', 'hat', 'quacks'] as const) {
    if (!(flag in s)) continue
    if (typeof s[flag] !== 'boolean') throw new Error('Invalid neighborhood reward')
    progress[flag] = s[flag]
  }
  if ('best' in s) {
    if (!s.best || typeof s.best !== 'object' || Array.isArray(s.best)) throw new Error('Invalid ride records')
    for (const ride of rides) {
      if (!(ride in s.best)) continue
      const time = s.best[ride]
      if (!Number.isFinite(time) || time <= 0) throw new Error(`Invalid ${ride} time`)
      progress.best[ride] = time
    }
  }
  return progress
}

export function store(s: Progress) {
  localStorage.setItem(key, JSON.stringify(s))
}

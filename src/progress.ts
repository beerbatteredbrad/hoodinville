import { sites, type Spot } from './map.ts'

export type Progress = { cleared: number; ducks: number; muted: boolean }
export const complete = (s: Progress) => s.cleared === 7 && s.ducks === 7
export const collected = (s: Progress, spot: Spot) => !!((spot.gate ? s.cleared : s.ducks) & (1 << spot.index))
export const count = (mask: number) => sites.filter((_, i) => mask & (1 << i)).length
export const fresh = (): Progress => ({ cleared: 0, ducks: 0, muted: false })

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
  return { cleared: s.cleared, ducks: s.ducks, muted: s.muted }
}

export function store(s: Progress) {
  localStorage.setItem(key, JSON.stringify(s))
}

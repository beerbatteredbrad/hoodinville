import type { Battle } from './battle.ts'
import { bounds, campus, circuit, exit, houses, pavement, pond, rotary, sites, spots, streets, track, treesAt, turnaround, type Point } from './map.ts'
import type { Runner } from './motion.ts'
import { collected, type Progress } from './progress.ts'

export type Zone = { kind: 'street' } | { kind: 'room'; index: number } | { kind: 'arena'; fight: Battle }

const tau = Math.PI * 2
const { west, east, north, south } = bounds
const middle = { x: (west + east) / 2, z: (north + south) / 2 }

export function chart(canvas: HTMLCanvasElement, player: Runner, zone: Zone, progress: Progress, large = false) {
  const ctx = canvas.getContext('2d')!
  const { width: w, height: h } = canvas
  const origin = large ? middle : zone.kind === 'street' ? player.pos : { x: 0, z: 0 }
  const scale = large ? Math.min((w - 100) / (east - west), (h - 85) / (south - north)) :
    (w / 2 - 20) / (zone.kind === 'arena' ? 23 : zone.kind === 'room' ? 14.5 : 98)
  const x = (u: number) => w / 2 + (u - origin.x) * scale
  const z = (v: number) => h / 2 + (v - origin.z) * scale
  function circle(px: number, pz: number, radius: number, color: string) {
    ctx.beginPath()
    ctx.arc(px, pz, radius, 0, tau)
    ctx.fillStyle = color
    ctx.fill()
  }
  function text(label: string, u: number, v: number, color: string, size = 18) {
    ctx.font = `800 ${size}px "Segoe UI", sans-serif`
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, u, v)
  }
  function mark(p: Point, color: string, label: string, gate: boolean) {
    const u = x(p.x), v = z(p.z)
    ctx.save()
    ctx.translate(u, v)
    if (gate) ctx.rotate(Math.PI / 4)
    ctx.fillStyle = '#0b1c31'
    ctx.fillRect(-15, -15, 30, 30)
    ctx.fillStyle = color
    ctx.fillRect(-12, -12, 24, 24)
    ctx.restore()
    text(label, u, v, '#111e35')
  }

  ctx.clearRect(0, 0, w, h)
  ctx.save()
  if (!large) {
    circle(w / 2, h / 2, w / 2 - 4, '#10213aeb')
    ctx.clip()
  } else {
    ctx.fillStyle = '#10243d'
    ctx.fillRect(0, 0, w, h)
  }
  if (zone.kind === 'street') {
    const span = large ? 456 : 127
    for (let i = Math.floor((origin.x - span) / 32) * 32; i <= origin.x + span; i += 32) {
      for (let j = Math.floor((origin.z - span) / 32) * 32; j <= origin.z + span; j += 32) {
        const density = treesAt(i, j)
        if (density > .2) circle(x(i), z(j), (14 + density * 13) * scale, '#20645660')
      }
    }
    ctx.strokeStyle = '#75b9d213'
    ctx.lineWidth = 1.5
    for (let i = -550; i <= 400; i += 50) {
      ctx.beginPath()
      ctx.moveTo(x(i), 0); ctx.lineTo(x(i), h)
      ctx.moveTo(0, z(i)); ctx.lineTo(w, z(i))
      ctx.stroke()
    }
    ctx.beginPath()
    for (const [u, v] of pond) ctx.lineTo(x(u), z(v))
    ctx.fillStyle = '#217599'
    ctx.fill()
    for (const house of [...houses, ...Object.values(campus)]) {
      if (Math.abs(house.x - origin.x) > span || Math.abs(house.z - origin.z) > span) continue
      ctx.fillStyle = 'base' in house ? '#b7cdbe' : '#8eacb68c'
      ctx.save()
      ctx.translate(x(house.x), z(house.z))
      ctx.rotate(-house.angle)
      const w = house.width * scale, d = house.depth * scale
      ctx.fillRect(-w / 2, -d / 2, w, d)
      ctx.restore()
    }
    ctx.save()
    ctx.translate(x(track.x), z(track.z))
    ctx.rotate(-track.angle)
    ctx.scale(scale, scale)
    ctx.fillStyle = '#aa5f53'
    ctx.beginPath()
    const r = track.radius, d = track.straight / 2
    ctx.roundRect(-r, -d - r, 2 * r, 2 * (d + r), r)
    ctx.fill()
    ctx.fillStyle = '#358664'
    ctx.fillRect(-27, -56, 54, 112)
    ctx.restore()
    ctx.fillStyle = '#307557'
    for (const [a, b, w, h] of [[-28, -219, 107, 102], [-30, -300, 66, 71], [-7, -381, 95, 63]])
      ctx.fillRect(x(a), z(b), w * scale, h * scale)
    ctx.fillStyle = '#38729b'
    for (const a of [41, 58, 75]) for (const b of [-300, -264])
      ctx.fillRect(x(a), z(b), 15 * scale, 34 * scale)
    ctx.fillStyle = '#bbd2c2aa'
    ctx.fillRect(x(161), z(-153), 38 * scale, 23 * scale)
    for (const s of sites.slice(1))
      ctx.fillRect(x(s.door.x - s.width / 2), z(s.door.z - 20), s.width * scale, 18 * scale)
    ctx.lineJoin = ctx.lineCap = 'round'
    for (const street of streets) {
      ctx.beginPath()
      for (const [u, v] of street.points) ctx.lineTo(x(u), z(v))
      ctx.strokeStyle = street.kind === 2 ? '#d0a559' : '#668c9f'
      ctx.lineWidth = 2 * pavement(street) * scale
      ctx.stroke()
    }
    circle(x(turnaround.x), z(turnaround.z), turnaround.radius * scale, '#668c9f')
    circle(x(turnaround.x), z(turnaround.z), turnaround.island * scale, '#277d60')
    ctx.strokeStyle = '#71f8df'
    ctx.lineWidth = large ? 3 : 4
    ctx.setLineDash([12, 10])
    ctx.beginPath()
    for (const street of circuit)
      for (const [u, v] of street.points) ctx.lineTo(x(u), z(v))
    ctx.stroke()
    ctx.setLineDash([])
    if (large) {
      text('NE 195TH ST', x(-204), z(-113), '#e0ebf0', 16)
      text('LITTLE BEAR CREEK', x(-44), z(-63), '#e0ebf0', 16)
      text('FIREFLY TRAIL', x(-150), z(237), '#ffcc86')
      text('NE 192ND ST', x(9), z(174), '#b3cddb')
      text('1 MI CIRCUIT', x(-320), z(107), '#71f8df', 19)
      text('WOODINVILLE HIGH', x(-149), z(-462), '#e0ebf0', 17)
      text('ROTARY PARK', x(193), z(-181), rotary.color, 17)
    }
    mark(rotary, rotary.color, 'S', false)
    for (const spot of spots) {
      mark(spot, collected(progress, spot) ? '#b8c8d8' : spot.color,
        collected(progress, spot) ? '\u2713' : spot.gate ? `${spot.index + 1}` : sites[spot.index].symbol, spot.gate)
    }
  } else if (zone.kind === 'arena') {
    circle(x(0), z(0), 21 * scale, '#385177')
    for (const rune of zone.fight.runes) circle(x(rune.pos.x), z(rune.pos.z), rune.radius * scale, '#ff406cbc')
    for (const d of zone.fight.drones)
      if (d.hp > 0) circle(x(d.pos.x), z(d.pos.z), d.boss ? 15 : 10, d.bind ? '#ce9bff' : '#ff596e')
  } else {
    ctx.fillStyle = '#356071'
    ctx.fillRect(x(-10), z(-11), 20 * scale, 22 * scale)
    mark(exit, '#93f5de', 'E', false)
  }
  ctx.save()
  ctx.translate(x(player.pos.x), z(player.pos.z))
  ctx.rotate(player.yaw)
  if (!large) {
    ctx.fillStyle = '#fff9db33'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, 83, -2.31, -.83)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.moveTo(0, -20); ctx.lineTo(14, 15); ctx.lineTo(0, 9); ctx.lineTo(-14, 15); ctx.closePath()
  ctx.lineWidth = 5
  ctx.strokeStyle = '#121733'
  ctx.stroke()
  ctx.fillStyle = '#ffca53'
  ctx.fill()
  ctx.restore()
  ctx.restore()
  if (large) {
    text('N', w - 37, 34, '#fff9e9', 25)
    ctx.fillStyle = '#fff9e9'
    ctx.fillRect(31, h - 27, scale * 100, 3)
    text('100 m', 31 + scale * 50, h - 45, '#fff9e9', 17)
  } else {
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, w / 2 - 5, 0, tau)
    ctx.strokeStyle = '#e9ffff98'
    ctx.lineWidth = 4
    ctx.stroke()
    circle(w / 2, 22, 20, '#15253a')
    text('N', w / 2, 23, '#fff9e9', 23)
  }
}

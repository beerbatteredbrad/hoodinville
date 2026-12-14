import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { arenaStart, Battle } from '../src/battle.ts'
import { bounds, circuit, curbAccess, distance, ground, pavement, rotary, sites, Space, start, streets, turnaround } from '../src/map.ts'
import { flightDuration, Runner } from '../src/motion.ts'
import { Viewfinder } from '../src/views.ts'

test('the marked route closes and stays within one metre of a mile', () => {
  let length = 0
  circuit.forEach(({ points }, i) => {
    assert.deepEqual(points.at(-1), circuit[(i + 1) % circuit.length].points[0])
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j], [a, b] = points[j - 1]
      length += Math.hypot(x - a, z - b)
      assert.ok(x >= bounds.west && x <= bounds.east && z >= bounds.north && z <= bounds.south)
    }
  })
  assert.ok(Math.abs(length - 1609.344) < 1)
})

test('a straight sprint from spawn reaches the first gate without dropping through the slope', () => {
  const player = new Runner(), space = new Space(bounds, ground)
  player.moveTo(start, start.yaw, space)
  const keys = new Set(['KeyW', 'ShiftLeft'])
  for (let i = 0; i < 240; i++) {
    player.step(1 / 60, keys, space, false)
    assert.ok(player.grounded)
  }
  assert.ok(distance(player.pos, sites[0].gate) < 4)
})

test('the stick steers relative to the camera, varies speed and keeps dashes at full strength', () => {
  const player = new Runner(), space = new Space(bounds)
  player.moveTo({ x: 0, z: 0 }, Math.PI / 2, space)
  const stick = { forward: .4, right: .3 }
  const input = { stick, has: () => false }
  for (let i = 0; i < 20; i++) player.step(.05, input, space, false)
  assert.ok(player.pos.x > 0 && Math.abs(player.pos.z / player.pos.x - .75) < .001)
  const walking = player.speed
  stick.forward = .8
  stick.right = .6
  for (let i = 0; i < 20; i++) player.step(.05, input, space, false)
  assert.ok(Math.abs(player.speed - 2 * walking) < .01)
  stick.forward = 0
  stick.right = -.2
  assert.ok(player.burst(input))
  assert.ok(player.velocity.z < -29)
  stick.right = 0
  for (let i = 0; i < 20; i++) player.step(.05, input, space, false)
  assert.ok(player.speed < .01)
})

test('flight accepts a held altitude control while steering, then releases both', () => {
  const player = new Runner(), space = new Space(bounds)
  player.moveTo({ x: 0, z: 0 }, 0, space)
  const input = Object.assign(new Set(['Space']), { stick: { forward: 1, right: 0 } })
  player.toggleFlight(false)
  for (let i = 0; i < 20; i++) player.step(.05, input, space, false)
  assert.ok(player.pos.y > 10 && player.pos.z < -20)
  input.delete('Space')
  input.add('KeyC')
  input.stick.forward = 0
  for (let i = 0; i < 12; i++) player.step(.05, input, space, false)
  assert.ok(player.velocity.y < -10 && player.speed < .01)
  input.clear()
  for (let i = 0; i < 30; i++) player.step(.05, input, space, false)
  assert.ok(player.flying && Math.abs(player.velocity.y) < .01)
})

test('driveways meet the near curb on both sides of the turnaround and the starting straight', () => {
  for (const angle of [.44, Math.PI]) {
    const p = {
      x: turnaround.x - Math.sin(angle) * (turnaround.radius + 6),
      z: turnaround.z - Math.cos(angle) * (turnaround.radius + 6),
    }
    const drive = curbAccess(p, angle)
    assert.ok(drive && Math.abs(drive.length - 6) < .1)
    assert.ok(Math.abs(drive.direction - angle) < .04)
  }
  const origin = { x: start.x, z: start.z - 14 }
  const drive = curbAccess(origin, .35)
  assert.ok(drive)
  for (const offset of [-2.69, 2.69]) {
    const length = drive.length + offset * drive.skew
    const z = origin.z + length * Math.cos(drive.direction) - offset * Math.sin(drive.direction)
    assert.ok(Math.abs(z - (start.z - pavement(streets[0]))) < .1)
  }
})

test('tour camera clears the terrain and resets orbit and zoom on returning to the street', () => {
  const tour = new Viewfinder(), camera = new PerspectiveCamera(), space = new Space(bounds, ground)
  tour.select(0)
  tour.frame(camera, space)
  const startEye = camera.position.clone()
  tour.rotate(550, -400)
  tour.zoom(800)
  tour.frame(camera, space)
  const { x, y, z } = camera.position
  assert.ok(y > ground(x, z))
  assert.ok(camera.position.distanceTo(startEye) > 2)
  tour.select(-1)
  tour.select(1)
  tour.frame(camera, space)
  assert.ok(camera.position.distanceTo(startEye) < .001)
})

test('a steep tour orbit cannot put the camera inside a building', () => {
  const tour = new Viewfinder(), camera = new PerspectiveCamera(), space = new Space(bounds, ground)
  tour.select(0)
  tour.rotate(0, 150)
  tour.zoom(-850)
  tour.frame(camera, space)
  const { x, y, z } = camera.position
  space.block(x, z, 2, 2, y + 1)
  tour.frame(camera, space)
  assert.ok(Math.abs(camera.position.z - z) > 1)
})

test('a dash and a camera sweep cannot tunnel through a rotated wall', () => {
  const space = new Space(bounds)
  const yaw = Math.PI / 4
  const player = new Runner()
  player.moveTo({ x: 0, z: 0 }, yaw, space)
  space.block(2, -2, 10, .13, 4, -yaw)
  assert.ok(player.burst(new Set()))
  for (let i = 0; i < 5; i++) player.step(.06, new Set(), space, false)
  assert.ok(player.pos.x > 1 && player.pos.x < 2 && player.pos.z > -2)
  const camera = new Vector3(4, 1, -4)
  space.camera(new Vector3(0, 1, 0), camera)
  assert.ok(camera.x > 1 && camera.x < 2)
})

test('a sprint tracks the west bank and the steep return from the Rotary bowl rim', () => {
  const player = new Runner(), space = new Space(bounds, ground)
  const keys = new Set(['KeyW', 'ShiftLeft'])
  for (const [point, yaw] of [[rotary.arrival, Math.PI / 2], [{ x: 198, z: -149 }, -Math.PI / 2]]) {
    player.moveTo(point, yaw, space)
    const deck = player.pos.y
    for (let i = 0; i < 16; i++) {
      player.step(.05, keys, space, false)
      assert.ok(player.grounded)
      assert.equal(player.pos.y, ground(player.pos.x, player.pos.z))
    }
    assert.ok(deck - player.pos.y > 1.5)
  }
  assert.ok(player.jump())
  player.step(.05, keys, space, false)
  assert.ok(player.pos.y > ground(player.pos.x, player.pos.z))
})

test('wings work at spawn, glide down on depletion and only recharge on landing', () => {
  const player = new Runner(), space = new Space(bounds)
  const rise = new Set(['Space']), idle = new Set()
  player.moveTo(start, start.yaw, space)
  assert.ok(player.toggleFlight(false))
  for (let i = 0; i < 20 * flightDuration + 1; i++) player.step(.05, rise, space, false)
  assert.ok(!player.flying && player.gliding && player.pos.y > 30)
  assert.equal(player.toggleFlight(false), false)
  assert.equal(player.jump(), false)
  for (let i = 0; i < 200 && !player.grounded; i++) {
    const height = player.pos.y
    player.step(.05, idle, space, false)
    assert.ok(player.pos.y < height && player.pos.y >= 0)
    assert.equal(player.flightLeft, 0)
  }
  assert.ok(player.grounded && !player.wingsOpen)
  for (let i = 0; i < 110; i++) player.step(.05, idle, space, false)
  assert.equal(player.flightLeft, flightDuration)
  assert.ok(player.toggleFlight(false))
  player.step(.05, rise, space, false)
  assert.ok(player.toggleFlight(false) && player.gliding)
})

test('unlimited flight can land on a roof, and changing zones folds the wings', () => {
  const player = new Runner(), space = new Space(bounds)
  space.block(0, -9, 8, 10, 6, Math.PI / 4)
  player.moveTo({ x: 0, z: 0 }, 0, space)
  assert.ok(player.toggleFlight(true))
  const rise = new Set(['Space']), forward = new Set(['KeyW']), down = new Set(['KeyC'])
  for (let i = 0; i < (flightDuration + 3) * 20; i++) player.step(.05, rise, space, false)
  assert.ok(player.flying && player.flightLeft === flightDuration)
  for (let i = 0; i < 12; i++) player.step(.05, forward, space, false)
  for (let i = 0; i < 160; i++) player.step(.05, down, space, false)
  assert.ok(player.grounded && !player.wingsOpen)
  assert.equal(player.pos.y, 6)
  player.toggleFlight(true)
  player.moveTo(arenaStart, 0, space)
  assert.ok(player.grounded && !player.wingsOpen)
  assert.equal(player.velocity.length(), 0)
})

test('a covered pavilion has headroom underneath and a walkable sloping roof above', () => {
  const player = new Runner(), space = new Space(bounds)
  space.block(0, 0, 8, 10, u => 5 - .48 * Math.abs(u), Math.PI / 2, 3)
  player.moveTo({ x: 0, z: 0 }, 0, space)
  player.toggleFlight(false)
  const up = new Set(['Space']), down = new Set(['KeyC'])
  for (let i = 0; i < 20; i++) player.step(.05, up, space, false)
  assert.ok(player.pos.y > 0 && player.pos.y < 1 && player.pos.z === 0)
  const eye = new Vector3(0, 2, 7)
  space.camera(new Vector3(0, 1.6, 0), eye)
  assert.equal(eye.z, 7)

  player.pos.set(0, 9, 3)
  for (let i = 0; i < 24; i++) player.step(.05, down, space, false)
  assert.ok(player.grounded && Math.abs(player.pos.y - 3.56) < .001)
  const sprint = new Set(['KeyW', 'ShiftLeft'])
  for (let i = 0; i < 5; i++) player.step(.05, sprint, space, false)
  assert.ok(player.grounded && player.pos.y > 4.8)
})

function advance(battle, player, frames, holding = false) {
  const impacts = []
  for (let i = 0; i < frames; i++) {
    const hit = battle.step(1 / 60, player, 0, false, holding)
    if (hit) impacts.push(hit)
  }
  return impacts
}

test('punches connect once at contact, chain into a forward sweep and reset after a pause', () => {
  const battle = new Battle(0), player = new Vector3()
  const [front, flank, rear, far] = battle.drones
  front.pos.set(0, 1.3, -2)
  flank.pos.set(2.2, 1.3, -1.2)
  rear.pos.set(0, 1.3, 2.3)
  far.pos.set(0, 1.3, -16)
  assert.equal(battle.target(player, 0), front)
  assert.ok(battle.request('combo'))
  advance(battle, player, 4)
  assert.equal(front.hp, front.max)
  const chain = advance(battle, player, 56, true)
  assert.deepEqual(chain.map(i => i.move.beat), [1, 2, 3])
  assert.deepEqual(chain.map(i => i.hits.length), [1, 1, 2])
  assert.ok(front.hp < flank.hp && flank.hp < flank.max)
  assert.equal(rear.hp, rear.max)
  assert.equal(far.hp, far.max)
  advance(battle, player, 64)
  battle.request('combo')
  assert.equal(advance(battle, player, 10)[0].move.beat, 1)
})

test('Vortex gathers nearby drones into gauntlet range without damaging distant drones', () => {
  const battle = new Battle(1), player = new Vector3()
  const [rear, side, far, outside] = battle.drones
  rear.pos.set(0, 1.4, 9)
  side.pos.set(8, 1.4, 0)
  far.pos.set(0, 1.4, -19)
  outside.pos.set(-19, 1.4, 0)
  assert.equal(battle.target(player, 0), undefined)
  assert.ok(battle.request('vortex'))
  advance(battle, player, 36)
  assert.ok(rear.bind && side.bind && rear.pos.z < 0 && battle.target(player, 0))
  assert.equal(rear.hp, rear.max)
  assert.equal(far.bind, 0)
  assert.equal(battle.request('vortex'), false)
  assert.ok(battle.request('gauntlet'))
  advance(battle, player, 20)
  assert.ok(rear.hp < rear.max && side.hp < side.max)
  assert.equal(far.hp, far.max)
  assert.equal(battle.request('gauntlet'), false)
  advance(battle, player, 165)
  assert.ok(battle.request('gauntlet'))
})

test('drones approach within reach and a stationary runner can lose to their warning circles', () => {
  const battle = new Battle(0), player = new Vector3(arenaStart.x, 0, arenaStart.z)
  assert.equal(battle.target(player, 0), undefined)
  advance(battle, player, 180)
  assert.ok(battle.target(player, 0))
  assert.ok(battle.runes.length)
  advance(battle, player, 900)
  assert.equal(battle.shield, 0)
  assert.equal(battle.request('combo'), false)
})

test('dash avoids a rune and Nova dispels warnings but only hurts drones in range', () => {
  const battle = new Battle(0), player = new Vector3()
  const [near, far] = battle.drones
  near.pos.set(0, 1.4, -2)
  far.pos.set(0, 1.4, -16)
  const rune = remaining => ({ source: near, pos: player.clone(), radius: 2, remaining, duration: 1 })
  battle.runes.push(rune(.01))
  battle.step(.02, player, 0, true)
  assert.equal(battle.shield, 100)
  battle.runes.push(rune(.01))
  battle.step(.02, player, 0, false)
  assert.ok(battle.shield < 100)
  battle.runes.push(rune(1))
  assert.ok(battle.request('nova'))
  advance(battle, player, 16)
  assert.equal(battle.runes.length, 0)
  assert.equal(battle.request('nova'), false)
  assert.ok(near.hp < near.max)
  assert.equal(far.hp, far.max)
})

test('intermission wipes lingering hazards and restores shields before the Storm King wave', () => {
  const battle = new Battle(2), player = new Vector3()
  battle.shield = 35
  battle.runes.push({ source: battle.drones[0], pos: player.clone(), radius: 2, remaining: 1, duration: 1 })
  battle.drones.forEach(d => { d.hp = 0 })
  battle.step(.05, player, 0, false)
  assert.ok(!battle.cleared && !battle.remaining)
  assert.equal(battle.runes.length, 0)
  assert.equal(battle.shield, 35)
  assert.equal(battle.request('nova'), false)
  advance(battle, player, 110)
  assert.ok(battle.remaining && battle.shield > 35)
  battle.drones.forEach(d => { d.hp = 0 })
  advance(battle, player, 110)
  const boss = battle.drones.find(d => d.boss)
  assert.ok(boss && !battle.cleared)
  battle.drones.forEach(d => { d.hp = 0 })
  assert.ok(battle.cleared)
})

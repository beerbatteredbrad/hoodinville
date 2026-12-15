import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { activities, FreeThrow, nearbyActivity } from '../src/activities.ts'
import { arenaStart, Battle } from '../src/battle.ts'
import { bridgeCollision, chimes, highwayHeight, onHighway, ramp, woodin } from '../src/corridor.ts'
import { Duel } from '../src/duel.ts'
import { bearing, bounds, circuit, curbAccess, distance, ground, pavement, portals, rotary, sites, Space, start, streets, turnaround, venues } from '../src/map.ts'
import { flightDuration, Runner } from '../src/motion.ts'
import { conversation, nearby, neighbors } from '../src/neighbors.ts'
import { collected, complete, load, store } from '../src/progress.ts'
import { rides, TimeTrial } from '../src/rides.ts'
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

test('vertical arrows control altitude through a dash, reverse immediately and leave the camera alone', () => {
  const p = new Runner(), space = new Space(bounds, () => 12)
  const up = new Set(['ArrowUp', 'KeyW']), down = new Set(['ArrowDown'])
  p.moveTo(start, 0, space)
  const pitch = p.pitch
  p.toggleFlight(false)
  p.burst(up)
  for (let i = 0; i < 4; i++) p.step(.05, up, space, false)
  assert.ok(p.altitude > 3 && p.pos.z < start.z - 5)
  for (let i = 0; i < 20; i++) p.step(.05, up, space, false)
  const height = p.altitude
  p.step(.05, down, space, false)
  assert.ok(p.altitude < height)
  for (let i = 0; i < 20; i++) p.step(.05, new Set(), space, false)
  assert.ok(p.flying && Math.abs(p.velocity.y) < .01)
  assert.equal(p.pitch, pitch)
  for (let i = 0; i < 25; i++) p.step(.05, down, space, false)
  assert.ok(p.grounded && !p.altitude)
})

test('a hang glider can regain altitude after a dive without consuming wing charge', () => {
  const p = new Runner(), space = new Space(bounds)
  p.moveTo(start, 0, space)
  p.mount('glider')
  for (let i = 0; i < 30; i++) p.step(.05, new Set(), space, false)
  const peak = p.altitude
  for (let i = 0; i < 6; i++) p.step(.05, new Set(['KeyC']), space, false)
  assert.ok(p.altitude < peak - 3)
  for (let i = 0; i < 18; i++) p.step(.05, new Set(['Space']), space, false)
  assert.ok(p.altitude > peak && p.flightLeft === flightDuration)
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

test('NE 195th stays under the bridge, while the festival ramp leads onto the walkable deck', () => {
  const space = new Space(bounds, (x, z) => ground(x, z) + .11)
  bridgeCollision(space)
  const p = new Runner(), walk = new Set(['KeyW'])
  function headTo(end) {
    p.yaw = bearing(p.pos, end)
    p.velocity.set(0, 0, 0)
    for (let i = 0; i < 500 && distance(p.pos, end) > .34; i++) {
      p.step(.05, walk, space, false)
      assert.ok(p.grounded)
    }
    assert.ok(distance(p.pos, end) <= .34)
  }
  p.moveTo(ramp[0], 0, space)
  headTo(onHighway(0, 0))
  const lower = p.pos.y
  assert.ok(space.resolve(p.pos).ceiling < highwayHeight(0))
  headTo({ x: 377, z: -95 })
  p.moveTo(ramp[0], 0, space)
  headTo(ramp[1])
  headTo(onHighway(0, 0))
  assert.ok(p.pos.y > lower + 5 && Math.abs(p.pos.y - highwayHeight(0)) < .02)
  headTo(onHighway(0, 96))
})

test('neighbors cannot be reached through the bridge deck, between rooms or after the dog joins', () => {
  const street = (x, z) => new Vector3(x, ground(x, z) + .11, z)
  const p = street(281, -95)
  assert.equal(nearby(p, undefined, false)?.kind, 'raccoon')
  assert.equal(nearby(p.setY(highwayHeight(0)), undefined, false), undefined)
  p.set(0, 0, 2)
  assert.equal(nearby(p, venues.indexOf(woodin), false)?.kind, 'owl')
  assert.equal(nearby(p, 0, false), undefined)
  assert.equal(nearby(street(22, -35), undefined, false)?.kind, 'dog')
  assert.equal(nearby(street(22, -35), undefined, true), undefined)
})

test('the Rotary crew can still lend the board and route a player to a duel; the gym teen offers practice', () => {
  const options = kind => {
    const who = neighbors.find(n => n.kind === kind)
    const pos = new Vector3(who.x, who.room === undefined ? ground(who.x, who.z) : 0, who.z)
    assert.equal(nearby(pos, who.room, false), who)
    return conversation(who, {}).choices.map(c => c.effect)
  }
  assert.ok(options('skater').some(e => e.ride === 'board' && !e.trial))
  assert.ok(options('filmer').includes('rail'))
  assert.ok(options('hooper').includes('hoops'))
})

test('free throws fly through either court rim on a green release and miss to the side otherwise', () => {
  for (const court of activities.filter(p => p.use === 'hoops')) {
    const from = new Vector3(court.x, court.room === undefined ? ground(court.x, court.z) : 0, court.z)
    assert.equal(nearbyActivity(from, court.room), court)
    assert.notEqual(nearbyActivity(from, 1), court)
    const ball = new Vector3()
    for (const time of [0, .36]) {
      const shot = new FreeThrow(from, court, time)
      shot.position(time + .44, ball)
      assert.ok(ball.y > court.rim.y)
      shot.position(time + .87, ball)
      assert.equal(shot.swish, time === 0)
      assert.equal(distance(ball, court.rim) < .3, shot.swish)
    }
  }
  const box = activities.find(p => p.use === 'jam' && p.x > 240)
  assert.equal(nearbyActivity(new Vector3(box.x, highwayHeight(0), box.z)), undefined)
})

test('the latte boosts running and jumping temporarily, without speeding up a ride', () => {
  const p = new Runner(), space = new Space(bounds)
  const forward = new Set(['KeyW'])
  p.moveTo(start, 0, space)
  for (let i = 0; i < 20; i++) p.step(.05, forward, space, false)
  const running = p.speed
  p.rush = 4
  for (let i = 0; i < 20; i++) p.step(.05, forward, space, false)
  assert.ok(p.speed > running * 1.4)
  p.jump()
  const jump = p.velocity.y
  p.mount('board')
  for (let i = 0; i < 32; i++) p.step(.05, forward, space, false)
  const riding = p.speed
  for (let i = 0; i < 32; i++) p.step(.05, forward, space, false)
  assert.ok(!p.rush && Math.abs(p.speed - riding) < .01)
  p.mount()
  assert.ok(p.jump() && p.velocity.y < jump)
})

test('musical steps bounce once per visit, not every time the runner lands in place', () => {
  const p = new Runner(), space = new Space(bounds, ground)
  p.moveTo(chimes[0], Math.PI / 2, space)
  assert.equal(p.playNote(), 0)
  assert.ok(!p.grounded && p.velocity.y > 0)
  for (let i = 0; i < 35; i++) {
    p.step(.05, new Set(), space, false)
    assert.equal(p.playNote(), undefined)
  }
  assert.ok(p.grounded)
  const notes = []
  for (let i = 0; i < 15; i++) {
    p.step(.05, new Set(['KeyW']), space, false)
    const note = p.playNote()
    if (note !== undefined) notes.push(note)
  }
  assert.deepEqual(notes, [1])
})

test('wheels coast, a kickflip needs a landing, and free gliding leaves powered wing charge alone', () => {
  const p = new Runner(), space = new Space(bounds)
  const idle = new Set(), stick = { stick: { forward: 1, right: 0 }, has: () => false }
  p.moveTo(start, start.yaw, space)
  p.mount('board')
  for (let i = 0; i < 20; i++) p.step(.05, stick, space, false)
  const speed = p.speed
  p.step(.05, idle, space, false)
  assert.ok(p.speed > speed * .75 && p.speed < speed)
  assert.ok(p.jump() && !p.jump() && p.flip)
  for (let i = 0; i < 20; i++) p.step(.05, idle, space, false)
  assert.ok(p.grounded && !p.flip)
  p.mount('bike')
  for (let i = 0; i < 20; i++) p.step(.05, stick, space, false)
  assert.ok(p.speed > speed)
  p.flightLeft = 1
  p.mount('glider')
  assert.ok(p.burst(stick))
  for (let i = 0; i < 40; i++) p.step(.05, stick, space, false)
  assert.ok(p.pos.y > 10 && !p.wingsOpen)
  assert.equal(p.flightLeft, 1)
  assert.equal(p.toggleFlight(false), false)
  assert.equal(p.ride, 'glider')
  for (let i = 0; i < 160 && !p.grounded; i++) p.step(.05, idle, space, false)
  assert.ok(p.grounded && !p.ride)
  p.mount('bike')
  p.moveTo(arenaStart, 0, space)
  assert.ok(!p.ride && !p.speed)
})

test('time trials require the right ride and ring order and are finishable using movement alone', () => {
  const p = new Runner(), space = new Space(bounds, (x, z) => ground(x, z) + .11)
  bridgeCollision(space)
  const skipped = new TimeTrial('bike', p, space)
  p.pos.copy(skipped.course.rings[1])
  p.velocity.x = 2
  skipped.step(.05, p)
  assert.equal(skipped.passed, 0)
  p.toggleFlight(true)
  assert.equal(skipped.step(.05, p), 'stopped')
  const keys = new Set(['KeyW'])
  for (const ride of rides) {
    const trial = new TimeTrial(ride, p, space)
    let result
    for (let i = 0; i < 1200; i++) {
      p.yaw = bearing(p.pos, trial.next)
      p.step(.05, keys, space, false)
      result = trial.step(.05, p)
      if (result === 'finish' || result === 'stopped') break
    }
    assert.equal(result, 'finish', ride)
    assert.ok(trial.seconds > 0)
  }
})

test('old saves keep unlimited wings and accept new rewards and validated ride times', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  const data = new Map([['pineshift-v1', '{"cleared":7,"ducks":7,"muted":true}']])
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
  } })
  const save = load()
  assert.ok(complete(save) && save.muted && !save.hat)
  assert.ok(portals.every(p => !collected(save, p)))
  save.duels = 1 << portals[1].index
  save.hat = save.dog = save.pixels = true
  save.best.board = 12.34
  store(save)
  assert.deepEqual(load(), save)
  assert.ok(complete(load()) && collected(load(), portals[1]) && !collected(load(), portals[0]))
  save.best.bike = -1
  store(save)
  assert.throws(load, /Invalid bike time/)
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

const stand = { axis: 0, low: false, guard: false }
function faceOff(roll) {
  const duel = new Duel(0, () => roll)
  while (duel.phase === 'ready') duel.step(.05, stand)
  duel.player.x = -.65
  duel.rival.x = .65
  return duel
}

test('a timed three-hit string interrupts a windup and connects only once per strike', () => {
  const duel = faceOff(.35), hits = []
  for (let frame = 0; frame < 60; frame++) {
    if (frame === 0 || frame === 16) duel.request('punch')
    if (frame === 32) duel.request('kick')
    hits.push(...duel.step(1 / 60, stand))
    if (frame === 4) assert.equal(duel.rival.hp, 100)
  }
  assert.deepEqual(hits.map(h => h.kind), ['jab', 'cross', 'kick'])
  assert.equal(duel.rival.hits, 3)
  assert.ok(duel.rival.x > .65 && duel.player.hp === 100)
})

test('ducking avoids jabs, sweeps need low guard, and equal startup trades fairly', () => {
  function exchange(roll, low, guard, punch = false) {
    const duel = faceOff(roll)
    if (punch) duel.request('punch')
    for (let i = 0; i < 9; i++) duel.step(.05, { ...stand, low, guard })
    return duel
  }
  assert.equal(exchange(.5, true, false).player.hp, 100)
  assert.ok(exchange(.16, false, true).player.hp < 100)
  assert.equal(exchange(.16, true, true).player.hp, 100)
  const trade = exchange(.5, false, false, true)
  assert.ok(trade.player.hp < 100 && trade.player.hp === trade.rival.hp)
})

test('a timed round resets both fighters, then an idle runner loses the match, not the first round', () => {
  const duel = faceOff(.35)
  duel.rival.hp = 70
  duel.seconds = .03
  duel.step(.05, stand)
  assert.equal(duel.wins, 1)
  assert.equal(duel.result, undefined)
  while (duel.phase === 'end') duel.step(.05, stand)
  assert.equal(duel.rival.hp, 100)
  assert.ok(duel.seconds > 0 && duel.rival.x > 1)
  for (let i = 0; i < 2000 && !duel.result; i++) duel.step(.05, stand)
  assert.equal(duel.result, 'loss')
  assert.equal(duel.round, 3)
  assert.equal(duel.losses, 2)
})

import { Vector3, type PerspectiveCamera } from 'three'
import { nearbyActivity, needle } from './activities.ts'
import { inRune } from './battle.ts'
import { chart, type Zone } from './charts.ts'
import { bridge, crossing, highwayCoordinates, skyway, woodin, yard } from './corridor.ts'
import type { Duel, Fighter } from './duel.ts'
import { bearing, clamp, distance, exit, ground, nearestStreet, portals, rotary, sites, spots, stops, venues, type Spot } from './map.ts'
import { flightDuration, type Runner } from './motion.ts'
import { nearby, type Chat } from './neighbors.ts'
import { collected, complete, count, type Progress } from './progress.ts'
import { courses, rides, type TimeTrial } from './rides.ts'

export type Screen = 'title' | 'scenic' | 'play' | 'pause' | 'guide' | 'map' | 'rides' | 'chat' | 'win' | 'loss' | 'finale' | 'reset'
export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const touchMode = () => document.documentElement.classList.contains('touch')
const radar = el<HTMLCanvasElement>('radar')
const panel = el('panel')
const target = el('target')
const interaction = el('interaction')
const enemy = el('enemy')
const life = el('life')
const wings = el('flight')
const beats = el('combo').querySelectorAll('i')
let toastTime = 0, nextChart = 0

function text(node: HTMLElement, value: string) {
  if (node.textContent !== value) node.textContent = value
}

function html(node: HTMLElement, value: string) {
  if (node.dataset.content !== value) {
    node.innerHTML = value
    node.dataset.content = value
  }
}

function button(action: string, label: string, style = 'quiet') {
  return `<button data-action="${action}" class="${style}">${label}</button>`
}

function page(kicker: string, title: string, body: string, buttons: string) {
  panel.innerHTML = `<div class="eyebrow cyan"><b class="slashes"></b>${kicker}</div>
    <h2 id="heading">${title}</h2>${body}<div class="buttons">${buttons}</div>`
}

const guide = `
  <p>Follow NE 195th west to Woodin Elementary and its musical playground, or east to the festival. Follow the mint arrows up to the car-free SR 522 Skyway, or go under it for donuts. Look for gold speech bubbles. Waffles, the dog on the starting street, even has a skateboard.</p>
  <p>Pick a free ride anywhere outdoors or try a time trial. Follow the gold rings in order; the mint ring is next. Reopen Rides to switch, stop or try again. Travel puts your ride away. Rescue the ducks at Woodinville High, Comet Coffee and Afterglow Arcade and restore all three sky gates for unlimited flight.</p>
  <p>Look for mint diamonds on foot. Bounce on giant donuts, start a boombox party at Rotary or the underpass, or grab a speed boost at Comet Coffee. Time a free throw in the high school gym or Musical Yard by hitting the green zone. Try the same trick at the glowing arcade cabinet for a pixel trail.</p>
  <dl class="touch-only">
    <dt>Move</dt><dd>Drag the left stick. Push it to the edge to sprint or boost in flight.</dd>
    <dt>Look</dt><dd>Swipe the scene with your other thumb. Turn your phone sideways for a wider view.</dd>
    <dt>Jump &middot; Dash</dt><dd>Tap Jump twice to double jump. Dash in the direction you steer.</dd>
    <dt>Fly &middot; Land</dt><dd>Hold Rise or Down to change altitude. Fly for ${flightDuration} seconds, then land to recharge.</dd>
    <dt>Rides</dt><dd>Tap Rides to choose a bike, skateboard or hang glider. Hop on the bike, Flip on the board or hold Rise or Down to steer the glider vertically.</dd>
    <dt>Interact</dt><dd>Tap the gold prompt to chat, use an object, enter, leave or rescue a duck.</dd>
    <dt>Map &middot; Pause</dt><dd>Tap the minimap to travel. Pause to change lighting or leave an arena.</dd>
  </dl>
  <dl class="keys-only">
    <dt><kbd>W A S D</kbd> <kbd>Shift</kbd></dt><dd>Move &middot; Hold Shift to sprint</dd>
    <dt><kbd>Mouse</kbd> <kbd>Arrows</kbd></dt><dd>Look around. Drag if the mouse is free.</dd>
    <dt><kbd>Space</kbd> <kbd>Q</kbd></dt><dd>Double jump &middot; Dash</dd>
    <dt><kbd>R</kbd> Outdoors</dt><dd>Fly for ${flightDuration} seconds or glide down. Land to recharge.</dd>
    <dt><kbd>&uarr;</kbd> <kbd>&darr;</kbd> or <kbd>Space</kbd> <kbd>C</kbd></dt><dd>Rise or descend with wings or a glider. Release to hover with wings or coast with the glider.</dd>
    <dt><kbd>B</kbd> Outdoors</dt><dd>Rides and time trials. Space to bunny hop or kickflip.</dd>
    <dt><kbd>E</kbd></dt><dd>Chat, use an object, enter a door or portal, or rescue a duck</dd>
    <dt><kbd>M</kbd> <kbd>Esc</kbd></dt><dd>Travel map outdoors &middot; Pause or leave</dd>
    <dt><kbd>N</kbd></dt><dd>Switch between golden hour and after dark outdoors.</dd>
  </dl>
  <div class="eyebrow cyan">VS portals &nbsp; / &nbsp; Rooftop duels</div>
  <p>Find a VS ring on the travel map. Win two rounds by knockout or by having more health when time runs out. These optional matches are separate from the sky gates.</p>
  <dl>
    <dt><span class="touch-only">Stick</span><kbd>A D</kbd> <kbd>S</kbd></dt><dd>Move left or right. Hold down to duck high punches. Jump with <span class="touch-only">Jump</span><span class="keys-only">W, Up or Space</span>.</dd>
    <dt><span class="touch-only">Punch &middot; Kick</span><kbd>F</kbd> <kbd>G</kbd></dt><dd>Tap Punch, Punch, Kick on contact to chain hits. Kick while crouched for a sweep, or attack from the air for a dive.</dd>
    <dt><span class="touch-only">Guard</span><kbd>E</kbd></dt><dd>Hold Guard or walk backward to block. Guard low against sweeps and standing against dives. Move in when a strike misses.</dd>
  </dl>
  <div class="eyebrow cyan">Sky arenas only</div>
  <dl>
    <dt><span class="touch-only">Combo</span><kbd>Click</kbd> <kbd>F</kbd></dt><dd>Face a nearby drone. Tap or hold for a three-hit combo.</dd>
    <dt><span class="touch-only">Gauntlet</span><kbd>Right click</kbd> <kbd>G</kbd></dt><dd>Spin the Star Gauntlet to sweep a circle around you.</dd>
    <dt><span class="touch-only">Vortex</span><kbd>E</kbd></dt><dd>Vortex pulls drones together and holds them in reach.</dd>
    <dt><span class="touch-only">Nova</span><kbd>R</kbd></dt><dd>Nova hits nearby drones and clears all pink circles. Otherwise, jump or dash out before they fill.</dd>
  </dl>
  <small>Streets and trees adapted from King County GIS and the 2021 canopy survey (King County, Washington DNR, USGS, Ecopia and USDA). County information is provided as is and may not be sold without written permission. Terrain and roof estimates: USGS 3DEP. Aerial reference: King County and USDA NAIP / USGS The National Map. Building masses adapted from <a href="https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0" target="_blank" rel="noopener noreferrer">USA Structures</a>, Oak Ridge National Laboratory and FEMA Geospatial Response Office (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>). Skies and surface scans: Poly Haven, CC0. Rotary Skate Park, both school exteriors, SR 522 and the neighborhood are artistic interpretations of public surveys and exterior references. The characters, interiors, shops, festival ramp, trail and sky arenas are fictional. Not for navigation.</small>`

function rideMenu(player: Runner, save: Progress, trial?: TimeTrial) {
  const rows = rides.map((ride, i) => {
    const { name, title, color, tip, route } = courses[ride], best = save.best[ride]
    return `<div style="--accent:${color}">
      <button data-action="mount" data-ride="${ride}" class="quiet"><kbd>${i + 1}</kbd>${name}<small>${tip}</small></button>
      <button data-action="race" data-ride="${ride}" class="quiet">${title}<small>${best ? `Best: ${best.toFixed(2)} s` : route}</small></button>
    </div>`
  }).join('')
  page('Sunday Roll &nbsp; / &nbsp; Outdoors', 'Rides',
    `<div class="ride-grid"><div class="eyebrow cyan"><span>Free ride</span><span>Time trial</span></div>${rows}</div>`,
    button('back', 'Back', 'primary') + (player.ride ? button('dismount', 'On foot') : '') +
    (trial ? button('stop', 'End trial') : ''))
}

function dialogue({ who, line, reply, choices }: Chat) {
  const options = reply ? button('accept', reply.button, 'primary') + button('again', 'Ask something else') :
    choices.map(({ ask }, i) => `<button data-action="ask" data-index="${i}" class="quiet"><kbd>${i + 1}</kbd>${ask}</button>`).join('')
  page(who.job, who.name, `<p>${reply?.answer ?? line}</p>`, options + button('back', 'Goodbye', 'text'))
}

export function show(screen: Screen, zone: Zone, player: Runner, save: Progress, trial?: TimeTrial, chat?: Chat) {
  const title = screen === 'title', playing = screen === 'play'
  const scenic = screen === 'scenic'
  el('loading').hidden = true
  el('title').hidden = !title
  el('tour').hidden = !scenic
  el('hud').hidden = !playing
  el('overlay').hidden = playing || title || scenic
  el('utilities').hidden = !title && !scenic && screen !== 'pause'
  el('lighting').hidden = !title && !scenic && !(touchMode() && screen === 'pause' && zone.kind === 'street')
  el('impact').style.opacity = '0'
  el('audio').classList.toggle('muted', save.muted)
  el('audio').setAttribute('aria-pressed', String(!save.muted))
  text(el('play'), save.cleared || save.ducks || save.duels ? 'Continue' : 'Start adventure')
  panel.className = screen
  panel.replaceChildren()
  panel.scrollTop = 0
  nextChart = 0
  if (playing || title || scenic) return
  const back = button('back', 'Back', 'primary')
  if (screen === 'rides') rideMenu(player, save, trial)
  if (screen === 'chat' && chat) dialogue(chat)
  if (screen === 'guide') page('HoodinVille', 'Field guide', guide, back)
  if (screen === 'reset') page('Local progress', 'New adventure?',
    '<p>Reset all sky gates, duels, rescued ducks and rewards on this device.</p>',
    button('confirm', 'Reset progress', 'primary') + button('back', 'Keep playing'))
  if (screen === 'pause') {
    const extra = zone.kind === 'street' ? button('map', 'Travel map') + button('rides', 'Rides') +
      (save.dog ? button('buddy', 'Talk to Waffles') : '') : button('leave', 'Back to street')
    page('HoodinVille', 'Paused', touchMode() ? '<p>Tap Resume to play or open the field guide for touch controls.</p>' :
      '<p>Press Esc to resume, or open the field guide for controls.</p>',
      button('resume', 'Resume', 'primary') + extra + button('guide', 'Field guide') +
      button('home', 'Title screen') + button('reset', 'Start over', 'text'))
  }
  if (screen === 'map') {
    const options = spots.map((s, i) => {
      const id = 'rival' in s ? 'VS' : s.gate ? s.index + 1 : venues[s.index].symbol
      return `<button data-action="travel" data-index="${i}" style="--accent:${s.color}">
        ${id} &nbsp; ${s.name}<span>${collected(save, s) ? '&#10003;' : `${Math.round(distance(player.pos, s))} m`}</span></button>`
    }).join('')
    const extras = stops.map(s => `<button data-action="${s.key}" style="--accent:${s.color}">
      ${s.symbol} &nbsp; ${s.name}<span>${Math.round(distance(player.pos, s.arrival))} m</span></button>`).join('')
    page('Fast travel &nbsp; / &nbsp; VS = Duel portal', 'HoodinVille',
      `<div class="map-grid"><canvas id="district" width="1440" height="880"></canvas>
       <div class="destinations"><div class="eyebrow">Jump to a stop</div>${options}${extras}</div></div>`,
      button('resume', 'Close map', 'primary') + button('start', 'Starting street'))
    chart(el<HTMLCanvasElement>('district'), player, zone, save, true)
  }
  if (zone.kind === 'duel' && (screen === 'win' || screen === 'loss')) {
    const { stage, wins, losses } = zone.fight
    const { name, rival } = portals[stage]
    const won = screen === 'win'
    page(`${name} &nbsp; / &nbsp; ${wins} - ${losses}`, won ? 'Victory' : `${rival} wins`,
      `<p>${won ? `You beat ${rival}! ${count(save.duels)} of ${portals.length} duel portals won.` :
        'Try a low guard against sweeps. After a miss, step in and land Punch, Punch, Kick.'}</p>`,
      button(won ? 'leave' : 'retry', won ? 'Back to street' : 'Rematch', 'primary') +
      button(won ? 'retry' : 'leave', won ? 'Rematch' : 'Back to street'))
  }
  if (zone.kind === 'arena') {
    const name = sites[zone.fight.stage].rift
    if (screen === 'win') page(`${count(save.cleared)} / 3 gates restored`, `${name} clear`,
      `<p>${complete(save) ? 'The aurora is back and your wings never run out.' :
        save.cleared === 7 ? 'The aurora is back. Rescue the remaining ducks for unlimited flight.' :
        'The drones have scattered. Look for another gate or take a detour inside a building.'}</p>`,
      button('leave', 'Back to street', 'primary') + button('retry', 'Replay'))
    if (screen === 'loss') page(name, 'Recharge', touchMode() ?
      '<p>Dash out of pink circles or clear them with Nova. Try Vortex followed by the Star Gauntlet.</p>' :
      '<p>Dash out of pink circles with Q or clear them with Nova (R). Try Vortex (E) followed by the Star Gauntlet (G).</p>',
      button('retry', 'Try again', 'primary') + button('leave', 'Back to street'))
  }
  if (screen === 'finale') page('All 3 gates &nbsp; / &nbsp; All 3 ducks', 'Unlimited flight',
    `<p>The aurora is shining and your duck squad is home. Your wings never run out now. ${touchMode() ?
      'Tap Fly or Land. Hold Rise or Down to change altitude.' : 'Press R to fly or land, Space to rise and C to descend.'}</p>`,
    button('fly', 'Take flight', 'primary'))
}

export function toast(message: string, seconds = 2.4) {
  text(el('toast'), message)
  el('toast').hidden = !message
  toastTime = seconds
}

export function closest(player: Runner, save: Progress, unfinished: boolean) {
  let best = Infinity, result: Spot | undefined
  for (const spot of spots) {
    if (unfinished && ('rival' in spot || spot.index >= sites.length || collected(save, spot))) continue
    const d = distance(player.pos, spot)
    if (d < best) { best = d; result = spot }
  }
  return result
}

export function action(player: Runner, zone: Zone, save: Progress) {
  if (zone.kind === 'street') {
    const s = closest(player, save, false)
    if (s && distance(player.pos, s) < (s.gate ? 4.4 : 5.1) && Math.abs(player.pos.y - ground(s.x, s.z)) < 4) return s
  } else if (zone.kind === 'room') {
    if (distance(player.pos, exit) < 2.64) return 'exit'
    const site = sites[zone.index]
    if (site && !(save.ducks & (1 << zone.index)) && distance(player.pos, site.duck) < 2.55) return 'duck'
  } else return
  const room = zone.kind === 'room' ? zone.index : undefined
  const person = nearby(player.pos, room, save.dog)
  const item = player.grounded && !player.ride ? nearbyActivity(player.pos, room) : undefined
  if (item && (!person || distance(player.pos, item) < distance(player.pos, person))) return item
  return person
}

function promptFor(near: ReturnType<typeof action>, save: Progress, time: number) {
  if (!near) return ''
  if (near === 'exit') return 'Back to street'
  if (near === 'duck') return 'Rescue duck'
  if ('kind' in near) return `Talk to ${near.name}`
  if ('rival' in near) return `Duel ${near.rival}`
  if ('use' in near) {
    if (near.use === 'arcade' && save.pixels) return 'Remove pixel trail'
    if (near.use !== 'hoops' && near.use !== 'arcade') return near.label
    interaction.style.setProperty('--needle', `${50 + 50 * needle(time)}%`)
    return `${near.label} &middot; Hit green<span class="timing"></span>`
  }
  return `${near.gate && collected(save, near) ? 'Replay' : 'Enter'} ${near.name}`
}

function pointer(player: Runner, camera: PerspectiveCamera, point: Vector3, label: string, color: string) {
  const diff = bearing(player.pos, point) - player.yaw
  const a = Math.atan2(Math.sin(diff), Math.cos(diff))
  const dist = distance(player.pos, point)
  const p = point.project(camera)
  const off = Math.cos(a) < 0 || Math.abs(p.x) > .78
  target.hidden = false
  target.style.setProperty('--marker', color)
  target.style.setProperty('--aim-x', `${off ? (a < 0 ? 10 : 90) : 50 + clamp(p.x, -.8, .8) * 50}vw`)
  target.style.top = `${off ? 50 : 50 - clamp(p.y, -.46, .4) * 50}%`
  text(target.querySelector('span')!, `${off && a < 0 ? '\u2190 ' : ''}${label}  ${Math.round(dist)} m${off && a >= 0 ? ' \u2192' : ''}`)
}

function skill(id: string, seconds: number) {
  const node = el(id)
  node.classList.toggle('spent', seconds > 0)
  text(node.querySelector('small')!, seconds > 0 ? `${(Math.ceil(seconds * 10) / 10).toFixed(1)}s` : '')
}

function duelHud(match: Duel) {
  const { player, rival, wins, losses, stage, seconds, round } = match
  const portal = portals[stage]
  function corner(node: HTMLElement, fighter: Fighter, other: Fighter, score: number) {
    node.querySelector('progress')!.value = fighter.hp
    node.querySelectorAll('i').forEach((pip, i) => pip.classList.toggle('lit', score > i))
    text(node.querySelector('span')!, other.hits > 1 ? `${other.hits} hits!` : fighter.guard ?
      fighter.stun ? 'Block!' : fighter.low ? 'Low guard' : 'Guard' : fighter.swing?.kind ?? (fighter.low ? 'Duck' : ''))
  }
  el('rival').style.setProperty('--aqua', portal.color)
  text(el('rival').querySelector('b')!, portal.rival)
  corner(el('runner'), player, rival, wins)
  corner(el('rival'), rival, player, losses)
  text(el('clock').querySelector('strong')!, `${Math.ceil(seconds)}`)
  text(el('clock').querySelector('small')!, `Rnd ${round}`)
  text(el('callout'), match.banner)
  el('impact').style.opacity = player.stun && !player.guard ? String(match.freeze * 8) : '0'
  html(el('hints'), '<kbd>A D</kbd> Move <kbd>S</kbd> Duck <kbd>F F G</kbd> Chain')
}

export function updateHud(dt: number, time: number, player: Runner, zone: Zone, save: Progress, camera: PerspectiveCamera, trial?: TimeTrial) {
  const { pos } = player
  el('hud').dataset.zone = zone.kind
  if (zone.kind === 'duel') {
    el('jump').hidden = false
    el('descend').hidden = true
    text(el('jump-label'), 'Jump')
    return duelHud(zone.fight)
  }
  const fight = zone.kind === 'arena' ? zone.fight : undefined
  const near = action(player, zone, save)
  const prompt = promptFor(near, save, time)
  interaction.hidden = !prompt
  if (prompt) html(interaction, `<kbd>E</kbd> ${prompt}`)
  toastTime -= dt
  if (toastTime <= 0) el('toast').hidden = true
  target.hidden = true
  el('map-hint').hidden = zone.kind !== 'street'
  if (time >= nextChart) {
    chart(radar, player, zone, save, false, trial)
    nextChart = time + 1 / 22
  }
  text(el('clears'), `${count(save.cleared)} / 3`)
  text(el('finds'), `${count(save.ducks)} / 3`)
  el('rush').hidden = !player.boosted
  if (player.boosted) text(el('rush'), `Latte ${Math.ceil(player.rush)}s`)
  life.hidden = !fight
  enemy.hidden = true
  el('impact').style.opacity = fight ? String(fight.damage * 2) : '0'
  skill('dash', player.cooldown)
  const touch = touchMode()
  el('jump').hidden = player.gliding || (!touch && !!fight)
  text(el('jump-label'), player.canClimb ? 'Rise' : player.ride ? courses[player.ride].trick : touch ? 'Jump' : 'Jump \u00d72')
  el('descend').hidden = !player.canClimb
  el('rides').hidden = zone.kind !== 'street' || (touch && player.canClimb)
  el('altitude').hidden = !(player.wingsOpen || player.canClimb)
  el('score').hidden = !el('altitude').hidden
  if (!el('altitude').hidden) {
    const state = player.atCeiling ? 'Ceiling' : player.velocity.y > .5 ? 'Climbing' :
      player.velocity.y < -.5 ? 'Descending' : 'Hover'
    text(el('altitude'), `${Math.round(player.altitude)} m  /  ${state}`)
  }
  wings.hidden = zone.kind !== 'street'

  if (fight) {
    skill('gauntlet', fight.cooldown.gauntlet)
    skill('vortex', fight.cooldown.vortex)
    skill('nova', fight.cooldown.nova)
    beats.forEach((beat, i) => beat.classList.toggle('lit', i < fight.combo))
    el('danger').hidden = !fight.runes.some(r => inRune(r, pos))
    text(el('place'), sites[fight.stage].rift)
    text(el('objective'), fight.remaining ?
      `Wave ${fight.wave}/${fight.waveCount}  \u00b7  ${fight.remaining} drone${fight.remaining === 1 ? '' : 's'}` :
      'Shield recharging')
    text(el('hp'), `${Math.ceil(fight.shield)}`)
    life.querySelector('progress')!.value = fight.shield
    const opponent = fight.target(pos, player.yaw)
    if (opponent) {
      enemy.hidden = false
      const point = opponent.pos.clone().add(new Vector3(0, opponent.boss ? 3.12 : 1.94, 0)).project(camera)
      enemy.style.left = `${50 + clamp(point.x, -.78, .78) * 50}%`
      enemy.style.top = `${50 - clamp(point.y, -.52, .72) * 50}%`
      text(enemy.querySelector('div')!, opponent.boss ? 'Storm King' : 'In reach')
      enemy.querySelector('progress')!.value = opponent.hp / opponent.max
    } else {
      const next = fight.drones.filter(d => d.hp > 0)
        .sort((a, b) => distance(pos, a.pos) - distance(pos, b.pos))[0]
      if (next) pointer(player, camera, next.pos.clone().add(new Vector3(0, 2, 0)), next.boss ? 'Storm King' : 'Drone', '#ffae61')
    }
    html(el('hints'), '<kbd>Hold click</kbd> Combo <kbd>Right click</kbd> Gauntlet')
  } else if (zone.kind === 'room') {
    const site = venues[zone.index]
    const found = save.ducks & (1 << zone.index)
    text(el('place'), site.name)
    text(el('objective'), found ? 'Duck rescued!' : zone.talked ? 'Explore or head outside' : site.clue)
    if (!near && (found || zone.talked)) pointer(player, camera, new Vector3(exit.x, 3, exit.z), 'Exit', '#6cffee')
    html(el('hints'), '<kbd>E</kbd> Interact <kbd>Esc</kbd> Pause')
  } else {
    const endless = complete(save)
    wings.classList.toggle('low', !endless && player.flightLeft < 5)
    text(wings.querySelector('b')!, player.flying ? 'Land' : endless || player.wingsReady ? 'Fly' : 'Charge')
    text(wings.querySelector('strong')!, endless ? '\u221e' : `${Math.ceil(player.flightLeft)}s`)
    wings.querySelector('progress')!.value = endless ? 1 : player.flightLeft / flightDuration
    const next = closest(player, save, true)
    const street = nearestStreet(pos.x, pos.z)
    const park = pos.x > 123 && pos.x < 205 && pos.z < -117 && pos.z > -181
    const school = pos.x > -252 && pos.x < 95 && pos.z < -106 && pos.z > -481
    const { u, v } = highwayCoordinates(pos)
    const above = Math.abs(u) < bridge.width / 2 && pos.y > bridge.soffit && Math.abs(v) < bridge.halfSpan
    const highway = Math.abs(u) < bridge.width / 2 && (above || Math.abs(v) >= bridge.halfSpan)
    const elementary = pos.x > -630 && pos.x < -474 && pos.z > -92 && pos.z < 86
    const music = distance(pos, yard) < 31
    text(el('place'), trial ? trial.course.title : park ? rotary.name : school ? sites[0].name : music ? yard.name : elementary ? woodin.name :
      highway ? skyway.name : distance(pos, crossing) < 32 ? crossing.name :
      street.distance < 27 ? street.road.name : pos.x > 323 ? 'Bakers Row' : 'Evergreen Ridge')
    text(el('objective'), trial ? `${trial.passed} / ${trial.course.rings.length} rings  \u00b7  ${trial.seconds.toFixed(1)}s` :
      music ? 'Step on a note!' : next ? next.gate ? 'Restore the sky gates' : 'Find the lost ducks' : 'The skies are yours')
    if (trial) {
      const p = trial.next.clone()
      p.y += trial.course.radius + 1.6
      pointer(player, camera, p, 'Ring', '#ffc356')
    } else if (!near && next && !park && !music && !player.wingsOpen && !player.ride) {
      pointer(player, camera, new Vector3(next.x, ground(next.x, next.z) + 6.7, next.z), next.name, next.color)
    }
    html(el('hints'), player.canClimb ? '<kbd>&uarr; &darr;</kbd> Altitude <kbd>Shift</kbd> Boost' :
      player.ride ? `<kbd>WASD</kbd> Steer <kbd>Shift</kbd> Boost <kbd>B</kbd> ${trial ? 'End trial' : 'Change ride'}` :
      '<kbd>WASD</kbd> Move <kbd>Shift</kbd> Sprint <kbd>N</kbd> Lighting <kbd>Esc</kbd> Pause')
  }
}

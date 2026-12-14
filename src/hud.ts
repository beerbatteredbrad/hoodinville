import { Vector3, type PerspectiveCamera } from 'three'
import { inRune } from './battle.ts'
import { chart, type Zone } from './charts.ts'
import { bearing, clamp, distance, exit, ground, nearestStreet, rotary, sites, spots, type Spot } from './map.ts'
import { flightDuration, type Runner } from './motion.ts'
import { collected, complete, count, type Progress } from './progress.ts'

export type Screen = 'title' | 'scenic' | 'play' | 'pause' | 'guide' | 'map' | 'win' | 'loss' | 'finale' | 'reset'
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
  <p>Fly the one-mile loop, drop into Rotary Skate Park or visit Woodinville High. Rescue a duck in each of the three buildings and restore the three sky gates for unlimited flight.</p>
  <dl class="touch-only">
    <dt>Move</dt><dd>Drag the left stick. Push it to the edge to sprint or boost in flight.</dd>
    <dt>Look</dt><dd>Swipe the scene with your other thumb. Turn your phone sideways for a wider view.</dd>
    <dt>Jump &middot; Dash</dt><dd>Tap Jump twice to double jump. Dash in the direction you steer.</dd>
    <dt>Fly &middot; Land</dt><dd>Hold Rise or Down to change altitude. Fly for ${flightDuration} seconds, then land to recharge.</dd>
    <dt>Interact</dt><dd>Tap the gold prompt to enter, leave or rescue a duck.</dd>
    <dt>Map &middot; Pause</dt><dd>Tap the minimap to travel. Pause to change lighting or leave an arena.</dd>
  </dl>
  <dl class="keys-only">
    <dt><kbd>W A S D</kbd> <kbd>Shift</kbd></dt><dd>Move &middot; Hold Shift to sprint</dd>
    <dt><kbd>Mouse</kbd> <kbd>Arrows</kbd></dt><dd>Look around. Drag if the mouse is free.</dd>
    <dt><kbd>Space</kbd> <kbd>Q</kbd></dt><dd>Double jump &middot; Dash</dd>
    <dt><kbd>R</kbd> Outdoors</dt><dd>Fly for ${flightDuration} seconds or glide down. Land to recharge.</dd>
    <dt><kbd>Space</kbd> <kbd>C</kbd></dt><dd>Rise &middot; Descend while flying</dd>
    <dt><kbd>E</kbd></dt><dd>Use a door or gate, or rescue a duck</dd>
    <dt><kbd>M</kbd> <kbd>Esc</kbd></dt><dd>Travel map outdoors &middot; Pause or leave</dd>
    <dt><kbd>N</kbd></dt><dd>Switch between golden hour and after dark outdoors.</dd>
  </dl>
  <div class="eyebrow cyan">Sky arenas only</div>
  <dl>
    <dt><span class="touch-only">Combo</span><kbd>Click</kbd> <kbd>F</kbd></dt><dd>Face a nearby drone. Tap or hold for a three-hit combo.</dd>
    <dt><span class="touch-only">Gauntlet</span><kbd>Right click</kbd> <kbd>G</kbd></dt><dd>Spin the Star Gauntlet to sweep a circle around you.</dd>
    <dt><span class="touch-only">Vortex</span><kbd>E</kbd></dt><dd>Vortex pulls drones together and holds them in reach.</dd>
    <dt><span class="touch-only">Nova</span><kbd>R</kbd></dt><dd>Nova hits nearby drones and clears all pink circles. Otherwise, jump or dash out before they fill.</dd>
  </dl>
  <small>Streets and trees adapted from King County GIS and the 2021 canopy survey (King County, Washington DNR, USGS, Ecopia and USDA). County information is provided as is and may not be sold without written permission. Terrain and roof estimates: USGS 3DEP. Aerial reference: USDA NAIP / USGS The National Map. Building masses adapted from <a href="https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0" target="_blank" rel="noopener noreferrer">USA Structures</a>, Oak Ridge National Laboratory and FEMA Geospatial Response Office (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>). Skies and surface scans: Poly Haven, CC0. Rotary Skate Park, the school exterior and neighborhood are artistic interpretations of public surveys and exterior references. The interiors, shops, trail and sky arenas are fictional. Not for navigation.</small>`

export function show(screen: Screen, zone: Zone, player: Runner, save: Progress) {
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
  text(el('play'), save.cleared || save.ducks ? 'Continue' : 'Start adventure')
  panel.className = screen
  panel.replaceChildren()
  nextChart = 0
  if (playing || title || scenic) return
  const back = button('back', 'Back', 'primary')
  if (screen === 'guide') page('HoodinVille', 'Field guide', guide, back)
  if (screen === 'reset') page('Local progress', 'New adventure?',
    '<p>Reset all sky gates, rescued ducks and rewards on this device.</p>',
    button('confirm', 'Reset progress', 'primary') + button('back', 'Keep playing'))
  if (screen === 'pause') {
    const extra = zone.kind === 'street' ? button('map', 'Travel map') : button('leave', 'Back to street')
    page('HoodinVille', 'Paused', touchMode() ? '<p>Tap Resume to play or open the field guide for touch controls.</p>' :
      '<p>Press Esc to resume, or open the field guide for controls.</p>',
      button('resume', 'Resume', 'primary') + extra + button('guide', 'Field guide') +
      button('home', 'Title screen') + button('reset', 'Start over', 'text'))
  }
  if (screen === 'map') {
    const options = spots.map((s, i) => {
      const id = s.gate ? s.index + 1 : sites[s.index].symbol
      return `<button data-action="travel" data-index="${i}" style="--accent:${s.color}">
        ${id} &nbsp; ${s.name}<span>${collected(save, s) ? '&#10003;' : `${Math.round(distance(player.pos, s))} m`}</span></button>`
    }).join('')
    page('One-mile circuit &nbsp; / &nbsp; Fast travel', 'Little Bear Creek',
      `<div class="map-grid"><canvas id="district" width="1030" height="800"></canvas>
       <div class="destinations"><div class="eyebrow">Jump to a stop</div>${options}
       <button data-action="park" style="--accent:${rotary.color}">S &nbsp; ${rotary.name}<span>${Math.round(distance(player.pos, rotary))} m</span></button></div></div>`,
      button('resume', 'Close map', 'primary') + button('start', 'Starting street'))
    chart(el<HTMLCanvasElement>('district'), player, zone, save, true)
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
    if (unfinished && collected(save, spot)) continue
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
    if (!(save.ducks & (1 << zone.index)) && distance(player.pos, sites[zone.index].duck) < 2.55) return 'duck'
  }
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

export function updateHud(dt: number, time: number, player: Runner, zone: Zone, save: Progress, camera: PerspectiveCamera) {
  const { pos } = player
  const fight = zone.kind === 'arena' ? zone.fight : undefined
  const near = action(player, zone, save)
  const prompt = near === 'exit' ? 'Back to street' : near === 'duck' ? 'Rescue duck' :
    near ? `${near.gate && collected(save, near) ? 'Replay' : 'Enter'} ${near.name}` : ''
  interaction.hidden = !prompt
  if (prompt) html(interaction, `<kbd>E</kbd> ${prompt}`)
  toastTime -= dt
  if (toastTime <= 0) el('toast').hidden = true
  target.hidden = true
  const hud = el('hud')
  hud.dataset.zone = zone.kind
  el('map-hint').hidden = zone.kind !== 'street'
  if (time >= nextChart) {
    chart(radar, player, zone, save)
    nextChart = time + 1 / 22
  }
  text(el('clears'), `${count(save.cleared)} / 3`)
  text(el('finds'), `${count(save.ducks)} / 3`)
  life.hidden = !fight
  enemy.hidden = true
  el('impact').style.opacity = fight ? String(fight.damage * 2) : '0'
  skill('dash', player.cooldown)
  const touch = touchMode()
  el('jump').hidden = touch ? player.gliding : !!fight || player.wingsOpen
  text(el('jump-label'), touch ? player.flying ? 'Rise' : 'Jump' : 'Jump \u00d72')
  el('descend').hidden = !player.flying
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
    const site = sites[zone.index]
    const found = save.ducks & (1 << zone.index)
    text(el('place'), site.name)
    text(el('objective'), found ? 'Duck rescued!' : site.clue)
    if (!near && found) pointer(player, camera, new Vector3(exit.x, 3, exit.z), 'Exit', '#6cffee')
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
    text(el('place'), park ? rotary.name : school ? sites[0].name : street.distance < 27 ? street.road.name : 'Evergreen Ridge')
    text(el('objective'), next ? next.gate ? 'Restore the sky gates' : 'Find the lost ducks' : 'The skies are yours')
    if (!near && next && !park && !player.wingsOpen) {
      pointer(player, camera, new Vector3(next.x, ground(next.x, next.z) + 6.7, next.z), next.name, next.color)
    }
    html(el('hints'), player.flying ? '<kbd>Space</kbd> Rise <kbd>C</kbd> Descend <kbd>Shift</kbd> Boost' :
      '<kbd>WASD</kbd> Move <kbd>Shift</kbd> Sprint <kbd>N</kbd> Lighting <kbd>Esc</kbd> Pause')
  }
}

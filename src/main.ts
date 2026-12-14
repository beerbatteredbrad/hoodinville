import * as T from 'three'
import { Arena, magic, Particles } from './arena.ts'
import { contactShadow, halfPi, mint } from './art.ts'
import { arenaStart, Battle } from './battle.ts'
import type { Zone } from './charts.ts'
import { Hero } from './hero.ts'
import { action, closest, el, show, toast, touchMode, updateHud, type Screen } from './hud.ts'
import { interior } from './interiors.ts'
import { Lens } from './lens.ts'
import { bearing, bounds, clamp, ground, rotary, sites, spots, start, type Spot } from './map.ts'
import { flightDuration, Runner } from './motion.ts'
import { complete, fresh, load, store } from './progress.ts'
import { Sky } from './sky.ts'
import { Sound } from './sound.ts'
import { bindTouch } from './touch.ts'
import { neighborhood } from './town.ts'
import { Viewfinder } from './views.ts'

const canvas = el<HTMLCanvasElement>('game')
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(60, 1, .055, 710)
const context = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })
if (!context) {
  el('loading').textContent = 'HoodinVille needs WebGL 2. Enable graphics acceleration in your browser and reopen the game.'
  throw new Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const lens = new Lens(renderer, camera)
const viewfinder = new Viewfinder()
const sky = new Sky(scene)
const town = neighborhood(scene)
const rooms = sites.map((_, i) => interior(scene, i))
const arena = new Arena(scene)
const particles = new Particles(scene)
const player = new Runner()
const hero = new Hero()
const shadow = contactShadow(scene)
scene.add(hero.root)
const sound = new Sound()
const keys = new Set<string>()
let dragging = false
let captured = false
let save = fresh()
let storageAvailable = true
let screen: Screen = 'title'
let night = false
let zone: Zone = { kind: 'street' }
let space = town.space
let returnTo: Spot | undefined
let guideFrom: Screen = 'title'
let elapsed = 0
let last = performance.now()
let boundaryTime = 0
let noticeTimeout = 0
const touch = bindTouch(() => screen, press, look, viewfinder)
const input = { stick: touch.stick, has: (code: string) => keys.has(code) || touch.held.has(code) }
el('fullscreen').hidden = !document.fullscreenEnabled

function message(value: string) {
  const notice = el('notice')
  notice.textContent = value
  notice.hidden = false
  clearTimeout(noticeTimeout)
  noticeTimeout = window.setTimeout(() => { notice.hidden = true }, 5100)
}

function storageError(error: unknown) {
  if (!(error instanceof Error)) throw error
  storageAvailable = false
  console.warn('Cannot use local progress:', error.message)
  el('save-state').textContent = 'Playing without local saves'
  message('Local save unavailable. This run will last until you close the page.')
}

try { save = load() } catch (error) { storageError(error) }

function persist() {
  if (!storageAvailable) return
  try { store(save) } catch (error) { storageError(error) }
}

function resize() {
  const { innerWidth: w, innerHeight: h } = window
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, 1920 / w))
  renderer.setSize(w, h, false)
  lens.resize(renderer)
  if (screen !== 'play' && screen !== 'title' && screen !== 'scenic') draw()
}

function releaseKeys() {
  keys.clear()
  touch.reset()
  dragging = false
  if (zone.kind === 'arena') zone.fight.release()
}

function lockHelp() {
  if (screen === 'play' && !touchMode()) toast('Drag to look or use the arrow keys', 3)
}

function display(next: Screen) {
  if (next === 'guide') guideFrom = screen
  screen = next
  releaseKeys()
  show(screen, zone, player, save)
  if (next === 'scenic') el('shot').textContent = viewfinder.select(-viewfinder.index)
  if (screen === 'play') {
    canvas.focus({ preventScroll: true })
    if (!touchMode() && document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      const request = canvas.requestPointerLock()
      request?.catch(lockHelp)
    }
  } else {
    // A menu's unlock event can arrive after a fast-travel button has resumed play.
    captured = false
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }
  last = performance.now()
}

function switchZone(next: Zone) {
  zone = next
  releaseKeys()
  particles.clear()
  toast('')
  town.root.visible = next.kind === 'street'
  hero.root.scale.setScalar(next.kind === 'street' ? .825 : 1)
  shadow.visible = next.kind !== 'arena'
  rooms.forEach((room, i) => { room.root.visible = next.kind === 'room' && next.index === i })
  arena.root.visible = next.kind === 'arena'
  space = next.kind === 'street' ? town.space : next.kind === 'room' ? rooms[next.index].space : arena.space
  sky.set(next.kind === 'arena' ? next.fight.stage + 1 : next.kind === 'room' ? -1 : 0, save.cleared === 7, night)
}

function lighting() {
  if (zone.kind !== 'street') return
  night = !night
  sky.set(0, save.cleared === 7, night)
  el('time-label').textContent = night ? 'Golden hour' : 'After dark'
  el('lighting').setAttribute('aria-pressed', String(night))
  if (screen === 'play') toast(night ? 'After dark' : 'Golden hour', 1.4)
}

function street(destination?: Spot, leaving = false) {
  switchZone({ kind: 'street' })
  if (!destination) {
    player.moveTo(start, start.yaw, space)
    return
  }
  const d = leaving ? 5.7 : destination.gate ? 3.13 : 4.85
  const position = { x: destination.x + d * Math.sin(destination.angle), z: destination.z + d * Math.cos(destination.angle) }
  player.moveTo(position, bearing(position, destination), space)
  if (leaving) {
    const next = closest(player, save, true)
    player.face = player.yaw = next && next !== destination ? bearing(position, next) : Math.PI - destination.angle
  } else player.pitch = .062
}

function fight(stage: number) {
  switchZone({ kind: 'arena', fight: new Battle(stage) })
  player.moveTo(arenaStart, 0, space)
  player.pitch = -.39
  toast(touchMode() ? 'Hold Combo  /  Dodge pink circles' : 'Hold click or F for a combo  /  Dodge pink circles', 2.8)
}

function interact() {
  const near = action(player, zone, save)
  if (!near) return
  sound.click()
  if (near === 'exit') {
    street(returnTo, true)
  } else if (near === 'duck') {
    if (zone.kind !== 'room') return
    const { index } = zone
    save.ducks |= 1 << index
    persist()
    rooms[index].update(elapsed, true)
    const { duck, find } = sites[index]
    particles.add(new T.Vector3(duck.x, 1.2, duck.z), 0xffbe33, 42, 5)
    sound.quack()
    toast(`${find} rescued!`)
    if (complete(save)) display('finale')
  } else {
    returnTo = near
    if (near.gate) fight(near.index)
    else {
      switchZone({ kind: 'room', index: near.index })
      player.moveTo({ x: 0, z: 5.7 }, 0, space)
    }
  }
}

function flight() {
  if (!player.toggleFlight(complete(save))) {
    toast(player.grounded ? 'Wings recharging' : 'Land to recharge your wings', 1.8)
    return
  }
  if (player.flying) {
    player.pitch = Math.min(player.pitch, -.32)
    toast(touchMode() ? 'Hold Rise or Down  /  Tap Land to glide' : 'Space to rise  /  C to descend  /  R to land', 3.5)
  } else toast('Gliding down', 1.2)
  particles.add(player.pos, mint, 25)
  sound.dash()
}

function back() {
  if (screen === 'guide') display(guideFrom)
  else if (screen === 'scenic') display('title')
  else if (screen === 'reset') display('pause')
  else if (screen === 'pause' || screen === 'map') display('play')
  else if (screen === 'play') display('pause')
}

function onButton(button: HTMLButtonElement) {
  const option = button.dataset.action
  if (option === 'sound') {
    save.muted = !save.muted
    persist()
    el('audio').classList.toggle('muted', save.muted)
    el('audio').setAttribute('aria-pressed', String(!save.muted))
  }
  sound.enable(!save.muted)
  sound.click()
  if (option === 'lighting') lighting()
  else if (option === 'scenic') display('scenic')
  else if (option === 'previous' || option === 'next')
    el('shot').textContent = viewfinder.select(option === 'next' ? 1 : -1)
  else if (option === 'fullscreen') {
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    change.catch(() => message('Fullscreen is unavailable in this window.'))
  } else if (option === 'play' || option === 'start') {
    street()
    display('play')
    toast(touchMode() ? 'Left stick to move  /  Swipe to look' :
      complete(save) ? 'Unlimited wings  /  R to fly' : `R to fly for ${flightDuration}s  /  Land to recharge`, 3.5)
  } else if (option === 'park') {
    switchZone({ kind: 'street' })
    player.moveTo(rotary.arrival, bearing(rotary.arrival, rotary), space)
    player.pitch = -.18
    display('play')
  } else if (option === 'confirm' || option === 'home') {
    if (option === 'confirm') {
      save = { ...fresh(), muted: save.muted }
      persist()
    }
    street()
    display('title')
  } else if (option === 'retry' && zone.kind === 'arena') {
    fight(zone.fight.stage)
    display('play')
  } else if (option === 'travel' || option === 'leave' || option === 'fly') {
    if (option === 'travel') street(spots[Number(button.dataset.index)])
    else street(returnTo, true)
    if (option === 'fly') {
      flight()
      player.pos.y += 15
      player.pitch = -.34
      player.yaw = player.face = halfPi
      sound.melody(true)
    }
    display('play')
  } else if (option === 'back') back()
  else if (option === 'resume') display('play')
  else if (option === 'guide' || option === 'map' || option === 'reset') display(option)
}

function eventButton(event: MouseEvent) {
  return event.target instanceof Element ? event.target.closest('button') : null
}

// A HUD press can open a menu under the finger before the browser dispatches click.
let pressedButton: HTMLButtonElement | null = null
document.addEventListener('pointerdown', event => {
  if (event.isPrimary) pressedButton = eventButton(event)
})
document.addEventListener('click', event => {
  const button = eventButton(event)
  if (touchMode() && event.detail && button !== pressedButton) return
  if (button?.dataset.action) onButton(button)
  else if (button?.dataset.key && event.detail === 0 && screen === 'play') press(button.dataset.key)
})

function press(code: string) {
  if (code === 'Escape') { back(); return }
  if (code === 'KeyN' && (screen === 'play' || screen === 'title' || screen === 'scenic')) {
    lighting()
    return
  }
  if (screen === 'scenic' && (code === 'ArrowLeft' || code === 'ArrowRight')) {
    el('shot').textContent = viewfinder.select(code === 'ArrowLeft' ? -1 : 1)
    return
  }
  if (code === 'KeyM' && zone.kind === 'street' && (screen === 'play' || screen === 'map')) {
    display(screen === 'map' ? 'play' : 'map')
    return
  }
  if (screen !== 'play') return
  if (zone.kind === 'arena') {
    if (code === 'KeyF') zone.fight.request('combo')
    if (code === 'KeyG') zone.fight.request('gauntlet')
    if (code === 'KeyE') zone.fight.request('vortex')
    if (code === 'KeyR') zone.fight.request('nova')
  } else if (code === 'KeyE') interact()
  else if (code === 'KeyR' && zone.kind === 'street') flight()
  if (code === 'Space' && player.jump()) sound.jump()
  if (code === 'KeyQ' && player.burst(input)) {
    particles.add(player.pos, mint, 20)
    sound.dash()
  }
}

window.addEventListener('keydown', event => {
  const code = event.code
  if (event.altKey || event.metaKey || event.ctrlKey) return
  if (screen === 'play' && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
    event.preventDefault()
  }
  if (event.repeat) return
  if (screen === 'play') keys.add(code)
  else if (code === 'Enter' && !(event.target instanceof HTMLButtonElement)) {
    event.preventDefault()
    const button = screen === 'title' ? el('play') : el('panel').querySelector('button.primary')
    if (button instanceof HTMLButtonElement) onButton(button)
    return
  }
  press(code)
})
window.addEventListener('keyup', e => keys.delete(e.code))
function pause() {
  if (screen === 'play') display('pause')
  else releaseKeys()
}
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
window.addEventListener('resize', resize)
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) {
    if (screen === 'play' && !touchMode()) captured = true
    else document.exitPointerLock()
  } else if (captured && screen === 'play' && !touchMode()) display('pause')
  else captured = false
})
document.addEventListener('pointerlockerror', lockHelp)
canvas.addEventListener('contextmenu', e => e.preventDefault())
canvas.addEventListener('wheel', e => {
  if (screen === 'scenic') viewfinder.zoom(e.deltaY)
})
canvas.addEventListener('mousedown', e => {
  if (screen === 'scenic') { dragging = true; return }
  if (screen !== 'play') return
  dragging = true
  if (zone.kind === 'arena') {
    if (e.button === 0) {
      keys.add('Mouse0')
      zone.fight.request('combo')
    } else if (e.button === 2) zone.fight.request('gauntlet')
  }
})
window.addEventListener('mouseup', e => {
  dragging = false
  if (e.button === 0) keys.delete('Mouse0')
})
function look(dx: number, dy: number) {
  const touch = touchMode()
  player.yaw += dx * (touch ? .008 : .00242)
  player.pitch = clamp(player.pitch - dy * (touch ? .006 : .00213), -.85, .68)
}
window.addEventListener('mousemove', e => {
  if (screen === 'scenic' && dragging) { viewfinder.rotate(e.movementX, e.movementY); return }
  if (screen !== 'play' || (!dragging && document.pointerLockElement !== canvas)) return
  look(e.movementX, e.movementY)
})

function combat(dt: number, battle: Battle) {
  const hp = battle.shield
  const wave = battle.wave
  const impact = battle.step(dt, player.pos, player.yaw, player.dash > 0, input.has('Mouse0') || input.has('KeyF'))
  if (battle.wave !== wave) {
    sound.click()
    toast(battle.wave === 3 ? 'Storm King incoming' : `Wave ${battle.wave} incoming`, 1.2)
  }
  if (battle.shield < hp) sound.impact()
  if (impact) {
    const { move, hits } = impact
    const color = magic[move.skill]
    sound.move(move, !!hits.length)
    if (move.skill !== 'combo') particles.add(player.pos, color, 32, 6)
    for (const d of hits) {
      const contact = player.pos.clone().sub(d.pos).setY(0).setLength(d.boss ? 1.42 : .76).add(d.pos)
      particles.add(contact, d.hp ? color : 0xffc037, d.hp ? 11 : 34, d.hp ? 4 : 7)
    }
    if (hits.some(d => !d.hp)) sound.pop()
  }
  arena.update(battle, player.pos)
  if (!battle.shield) {
    sound.melody(false)
    display('loss')
  } else if (battle.cleared) {
    const previous = complete(save)
    save.cleared |= 1 << battle.stage
    persist()
    sound.melody(true)
    display(!previous && complete(save) ? 'finale' : 'win')
  }
}

function play(dt: number) {
  const battle = zone.kind === 'arena' ? zone.fight : undefined
  const wasFlying = player.flying, wingsOpen = player.wingsOpen
  player.step(dt, input, space, !!battle)
  if (battle) combat(dt, battle)
  if (wingsOpen && !player.wingsOpen) {
    particles.add(player.pos, mint, 16, 2)
    toast(complete(save) ? 'Wings ready' : 'Wings recharging', 1.5)
  } else if (wasFlying && player.gliding) toast('Wings empty  /  Gliding down', 2)
  const reach = player.camera(camera, space, zone.kind)
  camera.updateMatrixWorld()
  hero.root.visible = reach > 1.96
  hero.root.position.copy(player.pos)
  hero.root.rotation.y = -(battle?.move?.yaw ?? player.face)
  if (zone.kind === 'street') {
    const { x, z } = player.pos
    const floor = ground(x, z)
    const dx = ground(x + .5, z) - ground(x - .5, z)
    const dz = ground(x, z + .5) - ground(x, z - .5)
    shadow.visible = player.pos.y < floor + 3
    shadow.position.set(x, floor + .124, z)
    shadow.rotation.set(-halfPi - Math.atan(dz), 0, Math.atan(dx), 'ZXY')
    shadow.material.opacity = .9 / (1 + player.pos.y - floor)
  } else if (zone.kind === 'room') {
    shadow.rotation.set(-halfPi, 0, 0)
    shadow.position.set(player.pos.x, .036, player.pos.z)
    shadow.material.opacity = .83 / (1 + player.pos.y)
  }
  hero.buddy.visible = save.ducks === 7 && !battle
  hero.animate(dt, elapsed, player, battle)
  if (zone.kind === 'room') rooms[zone.index].update(elapsed, !!(save.ducks & (1 << zone.index)))
  if (zone.kind === 'street') {
    const { x, z } = player.pos
    if (elapsed > boundaryTime && Math.min(x - bounds.west, bounds.east - x, z - bounds.north, bounds.south - z) < 2) {
      toast(touchMode() ? 'Edge of the ridge  /  Tap the map' : 'Edge of the ridge  /  M for travel map')
      boundaryTime = elapsed + 5
    }
  }
  if (player.dash || player.wingsOpen)
    particles.add(hero.root.localToWorld(new T.Vector3(0, 1.25, .47)), mint, 2, .9)
  sound.ambience(elapsed, player.grounded ? player.speed : 0, zone.kind === 'street')
  if (screen === 'play') updateHud(dt, elapsed, player, zone, save, camera)
}

function draw() {
  if (zone.kind === 'street') lens.render(renderer, scene, camera, night)
  else renderer.render(scene, camera)
}

function frame(now: number) {
  const dt = clamp((now - last) / 1000, 0, .065)
  last = now
  if (screen !== 'play' && screen !== 'title' && screen !== 'scenic') return
  elapsed += dt
  const fov = screen === 'title' ? 47 : screen === 'scenic' ? viewfinder.shot.fov : 61 + (player.dash ? 8 : 0)
  if (camera.fov !== fov) {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  const scenic = screen !== 'play'
  if (scenic) {
    shadow.visible = hero.root.visible = false
    if (screen === 'scenic') viewfinder.frame(camera, town.space)
    else {
      const pan = Math.sin(elapsed * .118)
      camera.position.set(30 + pan * 1.48, ground(29, -36) + 5.22, -38.47)
      camera.lookAt(camera.aspect < 1.2 ? 15 : 22.4, 9.72, -19.5)
    }
  } else play(dt)
  if (zone.kind === 'street') {
    const surprise = town.update(elapsed, player.pos, save.cleared, camera.position, night, scenic)
    if (surprise) {
      toast('Secret picnic  /  The Little Bears say hi!', 3)
      sound.melody(true)
      particles.add(surprise, 0xffb541, 55, 4)
    }
  }
  sky.update(camera, elapsed)
  particles.update(dt)
  draw()
}

street()
resize()
display('title')
renderer.setAnimationLoop(frame)

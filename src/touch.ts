import { el, type Screen } from './hud.ts'
import type { Viewfinder } from './views.ts'

export function bindTouch(screen: () => Screen, press: (code: string) => void,
  look: (dx: number, dy: number) => void, tour: Viewfinder) {
  const root = document.documentElement
  const coarse = matchMedia('(pointer: coarse)')
  root.classList.toggle('touch', coarse.matches)
  const canvas = el('game'), pad = el('stick'), thumb = el('thumb')
  const stick = { right: 0, forward: 0 }
  const held = new Set<string>()
  const buttons = new Map<number, HTMLElement>()
  const fingers = new Map<number, { x: number; y: number }>()
  let steering: { id: number; bounds: DOMRect } | undefined

  function steer(e: PointerEvent, bounds: DOMRect) {
    const dx = e.clientX - bounds.left - bounds.width / 2
    const dy = e.clientY - bounds.top - bounds.height / 2
    const distance = Math.hypot(dx, dy)
    // Leave a dead zone under the thumb, then ramp continuously up to sprint speed.
    const strength = Math.min(1, Math.max(0, (distance / bounds.width - .06) / .34))
    stick.right = dx / (distance || 1) * strength
    stick.forward = -dy / (distance || 1) * strength
    const reach = bounds.width * .29
    thumb.style.transform = `translate(${stick.right * reach}px, ${-stick.forward * reach}px)`
  }

  function release(id: number) {
    if (steering?.id === id) {
      steering = undefined
      stick.right = stick.forward = 0
      thumb.style.transform = ''
      pad.classList.remove('pressed')
    }
    const button = buttons.get(id)
    if (button) {
      held.delete(button.dataset.key!)
      button.classList.remove('pressed')
      buttons.delete(id)
    }
    fingers.delete(id)
  }

  function reset() {
    if (steering) release(steering.id)
    for (const id of buttons.keys()) release(id)
    fingers.clear()
  }

  document.addEventListener('pointerdown', e => {
    if (!(e.target instanceof Element)) return
    const control = e.target.closest<HTMLElement>('#stick, #hud button[data-key]')
    if (e.pointerType === 'mouse' && !control) {
      if (!coarse.matches && !steering && !buttons.size && !fingers.size) root.classList.remove('touch')
      return
    }
    root.classList.add('touch')
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    if (control && screen() === 'play') {
      e.preventDefault()
      if (control === pad) {
        if (steering) return
        steering = { id: e.pointerId, bounds: pad.getBoundingClientRect() }
        steer(e, steering.bounds)
      } else {
        const code = control.dataset.key!
        if (held.has(code)) return
        held.add(code)
        buttons.set(e.pointerId, control)
      }
      control.setPointerCapture(e.pointerId)
      control.classList.add('pressed')
      if (control.dataset.key) press(control.dataset.key)
    } else if (e.target === canvas && (screen() === 'play' || screen() === 'scenic')) {
      e.preventDefault()
      if (fingers.size >= (screen() === 'scenic' ? 2 : 1)) return
      canvas.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }
  })

  document.addEventListener('pointermove', e => {
    if (steering?.id === e.pointerId) steer(e, steering.bounds)
    const point = fingers.get(e.pointerId)
    if (!point) return
    const dx = e.clientX - point.x, dy = e.clientY - point.y
    if (screen() === 'play') look(dx, dy)
    else if (fingers.size === 1) tour.rotate(dx, dy)
    else {
      for (const other of fingers.values()) if (other !== point) {
        const before = Math.hypot(point.x - other.x, point.y - other.y)
        const after = Math.hypot(e.clientX - other.x, e.clientY - other.y)
        tour.zoom((before - after) * 5)
      }
    }
    point.x = e.clientX
    point.y = e.clientY
  })
  const end = (e: PointerEvent) => release(e.pointerId)
  document.addEventListener('pointerup', end)
  document.addEventListener('pointercancel', end)
  document.addEventListener('lostpointercapture', end)
  window.addEventListener('resize', reset)
  return { stick, held, reset }
}

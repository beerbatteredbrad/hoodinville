import type { Move } from './battle.ts'

export class Sound {
  private ctx?: AudioContext
  private output?: GainNode
  private nextStep = 0
  private nextBird = 0

  enable(on: boolean) {
    if (on && !this.ctx) {
      this.ctx = new AudioContext()
      this.output = this.ctx.createGain()
      this.output.connect(this.ctx.destination)
    }
    if (!this.ctx || !this.output) return
    this.output.gain.value = on ? .33 : 0
    if (on && this.ctx.state === 'suspended') void this.ctx.resume()
  }

  private tone(hz: number, end: number, duration: number, volume: number, shape: OscillatorType = 'sine', delay = 0) {
    const ctx = this.ctx
    if (!ctx || !this.output || !this.output.gain.value) return
    const start = ctx.currentTime + delay
    const oscillator = ctx.createOscillator()
    oscillator.type = shape
    oscillator.frequency.setValueAtTime(hz, start)
    oscillator.frequency.exponentialRampToValueAtTime(end, start + duration)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(.0001, start)
    gain.gain.linearRampToValueAtTime(volume, start + .009)
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration)
    oscillator.connect(gain).connect(this.output)
    oscillator.start(start)
    oscillator.stop(start + duration)
  }

  jump() { this.tone(240, 660, .22, .22) }
  dash() { this.tone(730, 64, .29, .29, 'triangle') }
  move({ skill, beat }: Move, hit: boolean) {
    if (skill === 'combo') {
      this.tone(175 + beat * 48, 72, .136, .12, 'triangle')
      if (hit) this.tone(beat === 3 ? 194 : 126, 43, beat === 3 ? .29 : .15, .61)
    } else if (skill === 'gauntlet') {
      this.tone(146, 39, .48, .68, 'triangle')
      this.tone(622, 1244, .32, .17)
    } else {
      const pull = skill === 'vortex'
      this.tone(pull ? 150 : 420, pull ? 770 : 57, .52, .38, 'triangle')
      const notes = pull ? [880, 659, 494] : [523, 784, 1046]
      notes.forEach((hz, i) => this.tone(hz, hz * 1.01, .56, .23, 'sine', i * .064))
    }
  }
  impact() { this.tone(138, 44, .35, .41, 'sawtooth') }
  strike(blocked: boolean, heavy: boolean) {
    if (blocked) {
      this.tone(890, 470, .13, .19, 'triangle')
      this.tone(1470, 960, .17, .09)
    } else {
      this.tone(heavy ? 149 : 218, 38, heavy ? .31 : .18, .74)
      this.tone(327, 56, .082, .23, 'sawtooth')
    }
  }
  pop() { this.tone(460, 85, .21, .34); this.tone(1319, 1976, .19, .14, 'sine', .04) }
  click() { this.tone(523, 880, .12, .26) }
  note(index: number) {
    const hz = [392, 440, 493.88, 523.25, 587.33, 659.26, 739.99, 784][index]
    this.tone(hz, hz, .96, .49, 'triangle')
    this.tone(hz * 2, hz * 2, .56, .21)
  }
  bark() {
    this.tone(291, 116, .19, .31, 'sawtooth')
    this.tone(407, 174, .2, .19, 'sawtooth', .22)
  }
  bell() {
    this.tone(1397, 1397, .68, .23)
    this.tone(1760, 1760, .81, .22, 'sine', .11)
  }
  jam() {
    for (let i = 0; i < 24; i++) {
      const note = [196, 294, 392, 247, 330, 294, 392, 494][i % 8]
      this.tone(note, note, .24, .24, 'triangle', i * .2)
      if (i % 2 === 0) this.tone(148, 46, .23, .47, 'sine', i * .2)
    }
  }
  quack() {
    this.tone(493, 279, .22, .28, 'square')
    this.tone(559, 278, .18, .25, 'square', .15)
  }

  melody(win: boolean) {
    const notes = win ? [392, 493.88, 587.33, 784, 987.77, 1174.66] : [440, 369.99, 293.66]
    notes.forEach((hz, i) => this.tone(hz, hz, .69, .31, 'triangle', i * .11))
  }

  ambience(time: number, steps: number, outside: boolean) {
    if (steps > 2 && time > this.nextStep) {
      this.tone(149, 54, .098, .11, 'triangle')
      this.nextStep = time + (steps > 8 ? .194 : .31)
    }
    if (outside && time > this.nextBird) {
      this.tone(1850, 2830, .16, .073)
      this.tone(2440, 1920, .18, .062, 'sine', .21)
      this.nextBird = time + 7 + Math.random() * 8
    }
  }
}

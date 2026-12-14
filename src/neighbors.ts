import type { Vector3 } from 'three'
import { donuts, onHighway, woodin } from './corridor.ts'
import { distance, ground, venues, type Point } from './map.ts'
import type { Progress } from './progress.ts'
import { courses, type Ride } from './rides.ts'

export interface Neighbor extends Point {
  kind: 'mechanic' | 'skater' | 'pilot' | 'baker' | 'dog' | 'raccoon' | 'owl' | 'bears'
  name: string
  job: string
  room?: number
}

export const waffles: Neighbor = { kind: 'dog', name: 'Waffles', job: 'Certified good dog', x: 22, z: -37.9 }
export const bears: Neighbor = { kind: 'bears', name: 'The Little Bears', job: 'Picnic committee', x: -257, z: 49 }
export const neighbors: Neighbor[] = [
  { kind: 'mechanic', name: 'Mira', job: 'Bicycle mechanic', x: 14.4, z: -33.4 },
  waffles,
  { kind: 'skater', name: 'Kit', job: 'Rotary regular', x: 164.9, z: -148.3 },
  { kind: 'pilot', name: 'Gale', job: 'Skyway flight club', ...onHighway(-5.8, -56.7) },
  { kind: 'raccoon', name: 'Mayor Crumbs', job: 'Underpass toll collector', x: 281, z: -98.5 },
  { kind: 'owl', name: 'Dewey', job: 'Story Lab librarian', room: venues.indexOf(woodin), x: 1.8, z: .25 },
  { kind: 'baker', name: 'Lou', job: 'Night baker', room: venues.indexOf(donuts), x: 2.1, z: -2.21 },
  bears,
]

export function nearby(pos: Vector3, room: number | undefined, dog: boolean) {
  let closest: Neighbor | undefined
  let range = room === undefined ? 4.65 : 3.85
  for (const n of neighbors) {
    if (n.room !== room || (n === waffles && dog)) continue
    const d = distance(pos, n)
    if (d >= range || Math.abs(pos.y - (room === undefined ? ground(n.x, n.z) : 0)) > 3) continue
    closest = n
    range = d
  }
  return closest
}

interface Choice {
  ask: string
  answer: string
  button: string
  effect: { ride: Ride; trial: boolean } | 'hat' | 'quacks' | 'pet' | 'dog' | 'dance' | 'yard'
}
export interface Chat { who: Neighbor; line: string; choices: Choice[]; reply?: Choice }

function loan(ride: Ride, answer: string): Choice {
  return { ask: `Borrow the ${courses[ride].name.toLowerCase()}`, answer, button: 'Take it for a spin', effect: { ride, trial: false } }
}

function race(ride: Ride, ask: string, answer: string): Choice {
  return { ask, answer, button: `Start ${courses[ride].title}`, effect: { ride, trial: true } }
}

export function conversation(who: Neighbor, save: Progress): Chat {
  const say = (line: string, ...choices: Choice[]) => ({ who, line, choices })
  const dance = (ask: string, answer: string): Choice => ({ ask, answer, button: 'Dance together', effect: 'dance' })
  const delivery = race('bike', 'Any deliveries?', 'Eleven rings. Start at Woodin, pedal east under 522 and deliver a box of holes to Loop Donuts. Do NOT open the box.')
  switch (who.kind) {
    case 'mechanic':
      return say('I fixed the brakes and installed a bell. It used to be a duck. Long story.',
        loan('bike', 'Use Hop to clear curbs. If you hear quacking, take it up with the mayor under the bridge.'), delivery)
    case 'skater':
      return say('My signature move is the breakfast burrito. The secret? Tuck in the ends.',
        loan('board', 'Push off, let go to coast, then hit Flip for a kickflip. The bowl is all yours.'),
        race('board', 'Race you around the bowl!', 'Follow the gold rings out past the rail and back. A little steering goes a long way. My best time? Classified.'))
    case 'pilot':
      return say('I asked a weather balloon how to fly. It gave me an inflated sense of confidence.',
        loan('glider', 'The glider launches itself. Steer like you walk, hold Float to stay up, and it packs itself on landing.'),
        race('glider', 'Teach me to surf the sky', 'Ride the breeze through eight rings above the Skyway. Each one lifts you. Miss one? Turn around or restart from Rides.'))
    case 'dog':
      return say(save.dog ? 'We have passed twelve excellent sticks. I have written them all down.' :
        'Oh good, a person! My name is Waffles. I have been standing here for six whole minutes.',
        { ask: 'Give ear scritches', answer: 'A little to the left... YES. Activating emergency wiggle mode.', button: 'Scritch!', effect: 'pet' },
        { ask: save.dog ? 'Time for a nap?' : 'Want to come along?',
          answer: save.dog ? 'I will guard the starting street. With my eyes closed.' : 'You walk. I skate. We can chat again from the pause menu.',
          button: save.dog ? 'Send Waffles home' : 'Team up', effect: 'dog' })
    case 'raccoon':
      return say('Welcome to my underpass. The toll is one perfectly good noise. No pennies. I ate the last one.',
        { ask: save.quacks ? 'Can I have my dash back?' : 'How about a quack?',
          answer: save.quacks ? 'Refund approved. Your duck has been returned to the pond.' : 'Excellent acoustics! Under municipal law, every dash you make now has to quack.',
          button: save.quacks ? 'Normal dash' : 'Enable duck dash', effect: 'quacks' },
        dance('Show me your permit', 'It says right here: LICENSE TO BOOGIE.'))
    case 'owl':
      return say('Shhh. The planets are reading. Except Saturn. Saturn is just looking at the rings.',
        { ask: 'Where can I make some noise?', answer: 'Our outdoor piano has seven keys. Step on a note to bounce. Try playing a tune with your feet!',
          button: 'Visit the musical yard', effect: 'yard' },
        dance('Read me a short story', 'Once there was an owl who never, ever danced in the library. That was yesterday. The end.'))
    case 'baker':
      return say('Fresh donuts! The holes are free, but you have to bring your own bag of air.',
        { ask: save.hat ? 'Can you take this hat back?' : 'Got anything in my size?',
          answer: save.hat ? 'Back on the conveyor it goes. Kidding. Probably.' : 'A perfect fit! Strawberry glaze, extra sprinkles. Dry clean only.',
          button: save.hat ? 'Return the hat' : 'Wear a donut', effect: 'hat' }, delivery)
    case 'bears':
      return say('Our picnic is a very exclusive event. Did you bring a dish?',
        dance('I brought the moves', 'Even better. We brought the jam!'),
        { ask: 'No, but I know a dog', answer: 'Waffles! Our favorite crumbs inspector. Please tell him his seat is still warm.',
          button: 'Call Waffles', effect: 'dog' })
  }
}

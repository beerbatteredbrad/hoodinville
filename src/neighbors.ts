import type { Vector3 } from 'three'
import { donuts, onHighway, woodin } from './corridor.ts'
import { distance, ground, venues, type Point } from './map.ts'
import type { Progress } from './progress.ts'
import { courses, type Ride } from './rides.ts'

export interface Neighbor extends Point {
  kind: 'mechanic' | 'skater' | 'filmer' | 'student' | 'hooper' | 'dj' | 'pilot' | 'baker' | 'dog' | 'raccoon' | 'owl' | 'bears'
  name: string
  job: string
  room?: number
}

export const waffles: Neighbor = { kind: 'dog', name: 'Waffles', job: 'Certified good dog', x: 22, z: -37.9 }
export const bears: Neighbor = { kind: 'bears', name: 'The Little Bears', job: 'Picnic committee', x: -257, z: 49 }
export const neighbors: Neighbor[] = [
  { kind: 'mechanic', name: 'Mira', job: 'Bicycle mechanic', x: 14.4, z: -33.4 },
  waffles,
  { kind: 'skater', name: 'Kit', job: 'Rotary skate crew / 16', x: 164.9, z: -148.3 },
  { kind: 'filmer', name: 'Rue', job: 'Rotary clip editor / 17', x: 173, z: -147.4 },
  { kind: 'student', name: 'Jules', job: 'Woodinville High / Junior', x: -142.3, z: -377 },
  { kind: 'hooper', name: 'Miles', job: 'Falcons JV / Sophomore', room: 0, x: -4.6, z: 3.1 },
  { kind: 'dj', name: 'Echo', job: 'Musical Yard teen volunteer', x: -591, z: 51.4 },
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
  effect: { ride: Ride; trial: boolean } | 'hat' | 'quacks' | 'pet' | 'dog' | 'dance' | 'yard' | 'rail' | 'hoops'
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
      return say('POV: you said "last try" 47 kickflips ago.',
        loan('board', 'Bail in front of your crush: -900 aura. Land the flip: WE ARE SO BACK.'),
        race('board', 'Race you around the bowl!', 'Chat, bro thinks the gold rings are optional. Bowl speedrun any% incoming.'))
    case 'filmer':
      return say('The trick: 10/10. The footage: twelve seconds of my left shoe. I am so cooked.',
        dance('Can I get in the edit?', 'Not the default emote in 4K. Chat, clip that.'),
        { ask: 'What is the VS ring?', answer: 'POV: you found the boss fight before the tutorial. Switch at Rail Jam is built different.',
          button: 'Visit Rail Jam portal', effect: 'rail' })
    case 'student':
      return say('Me when the bell rings and my next class is three business days away.',
        loan('bike', 'Walking to class? In this economy? Bike arc unlocked.'),
        race('bike', 'What about lunch?', 'Bro ordered ONE donut and got a whole delivery side quest. Gold rings or it didn\'t happen.'))
    case 'hooper':
      return say('Chat, is it still a trick shot if the trick is missing the entire backboard?',
        { ask: 'Let me try a free throw', answer: 'Let bro cook. Green bar = W. Airball = we delete the footage.',
          button: 'Step to the line', effect: 'hoops' },
        dance('Show me your celebration', 'When you hit one free throw and suddenly the whole gym is your edit.'))
    case 'dj':
      return say('Nobody: ... Absolutely nobody: ... Me at recess: what if the floor was a piano?',
        dance('Drop the beat', 'The beat dropped. So did my GPA. Worth it fr.'),
        loan('glider', 'Bro really said "what if I skip the stairs" and equipped a whole hang glider. Valid.'))
    case 'pilot':
      return say('I asked a weather balloon how to fly. It gave me an inflated sense of confidence.',
        loan('glider', 'The glider launches itself. Steer like you walk, hold Rise to climb or Down to dive. It packs itself on landing.'),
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

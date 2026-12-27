import './header.ts'
import './jump.ts'
import './theme.ts'
import './copy.ts'
import './builder.ts'
import './adding.ts'

import { startHero } from './ascii/hero.ts'
import { startMeadow } from './ascii/meadow.ts'
import { announce } from './status.ts'

const hero = document.querySelector<HTMLCanvasElement>('#balloon')
if (hero) startHero(hero)

const cat = document.querySelector<HTMLButtonElement>('#cat')
const meadow = document.querySelector<HTMLCanvasElement>('#meadow')
if (cat && meadow) {
  startMeadow(meadow, cat)
  cat.addEventListener('click', () => announce('The cat purrs.'))
}

const greeting = document.querySelector('#greeting')
if (greeting) greeting.textContent = getGreeting(new Date())

function getGreeting(date: Date): string {
  const hour = date.getHours()
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (hour < 5) return `${time}, still up? this will be here tomorrow`
  if (hour < 11) return `${time}, a good morning to start something`
  if (hour < 17) return `${time}, a fine afternoon to build`
  if (hour < 22) return `${time}, one small thing before dinner?`
  return `${time}, quiet hours`
}

console.log(
  '%c  /\\_/\\\n ( o.o )  oh, hello\n  > ^ <   the source is at https://github.com/trueberryless/skills',
  'font-family: monospace',
)

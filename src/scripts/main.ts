import './theme.ts'
import './copy.ts'
import './builder.ts'
import './adding.ts'

import { startHero } from './ascii/hero.ts'
import { startMeadow } from './ascii/meadow.ts'
import { isPaused, setPaused } from './ascii/screen.ts'
import { announce } from './status.ts'

const hero = document.querySelector<HTMLCanvasElement>('#balloon')
if (hero) startHero(hero)

const cat = document.querySelector<HTMLButtonElement>('#cat')
const meadow = document.querySelector<HTMLCanvasElement>('#meadow')
if (cat && meadow) {
  startMeadow(meadow, cat)
  cat.addEventListener('click', () => announce('The cat purrs.'))
}

const pauseButtons = [...document.querySelectorAll('[data-pause]')]
for (const button of pauseButtons) {
  button.addEventListener('click', () => {
    setPaused(!isPaused)
    showPaused()
  })
}
showPaused()

const greeting = document.querySelector('#greeting')
if (greeting) greeting.textContent = getGreeting(new Date())

function showPaused() {
  for (const button of pauseButtons) button.textContent = isPaused ? 'play' : 'pause'
}

function getGreeting(date: Date): string {
  const hour = date.getHours()
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (hour < 5) return `${time}, still up? this will be here tomorrow`
  if (hour < 11) return `${time}, a good morning to start something`
  if (hour < 17) return `${time}, a fine afternoon to build`
  if (hour < 22) return `${time}, one small thing before dinner?`
  return `${time}, quiet hours`
}

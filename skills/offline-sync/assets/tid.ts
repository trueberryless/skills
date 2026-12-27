const ALPHABET = '234567abcdefghijklmnopqrstuvwxyz'
const CLOCK_ID = BigInt(Math.floor(Math.random() * 1024))
const LENGTH = 13

let lastMicros = 0

export function createTid(now = Date.now()): string {
  lastMicros = Math.max(now * 1000, lastMicros + 1)
  let value = (BigInt(lastMicros) << 10n) | CLOCK_ID
  let tid = ''
  for (let index = 0; index < LENGTH; index++) {
    tid = ALPHABET[Number(value & 31n)] + tid
    value >>= 5n
  }
  return tid
}

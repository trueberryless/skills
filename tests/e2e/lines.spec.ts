import { expect, test, type Locator, type Page } from '@playwright/test'

const WIDTHS = [320, 390, 700, 768, 853, 1000, 1101, 1280, 1295, 1366, 1440, 1613, 1920]

for (const deviceScaleFactor of [1, 1.5, 2]) {
  test.describe(`at a scale of ${deviceScaleFactor}`, () => {
    test.use({ colorScheme: 'light', contextOptions: { reducedMotion: 'reduce' }, deviceScaleFactor })

    for (const path of ['/skills', '/prompts/own-look', '/?topic=accounts']) {
      test(`draws one thin line on every side of every card of ${path}`, async ({ page }) => {
        await page.goto(path)
        await page.addStyleTag({ content: '.header, .tray { visibility: hidden !important }' })
        const lists = await page.locator('.frame').all()
        expect(lists).not.toEqual([])
        for (const width of WIDTHS) {
          await page.setViewportSize({ height: 900, width })
          for (const list of lists) {
            expect(await getFlaws(page, list, deviceScaleFactor), `${path} at ${width}px`).toEqual([])
          }
        }
      })
    }
  })
}

async function getFlaws(page: Page, list: Locator, scale: number): Promise<string[]> {
  const clip = await list.evaluate((frame) => {
    const { bottom, left, right, top } = frame.getBoundingClientRect()
    const x = Math.floor(left + window.scrollX) - 10
    const y = Math.floor(top + window.scrollY) - 10
    return { height: Math.ceil(bottom - top) + 20, width: Math.ceil(right - left) + 20, x, y }
  })
  const image = (await page.screenshot({ clip, fullPage: true })).toString('base64')

  return list.evaluate(
    async (frame, { data, offset, ratio }) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!
      const toColor = (value: string) => {
        context.fillStyle = value
        context.fillRect(0, 0, 1, 1)
        return [...context.getImageData(0, 0, 1, 1).data]
      }
      const cards = [...frame.querySelectorAll<HTMLElement>('.card')].filter((card) => card.offsetParent)
      const style = getComputedStyle(cards[0]!)
      const [border, surface, outside] = [
        style.borderTopColor,
        style.backgroundColor,
        getComputedStyle(document.documentElement).backgroundColor,
      ].map(toColor)
      context.drawImage(bitmap, 0, 0)

      const getDistance = (pixel: number[], color: number[]) =>
        pixel.slice(0, 3).reduce((sum, channel, index) => sum + Math.abs(channel - color[index]!), 0)
      const getLines = (x: number, y: number, isAcross: boolean) => {
        const reach = Math.round(5 * ratio)
        const found: number[] = []
        for (let step = -reach; step <= reach; step++) {
          const at = [
            Math.round(x * ratio) + (isAcross ? step : 0),
            Math.round(y * ratio) + (isAcross ? 0 : step),
          ] as const
          const pixel = [...context.getImageData(...at, 1, 1).data]
          const distance = getDistance(pixel, border!)
          if (distance < getDistance(pixel, surface!) && distance < getDistance(pixel, outside!))
            found.push(at[isAcross ? 0 : 1])
        }
        return found
      }

      const flaws: string[] = []
      const edges = new Map<string, Set<string>>()
      for (const [index, card] of cards.entries()) {
        const rect = card.getBoundingClientRect()
        const [left, top] = [rect.left + window.scrollX - offset.x, rect.top + window.scrollY - offset.y]
        const [middleX, middleY] = [left + 14, top + rect.height / 2]
        const sides = {
          bottom: getLines(middleX, top + rect.height, false),
          left: getLines(left, middleY, true),
          right: getLines(left + rect.width, middleY, true),
          top: getLines(middleX, top, false),
        }
        for (const [side, line] of Object.entries(sides)) {
          if (line.length === 0 || line.length > Math.ceil(ratio))
            flaws.push(`card ${index + 1} ${side}: ${line.length}px`)
          if (side === 'left' || side === 'right') {
            const key = `${side} ${Math.round(left)}`
            edges.set(key, (edges.get(key) ?? new Set()).add(line.join()))
          }
        }
      }
      for (const [key, lines] of edges) if (lines.size > 1) flaws.push(`${key} is not in one line`)
      return flaws
    },
    { data: image, offset: clip, ratio: scale },
  )
}

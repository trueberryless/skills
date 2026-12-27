const WALL = { height: 1080, width: 1920 }

/** Where each tool and its label are in the images of the wall, in pixels. */
export const TOOLS: Record<string, Tool> = {
  'atproto-app': { box: [153, 36, 420, 364], label: [212, 404, 312, 68, 1.2], shade: [90, 10, 480, 470] },
  'atproto-data': { box: [745, 78, 490, 330], label: [792, 407, 313, 64, 0], shade: [640, 50, 640, 440] },
  'atproto-sign-in': { box: [1395, 40, 370, 358], label: [1378, 404, 313, 68, -1], shade: [1340, 20, 460, 435] },
  'offline-sync': { box: [165, 490, 410, 300], label: [217, 791, 310, 66, -0.8], shade: [60, 480, 560, 445] },
  'web-interface': { box: [650, 540, 620, 200], label: [805, 792, 310, 63, 0], shade: [590, 500, 750, 330] },
  'web-release': { box: [1425, 472, 280, 316], label: [1393, 790, 310, 68, 1], shade: [1400, 468, 420, 420] },
}

export function getPlacement([left, top, width, height]: readonly number[]): string {
  const values = {
    '--height': height! / WALL.height,
    '--left': left! / WALL.width,
    '--top': top! / WALL.height,
    '--width': width! / WALL.width,
  }
  return Object.entries(values)
    .map(([name, value]) => `${name}:${value.toFixed(5)}`)
    .join(';')
}

/** The same frame for every card, centered on the tool. */
export function getCardBox(name: string): readonly number[] {
  const [left, top, width, height] = TOOLS[name]!.box
  const size = { height: 380, width: 640 }
  return [left + (width - size.width) / 2, top + (height - size.height) / 2, size.width, size.height]
}

interface Tool {
  box: readonly [left: number, top: number, width: number, height: number]
  label: readonly [left: number, top: number, width: number, height: number, angle: number]
  /** The tool with its shadow in both themes. */
  shade: readonly [left: number, top: number, width: number, height: number]
}

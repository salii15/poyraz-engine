import { landSchema, trail } from './land.ts'
import { defaultGraphics } from './graphics.ts'
import { labels, type Kind, type Level, type Entity, type Rule } from './format.ts'
const defaults: Record<Kind, [string, Rule]> = {
  model: ['#ffffff', 'block'],
  hero: ['#ff9f25', 'none'],
  crystal: ['#ffcd24', 'collect'],
  gate: ['#8c5bff', 'finish'],
  pine: ['#16895d', 'block'],
  rock: ['#8493ad', 'block'],
  chest: ['#ae5030', 'collect'],
  mushroom: ['#ed5547', 'speed'],
  fence: ['#ae7146', 'block'],
  crate: ['#bc804a', 'block'],
  pillar: ['#bbc7da', 'block'],
  bush: ['#7fcf42', 'none'],
  spike: ['#d44f59', 'hurt'],
}
export function make(kind: Kind, x = 0, z = 0, id = crypto.randomUUID() as string): Entity {
  const [color, rule] = defaults[kind]
  return {
    id,
    kind,
    name: labels[kind],
    x,
    z,
    y: 0,
    scale: 1,
    yaw: 0,
    visible: true,
    rule,
    color,
    spin: kind === 'crystal',
    points: 1,
  }
}
export function highlands(): Level {
  const p = preset('forest', true)
  p.land = landSchema.parse({})
  p.graphics = { ...defaultGraphics, tone: 'aces', exposure: 1.02 }
  p.name = 'Çam Geçidi'
  p.speed = 6
  p.goal = 3
  for (const z of [-6, -15, -26, -38]) {
    const e = make(z === -38 ? 'gate' : 'crystal', trail(z), z, 'ridge-' + -z)
    if (e.kind === 'gate') e.scale = 1.5
    p.entities.push(e)
  }
  return p
}
export function preset(theme: Level['theme'] = 'forest', empty = false): Level {
  const entities: Entity[] = []
  function add(kind: Kind, x: number, z: number, scale = 1, yaw = 0) {
    const num = entities.filter((e) => e.kind === kind).length + 1
    const e = make(kind, x, z, 'obj-' + entities.length)
    if (num > 1) e.name += ' ' + num
    if (theme === 'snow' && kind === 'pine') e.color = '#4c99b3'
    if (theme === 'desert' && kind === 'rock') e.color = '#bd634a'
    if (theme === 'desert' && kind === 'crystal') e.color = '#36fcee'
    if (theme === 'snow' && kind === 'crystal') e.color = '#f569ba'
    entities.push({ ...e, scale, yaw })
  }
  add('hero', 0, 3, 1.1, 22)
  if (!empty) {
    add('gate', theme === 'snow' ? -3 : theme === 'desert' ? 3 : 0, -5, 1.18)
    for (const [x, z] of (theme === 'forest'
      ? [
          [-3.6, 3.45],
          [3.7, 3.4],
          [-2.55, -0.34],
          [2.7, -0.55],
          [0, -2.2],
        ]
      : theme === 'snow'
        ? [
            [3, 5],
            [4, 1],
            [3, -3],
            [-2, -2],
          ]
        : [
            [-4, 4],
            [-3, 0],
            [-2, -4],
          ]) as [number, number][])
      add('crystal', x, z)
    for (const [x, z, s] of [
      [-6, 1, 1.36],
      [-5.3, -3.7, 1.18],
      [-3.95, -5.9, 0.89],
      [5.6, -3.9, 1.45],
      [6.6, -2, 1],
      [6.3, 2.35, 1.15],
      [5.5, 5, 0.82],
      [-6.4, 4.4, 0.83],
      [-6.95, -2, 0.83],
    ] as const)
      add(theme === 'desert' ? 'pillar' : 'pine', x, z, s)
    for (const [x, z, s] of [
      [-5.1, 1.7, 1.02],
      [-6.3, 5.7, 0.9],
      [5.2, 1.9, 0.75],
      [4.9, -2.85, 0.87],
      [-4.9, -2.7, 0.66],
      [6, 5.7, 0.84],
    ] as const)
      add('rock', x, z, s)
    add('fence', -2.85, 5.45, 0.92, 10)
    add('fence', 3.27, 5.64, 0.93, -9)
    add('bush', 4.55, 5.55)
    add('bush', -5.14, -1.2, 0.91)
    add('mushroom', -4.9, 3.73, 0.86)
    add('chest', 4.1, -1.93, 0.94, -25)
    if (theme !== 'forest') {
      add('spike', 0.1, 0.05, 1.5)
      add('spike', 1.68, 0.05, 1.3)
    }
  }
  return {
    name: empty
      ? 'Yeni oyun'
      : { forest: 'Kristal Vadisi', desert: 'Kanyon Koşusu', snow: 'Karlı Zirveler' }[theme],
    theme,
    light: theme === 'desert' ? 'sunset' : 'day',
    entities,
    goal: empty ? 0 : entities.filter((e) => e.kind === 'crystal').length,
    speed: 4.6,
  }
}

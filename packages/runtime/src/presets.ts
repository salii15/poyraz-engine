import { waters } from './ocean.ts'
import { dashboard } from './widgets.ts'
import { elevation } from './land.ts'
import { rigDefaults, type RigKind } from './rigConfig.ts'
import { climateDefault } from './climate.ts'
import { alpineLook, landSchema, trail } from './land.ts'
import { defaultGraphics } from './graphics.ts'
import { vrRoomScaleXR } from './xr.ts'
import { labels, type Kind, type Level, type Entity, type Rule } from './format.ts'
import { standard, type CarrierConfig } from './carrier/config.ts'
export function carrierLevel(config: CarrierConfig = standard): Level {
  const level = preset('forest', true)
  level.name = 'Poyraz 07'
  level.goal = 0
  level.carrier = { ...config }
  level.entities[0]!.name = 'Pilot'
  return level
}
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

export function training(kind: RigKind) {
  const p = highlands(),
    l = p.land!
  const plane = kind === 'plane',
    boat = kind === 'boat' || kind === 'ship',
    ship = kind === 'ship'
  p.name = ship ? 'Fener Boğazı' : plane ? 'Uçuş Okulu' : boat ? 'Açık Deniz' : 'Dağ Sürüşü'
  p.vehicle = rigDefaults(kind)
  p.gravity = 9.81
  p.climate = {
    ...climateDefault,
    mode: plane ? 'clear' : boat ? 'cloudy' : 'auto',
    hour: plane ? 10 : boat ? 15 : 7.5,
    wind: plane ? 0 : 4,
  }
  l.size = 2048
  l.relief = plane || boat ? 0 : 0.78
  l.look = { ...alpineLook }
  l.layers[0]!.color = '#738149'
  if (boat) {
    l.sea = { height: 4, swell: 0.94 }
    if (ship) {
      p.widgets = dashboard('deniz')
      l.sea = { height: 7, swell: 1.08, ocean: { ...waters.shelf } }
      l.relief = 0.91
      l.layers[1]!.color = '#cfae7c'
      l.nature.trees = 40
      l.nature.rocks = 62
      p.climate.wind = 6
      p.climate.bearing = 175
      p.climate.hour = 16.6
      p.climate.mode = 'clear'
    } else l.nature.grass = l.nature.trees = l.nature.rocks = 0
  } else {
    if (plane) {
      l.nature.trees = 6
      l.nature.grass = 15
      l.nature.rocks = 0
    }
    l.paths = [
      {
        id: 'course',
        kind: 'road',
        width: plane ? 22 : 9,
        depth: 1,
        offset: 0,
        points: (plane
          ? [70, 0, -160, -320, -640, -970]
          : [45, 0, -60, -130, -195, -260, -410]
        ).map((z) => ({ x: 0, y: 0, z })),
      },
    ]
  }
  p.entities = p.entities.slice(0, 1)
  for (const [i, z] of (plane ? [-60, -145, -205, -291] : [-48, -103, -169, -241]).entries()) {
    const e = make('gate', 0, z, 'marker-' + i)
    e.rule = i === 3 ? 'finish' : 'collect'
    e.name = i === 3 ? 'Bitiş' : 'Kontrol noktası ' + (i + 1)
    e.scale = plane || ship ? 3 : 2.25
    e.y = ship
      ? Math.max(0, l.sea!.height - elevation(l, e.x, e.z))
      : boat
        ? 4
        : plane && i === 3
          ? 10
          : 0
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
export const landscapes = {
  summit: 'Dağ Tüneli',
  isle: 'Mercan Denizi',
  sky: 'Gece Göğü',
  delta: 'Nehir Vadisi',
} as const
export function landscapePreset(id: keyof typeof landscapes): Level {
  const p = highlands(),
    l = p.land!
  p.name = landscapes[id]
  const xyz = (x: number, z: number, y = 0) => ({ x, y, z })
  const common = { offset: 0, width: 6, depth: 1.5 }
  if (id === 'summit') {
    l.relief = 1.55
    l.paths = [
      {
        ...common,
        id: 'pass',
        kind: 'cave',
        width: 8,
        depth: 2,
        points: [xyz(-3, -5), xyz(-5, -15), xyz(-4, -24)],
      },
    ]
    l.layers[0]!.color = '#839073'
  } else if (id === 'isle') {
    l.island = true
    l.sea = { height: 0, swell: 1.2 }
    l.nature.trees = 18
    l.layers[0]!.color = '#9eaf58'
    l.layers[1]!.color = '#e6c288'
    p.light = 'sunset'
  } else if (id === 'sky') {
    l.relief = 0.12
    l.nature.trees = 8
    p.light = 'night'
    p.graphics = { ...p.graphics!, bloom: true, bloomPower: 0.52, exposure: 1.32 }
    l.paths = [
      {
        ...common,
        id: 'route',
        kind: 'road',
        points: [3, -6, -15, -26, -38].map((z) => xyz(z === 3 ? 0 : trail(z), z)),
      },
    ]
  } else {
    l.relief = 0.46
    l.paths = [
      {
        ...common,
        id: 'river',
        kind: 'river',
        points: [
          xyz(11, -64, 2),
          xyz(6, -26, 1),
          xyz(9, -12, 0.2),
          xyz(8, 6, -0.2),
          xyz(11, 14, -0.4),
        ],
      },
      {
        ...common,
        id: 'lake',
        kind: 'lake',
        points: [xyz(4, 12, -0.4), xyz(14, 8), xyz(22, 20), xyz(6, 23)],
      },
      {
        ...common,
        id: 'road',
        kind: 'road',
        points: [3, -6, -15, -26, -38].map((z) => xyz(z === 3 ? 0 : trail(z), z)),
      },
    ]
  }
  return p
}

export function spatialLab(): Level {
  const level = preset('forest', true)
  level.name = 'Spatial XR Lab'
  level.theme = 'forest'
  level.light = 'day'
  level.goal = 4
  level.speed = 6
  level.xr = {
    ...vrRoomScaleXR,
    enabled: true,
    vr: true,
    ar: true,
    worldScale: 0.35,
    arPassthrough: true,
    arHitTest: true,
    handTracking: true,
    locomotion: 'both',
  }
  level.hud = {
    right: false,
    score: true,
    tips: true,
    accent: '#58efcb',
    scale: 1,
    hint: 'Explore in VR or place on a tabletop in AR',
  }
  const add = (kind: Kind, x: number, z: number, y = 0, scale = 1, color?: string) => {
    const e = make(kind, x, z, 'xr-' + level.entities.length)
    e.y = y
    e.scale = scale
    if (color) e.color = color
    level.entities.push(e)
  }
  add('gate', 0, -5.5, 0, 1.35, '#58efcb')
  add('crystal', -2.6, -1.2, 0.4, 1.15, '#58efcb')
  add('crystal', 2.6, -1.2, 0.4, 1.15, '#a78bfa')
  add('crystal', -1.8, -3.6, 0.6, 1.15, '#38bdf8')
  add('crystal', 1.8, -3.6, 0.6, 1.15, '#f472b6')
  add('pillar', -4.2, -4.5, 0, 1.2)
  add('pillar', 4.2, -4.5, 0, 1.2)
  add('pillar', -4.2, 1.5, 0, 1.0)
  add('pillar', 4.2, 1.5, 0, 1.0)
  add('pine', -6, -2.5, 0, 1.1)
  add('pine', 6, -2.5, 0, 1.1)
  add('rock', -5.4, 2.6, 0, 0.9)
  add('rock', 5.4, 2.6, 0, 0.9)
  return level
}

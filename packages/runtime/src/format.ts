import { audioSchema } from './sound.ts'
import { rigSchema } from './rigConfig.ts'
import { climateSchema } from './climate.ts'
import { landSchema, landLimit } from './land.ts'
import { graphicsSchema } from './graphics.ts'
import { xrSchema } from './xr.ts'
import { baked } from './lighting.ts'
import { widgetsSchema } from './widgets.ts'
import { graph } from './graph.ts'
import { z } from 'zod'

export const labels = {
  model: '3D Model',
  hero: 'Explorer',
  crystal: 'Crystal',
  pine: 'Pine Tree',
  rock: 'Rock',
  gate: 'Gate',
  chest: 'Chest',
  mushroom: 'Mushroom',
  fence: 'Fence',
  crate: 'Crate',
  pillar: 'Pillar',
  bush: 'Bush',
  spike: 'Spike',
}
export const rules = {
  none: 'No interaction',
  block: 'Block path',
  collect: 'Add points & collect',
  finish: 'Win when reached',
  hurt: 'Lose game',
  speed: 'Speed boost & collect',
}
export const themes = { forest: 'Emerald Valley', desert: 'Crimson Canyon', snow: 'Frost Peaks' }
export const lights = { day: 'Daylight', sunset: 'Sunset', night: 'Moonlight' }
export type Kind = keyof typeof labels
export type Rule = keyof typeof rules
function keys<T extends object>(record: T) {
  return Object.keys(record) as (keyof T & string)[]
}
const text = z.string().trim().min(1).max(56)
const axis = z.number().min(-1024).max(1024)
const body = z.strictObject({
  mode: z.enum(['static', 'dynamic', 'sensor']),
  shape: z.enum(['box', 'sphere']),
  size: z.number().min(0.1).max(8),
  height: z.number().min(0.1).max(8),
  depth: z.number().min(0.1).max(8),
  mass: z.number().min(0.1).max(100),
  friction: z.number().min(0).max(1),
  bounce: z.number().min(0).max(1),
  fixed: z.boolean(),
})
export type BodyConfig = z.infer<typeof body>
export function bodySettings(e: Entity): BodyConfig {
  if (e.body) return e.body
  const hero = e.kind === 'hero'
  const [size, height, depth] = hero
    ? [0.76, 1.62, 0.7]
    : e.kind === 'gate'
      ? [2.58, 2.74, 1.2]
      : e.kind === 'fence'
        ? [2.24, 1, 0.25]
        : e.kind === 'pine'
          ? [0.88, 3, 0.88]
          : e.kind === 'rock'
            ? [1.52, 1.23, 1.36]
            : [1.22, 1.25, 1.22]
  return {
    mode: hero ? 'dynamic' : e.rule === 'block' ? 'static' : 'sensor',
    shape: 'box',
    size: size!,
    height: height!,
    depth: depth!,
    mass: hero ? 4 : 1,
    friction: hero ? 0.02 : 0.45,
    bounce: 0,
    fixed: hero,
  }
}
const modelId = z.string().regex(/^[a-f0-9]{64}$/)
const modelData = z.strictObject({
  id: modelId,
  uv1: z.boolean().optional(),
  type: z.enum(['glb', 'obj', 'fbx']),
  clips: z
    .array(z.strictObject({ name: z.string().max(100), duration: z.number().nonnegative() }))
    .max(128)
    .optional(),
  data: z
    .string()
    .min(4)
    .max(11184812)
    .regex(/^[a-zA-Z0-9+/]+={0,2}$/),
})
export type ModelData = z.infer<typeof modelData>
const fraction = z.number().min(0).max(1)
export const channels = [
  'albedo',
  'normal',
  'rough',
  'metal',
  'ao',
  'orm',
  'emissive',
  'light',
] as const
export type Channel = (typeof channels)[number]
const bitmap = z.strictObject({
  id: modelId,
  name: z.string().max(96),
  data: z
    .string()
    .max(8388608)
    .regex(/^iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/)
    .refine((value) => {
      try {
        const header = Uint8Array.from(atob(value.slice(0, 32)), (c) => c.charCodeAt(0))
        const view = new DataView(header.buffer)
        const w = view.getUint32(16),
          h = view.getUint32(20)
        return w > 0 && h > 0 && w <= 2048 && h <= 2048
      } catch {
        return false
      }
    }),
})
export type Bitmap = z.infer<typeof bitmap>
export const shaders = {
  standard: 'Standard PBR',
  concrete: 'Concrete',
  brushed: 'Brushed Steel',
  basalt: 'Basalt',
  asphalt: 'Wet Asphalt',
}
const surfaceSchema = z.strictObject({
  metalness: fraction,
  roughness: fraction,
  emission: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  intensity: z.number().min(0).max(4),
  opacity: z.number().min(0.05).max(1),
  solid: z.boolean(),
  wire: z.boolean(),
  shader: z.enum(keys(shaders)).optional(),
  detail: fraction.optional(),
  wet: fraction.optional(),
  repeat: z.number().min(0.25).max(32).optional(),
  normalPower: z.number().min(0).max(3).optional(),
  aoPower: fraction.optional(),
  lightPower: z.number().min(0).max(6).optional(),
  lightUV: z.union([z.literal(0), z.literal(1)]).optional(),
  maps: z.partialRecord(z.enum(channels), modelId).optional(),
})
export type Surface = z.infer<typeof surfaceSchema>
export const lodOptions = {
  auto: 'Automatic',
  full: 'LOD 0 · Full',
  medium: 'LOD 1 · Medium',
  low: 'LOD 2 · Low',
}
export const shadowOptions = {
  auto: 'Automatic',
  full: 'Original mesh',
  box: 'Box proxy',
  oval: 'Oval proxy',
  off: 'Off',
}
const assetId = z.string().regex(/^[a-z0-9-]{1,48}$/)
const entity = z.strictObject({
  id: assetId,
  prefab: assetId.optional(),
  kind: z.enum(keys(labels)),
  name: text,
  x: axis,
  y: z.number().min(0).max(400),
  z: axis,
  yaw: z.number().min(-360).max(360),
  scale: z.number().min(0.3).max(3),
  color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  visible: z.boolean(),
  rule: z.enum(keys(rules)),
  points: z.int().min(1).max(100),
  spin: z.boolean(),
  lod: z.enum(keys(lodOptions)).optional(),
  shadow: z.enum(keys(shadowOptions)).optional(),
  material: surfaceSchema.optional(),
  graph: graph.optional(),
  body: body.optional(),
  model: modelId.optional(),
  motion: z
    .strictObject({
      idle: z.int().min(-1).max(127).optional(),
      walk: z.int().min(-1).max(127).optional(),
      run: z.int().min(-1).max(127).optional(),
      airborne: z.int().min(-1).max(127).optional(),
      facing: z.number().min(-180).max(180).optional(),
      jump: z.number().min(1).max(16).optional(),
      sprint: z.number().min(1).max(3).optional(),
      preview: z.int().min(-1).max(127).optional(),
      rate: z.number().min(0.1).max(3).optional(),
    })
    .optional(),
})
import { carrierSchema } from './carrier/config.ts'
const level = z
  .strictObject({
    name: text,
    carrier: carrierSchema.optional(),
    land: landSchema.optional(),
    climate: climateSchema.optional(),
    audio: audioSchema.optional(),
    vehicle: rigSchema.optional(),
    widgets: widgetsSchema.optional(),
    hud: z
      .strictObject({
        right: z.boolean(),
        score: z.boolean(),
        tips: z.boolean(),
        accent: z.string().regex(/^#[0-9a-f]{6}$/i),
        scale: z.number().min(0.75).max(1.25),
        hint: z.string().max(64),
      })
      .optional(),
    graphics: graphicsSchema.optional(),
    xr: xrSchema.optional(),
    panorama: z
      .strictObject({
        name: z.string().max(96),
        width: z.int().min(2).max(4096),
        data: z
          .string()
          .max(16777216)
          .regex(/^[a-zA-Z0-9+/]+={0,2}$/),
      })
      .optional(),
    theme: z.enum(keys(themes)),
    light: z.enum(keys(lights)),
    speed: z.number().min(1).max(12),
    gravity: z.number().min(1).max(40).optional(),
    coast: z
      .strictObject({
        vehicle: z.boolean().optional(),
        sky: z.boolean(),
        trees: z.boolean(),
        sea: z.boolean(),
        swell: z.number().min(0).max(2),
        fog: z.number().min(0).max(0.04),
        exposure: z.number().min(0.4).max(2),
      })
      .optional(),
    goal: z.int().min(0).max(999),
    bake: z
      .strictObject({
        data: bitmap.shape.data,
        resolution: z.union([z.literal(256), z.literal(512), z.literal(1024)]),
        count: z.int().min(0).max(121),
        strength: fraction,
        enabled: z.boolean(),
        key: z.string().regex(/^[a-f0-9]{1,8}$/),
      })
      .optional(),
    performance: z
      .strictObject({ lod: z.boolean(), proxies: z.boolean(), bias: z.number().min(0.5).max(2) })
      .optional(),
    textures: z.array(bitmap).max(64).optional(),
    models: z.array(modelData).max(20).optional(),
    entities: z.array(entity).min(1).max(120),
  })
  .refine(
    (p) =>
      (p.graphics?.environment !== 'custom' || !!p.panorama) &&
      new Set(p.textures?.map((t) => t.id)).size === (p.textures?.length ?? 0) &&
      p.entities.every((e) =>
        Object.values(e.material?.maps ?? {}).every((id) => p.textures?.some((t) => t.id === id)),
      ) &&
      (!p.land ||
        p.land.layers.every((s) =>
          Object.values(s.maps ?? {}).every((id) => p.textures?.some((t) => t.id === id)),
        )) &&
      (!p.vehicle ||
        (!!p.land && ((p.vehicle.kind !== 'boat' && p.vehicle.kind !== 'ship') || !!p.land.sea))) &&
      (!!p.land || p.entities.every((e) => e.y <= 5)) &&
      (!p.climate || !!(p.land || p.coast)) &&
      !(p.land && (p.coast || p.bake)) &&
      p.entities.every((e) =>
        p.land
          ? Math.max(Math.abs(e.x), Math.abs(e.z)) <= landLimit(p.land)
          : Math.abs(e.x) <= 8 && Math.abs(e.z) <= (p.coast ? 80 : 8),
      ) &&
      p.entities.filter((e) => e.model).length <= 20 &&
      p.entities.every((e) =>
        e.kind === 'model' || (e.kind === 'hero' && e.model)
          ? p.models?.some((m) => m.id === e.model)
          : !e.model,
      ) &&
      new Set(p.entities.map((e) => e.id)).size === p.entities.length &&
      p.entities.filter((e) => e.kind === 'hero').length === 1,
  )
export type Entity = z.infer<typeof entity>
export type Level = z.infer<typeof level>
const payload = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('object'),
    entity: entity.refine(
      (o) => !o.prefab && o.kind !== 'hero' && (o.kind === 'model' ? !!o.model : !o.model),
    ),
    prefab: z.strictObject({ id: assetId, revision: z.int().min(1).max(2147483647) }).optional(),
  }),
  z.strictObject({
    type: z.literal('material'),
    color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
    material: surfaceSchema.optional(),
  }),
  z.strictObject({ type: z.literal('blueprint'), graph }),
  z.strictObject({ type: z.literal('texture'), ref: modelId }),
])
const directory = z.strictObject({ id: assetId, name: text, parent: assetId.nullable() })
const entry = directory.extend({ favorite: z.boolean(), payload })
export type ContentItem = z.infer<typeof entry>
export type Payload = ContentItem['payload']
export function dependencies(item: Payload) {
  const object = item.type === 'object' ? item.entity : undefined
  const mat = item.type === 'material' ? item.material : object?.material
  return {
    model: object?.model,
    images: new Set(item.type === 'texture' ? [item.ref] : Object.values(mat?.maps ?? {})),
  }
}
const content = z
  .strictObject({
    folders: z.array(directory).max(128),
    items: z.array(entry).max(512),
  })
  .refine(({ folders, items }) => {
    const rows = [...folders, ...items]
    if (new Set(rows.map((f) => f.id)).size !== rows.length) return false
    const parents = new Map(folders.map((f) => [f.id, f.parent]))
    return rows.every((row) => {
      let id = row.parent
      for (let i = 0; id !== null; i++) {
        if (!parents.has(id) || i >= folders.length) return false
        id = parents.get(id)!
      }
      return true
    })
  })
export type Content = z.infer<typeof content>
export function validLinks(level: Level, content?: Content) {
  const classes = new Map<string, Entity>()
  for (const { payload } of content?.items ?? []) {
    if (payload.type !== 'object' || !payload.prefab) continue
    if (classes.has(payload.prefab.id)) return false
    classes.set(payload.prefab.id, payload.entity)
  }
  return level.entities.every((e) => {
    if (!e.prefab) return true
    const master = classes.get(e.prefab)
    return master && master.kind === e.kind && master.model === e.model
  })
}
const project = z
  .strictObject({
    version: z.literal(1),
    level,
    selected: z.string().max(48),
    content: content.optional(),
  })
  .refine(({ level, content }) => validLinks(level, content))
  .refine(
    ({ level, content }) =>
      !content ||
      content.items.every(({ payload }) => {
        const { model, images } = dependencies(payload)
        return (
          (!model || level.models?.some((m) => m.id === model)) &&
          [...images].every((id) => level.textures?.some((t) => t.id === id))
        )
      }),
  )
const assetBundle = z
  .strictObject({
    version: z.literal(1),
    name: text,
    payload,
    model: modelData.optional(),
    textures: z.array(bitmap).max(channels.length),
  })
  .refine((b) => {
    const { model, images } = dependencies(b.payload)
    return (
      model === b.model?.id &&
      images.size === b.textures.length &&
      [...images].every((id) => b.textures.some((t) => t.id === id))
    )
  })
export type AssetBundle = z.infer<typeof assetBundle>
export function bundle(item: ContentItem, p: Level): AssetBundle {
  const { model, images } = dependencies(item.payload)
  return assetBundle.parse({
    version: 1,
    name: item.name,
    payload: item.payload,
    model: p.models?.find((m) => m.id === model),
    textures: p.textures?.filter((t) => images.has(t.id)) ?? [],
  })
}
export function saveAsset(data: AssetBundle) {
  return pack('PZA1', assetBundle.parse(data))
}
export async function openAsset(file: Blob) {
  const result = assetBundle.safeParse(await read(file, 'PZA1'))
  if (!result.success) throw Error('Asset file or its dependencies are missing.')
  return result.data
}
export function addDependencies(level: Level, asset: AssetBundle): Level {
  const models = [...(level.models ?? [])],
    textures = [...(level.textures ?? [])]
  function merge<T extends { id: string; data: string }>(all: T[], item: T) {
    const prior = all.find((m) => m.id === item.id)
    if (prior && prior.data !== item.data) throw Error('Conflicting content exists with the same ID.')
    if (!prior) all.push(item)
  }
  if (asset.model) merge(models, asset.model)
  for (const image of asset.textures) merge(textures, image)
  if (models.length > 20 || textures.length > 64) throw Error('Project asset limit exceeded.')
  return { ...level, models, textures }
}
const game = z.strictObject({
  version: z.literal(1),
  runtime: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
    z.literal(7),
    z.literal(8),
    z.literal(9),
    z.literal(10),
    z.literal(11),
  ]),
  library: z.literal(1),
  level,
})
export type Source = z.infer<typeof project>

export function checkPlayable(p: Level) {
  if (p.carrier) {
    carrierSchema.parse(p.carrier)
    return
  }
  const active = p.entities.filter((e) => e.visible)
  if (!active.some((e) => e.kind === 'hero')) throw Error('Make the Explorer visible.')
  const hasOp = (op: string) =>
    [...active, ...(p.widgets ?? [])].some((e) => e.graph?.nodes.some((n) => n.op === op))
  const flowWin = hasOp('win')
  if (!flowWin && !active.some((e) => !e.graph && e.kind !== 'hero' && e.rule === 'finish'))
    throw Error('Add a gate or finish rule to make the level winnable.')
  if (
    !flowWin &&
    !hasOp('bonus') &&
    active.reduce(
      (sum, e) => sum + (!e.graph && e.rule === 'collect' && e.kind !== 'hero' ? e.points : 0),
      0,
    ) < p.goal
  )
    throw Error('Not enough points in the scene. Add crystals or lower the goal.')
}

const limit = 24 * 1024 * 1024
const MAX_JSON_DEPTH = 32
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!
  return diff === 0
}

function assertSafeObjectGraph(value: unknown, depth = 0): void {
  if (depth > MAX_JSON_DEPTH) throw Error('Package structure exceeds maximum nesting depth.')
  if (value === null || typeof value !== 'object') return
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) assertSafeObjectGraph(value[i], depth + 1)
    return
  }
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) throw Error('Package contains forbidden object key.')
    assertSafeObjectGraph((value as Record<string, unknown>)[key], depth + 1)
  }
}

export function safeJsonParse(raw: string): unknown {
  const parsed = JSON.parse(raw, (key, value: unknown) => {
    if (FORBIDDEN_KEYS.has(key)) throw Error('Package contains forbidden object key.')
    return value
  }) as unknown
  assertSafeObjectGraph(parsed)
  return parsed
}

async function pack(magic: string, data: unknown) {
  const body = new TextEncoder().encode(JSON.stringify(data))
  if (body.length + 36 > limit) throw Error('Package size exceeds the 24 MiB limit.')
  const bytes = new Uint8Array(36 + body.length)
  bytes.set(new TextEncoder().encode(magic))
  bytes.set(new Uint8Array(await crypto.subtle.digest('SHA-256', body)), 4)
  bytes.set(body, 36)
  return bytes
}
export function saveProject(source: Source) {
  return pack('PZP1', project.parse(source))
}
export function pruneTextures(p: Level, catalog?: Content) {
  if (!p.textures) return p
  const used = new Set(p.entities.flatMap((e) => Object.values(e.material?.maps ?? {})))
  for (const item of catalog?.items ?? [])
    for (const id of dependencies(item.payload).images) used.add(id)
  for (const layer of p.land?.layers ?? [])
    for (const id of Object.values(layer.maps ?? {})) used.add(id)
  return { ...p, textures: p.textures.filter((t) => used.has(t.id)) }
}
export function buildGame(p: Level) {
  checkPlayable(p)
  const playable = {
    ...p,
    entities: p.entities
      .filter((e) => e.visible)
      .map((e) => {
        if (!e.prefab) return e
        const copy = { ...e }
        delete copy.prefab
        return copy
      }),
  }
  if (p.graphics?.environment !== 'custom') delete playable.panorama
  if (!baked(p)) delete playable.bake
  if (p.models)
    playable.models = p.models.filter((m) => playable.entities.some((e) => e.model === m.id))
  return pack(
    'PZG1',
    game.parse({
      version: 1,
      runtime: p.carrier
        ? 11
        : p.audio ||
            p.climate?.mode === 'storm' ||
            p.climate?.moon !== undefined ||
            p.climate?.lightning !== undefined ||
            p.climate?.cover !== undefined ||
            p.climate?.haze !== undefined ||
            p.land?.sea?.ocean ||
            p.vehicle?.kind === 'ship' ||
            p.widgets?.some((w) => w.symbol || w.meter || w.kind === 'gauge' || w.kind === 'icon')
          ? 10
          : p.vehicle || p.climate || p.entities.some((e) => e.y > 5)
            ? 9
            : p.land?.look ||
                p.widgets?.length ||
                p.entities.some((e) =>
                  e.graph?.nodes.some((n) =>
                    ['heal', 'damage', 'giveItem', 'takeItem', 'hasItem', 'healthy'].includes(n.op),
                  ),
                )
              ? 8
              : p.land || p.hud
                ? 7
                : 5,
      library: 1,
      level: pruneTextures(playable),
    }),
  )
}
async function read(file: Blob, magic: string) {
  if (file.size > limit || file.size <= 36) throw Error('Invalid package size.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const decode = new TextDecoder('utf-8', { fatal: true })
  if (decode.decode(bytes.slice(0, 4)) !== magic)
    throw Error(
      magic === 'PZA1'
        ? 'Select a .poyasset file.'
        : magic === 'PZP1'
          ? 'Select a .poyproj file to edit.'
          : 'Select a .poygame file to play.',
    )
  const body = bytes.slice(36)
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', body))
  if (!timingSafeEqualBytes(sum, bytes.subarray(4, 36))) throw Error('Package is corrupted or incomplete.')
  try {
    return safeJsonParse(decode.decode(body))
  } catch {
    throw Error('Invalid package contents.')
  }
}
export function validateSource(data: unknown): Source {
  const result = project.safeParse(data)
  if (!result.success) throw Error('Project is not compatible with this version.')
  return result.data
}
export async function openProject(file: Blob) {
  return validateSource(await read(file, 'PZP1'))
}
export async function openGame(file: Blob) {
  const result = game.safeParse(await read(file, 'PZG1'))
  if (!result.success) throw Error('Game package is not compatible with this engine.')
  if (result.data.level.carrier && result.data.runtime !== 11)
    throw Error('Carrier deck project requires Runtime 11.')
  checkPlayable(result.data.level)
  return result.data.level
}

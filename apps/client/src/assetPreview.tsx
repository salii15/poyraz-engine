import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { releaseTree } from '@platform/engine'
import { asset, reflectionMap, surface } from '@platform/runtime/world'
import { decodeModel } from '@platform/runtime/model'
import { make } from '@platform/runtime/presets'
import type { Level, Payload } from '@platform/runtime/format'
import { imageUrl } from './contentIO'
import { Box } from 'lucide-react'

// Share a single offscreen renderer across visible tiles and paint only on changes.
let renderer: T.WebGLRenderer | undefined
let expiry: ReturnType<typeof setTimeout>
function paint(canvas: HTMLCanvasElement, scene: T.Scene, camera: T.Camera) {
  const gpu = (renderer ??= new T.WebGLRenderer({ antialias: true, alpha: true }))
  clearTimeout(expiry)
  expiry = setTimeout(() => {
    gpu.dispose()
    gpu.forceContextLoss()
    renderer = undefined
  }, 15000)
  gpu.setSize(canvas.width, canvas.height, false)
  gpu.render(scene, camera)
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(gpu.domElement, 0, 0)
}
type Props = { data: Payload; level: Level; large?: boolean }
export function AssetPreview({ data, level, large }: Props) {
  if (data.type === 'texture')
    return (
      <img
        draggable={false}
        src={imageUrl(level.textures?.find((t) => t.id === data.ref))}
        alt=""
      />
    )
  if (data.type === 'blueprint') {
    const { nodes, edges } = data.graph
    const left = Math.min(...nodes.map((n) => n.x)),
      top = Math.min(...nodes.map((n) => n.y))
    const width = Math.max(...nodes.map((n) => n.x)) - left + 200,
      height = Math.max(...nodes.map((n) => n.y)) - top + 112
    return (
      <svg
        className="bp-preview"
        viewBox={[left - 10, top - 10, width + 20, height + 20].join(' ')}
      >
        {edges.map((edge, i) => {
          const a = nodes.find((n) => n.id === edge.from),
            b = nodes.find((n) => n.id === edge.to)
          if (!a || !b) return null
          return (
            <path
              key={i}
              d={'M' + (a.x + 140) + ' ' + (a.y + 46) + ' L' + (b.x + 45) + ' ' + (b.y + 46)}
              stroke="#a693ef"
              strokeWidth="9"
            />
          )
        })}
        {nodes.map((n) => (
          <g key={n.id} transform={'translate(' + n.x + ',' + n.y + ')'}>
            <rect width="182" height="98" rx="11" fill="#253044" stroke="#869abd" strokeWidth="3" />
            <rect width="182" height="34" rx="6" fill="#9270e0" />
            <text x="9" y="73" fill="white" fontSize="24">
              {n.op}
            </text>
          </g>
        ))}
      </svg>
    )
  }
  return <ModelPreview level={level} data={data} large={large} />
}
function ModelPreview({ data, level, large }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [failed, fail] = useState(false)
  const rotate = useRef<(x: number) => void>(undefined)
  const angle = useRef(0)
  const state = useRef(level)
  state.current = level
  useEffect(() => {
    const canvas = ref.current!
    if (data.type !== 'object' && data.type !== 'material') return
    let closed = false,
      object: T.Object3D | undefined,
      started = false
    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(-1.25, 1.25, 1, -1, 0.01, 1000)
    const light = new T.DirectionalLight('#ffefda', 2.55)
    light.position.set(-3, 6, 5)
    scene.add(light, new T.HemisphereLight('#e8f3ff', '#e4cab0', 1.75))
    let env: T.Texture | undefined
    const redraw = () => {
      if (!closed) paint(canvas, scene, camera)
    }
    const init = async () => {
      const p = state.current
      const e =
        data.type === 'object'
          ? data.entity
          : { ...make('rock'), color: data.color, material: data.material }
      const model = p.models?.find((m) => m.id === e.model)
      object =
        data.type === 'material'
          ? new T.Mesh(
              new T.SphereGeometry(1, 48, 32),
              new T.MeshStandardMaterial({ color: e.color }),
            )
          : model
            ? (await decodeModel(model)).root
            : asset(e, p.theme)
      if (closed) {
        releaseTree(object)
        return
      }
      const sphere = new T.Box3().setFromObject(object, true).getBoundingSphere(new T.Sphere())
      object.position.sub(sphere.center)
      const pivot = new T.Group()
      pivot.rotation.y = angle.current
      pivot.add(object)
      scene.add(pivot)
      surface(object, e, () => (env ??= reflectionMap()), p, redraw)
      camera.position.set(3, 3, 7)
      camera.lookAt(0, 0, 0)
      camera.zoom = (data.type === 'material' ? 1.53 : 1.08) / Math.max(0.001, sphere.radius)
      camera.updateProjectionMatrix()
      rotate.current = (x) => {
        angle.current += x * 0.017
        pivot.rotation.y = angle.current
        redraw()
      }
      redraw()
    }
    let pending: ReturnType<typeof setTimeout> | undefined
    const start = () => {
      void init().catch(() => {
        if (!closed) fail(true)
      })
    }
    const observer = new IntersectionObserver((entries) => {
      if (!started && entries.some((t) => t.isIntersecting)) {
        started = true
        observer.disconnect()
        // Batch slider events before re-decoding a large model or its texture maps.
        if (
          large &&
          ((data.type === 'object' && data.entity.model) ||
            (data.type === 'object' ? data.entity.material : data.material)?.maps)
        )
          pending = setTimeout(start, 100)
        else start()
      }
    })
    observer.observe(canvas)
    return () => {
      closed = true
      clearTimeout(pending)
      rotate.current = undefined
      observer.disconnect()
      if (object) releaseTree(object)
      env?.dispose()
    }
  }, [data, large])
  return failed ? (
    <Box />
  ) : (
    <canvas
      ref={ref}
      role="img"
      aria-label="3B varlık önizlemesi"
      width={large ? 640 : 180}
      height={large ? 512 : 144}
      onPointerDown={(ev) => {
        if (large) ev.currentTarget.setPointerCapture(ev.pointerId)
      }}
      onPointerMove={(ev) => {
        if (large && ev.currentTarget.hasPointerCapture(ev.pointerId))
          rotate.current?.(ev.movementX)
      }}
    />
  )
}

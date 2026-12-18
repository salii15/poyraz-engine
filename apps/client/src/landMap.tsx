import { useRef, useEffect, useState } from 'react'
import { MapPinned, ChevronDown, ChevronUp } from 'lucide-react'
import { curve } from '@platform/runtime/paths'
import { lattice, type Land } from '@platform/runtime/land'
import type { World } from '@platform/runtime/world'
const scale = 160
export function LandMap({ land, world }: { land: Land; world: { current: World | null } }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [open, toggle] = useState(() => !matchMedia('(pointer:coarse)').matches)
  const [center, move] = useState({ x: 0, z: 0 })
  useEffect(() => {
    if (!open) return
    const c = canvas.current!.getContext('2d')!
    const pixels = c.createImageData(scale, scale)
    for (let row = 0; row < scale; row++)
      for (let col = 0; col < scale; col++) {
        const x = Math.round(((col + 0.5) / scale - 0.5) * land.size),
          z = Math.round(((row + 0.5) / scale - 0.5) * land.size)
        const h = lattice(land, x, z),
          shade = Math.min(35, Math.max(-35, 6 * (h - lattice(land, x - 3, z - 2))))
        const v = Math.max(0, Math.min(1, h / 28)),
          idx = 4 * (row * scale + col)
        pixels.data[idx] = 44 + v * 139 + shade
        pixels.data[idx + 1] = 95 + v * 74 + shade
        pixels.data[idx + 2] = 74 + v * 72 + shade
        if (land.sea && h < land.sea.height) {
          pixels.data[idx] = 24
          pixels.data[idx + 1] = 100 + Math.max(-45, (h - land.sea.height) * 4)
          pixels.data[idx + 2] = 144
        }
        pixels.data[idx + 3] = 255
      }
    c.putImageData(pixels, 0, 0)
    c.strokeStyle = '#ffffff29'
    c.lineWidth = 0.65
    for (let i = 1; i < 8; i++) {
      c.beginPath()
      c.moveTo(i * 20, 0)
      c.lineTo(i * 20, 160)
      c.moveTo(0, i * 20)
      c.lineTo(160, i * 20)
      c.stroke()
    }
    for (const path of land.paths) {
      const pts = curve(path)
      if (!pts.length) continue
      c.beginPath()
      for (const p of pts)
        c.lineTo((0.5 + p.x / land.size) * scale, (0.5 + p.z / land.size) * scale)
      c.lineWidth = Math.max(1.5, (path.width * scale) / land.size)
      c.strokeStyle =
        path.kind === 'road' ? '#ffe2b0' : path.kind === 'cave' ? '#ce99ff' : '#64d7f1'
      if (path.kind === 'lake') {
        c.fillStyle = c.strokeStyle
        c.fill()
      }
      c.stroke()
    }
    for (const key of Object.keys(land.tiles)) {
      const [x, z] = key.split(',').map(Number),
        unit = (32 * scale) / land.size
      c.strokeStyle = '#efcf7d'
      c.strokeRect(scale / 2 + x! * unit, scale / 2 + z! * unit, unit, unit)
    }
  }, [land, open])
  useEffect(() => {
    const id = setInterval(() => {
      const v = world.current?.view
      if (v)
        move((prev) =>
          prev.x === Math.round(v.x) && prev.z === Math.round(v.z)
            ? prev
            : { x: Math.round(v.x), z: Math.round(v.z) },
        )
    }, 200)
    return () => clearInterval(id)
  }, [world])
  return (
    <div className="terrain-map">
      <button aria-label="Mini harita" aria-expanded={open} onClick={() => toggle(!open)}>
        <MapPinned /> X {center.x} · Z {center.z}
        {open ? <ChevronDown /> : <ChevronUp />}
      </button>
      {open && (
        <div>
          <canvas
            ref={canvas}
            width={scale}
            height={scale}
            aria-label="Haritada konuma git"
            title="Kamerayı buraya taşı"
            onClick={(e) => {
              const v = world.current
              if (!v) return
              const r = e.currentTarget.getBoundingClientRect()
              v.view.x = ((e.clientX - r.x) / r.width - 0.5) * land.size
              v.view.z = ((e.clientY - r.y) / r.height - 0.5) * land.size
              v.pan(0, 0)
              v.landscape?.cursor()
            }}
          />
          <i
            style={{
              left: (0.5 + center.x / land.size) * 100 + '%',
              top: (0.5 + center.z / land.size) * 100 + '%',
            }}
          />
        </div>
      )}
    </div>
  )
}

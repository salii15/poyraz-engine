import * as T from 'three'
import { builder } from '../environment/convoy'
import type { Sortie } from './flight'

export function cockpit() {
  const b = builder(),
    frame = new T.Group()
  const graphite = 0x192129
  for (const [r, width, z] of [
    [0.535, 0.032, -0.596],
    [0.59, 0.012, -0.67],
  ] as const) {
    b.colorize(
      new T.TorusGeometry(r, width, 10, 74, Math.PI * 1.3)
        .toNonIndexed()
        .rotateZ(-Math.PI * 0.15)
        .scale(1.23, 0.89, 1)
        .translate(0, -0.174, z),
      graphite,
    )
  }
  for (let j = 0; j <= 32; j++) {
    const a = Math.PI * ((j / 32) * 1.28 - 0.14)
    b.disk(0x566671, 0.657 * Math.cos(a), -0.174 + 0.477 * Math.sin(a), -0.567, 0.007, 0.013, true)
  }
  b.box(graphite, 0, -0.42, -0.81, 1.9, 0.36, 0.33, 0, 0.037)
  b.box(0x0c1016, 0, -0.31, -0.74, 0.43, 0.29, 0.26, 0, 0.035)
  for (const s of [-1, 1]) {
    b.box(0x566064, s * 0.153, -0.13, -0.73, 0.009, 0.2, 0.012, -0.32)
    for (let i = 0; i < 7; i++)
      b.disk(i === 0 ? 0xe55d24 : 0x566574, s * (0.214 + 0.05 * i), -0.29, -0.63, 0.017, 0.03, true)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      b.box(
        i === 0 ? 0x90cd97 : 0x42575e,
        s * (0.06 + i * 0.023),
        -0.19,
        -0.607,
        0.016,
        0.011,
        0.01,
      )
    b.box(0x62717c, s * 0.19, -0.31, -0.583, 0.012, 0.2, 0.015)
    for (let i = 0; i < 5; i++)
      b.disk(0x5b6b6c, s * 0.198, -0.241 - 0.03 * i, -0.573, 0.008, 0.012, true)
  }
  const rim = b.mesh(0.25, 0.46)
  rim.castShadow = false
  frame.add(rim)
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(
    new T.PlaneGeometry(0.89, 0.222),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  )
  screen.position.set(0, -0.319, -0.595)
  const combiner = new T.Mesh(
    new T.PlaneGeometry(0.303, 0.188),
    new T.MeshBasicMaterial({
      color: 0x82ffd0,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    }),
  )
  combiner.position.set(0, -0.123, -0.73)
  frame.add(screen, combiner)
  let last = -1
  return {
    frame,
    draw(s: Sortie) {
      if (s.time - last < 0.1 && s.time >= last) return
      last = s.time
      ctx.fillStyle = '#080f12'
      ctx.fillRect(0, 0, 1024, 256)
      ctx.fillStyle = '#8af6c3'
      ctx.strokeStyle = '#57caae'
      ctx.font = 'bold 22px monospace'
      ctx.fillText('PWR   ' + Math.round(100 * s.power) + '%', 90, 50)
      ctx.fillText('SPD   ' + Math.round(s.speed * 1.944) + ' KT', 380, 48)
      ctx.fillText('ALT   ' + Math.round(s.y) + ' M', 380, 83)
      ctx.fillText('HDG   ' + Math.round((360 + (s.heading * 180) / Math.PI) % 360), 380, 112)
      ctx.fillText('PZ   /   07', 778, 50)
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath()
        ctx.arc(834, 145, i * 20, 0, 7)
        ctx.stroke()
      }
      for (let i = 0; i < 2; i++) ctx.fillRect(110 + i * 64, 170, 31, -s.power * 96)
      map.needsUpdate = true
    },
  }
}

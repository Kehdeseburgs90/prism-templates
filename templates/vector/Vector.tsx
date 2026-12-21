"use client"

import * as React from "react"

/**
 * Vector — a dark, monochrome + electric-lime landing page for an edge API
 * platform aimed at developers.
 *
 * Sections: sticky glass nav (prism logo mark), hero (Line Waves terrain under a
 * large draggable Prism lens, chromatic headline, spectral light beam,
 * copyable `npm i @vector/sdk` pill, CTAs, uptime pill, stats strip), logos
 * strip with a spectrum rule, SDK code sample with Prism capsule-lens language
 * tabs, CLI device authorization (Code Slots + typed terminal), global latency
 * showcase (Prism lens slider over 18 edge regions), platform features grid,
 * metrics row, pricing, CTO testimonial, CTA (second Line Waves surface) and
 * footer.
 *
 * Effects (all inline, original implementations inspired by React Bits):
 * - Line Waves: Canvas 2D surface of stacked horizontal lines displaced by
 *   layered sine + value noise, hidden-line occlusion for a 3D terrain look,
 *   crest brightening, a drifting lime band, and a pointer warp with smooth
 *   falloff. DPR capped at 2, paused off-screen / when hidden, static frame for
 *   reduced motion.
 * - Hero Prism lens: a 264px glass lens that drifts over the terrain, springs
 *   after the pointer, can be dragged or moved with the arrow keys, and
 *   magnifies both the headline and the terrain with RGB dispersion. The
 *   terrain is copied into three per-channel lens canvases in the same frame
 *   it is drawn; the text is rendered three more times behind feColorMatrix
 *   channel filters. Only the lens reveals a hidden edge-latency map
 *   (coordinate grid, region contours, "fra1 · 11ms" labels). A white beam
 *   enters the lens and leaves as a spectrum; a rotating caustic ring rims it.
 * - Chromatic headline: red/cyan offset copies that split with pointer speed
 *   and settle crisp.
 * - Code Slots: 8-character device code driven by one real input with
 *   rolling, springy character drops, a blinking caret, paste (dash stripped),
 *   Backspace/Delete/arrows, shake + error tint, cascading success checks.
 * - Prism lenses: RGB-dispersed glass lenses (circle on the latency strip,
 *   capsule on the language tabs) with spring motion, speed stretch, press
 *   scale, snapping detents, hidden micro-labels and rAF watchdogs.
 * - Glass plates: pointer-following specular highlight and a spectral rim on
 *   hover; sections reveal on scroll with a brief chromatic split.
 */

/* ------------------------------------------------------------------ */
/* Palette + shared Prism constants                                     */
/* ------------------------------------------------------------------ */

const BG = "#0a0a0a"
const LIME: [number, number, number] = [198, 255, 61]
const ICE: [number, number, number] = [228, 234, 246]

const THEME = {
  "--background": BG,
  "--foreground": "#ededed",
  "--card": "#111111",
  "--primary": "#c6ff3d",
  "--primary-foreground": "#0a0a0a",
  "--accent": "#f4f7ff",
  "--muted": "#1a1a1a",
  "--muted-foreground": "#8f8f8f",
  "--border": "#232323",
  "--ring": "#c6ff3d",
  "--font-mono": '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  fontFamily: '"Geist", ui-sans-serif, system-ui, sans-serif',
} as React.CSSProperties

const PLATE =
  "rounded-3xl border border-border bg-card shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)]"
const LABEL = "text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
const FOCUS = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const CONTAINER = "mx-auto w-full max-w-6xl px-5 sm:px-8"

const STIFFNESS = 180
const DAMPING = 20
const CHANNELS = ["r", "g", "b"] as const
const CHANNEL_TINT = ["#ff0000", "#00ff00", "#0000ff"]
const CHANNEL_MATRIX = {
  r: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0",
  g: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0",
  b: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0",
}
const HIGHLIGHT: React.CSSProperties = {
  background: [
    "radial-gradient(ellipse 38% 22% at 38% 18%, rgb(255 255 255 / 0.55), transparent)",
    "radial-gradient(ellipse 40% 18% at 60% 88%, rgb(255 255 255 / 0.2), transparent)",
    "radial-gradient(circle, transparent 60%, rgb(255 255 255 / 0.1) 76%, rgb(0 0 0 / 0.16) 100%)",
  ].join(", "),
  boxShadow:
    "inset 0 0 0 1px rgb(255 255 255/.45), inset 0 1.5px 1px rgb(255 255 255/.7), inset 0 -6px 12px -4px rgb(0 0 0/.25)",
}
const LENS_SHADOW = "shadow-[0_10px_24px_-6px_rgb(0_0_0/0.4),0_2px_4px_rgb(0_0_0/0.18)]"
const PRESS = "scale 420ms cubic-bezier(.34,1.56,.64,1)"

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

/** Visible spectrum, red → violet, used by every prism-light motif. */
const SPECTRUM = ["#ff3b5c", "#ff8a3d", "#ffd84a", "#c6ff3d", "#3dffc8", "#3d9bff", "#9d5cff"]
const SPECTRUM_CONIC = [...SPECTRUM, SPECTRUM[0]].join(",")

const STYLES = `
@keyframes vx-blink{0%,46%{opacity:1}50%,96%{opacity:0}100%{opacity:1}}
@keyframes vx-roll{0%{transform:translateY(66.667%)}100%{transform:translateY(0)}}
@keyframes vx-shake-a{0%,100%{transform:translateX(0)}14%{transform:translateX(-9px)}28%{transform:translateX(8px)}42%{transform:translateX(-6px)}57%{transform:translateX(4px)}71%{transform:translateX(-2px)}85%{transform:translateX(1px)}}
@keyframes vx-shake-b{0%,100%{transform:translateX(0)}14%{transform:translateX(-9px)}28%{transform:translateX(8px)}42%{transform:translateX(-6px)}57%{transform:translateX(4px)}71%{transform:translateX(-2px)}85%{transform:translateX(1px)}}
@keyframes vx-pop{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes vx-rise{0%{transform:translateY(8px);opacity:0}100%{transform:none;opacity:1}}
@keyframes vx-spin{to{transform:rotate(360deg)}}
@keyframes vx-ping{0%{box-shadow:0 0 0 0 rgb(198 255 61/.55)}80%,100%{box-shadow:0 0 0 7px rgb(198 255 61/0)}}
@keyframes vx-flow{0%{left:0;opacity:0}12%{opacity:1}88%{opacity:1}100%{left:calc(100% - 8px);opacity:0}}
.vx-caustic{background:conic-gradient(${SPECTRUM_CONIC});-webkit-mask:radial-gradient(closest-side,transparent calc(100% - 3.5px),#000 calc(100% - 2px),#000 calc(100% - 1px),transparent);mask:radial-gradient(closest-side,transparent calc(100% - 3.5px),#000 calc(100% - 2px),#000 calc(100% - 1px),transparent);opacity:.5;animation:vx-spin 16s linear infinite}
.vx-caustic-in{background:conic-gradient(from 140deg,${SPECTRUM_CONIC});-webkit-mask:radial-gradient(closest-side,transparent 80%,#000 89%,transparent 97%);mask:radial-gradient(closest-side,transparent 80%,#000 89%,transparent 97%);opacity:.16;animation:vx-spin 26s linear infinite reverse}
[data-plate]{position:relative}
[data-plate]::before,[data-plate]::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:3;opacity:0;transition:opacity .45s ease}
[data-plate]::before{background:radial-gradient(520px circle at var(--mx,50%) var(--my,0%),rgb(255 255 255/.07),transparent 42%)}
[data-plate]::after{padding:1.25px;background:radial-gradient(300px circle at var(--mx,50%) var(--my,0%),transparent,rgb(17 17 17/.62) 100%),conic-gradient(from var(--ma,0deg) at var(--mx,50%) var(--my,0%),${SPECTRUM_CONIC});-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
[data-plate]:hover::before,[data-plate]:hover::after{opacity:1}
[data-plate="featured"]::after{opacity:.75}
[data-reveal]{opacity:0;transform:translateY(28px);transition:opacity .9s cubic-bezier(.2,.8,.2,1) var(--d,0ms),transform 1s cubic-bezier(.2,.8,.2,1) var(--d,0ms)}
[data-reveal][data-shown]{opacity:1;transform:none}
[data-reveal] .vx-split{text-shadow:-7px 0 rgb(255 50 90/.6),7px 0 rgb(40 220 255/.6);transition:text-shadow 1.2s cubic-bezier(.2,.8,.2,1) calc(var(--d,0ms) + 120ms)}
[data-reveal][data-shown] .vx-split{text-shadow:0 0 rgb(255 50 90/0),0 0 rgb(40 220 255/0)}
@media (prefers-reduced-motion: reduce){[data-anim]{animation:none !important}[data-reveal]{opacity:1;transform:none;transition:none}[data-reveal] .vx-split{text-shadow:none;transition:none}}
`

/* ------------------------------------------------------------------ */
/* Spring driver + lens helpers                                         */
/* ------------------------------------------------------------------ */

type Sim = { pos: number[]; vel: number[]; target: number[]; raf: number; last: number }

function useSpring(size: number, paint: (s: Sim) => void) {
  const sim = React.useRef<Sim>({
    pos: Array(size).fill(0),
    vel: Array(size).fill(0),
    target: Array(size).fill(0),
    raf: 0,
    last: 0,
  })
  const paintRef = React.useRef(paint)
  paintRef.current = paint
  const watchdog = React.useRef(0)

  const settle = React.useCallback(() => {
    const s = sim.current
    cancelAnimationFrame(s.raf)
    s.raf = 0
    s.pos = [...s.target]
    s.vel = s.vel.map(() => 0)
    paintRef.current(s)
  }, [])

  const to = React.useCallback(
    (target: number[], instant = false) => {
      const s = sim.current
      s.target = [...target]
      if (instant || reducedMotion()) return settle()
      if (!s.raf) {
        const tick = (now: number) => {
          const dt = Math.min((now - s.last) / 1000, 1 / 30)
          s.last = now
          let moving = false
          for (let i = 0; i < s.pos.length; i++) {
            s.vel[i] += (STIFFNESS * (s.target[i] - s.pos[i]) - DAMPING * s.vel[i]) * dt
            s.pos[i] += s.vel[i] * dt
            if (Math.abs(s.target[i] - s.pos[i]) > 1e-4 || Math.abs(s.vel[i]) > 1e-3) moving = true
          }
          if (!moving) return settle()
          paintRef.current(s)
          s.raf = requestAnimationFrame(tick)
        }
        s.last = performance.now()
        s.raf = requestAnimationFrame(tick)
      }
      // Throttled frames (hidden tab, off-screen iframe) must never leave the lens stale.
      window.clearTimeout(watchdog.current)
      watchdog.current = window.setTimeout(() => {
        if (s.raf && performance.now() - s.last > 100) settle()
      }, 500)
    },
    [settle],
  )

  React.useEffect(
    () => () => {
      cancelAnimationFrame(sim.current.raf)
      window.clearTimeout(watchdog.current)
    },
    [],
  )
  return { sim, to, repaint: () => paintRef.current(sim.current) }
}

type LensPlacement = {
  cx: number
  cy: number
  w: number
  h: number
  speed: number
  mag: number
  dispersion: number
  ratio?: number
  /** Direction of travel (radians) for the speed stretch; 0 stretches horizontally. */
  angle?: number
}

/** Positions a lens and its prism layers; returns the dispersion spread it applied. */
function placeLens(el: HTMLElement | null, o: LensPlacement) {
  if (!el) return 0
  const speed = Math.min(Math.abs(o.speed), 4)
  const s = Math.min(speed * 0.07, 0.22)
  const spread = (0.1 * o.dispersion + speed * 0.02) * (o.ratio ?? 1)
  el.style.width = `${o.w}px`
  el.style.height = `${o.h}px`
  el.style.transform = `translate(${o.cx - o.w / 2}px, ${o.cy - o.h / 2}px)`
  const body = el.firstElementChild as HTMLElement | null
  const stretch = `scale(${1 + s}, ${1 - 0.55 * s})`
  if (body) body.style.transform = o.angle ? `rotate(${o.angle}rad) ${stretch} rotate(${-o.angle}rad)` : stretch
  el.querySelectorAll<HTMLElement>("[data-prism-layer]").forEach((layer, i) => {
    layer.style.transformOrigin = `${o.cx}px ${o.cy}px`
    layer.style.transform = `translate(${o.w / 2 - o.cx}px, ${o.h / 2 - o.cy}px) scale(${o.mag * (1 + (i - 1) * spread)})`
  })
  return spread
}

function ChannelFilters({ uid }: { uid: string }) {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        {CHANNELS.map((c) => (
          <filter key={c} id={`${uid}-${c}`} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={CHANNEL_MATRIX[c]} />
          </filter>
        ))}
      </defs>
    </svg>
  )
}

function Lens({
  lensRef,
  uid,
  sceneW,
  sceneH,
  pressed,
  ring = false,
  children,
}: {
  lensRef: React.Ref<HTMLDivElement>
  uid: string
  sceneW: number
  sceneH: number
  pressed: boolean
  /** Rotating spectral caustic on the rim (circular lenses only). */
  ring?: boolean
  children: React.ReactNode
}) {
  return (
    <div
      ref={lensRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
      style={{ scale: pressed ? "1.12" : "1", transition: PRESS }}
    >
      <div className={`relative size-full rounded-full ${LENS_SHADOW}`}>
        <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
          {CHANNELS.map((c) => (
            <div
              key={c}
              data-prism-layer=""
              className="absolute left-0 top-0 bg-card"
              style={{ width: sceneW, height: sceneH, filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}
            >
              {children}
            </div>
          ))}
        </div>
        <div className="absolute inset-0 rounded-full" style={HIGHLIGHT} />
        {ring && <div data-anim="" className="vx-caustic absolute -inset-[2px] rounded-full" />}
      </div>
    </div>
  )
}

function useWidth<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  const [width, setWidth] = React.useState(0)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.offsetWidth)
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

/* ------------------------------------------------------------------ */
/* Line Waves (Canvas 2D)                                               */
/* ------------------------------------------------------------------ */

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const vnoise = (x: number, y: number) => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy)
  const b = hash(ix + 1, iy)
  const c = hash(ix, iy + 1)
  const d = hash(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}
const field = (x: number, z: number, t: number) =>
  0.55 * Math.sin(x * 0.9 + t * 0.35 + 0.8 * Math.sin(z * 0.7 - t * 0.2)) +
  0.3 * Math.sin(x * 1.9 - z * 1.3 + t * 0.5) +
  0.16 * Math.sin(x * 3.7 + z * 2.9 - t * 0.8) +
  0.6 * (vnoise(x * 0.7 + t * 0.06, z * 0.9) - 0.5)

/** Called right after every Line Waves frame (dt = 0 for static redraws). */
type FrameFn = (ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, dt: number) => void

type WaveProps = {
  lines?: number
  horizon?: number
  amplitude?: number
  speed?: number
  band?: number
  className?: string
  onFrame?: React.RefObject<FrameFn | null>
  /** Filled with a function that redraws one frame on demand (e.g. while paused). */
  redraw?: React.RefObject<(() => void) | null>
}

function LineWaves({ lines = 58, horizon = 0.42, amplitude = 1, speed = 1, band = 0.6, className = "", onFrame, redraw }: WaveProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)

  React.useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const host = canvas.parentElement ?? canvas
    const reduce = reducedMotion()
    let W = 0
    let H = 0
    let dpr = 1
    let raf = 0
    let running = false
    let visible = true
    let time = 14
    let last = performance.now()
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, s: 0, ts: 0 }
    let ys = new Float32Array(0)
    let hs = new Float32Array(0)

    const draw = () => {
      if (!W || !H) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      const narrow = W < 640
      const N = narrow ? Math.round(lines * 0.62) : lines
      const step = narrow ? 6 : 8
      const cols = Math.ceil((W + 48) / step) + 1
      if (ys.length !== cols) {
        ys = new Float32Array(cols)
        hs = new Float32Array(cols)
      }
      const y0 = H * horizon
      const y1 = H * 1.04
      const ampBase = H * 0.088 * amplitude
      const r = Math.max(110, W * 0.1)
      const bc = band + 0.1 * Math.sin(time * 0.21)
      for (let i = 0; i < N; i++) {
        const z = i / (N - 1)
        const base = y0 + (y1 - y0) * Math.pow(z, 1.65)
        const amp = ampBase * (0.28 + 0.95 * z)
        const spreadX = 1.3 - 0.5 * z
        const bw = Math.exp(-(((z - bc) / 0.07) ** 2))
        const wz = z * 3.6 - time * 0.16
        for (let c = 0; c < cols; c++) {
          const x = -24 + c * step
          const wx = (x / W - 0.5) * 5.4 * spreadX
          let h = field(wx, wz, time)
          let y = base - h * amp
          if (ptr.s > 0.001) {
            const dx = x - ptr.x
            const dy = y - ptr.y
            const g = Math.exp(-(dx * dx) / (r * r) - (dy * dy) / (r * r * 0.45)) * ptr.s
            y += dy * g * 0.5 - g * 24 * (0.4 + z)
            h += g * 1.1
          }
          ys[c] = y
          hs[c] = h
        }
        // Hidden-line occlusion: paint the surface beneath this line first.
        ctx.beginPath()
        ctx.moveTo(-24, ys[0])
        for (let c = 1; c < cols; c++) ctx.lineTo(-24 + c * step, ys[c])
        // Only lines up to ~2 amplitudes behind can dip below this one, so a strip is enough.
        const depth = ampBase * 2.4 + 12
        for (let c = cols - 1; c >= 0; c--) ctx.lineTo(-24 + c * step, ys[c] + depth)
        ctx.closePath()
        ctx.fillStyle = BG
        ctx.fill()

        const depthA = 0.14 + 0.86 * Math.pow(z, 0.75)
        const col = ICE.map((v, k) => Math.round(v + (LIME[k] - v) * Math.min(1, bw * 1.1)))
        const grad = ctx.createLinearGradient(0, 0, W, 0)
        const STOPS = 14
        for (let k = 0; k <= STOPS; k++) {
          const u = k / STOPS
          const ci = clamp(Math.round((u * W + 24) / step), 0, cols - 1)
          const crest = clamp((hs[ci] + 0.45) / 1.35, 0, 1)
          const edge = Math.min(1, u / 0.14, (1 - u) / 0.14)
          const a = (0.08 + 1.1 * crest * crest) * depthA * (1 + bw * 0.9) * edge
          grad.addColorStop(u, `rgba(${col[0]},${col[1]},${col[2]},${clamp(a, 0, 1).toFixed(3)})`)
        }
        ctx.beginPath()
        ctx.moveTo(-24, ys[0])
        for (let c = 1; c < cols; c++) ctx.lineTo(-24 + c * step, ys[c])
        ctx.strokeStyle = grad
        ctx.lineWidth = 0.75 + 0.75 * z
        ctx.stroke()
        if (bw > 0.06) {
          ctx.globalCompositeOperation = "lighter"
          ctx.globalAlpha = 0.16 * bw
          ctx.lineWidth = 3 + 5 * z
          ctx.stroke()
          ctx.globalAlpha = 1
          ctx.globalCompositeOperation = "source-over"
        }
      }
    }

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      time += dt * speed
      const k = Math.min(1, dt * 7)
      ptr.x += (ptr.tx - ptr.x) * k
      ptr.y += (ptr.ty - ptr.y) * k
      ptr.s += (ptr.ts - ptr.s) * Math.min(1, dt * 4)
      draw()
      onFrame?.current?.(ctx, W, H, dpr, dt)
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (running || reduce || !visible || document.hidden) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      W = rect.width
      H = rect.height
      dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.max(1, Math.round(W * dpr))
      canvas.height = Math.max(1, Math.round(H * dpr))
      draw()
      onFrame?.current?.(ctx, W, H, dpr, 0)
    }
    const onMove = (e: PointerEvent) => {
      if (reduce || e.pointerType === "touch") return
      const rect = canvas.getBoundingClientRect()
      ptr.tx = e.clientX - rect.left
      ptr.ty = e.clientY - rect.top
      if (ptr.s < 0.02) {
        ptr.x = ptr.tx
        ptr.y = ptr.ty
      }
      ptr.ts = 1
    }
    const onLeave = () => void (ptr.ts = 0)
    const onVis = () => (document.hidden ? stop() : start())

    resize()
    if (redraw)
      redraw.current = () => {
        draw()
        onFrame?.current?.(ctx, W, H, dpr, 0)
      }
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null
    ro?.observe(canvas)
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            if (visible) start()
            else stop()
          })
        : null
    io?.observe(canvas)
    document.addEventListener("visibilitychange", onVis)
    host.addEventListener("pointermove", onMove)
    host.addEventListener("pointerleave", onLeave)
    start()
    return () => {
      stop()
      if (redraw) redraw.current = null
      ro?.disconnect()
      io?.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      host.removeEventListener("pointermove", onMove)
      host.removeEventListener("pointerleave", onLeave)
    }
  }, [lines, horizon, amplitude, speed, band, onFrame, redraw])

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none block ${className}`} />
}

/* ------------------------------------------------------------------ */
/* Small building blocks                                                */
/* ------------------------------------------------------------------ */

function Logo({ className = "" }: { className?: string }) {
  // A white beam enters a lime ▽ prism (the "V") and leaves as a spectrum.
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect x=".5" y=".5" width="27" height="27" rx="8" fill="#121212" stroke="rgb(255 255 255 / .12)" />
        <path d="M2.5 12.2 10.6 14" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
        {SPECTRUM.map((c, i) => (
          <path key={c} d={`M17.4 14 L26 ${12.6 + i * 1.75}`} stroke={c} strokeWidth=".9" strokeLinecap="round" opacity=".95" />
        ))}
        <path d="M7 7.2h14L14 21.2Z" fill="var(--primary)" />
        <path d="M7 7.2h14" stroke="#fff" strokeOpacity=".7" strokeWidth=".8" />
      </svg>
      <span className="text-[17px] font-semibold tracking-[-0.03em] text-foreground">Vector</span>
    </span>
  )
}

/** Inline prism glyph: white line in, glass triangle, fanned spectrum out. */
function PrismGlyph({ className = "" }: { className?: string }) {
  const id = React.useId().replace(/[^\w-]/g, "")
  return (
    <svg viewBox="0 0 44 14" className={`h-3.5 w-11 shrink-0 ${className}`} aria-hidden="true">
      <path d="M0 7.6h14.5" stroke={`url(#${id}-beam)`} strokeWidth="1.2" />
      <defs>
        <linearGradient id={`${id}-beam`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
      </defs>
      {SPECTRUM.map((c, i) => (
        <path key={c} d={`M22 7.4 L44 ${3.2 + i * 1.6}`} stroke={c} strokeWidth=".8" opacity=".9" />
      ))}
      <path d="M13 12.5 18.5 1.5 24 12.5Z" fill="rgb(255 255 255 / .08)" stroke="rgb(255 255 255 / .75)" strokeWidth=".9" strokeLinejoin="round" />
    </svg>
  )
}

/** Full-width divider: a white hairline hits a small prism and fans into a spectrum. */
function SpectrumRule({ className = "" }: { className?: string }) {
  const id = React.useId().replace(/[^\w-]/g, "")
  return (
    <div aria-hidden="true" className={`pointer-events-none flex items-center ${className}`}>
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/25 to-white/80" />
      <svg viewBox="0 0 30 26" className="h-[26px] w-[30px] shrink-0">
        <path d="M3 23 15 2.5 27 23Z" fill="rgb(255 255 255 / .05)" stroke="rgb(255 255 255 / .6)" strokeWidth="1" strokeLinejoin="round" />
        <path d="M0 13h9" stroke="#fff" strokeOpacity=".8" />
        <path d="M21 13.5 30 12M21 13.5 30 15" stroke="rgb(255 255 255 / .35)" />
      </svg>
      <svg viewBox="0 0 400 16" preserveAspectRatio="none" className="h-4 flex-1">
        <defs>
          <linearGradient id={`${id}-fade`} x1="0" x2="1">
            <stop offset="0" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={`${id}-mask`}>
            <rect width="400" height="16" fill={`url(#${id}-fade)`} />
          </mask>
        </defs>
        <g mask={`url(#${id}-mask)`}>
          {SPECTRUM.map((c, i) => (
            <path key={c} d={`M0 ${7.4 + i * 0.2}L400 ${1 + i * 2.33}`} stroke={c} strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </svg>
    </div>
  )
}

function Check({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.setAttribute("readonly", "")
      ta.style.position = "fixed"
      ta.style.opacity = "0"
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand("copy")
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
}

const COPY_ICON = (
  <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
    <rect x="5" y="5" width="8.5" height="8.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M3.5 10.5h-.5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h6.5a1 1 0 0 1 1 1v.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
)
const PILL = "inline-flex h-11 items-center gap-3 rounded-full border border-border bg-card/80 pl-4 pr-1.5 font-mono text-[13px] text-foreground"

function CopyPill({ command, className = "", ghost = false }: { command: string; className?: string; ghost?: boolean }) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle")
  const timer = React.useRef(0)
  React.useEffect(() => () => window.clearTimeout(timer.current), [])
  if (ghost)
    return (
      <span className={`${PILL} ${className}`}>
        <span className="text-muted-foreground">$</span>
        <span>{command}</span>
        <span className="grid size-8 place-items-center rounded-full bg-white/[0.06] text-muted-foreground">{COPY_ICON}</span>
      </span>
    )
  return (
    <button
      type="button"
      onClick={async () => {
        const ok = await copyText(command)
        setState(ok ? "copied" : "failed")
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setState("idle"), 1800)
      }}
      aria-label={`Copy command: ${command}`}
      className={`group ${PILL} backdrop-blur transition-colors hover:border-white/20 ${FOCUS} ${className}`}
    >
      <span className="text-muted-foreground">$</span>
      <span>{command}</span>
      <span
        className={`grid size-8 place-items-center rounded-full transition-colors ${state === "copied" ? "bg-primary text-primary-foreground" : "bg-white/[0.06] text-muted-foreground group-hover:text-foreground"}`}
      >
        {state === "copied" ? (
          <Check className="size-3.5" />
        ) : (
          COPY_ICON
        )}
      </span>
      <span role="status" className="sr-only">
        {state === "copied" ? "Copied to clipboard" : state === "failed" ? "Copy failed" : ""}
      </span>
    </button>
  )
}

function SectionHead({
  kicker,
  title,
  body,
  id,
  center = false,
}: {
  kicker: string
  title: React.ReactNode
  body?: React.ReactNode
  id: string
  center?: boolean
}) {
  return (
    <div data-reveal="" className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className={`flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-primary ${center ? "justify-center" : ""}`}>
        <PrismGlyph />
        {kicker}
      </p>
      <h2 id={id} className="vx-split mt-4 text-[34px] font-semibold leading-[1.05] tracking-[-0.04em] text-foreground sm:text-5xl">
        {title}
      </h2>
      {body && <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">{body}</p>}
    </div>
  )
}

const BTN_PRIMARY = `inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-[filter,transform] hover:brightness-110 active:scale-[.98] ${FOCUS}`
const BTN_GHOST = `inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-white/[0.03] px-5 text-sm font-medium text-foreground transition-colors hover:border-white/20 hover:bg-white/[0.06] ${FOCUS}`

/* ------------------------------------------------------------------ */
/* Nav + hero                                                           */
/* ------------------------------------------------------------------ */

function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-background/70 backdrop-blur-xl backdrop-saturate-150">
      <nav aria-label="Primary" className={`${CONTAINER} flex h-16 items-center justify-between gap-6`}>
        <a href="#top" className={`rounded-md ${FOCUS}`} aria-label="Vector home">
          <Logo />
        </a>
        <ul className="hidden items-center gap-1 md:flex">
          {[
            ["SDKs", "#sdk"],
            ["CLI", "#cli"],
            ["Network", "#latency"],
            ["Platform", "#platform"],
            ["Pricing", "#pricing"],
          ].map(([label, href]) => (
            <li key={href}>
              <a href={href} className={`rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground ${FOCUS}`}>
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <a href="#cli" className={`hidden rounded-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground sm:inline-flex ${FOCUS}`}>
            Sign in
          </a>
          <a href="#cta" className={`${BTN_PRIMARY} h-9 px-4`}>
            Deploy
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </nav>
    </header>
  )
}

/* Hidden latency map, only legible through the hero lens. Equirectangular
 * projection of the edge regions onto the hero box. */
const MAP = { lon0: -140, lon1: 165, lat0: 68, lat1: -48, top: 0.1, span: 0.78 }
const GEO: Record<string, [number, number, "r" | "l" | "b" | "t"]> = {
  sfo1: [37.6, -122.4, "r"],
  pdx1: [45.5, -122.7, "r"],
  iad1: [38.9, -77.0, "r"],
  yul1: [45.5, -73.6, "r"],
  gru1: [-23.5, -46.6, "r"],
  scl1: [-33.4, -70.7, "l"],
  dub1: [53.3, -6.3, "l"],
  lhr1: [51.5, -0.1, "b"],
  fra1: [50.1, 8.6, "r"],
  cdg1: [48.9, 2.4, "l"],
  arn1: [59.3, 18.1, "t"],
  cpt1: [-33.9, 18.4, "r"],
  dxb1: [25.2, 55.3, "r"],
  bom1: [19.1, 72.9, "b"],
  sin1: [1.35, 103.8, "r"],
  hnd1: [35.6, 139.8, "b"],
  icn1: [37.5, 126.9, "t"],
  syd1: [-33.9, 151.2, "l"],
}
const mapX = (lon: number, w: number) => ((lon - MAP.lon0) / (MAP.lon1 - MAP.lon0)) * w
const mapY = (lat: number, h: number) => h * MAP.top + ((MAP.lat0 - lat) / (MAP.lat0 - MAP.lat1)) * h * MAP.span
const fmtLat = (v: number) => `${Math.abs(v).toFixed(1)}°${v >= 0 ? "N" : "S"}`
const fmtLon = (v: number) => `${Math.abs(v).toFixed(1)}°${v >= 0 ? "E" : "W"}`

const MicroMap = React.memo(function MicroMap({ w, h }: { w: number; h: number }) {
  const lons = Array.from({ length: 21 }, (_, i) => -135 + i * 15)
  const lats = Array.from({ length: 8 }, (_, i) => 60 - i * 15)
  const narrow = w < 640
  const place = { r: "translate(7px,-50%)", l: "translate(calc(-100% - 7px),-50%)", b: "translate(-50%,7px)", t: "translate(-50%,calc(-100% - 7px))" }
  return (
    <div className="absolute inset-0 font-mono" style={{ fontSize: 5.5, lineHeight: "7px" }}>
      {lons.map((lon) => (
        <div key={lon} className={`absolute inset-y-0 w-px ${lon === 0 ? "bg-primary/25" : "bg-white/[0.08]"}`} style={{ left: mapX(lon, w) }} />
      ))}
      {lats.map((lat) => (
        <div key={lat} className={`absolute inset-x-0 h-px ${lat === 0 ? "bg-primary/25" : "bg-white/[0.08]"}`} style={{ top: mapY(lat, h) }} />
      ))}
      {!narrow &&
        lats.flatMap((lat) =>
        lons
          .filter((lon) => lon % 30 === 0)
          .map((lon) => (
            <span key={`${lat}:${lon}`} className="absolute whitespace-nowrap text-white/40" style={{ left: mapX(lon, w) + 2, top: mapY(lat, h) + 2 }}>
              {Math.abs(lat)}°{lat >= 0 ? "N" : "S"} {Math.abs(lon)}°{lon >= 0 ? "E" : "W"}
            </span>
          )),
      )}
      {REGIONS.map((r) => {
        const [lat, lon, side] = GEO[r.code]
        const x = mapX(lon, w)
        const y = mapY(lat, h)
        return (
          <React.Fragment key={r.code}>
            <div className="absolute size-[54px] -translate-1/2 rounded-full border border-dashed border-white/[0.14]" style={{ left: x, top: y }} />
            <div className="absolute size-[26px] -translate-1/2 rounded-full border border-primary/40" style={{ left: x, top: y }} />
            <div className="absolute size-[4px] -translate-1/2 rounded-full bg-primary shadow-[0_0_6px_rgb(198_255_61/0.9)]" style={{ left: x, top: y }} />
            <span className="absolute whitespace-nowrap text-white/80" style={{ left: x, top: y, transform: place[side], textAlign: side === "l" ? "right" : side === "r" ? "left" : "center" }}>
              <span className="text-primary">{r.code}</span> · {r.p50}ms
              {!narrow && (
                <>
                  <br />
                  <span className="text-white/45">
                    lat {lat.toFixed(1)} lon {lon.toFixed(1)}
                  </span>
                </>
              )}
            </span>
            <span className="absolute -translate-x-1/2 text-white/30" style={{ left: x, top: y - 27 - 8, fontSize: 4.5 }}>
              {r.p50 + 10}ms
            </span>
          </React.Fragment>
        )
      })}
    </div>
  )
})

const HERO_SHADE =
  "radial-gradient(ellipse 46% 34% at 50% 29%, rgb(10 10 10 / .9) 30%, rgb(10 10 10 / 0) 100%), radial-gradient(ellipse 40% 30% at 50% 78%, rgb(198 255 61 / .07), transparent 70%), linear-gradient(to bottom, rgb(10 10 10 / .6), transparent 22%)"

/** Canvas twin of HERO_SHADE, painted into the small lens canvases only. */
function shadeHero(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const ellipse = (x: number, y: number, rx: number, ry: number, stops: [number, string][]) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    stops.forEach(([o, c]) => g.addColorStop(o, c))
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  ellipse(W * 0.5, H * 0.29, W * 0.46, H * 0.34, [[0.3, "rgba(10,10,10,.9)"], [1, "rgba(10,10,10,0)"]])
  ellipse(W * 0.5, H * 0.78, W * 0.4, H * 0.3, [[0, "rgba(198,255,61,.07)"], [0.7, "rgba(198,255,61,0)"]])
  const top = ctx.createLinearGradient(0, 0, 0, H * 0.22)
  top.addColorStop(0, "rgba(10,10,10,.6)")
  top.addColorStop(1, "rgba(10,10,10,0)")
  ctx.fillStyle = top
  ctx.fillRect(0, 0, W, H * 0.22)
}

/** A white beam runs into the lens and leaves it as a fanned spectrum. */
function drawBeam(ctx: CanvasRenderingContext2D, W: number, H: number, x: number, y: number) {
  const by = H * (W < 640 ? 0.62 : 0.86)
  ctx.save()
  ctx.lineCap = "round"
  if (W >= 640) {
    // Phones skip the incoming beam: it would cut through the stacked copy.
    const g = ctx.createLinearGradient(0, by, x, y)
    g.addColorStop(0, "rgba(255,255,255,0)")
    g.addColorStop(1, "rgba(255,255,255,.95)")
    ctx.strokeStyle = g
    ctx.beginPath()
    ctx.moveTo(0, by)
    ctx.lineTo(x, y)
    ctx.lineWidth = 9
    ctx.globalAlpha = 0.08
    ctx.stroke()
    ctx.lineWidth = 1.2
    ctx.globalAlpha = 1
    ctx.stroke()
  }
  ctx.globalCompositeOperation = "lighter"
  // Refraction bends the spectrum down toward the prism base, onto the terrain.
  const a = Math.atan2(y - by, x) + (W < 640 ? 0.5 : 0.42)
  const L = W * 0.6
  SPECTRUM.forEach((c, i) => {
    const a0 = a + (i - 3.5) * 0.036
    const a1 = a0 + 0.036
    const g = ctx.createLinearGradient(x, y, x + Math.cos(a0) * L, y + Math.sin(a0) * L)
    g.addColorStop(0, c + "5c")
    g.addColorStop(0.45, c + "24")
    g.addColorStop(1, c + "00")
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a0) * L, y + Math.sin(a0) * L)
    ctx.lineTo(x + Math.cos(a1) * L, y + Math.sin(a1) * L)
    ctx.closePath()
    ctx.fill()
  })
  ctx.restore()
}

const HERO_GRID: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, rgb(255 255 255 / .035) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / .035) 1px, transparent 1px)",
  backgroundSize: "72px 72px",
  maskImage: "radial-gradient(ellipse 70% 55% at 50% 20%, black, transparent 75%)",
  WebkitMaskImage: "radial-gradient(ellipse 70% 55% at 50% 20%, black, transparent 75%)",
}

type Tone = "main" | "red" | "cyan"

function HeadlineText({ tone = "main" }: { tone?: Tone }) {
  const main = tone === "main"
  return (
    <>
      Your API,{" "}
      <span
        className={`font-mono tracking-[-0.08em] ${main ? "text-primary" : ""}`}
        style={main ? { textShadow: "0 0 40px rgb(198 255 61 / .35)" } : undefined}
      >
        11ms
      </span>
      <br className="hidden sm:block" /> from everyone.
    </>
  )
}

const H1 = "mt-8 max-w-5xl text-[44px] font-semibold leading-[0.98] tracking-[-0.05em] text-foreground sm:text-7xl lg:text-[96px]"
const HERO_STATS = [
  ["p50 global", "11ms"],
  ["edge regions", "41"],
  ["requests / day", "2.4B"],
  ["cold starts", "0ms"],
]

/** Hero copy + stats. `ghost` renders an inert, id-free twin for the lens. */
function HeroContent({ ghost = false, splitRefs }: { ghost?: boolean; splitRefs?: React.RefObject<(HTMLSpanElement | null)[]> }) {
  const A = (ghost ? "span" : "a") as React.ElementType
  const blur = ghost ? "" : "backdrop-blur"
  return (
    <>
      <div className={`${CONTAINER} relative flex flex-1 flex-col items-center pt-16 text-center sm:pt-24`}>
        <A
          href={ghost ? undefined : "#latency"}
          className={`inline-flex items-center gap-2.5 rounded-full border border-border bg-card/70 py-1.5 pl-3 pr-3.5 font-mono text-[12px] text-muted-foreground ${blur} transition-colors hover:border-white/20 ${FOCUS}`}
        >
          <span data-anim="" className="size-1.5 rounded-full bg-primary" style={ghost ? undefined : { animation: "vx-ping 1.8s ease-out infinite" }} />
          <span className="text-foreground">99.999% uptime</span>
          <span aria-hidden="true" className="h-3 w-px bg-border" />
          <span>last 90 days</span>
          <span aria-hidden="true" className="text-primary">→</span>
        </A>
        <h1 id={ghost ? undefined : "hero-title"} className={`${H1} relative isolate`}>
          {!ghost &&
            (["red", "cyan"] as const).map((t, i) => (
              <span
                key={t}
                ref={(el) => void (splitRefs && (splitRefs.current[i] = el))}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 select-none"
                style={{ color: t === "red" ? "#ff2d55" : "#22d3ff", mixBlendMode: "screen", opacity: 0.85 }}
              >
                <HeadlineText tone={t} />
              </span>
            ))}
          <HeadlineText />
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Vector deploys functions, KV and queues to 41 edge regions from a single <span className="font-mono text-[0.92em] text-foreground">git push</span>.
          No cold starts, no regions to pick, no YAML.
        </p>
        <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
          <A href={ghost ? undefined : "#cta"} className={BTN_PRIMARY}>
            Start deploying <span aria-hidden="true">→</span>
          </A>
          <CopyPill command="npm i @vector/sdk" ghost={ghost} />
          <A href={ghost ? undefined : "#sdk"} className={BTN_GHOST}>
            Read the docs
          </A>
        </div>
      </div>

      <div className={`relative mt-16 border-t border-white/[0.07] bg-background/40 ${ghost ? "" : "backdrop-blur-md"}`}>
        <dl className={`${CONTAINER} grid grid-cols-2 sm:grid-cols-4`}>
          {HERO_STATS.map(([k, v], i) => (
            <div
              key={k}
              className={`py-4 sm:py-5 ${i % 2 === 1 ? "pl-4 sm:pl-6" : "pr-4 sm:pr-6"} ${i > 0 ? "sm:border-l sm:border-white/[0.07] sm:pl-6" : ""} ${i >= 2 ? "border-t border-white/[0.07] sm:border-t-0" : ""}`}
            >
              <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{k}</dt>
              <dd className="mt-1 font-mono text-xl font-medium tabular-nums text-foreground sm:text-2xl">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  )
}

const HeroGhost = React.memo(function HeroGhost({ w, h }: { w: number; h: number }) {
  return (
    <div className="absolute left-0 top-0 flex flex-col" style={{ width: w, height: h }}>
      <MicroMap w={w} h={h} />
      <HeroContent ghost />
    </div>
  )
})

const HERO_MAG = 1.45
const heroLensD = (w: number) => (w < 640 ? 150 : w < 1024 ? 210 : 264)
type LensMode = "drift" | "hover" | "drag" | "park"

function Hero() {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const sectionRef = React.useRef<HTMLElement>(null)
  const lensRef = React.useRef<HTMLDivElement>(null)
  const redrawRef = React.useRef<(() => void) | null>(null)
  const readoutRef = React.useRef<HTMLDivElement>(null)
  const canvases = React.useRef<(HTMLCanvasElement | null)[]>([])
  const splitRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const frameRef = React.useRef<FrameFn | null>(null)
  const [size, setSize] = React.useState({ w: 0, h: 0 })
  const [status, setStatus] = React.useState("")
  const st = React.useRef({
    x: 0, y: 0, vx: 0, vy: 0, // lens centre + velocity (px, px/s)
    mode: "drift" as LensMode,
    t: 0, // drift clock
    px: 0, py: 0, pt: 0, pvx: 0, pvy: 0, // pointer + velocity
    gx: 0, gy: 0, // grab offset while dragging
    kx: 0, ky: 0, parkUntil: 0, focused: false,
    ax: 0, ay: 0, born: 0, // headline aberration
    W: 0, H: 0, dpr: 1, lastFrame: 0, init: false, label: "", labelAt: -1e4, chipW: 0, split: "",
    src: null as HTMLCanvasElement | null,
    watchdog: 0,
    copyTick: 0,
  })

  React.useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const measure = () => setSize({ w: el.offsetWidth, h: el.offsetHeight })
    measure()
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const drift = (t: number, W: number, H: number): [number, number] => {
    // Phones keep the lens over the headline so it never parks on the CTAs.
    if (W < 640) return [W * (0.5 + 0.24 * Math.sin(t * 0.13 - 0.13)), H * (0.26 + 0.06 * Math.sin(t * 0.21 - 0.71))]
    return [W * (0.5 + 0.3 * Math.sin(t * 0.115 - 0.01)), H * (0.5 + 0.16 * Math.sin(t * 0.19 - 1.33))]
  }

  const target = (): [number, number] => {
    const s = st.current
    const D = heroLensD(s.W)
    let x: number
    let y: number
    if (s.mode === "drag") [x, y] = [s.px + s.gx, s.py + s.gy]
    else if (s.mode === "hover") [x, y] = [s.px, s.py]
    else if (s.mode === "park") [x, y] = [s.kx, s.ky]
    else [x, y] = drift(s.t, s.W, s.H)
    return [clamp(x, D * 0.35, s.W - D * 0.35), clamp(y, D * 0.35, s.H - D * 0.35)]
  }

  /** Runs inside a terrain frame, right after the waves are drawn. */
  const paint = (ctx: CanvasRenderingContext2D) => {
    const s = st.current
    const el = lensRef.current
    if (!el || !s.W) return
    const D = heroLensD(s.W)
    const speed = Math.hypot(s.vx, s.vy) / 420
    const spread = placeLens(el, {
      cx: s.x, cy: s.y, w: D, h: D, speed, mag: HERO_MAG, dispersion: 0.6,
      angle: speed > 0.05 ? Math.atan2(s.vy, s.vx) : 0,
    })
    // Terrain: copy the frame that was just drawn into each channel's lens canvas.
    const src = s.src
    // The terrain drifts slowly, so the lens copy refreshes every other frame unless the glass is moving fast.
    s.copyTick = (s.copyTick + 1) % 2
    if (src && (s.copyTick === 0 || speed > 0.3)) {
      const ld = Math.min(2, s.dpr)
      const px = Math.round(D * ld)
      canvases.current.forEach((c, i) => {
        if (!c) return
        if (c.width !== px) c.width = c.height = px
        const ctx = c.getContext("2d")
        if (!ctx) return
        const k = HERO_MAG * (1 + (i - 1) * spread)
        const sw = D / k
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.fillStyle = BG
        ctx.fillRect(0, 0, px, px)
        ctx.drawImage(src, (s.x - sw / 2) * s.dpr, (s.y - sw / 2) * s.dpr, sw * s.dpr, sw * s.dpr, 0, 0, px, px)
        // Hero coordinates → lens pixels, then the same shading the page gets from CSS.
        const u = (px / D) * k
        ctx.setTransform(u, 0, 0, u, px / 2 - s.x * u, px / 2 - s.y * u)
        shadeHero(ctx, s.W, s.H)
        // Keep only this canvas's colour channel; the three canvases screen back together.
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalCompositeOperation = "multiply"
        ctx.fillStyle = CHANNEL_TINT[i]
        ctx.fillRect(0, 0, px, px)
        ctx.globalCompositeOperation = "source-over"
      })
    }
    // Drawn after the copy so the beam stops at the glass instead of being magnified.
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0)
    drawBeam(ctx, s.W, s.H, s.x, s.y)
    // Readout chip: lens coordinates + nearest edge region.
    const chip = readoutRef.current
    if (chip) {
      const lon = MAP.lon0 + (s.x / s.W) * (MAP.lon1 - MAP.lon0)
      const lat = MAP.lat0 - ((s.y - s.H * MAP.top) / (s.H * MAP.span)) * (MAP.lat0 - MAP.lat1)
      let best = REGIONS[0]
      let bd = Infinity
      for (const r of REGIONS) {
        const [la, lo] = GEO[r.code]
        const d = (mapX(lo, s.W) - s.x) ** 2 + (mapY(la, s.H) - s.y) ** 2
        if (d < bd) [bd, best] = [d, r]
      }
      const label = `${fmtLat(lat)} ${fmtLon(lon)}|${best.code}|${best.p50}ms`
      // Text changes repaint the chip, so refresh it a few times a second at most.
      if (label !== s.label && s.lastFrame - s.labelAt > 220) {
        s.labelAt = s.lastFrame
        s.label = label
        const [coord, code, ms] = label.split("|")
        const spans = chip.querySelectorAll("span[data-v]")
        spans[0].textContent = coord
        spans[1].textContent = code
        spans[2].textContent = ms
        s.chipW = chip.offsetWidth // layout read only when the text changes
      }
      // Hang the chip off the lower-right rim (lower-left near the right edge).
      const right = s.x + D * 0.36 + s.chipW < s.W - 8
      const top = Math.min(s.y + D * 0.4, s.H - 34)
      chip.style.transform = `translate(${right ? s.x + D * 0.36 : s.x - D * 0.36 - s.chipW}px, ${top}px)`
    }
  }

  const snap = () => {
    const s = st.current
    ;[s.x, s.y] = target()
    s.vx = s.vy = 0
    // Only force a terrain frame when the loop is not painting (reduced motion or stalled frames);
    // a synchronous canvas draw during React's layout pass sends Chrome down a much slower path.
    if (reducedMotion() || performance.now() - s.lastFrame > 100) redrawRef.current?.()
  }

  // Keep the lens honest when frames stall (hidden tab, throttled iframe) or motion is reduced.
  const kick = () => {
    const s = st.current
    if (reducedMotion()) return snap()
    window.clearTimeout(s.watchdog)
    s.watchdog = window.setTimeout(() => {
      if (performance.now() - s.lastFrame > 100) snap()
    }, 500)
  }

  frameRef.current = (ctx, W, H, dpr, dt) => {
    const s = st.current
    s.src = ctx.canvas
    s.W = W
    s.H = H
    s.dpr = dpr
    s.lastFrame = performance.now()
    if (!s.init) {
      s.init = true
      s.t = 4.6
      s.born = reducedMotion() ? -1e4 : s.lastFrame
      ;[s.x, s.y] = target()
    }
    if (dt > 0) {
      s.t += dt
      if (s.mode === "park" && !s.focused && s.lastFrame > s.parkUntil) s.mode = "drift"
      const [tx, ty] = target()
      const h = Math.min(dt, 1 / 30)
      s.vx += (STIFFNESS * (tx - s.x) - DAMPING * s.vx) * h
      s.vy += (STIFFNESS * (ty - s.y) - DAMPING * s.vy) * h
      s.x += s.vx * h
      s.y += s.vy * h
      // Headline aberration: splits with pointer speed, settles crisp.
      const decay = Math.exp(-dt * 5)
      s.pvx *= decay
      s.pvy *= decay
      const intro = Math.max(0, 1 - (s.lastFrame - s.born) / 1600)
      const e = intro * intro * 8
      const ax = clamp(s.pvx * 0.004, -7, 7) + e
      const ay = clamp(s.pvy * 0.003, -4, 4)
      s.ax += (ax - s.ax) * Math.min(1, dt * 12)
      s.ay += (ay - s.ay) * Math.min(1, dt * 12)
      const [red, cyan] = splitRefs.current
      if (Math.abs(s.ax) + Math.abs(s.ay) < 0.08) s.ax = s.ay = 0
      const split = `${s.ax.toFixed(2)}px, ${s.ay.toFixed(2)}px`
      if (split !== s.split) {
        s.split = split
        if (red) red.style.transform = `translate(${split})`
        if (cyan) cyan.style.transform = `translate(${(-s.ax).toFixed(2)}px, ${(-s.ay).toFixed(2)}px)`
      }
    }
    paint(ctx)
  }

  // The lens mounts after the first terrain frame; place it as soon as it exists.
  useIsoLayoutEffect(() => {
    if (st.current.init) snap()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size])

  const local = (e: React.PointerEvent) => {
    const r = sectionRef.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top] as const
  }

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const s = st.current
    const [x, y] = local(e)
    const now = performance.now()
    const dt = Math.max(0.008, (now - s.pt) / 1000)
    if (now - s.pt < 120) {
      s.pvx = s.pvx * 0.5 + ((x - s.px) / dt) * 0.5
      s.pvy = s.pvy * 0.5 + ((y - s.py) / dt) * 0.5
    }
    s.px = x
    s.py = y
    s.pt = now
    if (s.mode === "drag") kick()
    else if (e.pointerType === "mouse" && !reducedMotion()) {
      s.mode = "hover"
      kick()
    }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as Element).closest("a,button,input")) return
    const s = st.current
    const [x, y] = local(e)
    if (Math.hypot(x - s.x, y - s.y) > heroLensD(s.W) / 2) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    Object.assign(s, { mode: "drag", px: x, py: y, gx: s.x - x, gy: s.y - y })
    lensRef.current?.style.setProperty("scale", "1.12")
    lensRef.current?.focus({ preventScroll: true })
    kick()
  }

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    const s = st.current
    if (s.mode !== "drag") return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    lensRef.current?.style.setProperty("scale", "1")
    ;[s.kx, s.ky] = target()
    s.mode = e.pointerType === "mouse" ? "hover" : "park"
    s.parkUntil = performance.now() + 3500
    kick()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const s = st.current
    const step = e.shiftKey ? 72 : 24
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    if (e.key === "Escape") {
      s.mode = "drift"
      return kick()
    }
    if (!(e.key in d) && e.key !== "Home") return
    e.preventDefault()
    const [bx, by] = s.mode === "park" ? [s.kx, s.ky] : [s.x, s.y]
    const [dx, dy] = d[e.key] ?? [s.W / 2 - bx, s.H * 0.45 - by]
    s.mode = "park"
    ;[s.kx, s.ky] = [bx + dx, by + dy]
    ;[s.kx, s.ky] = target()
    kick()
    const lon = MAP.lon0 + (s.kx / s.W) * (MAP.lon1 - MAP.lon0)
    const lat = MAP.lat0 - ((s.ky - s.H * MAP.top) / (s.H * MAP.span)) * (MAP.lat0 - MAP.lat1)
    setStatus(`Lens at ${fmtLat(lat)}, ${fmtLon(lon)}.`)
  }

  const D = heroLensD(size.w)

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[calc(100svh-64px)] flex-col overflow-hidden border-b border-border"
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => {
        const s = st.current
        if (s.mode === "hover") s.mode = "drift"
      }}
    >
      <LineWaves className="absolute inset-0 -z-20 size-full" onFrame={frameRef} redraw={redrawRef} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={{ background: HERO_SHADE }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-60" style={HERO_GRID} />

      <HeroContent splitRefs={splitRefs} />

      <ChannelFilters uid={uid} />
      {size.w > 0 && (
        <>
          <div
            ref={lensRef}
            role="group"
            tabIndex={0}
            aria-roledescription="movable lens"
            aria-label="Prism lens over the edge latency map. Arrow keys move it, Shift moves faster, Escape lets it drift."
            aria-describedby={`${uid}-lens-status`}
            onKeyDown={onKeyDown}
            onFocus={() => void (st.current.focused = true)}
            onBlur={() => {
              const s = st.current
              s.focused = false
              s.parkUntil = performance.now() + 2500
            }}
            className="pointer-events-none absolute left-0 top-0 z-20 touch-none rounded-full outline-none will-change-transform focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-ring pointer-coarse:pointer-events-auto"
            style={{ width: D, height: D, transition: PRESS }}
          >
            <div className={`relative size-full rounded-full will-change-transform ${LENS_SHADOW} shadow-[0_40px_80px_-24px_rgb(0_0_0/0.85),0_0_60px_-10px_rgb(198_255_61/0.18)]`}>
              <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
                {/* Terrain channels are separated in canvas, so per-frame redraws never re-run the SVG filters. */}
                {CHANNELS.map((c, i) => (
                  <canvas
                    key={c}
                    ref={(el) => void (canvases.current[i] = el)}
                    className="absolute inset-0 size-full"
                    style={{ mixBlendMode: "screen" }}
                  />
                ))}
                {/* Text channels: an opaque black copy multiplied by a pure channel colour. Unlike an SVG
                    filter, blending keeps the copy's raster cached while the lens moves. */}
                {CHANNELS.map((c, i) => (
                  <div key={c} className="absolute inset-0 overflow-hidden" style={{ isolation: "isolate", mixBlendMode: "screen" }}>
                    <div data-prism-layer="" className="absolute left-0 top-0 bg-black will-change-transform" style={{ width: size.w, height: size.h }}>
                      <HeroGhost w={size.w} h={size.h} />
                    </div>
                    <div className="absolute inset-0" style={{ background: CHANNEL_TINT[i], mixBlendMode: "multiply" }} />
                  </div>
                ))}
              </div>
              <div className="absolute inset-0 rounded-full" style={HIGHLIGHT} />
              <div data-anim="" className="vx-caustic-in absolute inset-0 rounded-full" />
              <div data-anim="" className="vx-caustic absolute -inset-[3px] rounded-full" />
            </div>
          </div>
          <div
            ref={readoutRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-20 hidden items-center gap-2 whitespace-nowrap will-change-transform sm:flex rounded-full border border-white/10 bg-[#0c0c0c]/90 px-2.5 py-1 font-mono text-[10px] text-muted-foreground"
          >
            <span data-v="" className="tabular-nums" />
            <span className="h-2.5 w-px bg-white/15" />
            <span data-v="" className="text-primary" />
            <span data-v="" className="tabular-nums text-foreground" />
          </div>
        </>
      )}
      <p id={`${uid}-lens-status`} role="status" className="sr-only">
        {status}
      </p>
    </section>
  )
}

function Logos() {
  const logos: [string, string][] = [
    ["Northwind", "font-semibold tracking-[-0.04em]"],
    ["LATTICE", "font-mono tracking-[0.25em] text-[13px]"],
    ["halcyon", "font-medium italic tracking-[-0.02em]"],
    ["Parallax/", "font-semibold tracking-[-0.03em]"],
    ["OCTAVE", "font-semibold tracking-[0.12em] text-[14px]"],
    ["fathom.io", "font-mono font-medium tracking-[-0.02em]"],
  ]
  return (
    <section aria-label="Customers" className="border-b border-border">
      <SpectrumRule className="-mt-[13px] mx-auto w-full max-w-6xl px-5 sm:px-8" />
      <div data-reveal="" className={`${CONTAINER} py-12`}>
        <p className="text-center font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          Serving 2.4 billion requests a day for teams at
        </p>
        <ul className="mt-8 grid grid-cols-2 border-l border-t border-border sm:grid-cols-3 lg:grid-cols-6">
          {logos.map(([name, cls]) => (
            <li
              key={name}
              className={`flex h-20 items-center justify-center border-b border-r border-border text-[17px] text-foreground/55 transition-colors hover:text-foreground ${cls}`}
            >
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Code sample with capsule-lens language tabs                          */
/* ------------------------------------------------------------------ */

const LANGS = [
  {
    id: "curl",
    label: "cURL",
    version: "REST v2 · 2026-11-04",
    file: "deploy.sh",
    code: `# Deploy an edge function, then call it from anywhere
curl -X POST https://api.vector.dev/v2/functions \\
  -H "Authorization: Bearer $VECTOR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "geo-pricing",
    "entry": "./dist/pricing.js",
    "regions": "all"
  }'

curl "https://geo-pricing.vector.app/quote?sku=pro"`,
  },
  {
    id: "ts",
    label: "TypeScript",
    version: "@vector/sdk 4.2.1",
    file: "deploy.ts",
    code: `import { Vector } from "@vector/sdk"

const vector = new Vector({ token: process.env.VECTOR_TOKEN })

// Deploy to all 41 regions — no cold starts
const fn = await vector.functions.deploy({
  name: "geo-pricing",
  entry: "./src/pricing.ts",
  regions: "all",
})

await vector.kv("prices").set("sku:pro", { usd: 20 }, { ttl: "1h" })
console.log(fn.url) // https://geo-pricing.vector.app`,
  },
  {
    id: "py",
    label: "Python",
    version: "vector-py 3.8.0",
    file: "deploy.py",
    code: `from vector import Vector
import os

vector = Vector(token=os.environ["VECTOR_TOKEN"])

# Deploy to all 41 regions — no cold starts
fn = vector.functions.deploy(
    name="geo-pricing",
    entry="./src/pricing.py",
    regions="all",
)

vector.kv("prices").set("sku:pro", {"usd": 20}, ttl="1h")
print(fn.url)  # https://geo-pricing.vector.app`,
  },
  {
    id: "go",
    label: "Go",
    version: "vector-go v1.9.4",
    file: "main.go",
    code: `package main

import "github.com/vector-dev/vector-go"

func main() {
  v := vector.New(os.Getenv("VECTOR_TOKEN"))

  // Deploy to all 41 regions — no cold starts
  fn, err := v.Functions.Deploy(ctx, vector.Deploy{
    Name: "geo-pricing", Entry: "./cmd/pricing",
    Regions: vector.AllRegions,
  })
  if err != nil { log.Fatal(err) }
  fmt.Println(fn.URL) // https://geo-pricing.vector.app
}`,
  },
]

const TOKEN_RE =
  /((?:^|(?<=\s))(?:\/\/|#).*$)|("[^"]*"|'[^']*')|\b(import|from|const|await|new|func|package|if|nil|def|return|curl)\b|((?<=\s)-[A-Za-z]\b)|(\b\d+\b)|(\b[A-Za-z_]\w*(?=\())/g

function highlight(line: string) {
  const out: React.ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  TOKEN_RE.lastIndex = 0
  while ((m = TOKEN_RE.exec(line))) {
    if (m[0] === "") {
      TOKEN_RE.lastIndex++
      continue
    }
    if (m.index > last) out.push(line.slice(last, m.index))
    const cls = m[1]
      ? "text-muted-foreground/80 italic"
      : m[2]
        ? "text-primary"
        : m[3] || m[4]
          ? "text-accent font-medium"
          : m[5]
            ? "text-[#9fd4ff]"
            : "text-[#e7e7e7]"
    out.push(
      <span key={m.index} className={cls}>
        {m[0]}
      </span>,
    )
    last = m.index + m[0].length
  }
  if (last < line.length) out.push(line.slice(last))
  return out
}

const TAB_H = 52
const TAB_LENS_H = 40
const TAB_MAG = 1.25

function TabRow({ active, detail }: { active: number; detail?: boolean }) {
  return (
    <div className="flex h-full items-stretch" aria-hidden="true">
      {LANGS.map((l, i) => (
        <span
          key={l.id}
          className={`relative flex items-center px-3.5 pb-2 font-mono text-[13px] sm:px-4 ${i === active ? "text-foreground" : "text-muted-foreground"}`}
        >
          {l.label}
          {detail && (
            <span
              className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap ${i === active ? "text-primary" : "text-muted-foreground"}`}
              style={{ top: 34, fontSize: 5.5, lineHeight: 1 }}
            >
              {l.version}
            </span>
          )}
        </span>
      ))}
    </div>
  )
}

function CodeSamples() {
  const [active, setActive] = React.useState(1)
  const [dragging, setDragging] = React.useState(false)
  const uid = React.useId().replace(/[^\w-]/g, "")
  const stripRef = React.useRef<HTMLDivElement>(null)
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const lensRef = React.useRef<HTMLDivElement>(null)
  const placed = React.useRef(false)
  const dragX = React.useRef(0)
  const [geo, setGeo] = React.useState<{ w: number; tabs: { x: number; w: number }[] }>({ w: 0, tabs: [] })

  const measure = React.useCallback(() => {
    const strip = stripRef.current
    if (!strip) return
    setGeo({
      w: strip.offsetWidth,
      tabs: tabRefs.current.map((b) => ({ x: (b?.offsetLeft ?? 0) + (b?.offsetWidth ?? 0) / 2, w: b?.offsetWidth ?? 0 })),
    })
  }, [])

  React.useEffect(() => {
    measure()
    document.fonts?.ready.then(measure).catch(() => {})
    const strip = stripRef.current
    if (!strip || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(measure)
    ro.observe(strip)
    return () => ro.disconnect()
  }, [measure])

  const spring = useSpring(2, (s) => {
    if (!geo.w) return
    const w = s.pos[1] * geo.w * 1.06 + 8
    placeLens(lensRef.current, {
      cx: s.pos[0] * geo.w,
      cy: TAB_H / 2,
      w,
      h: TAB_LENS_H,
      speed: s.vel[0],
      mag: TAB_MAG,
      dispersion: 0.7,
      ratio: TAB_LENS_H / w,
    })
  })

  const targetOf = (i: number) => {
    const t = geo.tabs[i]
    return t && geo.w ? [t.x / geo.w, t.w / geo.w] : null
  }

  useIsoLayoutEffect(() => {
    const t = targetOf(active)
    if (!t) return
    spring.to(t, !placed.current)
    placed.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo, active])

  const nearest = (x: number) => {
    let best = 0
    geo.tabs.forEach((t, i) => {
      if (Math.abs(t.x - x) < Math.abs(geo.tabs[best].x - x)) best = i
    })
    return best
  }

  const select = (i: number, focus = true) => {
    setActive(i)
    if (focus) tabRefs.current[i]?.focus({ preventScroll: true })
  }

  const dragTo = (clientX: number) => {
    const strip = stripRef.current
    if (!strip || !geo.tabs.length) return
    const r = strip.getBoundingClientRect()
    const x = clamp(clientX - r.left, geo.tabs[0].x, geo.tabs[geo.tabs.length - 1].x)
    dragX.current = x
    spring.to([x / geo.w, geo.tabs[nearest(x)].w / geo.w])
  }

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    setDragging(false)
    const i = nearest(dragX.current)
    select(i)
    const t = targetOf(i)
    if (t) spring.to(t)
  }

  const onKey = (e: React.KeyboardEvent) => {
    const n = LANGS.length
    const map: Record<string, number> = {
      ArrowRight: (active + 1) % n,
      ArrowLeft: (active - 1 + n) % n,
      Home: 0,
      End: n - 1,
    }
    if (!(e.key in map)) return
    e.preventDefault()
    select(map[e.key])
  }

  const lang = LANGS[active]
  const lines = lang.code.split("\n")

  return (
    <section id="sdk" aria-labelledby="sdk-title" className="border-b border-border">
      <div className={`${CONTAINER} grid items-center gap-12 py-24 sm:py-32 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16`}>
        <div>
          <SectionHead
            id="sdk-title"
            kicker="[01] SDKs"
            title={
              <>
                One API.
                <br />
                Every runtime.
              </>
            }
            body="Typed SDKs for TypeScript, Python and Go, generated from the same OpenAPI spec as the REST API. Deploy, configure and observe from the language you already ship."
          />
          <ul data-reveal="" style={delay(120)} className="mt-8 space-y-3 text-[15px] text-foreground/85">
            {["Idempotent deploys with automatic rollback", "Streaming responses and WebSockets at the edge", "First-party types for every endpoint and event"].map((t) => (
              <li key={t} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                  <Check className="size-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-8 font-mono text-xs text-muted-foreground">
            Tip — glide the lens across the tabs to read each SDK version.
          </p>
        </div>

        <div data-plate="" data-reveal="" style={delay(160)} className={`${PLATE} relative min-w-0 overflow-hidden`}>
          <ChannelFilters uid={uid} />
          <div className="flex items-center justify-between gap-3 border-b border-border pr-4">
            <div
              ref={stripRef}
              role="tablist"
              aria-label="Code language"
              onKeyDown={onKey}
              className={`relative min-w-0 touch-none select-none overflow-hidden px-2 ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
              style={{ height: TAB_H }}
              onPointerDown={(e) => {
                if (e.button !== 0) return
                e.preventDefault()
                e.currentTarget.setPointerCapture(e.pointerId)
                setDragging(true)
                dragTo(e.clientX)
              }}
              onPointerMove={(e) => dragging && dragTo(e.clientX)}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <div className="flex h-full items-stretch">
                {LANGS.map((l, i) => (
                  <button
                    key={l.id}
                    ref={(el) => void (tabRefs.current[i] = el)}
                    type="button"
                    role="tab"
                    id={`${uid}-tab-${l.id}`}
                    aria-selected={i === active}
                    aria-controls={`${uid}-panel`}
                    tabIndex={i === active ? 0 : -1}
                    onClick={() => select(i, false)}
                    className={`relative flex items-center rounded-full px-3.5 pb-2 font-mono text-[13px] transition-colors sm:px-4 ${i === active ? "text-foreground" : "text-muted-foreground hover:text-foreground"} outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              {geo.w > 0 && (
                <Lens lensRef={lensRef} uid={uid} sceneW={geo.w} sceneH={TAB_H} pressed={dragging}>
                  <div className="absolute inset-0 px-2">
                    <TabRow active={active} detail />
                  </div>
                </Lens>
              )}
            </div>
            <span className="hidden shrink-0 font-mono text-[11px] text-muted-foreground sm:inline">{lang.file}</span>
          </div>

          <div
            id={`${uid}-panel`}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-${lang.id}`}
            tabIndex={0}
            className={`h-[386px] overflow-auto py-5 font-mono text-[12.5px] leading-[1.75] sm:text-[13px] ${FOCUS} focus-visible:-outline-offset-2`}
          >
            <pre className="min-w-max">
              <code>
                {lines.map((ln, i) => (
                  <div key={`${lang.id}-${i}`} className="flex pr-6">
                    <span aria-hidden="true" className="w-12 shrink-0 select-none pr-4 text-right text-white/20 tabular-nums">
                      {i + 1}
                    </span>
                    <span className="whitespace-pre text-foreground/75">{highlight(ln)}</span>
                  </div>
                ))}
              </code>
            </pre>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 font-mono text-[11px] text-muted-foreground">
            <span>
              <span className="text-primary">200 OK</span> · deployed to 41 regions in 4.2s
            </span>
            <span className="tabular-nums">fra1 · 11ms</span>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* CLI device authorization: terminal + Code Slots                      */
/* ------------------------------------------------------------------ */

const DEVICE_CODE = "KQ7M2XPL"
const SLOT_COUNT = 8
const ROLL_POOL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const sanitize = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "")

function Terminal({ authorized }: { authorized: boolean }) {
  const CMD = "vector login"
  const ref = React.useRef<HTMLDivElement>(null)
  const [started, setStarted] = React.useState(false)
  const [typed, setTyped] = React.useState(0)
  const [shown, setShown] = React.useState(0)

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === "undefined") return setStarted(true)
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setStarted(true)
        io.disconnect()
      }
    }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  React.useEffect(() => {
    if (!started) return
    if (reducedMotion()) {
      setTyped(CMD.length)
      setShown(4)
      return
    }
    const timers: number[] = []
    let t = 350
    for (let i = 1; i <= CMD.length; i++) {
      t += 60 + ((i * 37) % 70)
      timers.push(window.setTimeout(() => setTyped(i), t))
    }
    t += 320
    for (let i = 1; i <= 4; i++) {
      t += i === 1 ? 160 : 420
      timers.push(window.setTimeout(() => setShown(i), t))
    }
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [started])

  const done = typed >= CMD.length
  const rise = { animation: "vx-rise 380ms cubic-bezier(.2,.8,.2,1) both" }

  return (
    <div ref={ref} data-plate="" className={`${PLATE} flex min-h-[380px] min-w-0 flex-col overflow-hidden`}>
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="ml-3 font-mono text-[11px] text-muted-foreground">~/northwind/api — zsh</span>
      </div>
      <div role="log" aria-label="Terminal output" className="flex-1 space-y-2 p-5 font-mono text-[12.5px] leading-relaxed sm:text-[13px]">
        <p className="text-foreground">
          <span className="text-primary">$</span> {CMD.slice(0, typed)}
          {!done && (
            <span data-anim="" aria-hidden="true" className="ml-px inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-foreground/80" style={{ animation: "vx-blink 1s steps(1) infinite" }} />
          )}
        </p>
        {shown >= 1 && (
          <p data-anim="" style={rise} className="text-muted-foreground">
            Vector CLI 4.2.1 · signing in to vector.dev
          </p>
        )}
        {shown >= 2 && (
          <p data-anim="" style={rise} className="text-foreground/85">
            <span className="text-[#ffd166]">!</span> First copy your one-time code:{" "}
            <span className="whitespace-nowrap rounded bg-primary/10 px-1.5 py-0.5 font-medium tracking-[0.12em] text-primary">KQ7M-2XPL</span>
          </p>
        )}
        {shown >= 3 && (
          <p data-anim="" style={rise} className="text-foreground/85">
            <span className="text-muted-foreground">→</span> Open <span className="underline decoration-white/25 underline-offset-4">vector.dev/device</span> and enter the code
          </p>
        )}
        {shown >= 4 && !authorized && (
          <p data-anim="" style={rise} className="flex items-center gap-2.5 text-muted-foreground">
            <span data-anim="" aria-hidden="true" className="size-3 rounded-full border-[1.5px] border-white/20 border-t-primary" style={{ animation: "vx-spin .8s linear infinite" }} />
            Waiting for authorization…
          </p>
        )}
        {authorized && (
          <>
            <p data-anim="" style={rise} className="text-foreground">
              <span className="text-primary">✓</span> Authorized as <span className="text-accent">maya@northwind.dev</span>
            </p>
            <p data-anim="" style={{ ...rise, animationDelay: "160ms" }} className="text-foreground/85">
              <span className="text-primary">✓</span> laptop-01 linked · token saved to ~/.vector/credentials
            </p>
            <p data-anim="" style={{ ...rise, animationDelay: "320ms" }} className="text-foreground">
              <span className="text-primary">$</span>{" "}
              <span data-anim="" aria-hidden="true" className="inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-foreground/80" style={{ animation: "vx-blink 1s steps(1) infinite" }} />
            </p>
          </>
        )}
      </div>
    </div>
  )
}

type SlotStatus = "idle" | "error" | "success"

function DeviceCode({ onAuthorized }: { onAuthorized: (ok: boolean) => void }) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const inputRef = React.useRef<HTMLInputElement>(null)
  const slotRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const [chars, setChars] = React.useState<string[]>(() => Array(SLOT_COUNT).fill(""))
  const [stamps, setStamps] = React.useState<{ id: number; delay: number }[]>(() =>
    Array.from({ length: SLOT_COUNT }, () => ({ id: 0, delay: 0 })),
  )
  const [cursor, setCursor] = React.useState(0)
  const [focused, setFocused] = React.useState(false)
  const [status, setStatus] = React.useState<SlotStatus>("idle")
  const [shakes, setShakes] = React.useState(0)
  const [message, setMessage] = React.useState("")
  const stampSeq = React.useRef(1)
  const clearTimer = React.useRef(0)
  React.useEffect(() => () => window.clearTimeout(clearTimer.current), [])

  const filled = chars.filter(Boolean).length
  const firstEmpty = chars.indexOf("")

  const validate = (next: string[]) => {
    if (next.some((c) => !c)) return
    if (next.join("") === DEVICE_CODE) {
      setStatus("success")
      setMessage("Device authorized. laptop-01 can now deploy to Vector.")
      onAuthorized(true)
      inputRef.current?.blur()
    } else {
      setStatus("error")
      setShakes((n) => n + 1)
      setMessage("That code doesn’t match the one in your terminal. Try again.")
      window.clearTimeout(clearTimer.current)
      clearTimer.current = window.setTimeout(() => {
        setChars(Array(SLOT_COUNT).fill(""))
        setCursor(0)
        setStatus("idle")
      }, 900)
    }
  }

  const apply = (next: string[], changed: number[], nextCursor: number) => {
    window.clearTimeout(clearTimer.current)
    if (status === "error") setStatus("idle")
    setStamps((prev) => {
      const out = [...prev]
      changed.forEach((i, k) => {
        if (next[i]) out[i] = { id: stampSeq.current++, delay: k * 45 }
      })
      return out
    })
    setChars(next)
    setCursor(clamp(nextCursor, 0, SLOT_COUNT - 1))
    if (next.every(Boolean)) validate(next)
    else setMessage("")
  }

  const typeAt = (text: string, from: number) => {
    const clean = sanitize(text)
    if (!clean) return
    const start = clean.length >= SLOT_COUNT ? 0 : from
    const base = status === "error" || clean.length >= SLOT_COUNT ? Array(SLOT_COUNT).fill("") : [...chars]
    const changed: number[] = []
    for (let k = 0; k < clean.length && start + k < SLOT_COUNT; k++) {
      base[start + k] = clean[k]
      changed.push(start + k)
    }
    apply(base, changed, start + changed.length)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (status === "success") return
    const k = e.key
    if (k.length === 1 && /[a-z0-9]/i.test(k) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault()
      typeAt(k, status === "error" ? 0 : cursor)
    } else if (k === "Backspace") {
      e.preventDefault()
      const next = status === "error" ? Array(SLOT_COUNT).fill("") : [...chars]
      if (next[cursor]) {
        next[cursor] = ""
        apply(next, [], cursor)
      } else if (cursor > 0) {
        next[cursor - 1] = ""
        apply(next, [], cursor - 1)
      }
    } else if (k === "Delete") {
      e.preventDefault()
      const next = [...chars]
      next[cursor] = ""
      apply(next, [], cursor)
    } else if (k === "ArrowLeft") {
      e.preventDefault()
      setCursor((c) => Math.max(0, c - 1))
    } else if (k === "ArrowRight") {
      e.preventDefault()
      const limit = firstEmpty === -1 ? SLOT_COUNT - 1 : firstEmpty
      setCursor((c) => Math.min(limit, c + 1))
    } else if (k === "Home") {
      e.preventDefault()
      setCursor(0)
    } else if (k === "End") {
      e.preventDefault()
      setCursor(firstEmpty === -1 ? SLOT_COUNT - 1 : firstEmpty)
    }
  }

  const reset = () => {
    window.clearTimeout(clearTimer.current)
    setChars(Array(SLOT_COUNT).fill(""))
    setCursor(0)
    setStatus("idle")
    setMessage("Ready for a new device code.")
    onAuthorized(false)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  const success = status === "success"
  const error = status === "error"

  const slot = (i: number) => {
    const c = chars[i]
    const isActive = focused && !success && i === cursor
    const st = stamps[i]
    const roll = [ROLL_POOL[(st.id * 7 + i * 3) % ROLL_POOL.length], ROLL_POOL[(st.id * 13 + i * 5 + 11) % ROLL_POOL.length]]
    return (
      <div
        key={i}
        ref={(el) => void (slotRefs.current[i] = el)}
        className={`relative h-12 w-[30px] overflow-hidden rounded-[9px] border font-mono text-[20px] font-medium sm:h-16 sm:w-12 sm:rounded-xl sm:text-[26px] ${
          success
            ? "border-primary/60 bg-primary/[0.08] text-primary"
            : error
              ? "border-[#ff6b5e]/70 bg-[#ff6b5e]/[0.07] text-[#ff9a90]"
              : isActive
                ? "border-primary/70 bg-white/[0.04] text-foreground shadow-[0_0_0_3px_rgb(198_255_61/0.12)]"
                : c
                  ? "border-white/15 bg-white/[0.03] text-foreground"
                  : "border-border bg-black/30 text-foreground"
        }`}
        style={{
          transition: "border-color 260ms ease, background-color 260ms ease, color 260ms ease, box-shadow 200ms ease",
          transitionDelay: success ? `${i * 60}ms` : "0ms",
        }}
      >
        {c && (
          <div
            key={st.id}
            data-anim=""
            className="absolute inset-x-0 bottom-0 flex h-[300%] flex-col"
            style={{ animation: `vx-roll 560ms cubic-bezier(.34,1.56,.64,1) ${st.delay}ms both` }}
          >
            <span className="grid flex-1 place-items-center opacity-30 blur-[1px]">{roll[0]}</span>
            <span className="grid flex-1 place-items-center opacity-50">{roll[1]}</span>
            <span className="grid flex-1 place-items-center">{c}</span>
          </div>
        )}
        {isActive && !c && (
          <span
            data-anim=""
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-6 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary sm:h-7"
            style={{ animation: "vx-blink 1.05s steps(1) infinite" }}
          />
        )}
        {success && (
          <span
            data-anim=""
            aria-hidden="true"
            className="absolute -right-0 -top-0 grid size-4 place-items-center rounded-bl-lg bg-primary text-primary-foreground sm:size-[18px]"
            style={{ animation: `vx-pop 420ms cubic-bezier(.34,1.56,.64,1) ${i * 60 + 80}ms both` }}
          >
            <Check className="size-2.5 sm:size-3" />
          </span>
        )}
      </div>
    )
  }

  return (
    <div data-plate="" className={`${PLATE} flex min-h-[380px] min-w-0 flex-col p-5 sm:p-8`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={LABEL}>Device authorization</p>
          <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">Connect a new machine</h3>
        </div>
        <span className="mt-1 shrink-0 rounded-full border border-border px-2.5 py-1 font-mono text-[11px] text-muted-foreground">expires 14:52</span>
      </div>
      <p id={`${uid}-desc`} className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        Run <code className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.9em] text-foreground">vector login</code> and enter the code shown in your terminal.
      </p>

      <form
        className="mt-7"
        onSubmit={(e) => {
          e.preventDefault()
          if (filled === SLOT_COUNT && !success) validate(chars)
        }}
      >
        <div
          role="group"
          aria-label="Device code"
          className="relative mx-auto w-max"
          data-anim=""
          style={{ animation: shakes ? `vx-shake-${shakes % 2 ? "a" : "b"} 480ms cubic-bezier(.36,.07,.19,.97) both` : undefined }}
        >
          <div aria-hidden="true" className={`flex items-center gap-1 rounded-2xl p-1 sm:gap-2 ${focused && !success ? "outline-2 outline-offset-4 outline-ring/50" : ""}`}>
            {[0, 1, 2, 3].map(slot)}
            <span className={`mx-0.5 h-[2px] w-2.5 rounded-full sm:mx-1 sm:w-4 ${success ? "bg-primary/70" : "bg-white/20"}`} />
            {[4, 5, 6, 7].map(slot)}
          </div>
          <input
            ref={inputRef}
            value={chars.join("")}
            onChange={(e) => {
              // Fallback for IME / mobile keyboards / autofill where keydown is unidentified.
              const clean = sanitize(e.target.value).slice(0, SLOT_COUNT)
              const next = Array.from({ length: SLOT_COUNT }, (_, i) => clean[i] ?? "")
              const changed = next.map((c, i) => (c && c !== chars[i] ? i : -1)).filter((i) => i >= 0)
              apply(next, changed, clean.length)
            }}
            onKeyDown={onKeyDown}
            onPaste={(e) => {
              e.preventDefault()
              if (!success) typeAt(e.clipboardData.getData("text"), cursor)
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onClick={(e) => {
              const x = e.clientX
              const i = slotRefs.current.findIndex((el) => {
                const r = el?.getBoundingClientRect()
                return r ? x >= r.left - 4 && x <= r.right + 4 : false
              })
              if (i >= 0) setCursor(Math.min(i, firstEmpty === -1 ? SLOT_COUNT - 1 : firstEmpty))
            }}
            readOnly={success}
            aria-label="Device code, 8 characters"
            aria-describedby={`${uid}-desc ${uid}-hint`}
            aria-invalid={error || undefined}
            autoComplete="one-time-code"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            inputMode="text"
            enterKeyHint="done"
            className="absolute inset-0 size-full cursor-text appearance-none bg-transparent text-transparent caret-transparent opacity-0 outline-none selection:bg-transparent"
          />
        </div>

        <p id={`${uid}-hint`} className="mt-5 text-center font-mono text-[12px] text-muted-foreground">
          Demo hint — your terminal shows <span className="text-foreground">KQ7M-2XPL</span>
        </p>

        <div className="mt-auto pt-6">
          {success ? (
            <div
              data-anim=""
              className="flex items-center gap-4 rounded-2xl border border-primary/30 bg-primary/[0.07] p-4"
              style={{ animation: "vx-rise 420ms cubic-bezier(.2,.8,.2,1) 600ms both" }}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground">Device authorized · laptop-01</p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">macOS 15.2 · Berlin, DE · just now</p>
              </div>
              <button type="button" onClick={reset} className={`shrink-0 rounded-full px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground ${FOCUS}`}>
                Reset
              </button>
            </div>
          ) : (
            <button type="submit" disabled={filled < SLOT_COUNT} className={`${BTN_PRIMARY} w-full disabled:cursor-not-allowed disabled:bg-white/[0.06] disabled:text-muted-foreground`}>
              Authorize device
            </button>
          )}
        </div>
      </form>

      <p role="status" aria-live="polite" className={`mt-3 min-h-5 text-center text-[13px] ${error ? "text-[#ff9a90]" : success ? "text-primary" : "text-muted-foreground"}`}>
        {message}
      </p>
    </div>
  )
}

function DeviceAuth() {
  const [authorized, setAuthorized] = React.useState(false)
  return (
    <section id="cli" aria-labelledby="cli-title" className="border-b border-border">
      <div className={`${CONTAINER} py-24 sm:py-32`}>
        <SectionHead
          id="cli-title"
          kicker="[02] CLI"
          title={
            <>
              Log in from any machine
              <br className="hidden sm:block" /> in seconds.
            </>
          }
          body="vector login uses the OAuth device flow: no copied tokens, no secrets in shell history. Approve once and every deploy is attributed and auditable."
        />
        <div data-reveal="" style={delay(120)} className="mt-14 grid gap-6 lg:grid-cols-2">
          <Terminal authorized={authorized} />
          <DeviceCode onAuthorized={setAuthorized} />
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Global latency — Prism lens slider                                   */
/* ------------------------------------------------------------------ */

const REGIONS = [
  { code: "sfo1", city: "San Francisco", p50: 12, p99: 36, rps: "2.6M" },
  { code: "pdx1", city: "Portland", p50: 14, p99: 41, rps: "0.9M" },
  { code: "iad1", city: "Washington, D.C.", p50: 9, p99: 31, rps: "3.4M" },
  { code: "yul1", city: "Montréal", p50: 13, p99: 39, rps: "0.7M" },
  { code: "gru1", city: "São Paulo", p50: 21, p99: 64, rps: "1.2M" },
  { code: "scl1", city: "Santiago", p50: 24, p99: 71, rps: "0.4M" },
  { code: "dub1", city: "Dublin", p50: 13, p99: 40, rps: "0.8M" },
  { code: "lhr1", city: "London", p50: 10, p99: 33, rps: "2.8M" },
  { code: "fra1", city: "Frankfurt", p50: 11, p99: 38, rps: "2.1M" },
  { code: "cdg1", city: "Paris", p50: 12, p99: 35, rps: "1.6M" },
  { code: "arn1", city: "Stockholm", p50: 15, p99: 44, rps: "0.6M" },
  { code: "cpt1", city: "Cape Town", p50: 26, p99: 79, rps: "0.3M" },
  { code: "dxb1", city: "Dubai", p50: 18, p99: 55, rps: "0.7M" },
  { code: "bom1", city: "Mumbai", p50: 19, p99: 58, rps: "1.9M" },
  { code: "sin1", city: "Singapore", p50: 16, p99: 47, rps: "2.3M" },
  { code: "hnd1", city: "Tokyo", p50: 14, p99: 42, rps: "2.5M" },
  { code: "icn1", city: "Seoul", p50: 15, p99: 45, rps: "1.1M" },
  { code: "syd1", city: "Sydney", p50: 22, p99: 66, rps: "0.9M" },
]
const L_B = 150
const L_H = 222
const BAR_MAX = 120
const SCALE_MS = 80
const L_PAD = 8
const L_MAG = 1.5

function LatencyScene({ width, active, detail }: { width: number; active: number; detail?: boolean }) {
  const n = REGIONS.length
  const slot = (width - L_PAD * 2) / n
  const compact = slot < 40
  const bw = clamp(slot * 0.42, 5, 22)
  return (
    <div className={`absolute left-0 top-0 ${detail ? "bg-card" : ""}`} style={{ width, height: L_H }}>
      {[20, 40, 60, 80].map((ms) => (
        <React.Fragment key={ms}>
          <div className="absolute inset-x-0 border-t border-dashed border-white/[0.06]" style={{ top: L_B - (ms / SCALE_MS) * BAR_MAX }} />
          {detail && (
            <span className="absolute font-mono text-muted-foreground" style={{ left: 2, top: L_B - (ms / SCALE_MS) * BAR_MAX + 1, fontSize: 5.5, lineHeight: 1 }}>
              {ms}ms
            </span>
          )}
        </React.Fragment>
      ))}
      {REGIONS.map((r, i) => {
        const cx = L_PAD + (i + 0.5) * slot
        const h50 = (r.p50 / SCALE_MS) * BAR_MAX
        const h99 = (r.p99 / SCALE_MS) * BAR_MAX
        const on = i === active
        return (
          <React.Fragment key={r.code}>
            <div
              className={`absolute rounded-t-[4px] border border-b-0 ${on ? "border-primary/45 bg-primary/[0.07]" : "border-white/[0.09] bg-white/[0.015]"}`}
              style={{ left: cx - bw / 2, width: bw, top: L_B - h99, height: h99 }}
            />
            <div
              className={`absolute rounded-t-[4px] ${on ? "bg-primary shadow-[0_0_22px_rgb(198_255_61/0.5)]" : "bg-foreground/40"}`}
              style={{ left: cx - bw / 2, width: bw, top: L_B - h50, height: h50 }}
            />
            <div className="absolute w-px bg-white/20" style={{ left: cx, top: L_B + 1, height: 4 }} />
            {detail && (
              <div
                className="absolute -translate-x-1/2 whitespace-nowrap text-center font-mono text-muted-foreground"
                style={{ left: cx, top: L_B + 9, fontSize: 5.5, lineHeight: "7px" }}
              >
                <div className={on ? "text-primary" : "text-foreground"}>{r.code}</div>
                <div>{compact ? `${r.p50}ms` : `p50 ${r.p50}ms`}</div>
                <div>{compact ? `${r.p99}ms` : `p99 ${r.p99}ms`}</div>
                <div>{compact ? r.rps : `${r.rps} rps`}</div>
              </div>
            )}
            {(!compact || on || (i % 3 === 0 && Math.abs(i - active) > 1)) && <span
              className={`absolute -translate-x-1/2 font-mono ${on ? "text-primary" : "text-muted-foreground"}`}
              style={{ left: cx, top: L_B + 42, fontSize: compact ? 9 : 10, lineHeight: 1 }}
            >
              {r.code}
            </span>}
          </React.Fragment>
        )
      })}
      <div className="absolute inset-x-0 h-px bg-white/20" style={{ top: L_B }} />
    </div>
  )
}

function Latency() {
  const n = REGIONS.length
  const [index, setIndex] = React.useState(8)
  const [dragging, setDragging] = React.useState(false)
  const [stripRef, width] = useWidth<HTMLDivElement>()
  const lensRef = React.useRef<HTMLDivElement>(null)
  const uid = React.useId().replace(/[^\w-]/g, "")
  const placed = React.useRef(false)
  const dragFrac = React.useRef(0)
  const D = width < 560 ? 84 : 112
  const LY = L_B + 22
  const slot = (width - L_PAD * 2) / n
  const xOf = (frac: number) => L_PAD + (frac * (n - 1) + 0.5) * slot

  const spring = useSpring(1, (s) => {
    if (!width) return
    placeLens(lensRef.current, {
      cx: xOf(clamp(s.pos[0], -0.03, 1.03)),
      cy: LY,
      w: D,
      h: D,
      speed: s.vel[0],
      mag: L_MAG,
      dispersion: 0.6,
    })
  })

  useIsoLayoutEffect(() => {
    if (!width) return
    if (!dragging) spring.to([index / (n - 1)], !placed.current)
    else spring.repaint()
    placed.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, index])

  const fracAt = (clientX: number) => {
    const r = stripRef.current?.getBoundingClientRect()
    if (!r || !width) return 0
    return clamp((clientX - r.left - L_PAD - slot / 2) / (slot * (n - 1)), 0, 1)
  }

  const handleRef = React.useRef<HTMLDivElement>(null)
  const end = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    setDragging(false)
    const i = Math.round(dragFrac.current * (n - 1))
    setIndex(i)
    spring.to([i / (n - 1)]) // snap to detent
  }

  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      PageUp: index + 3,
      PageDown: index - 3,
      Home: 0,
      End: n - 1,
    }
    if (!(e.key in map)) return
    e.preventDefault()
    setIndex(clamp(map[e.key], 0, n - 1))
  }

  const r = REGIONS[index]
  const best = REGIONS.reduce((a, b) => (b.p50 < a.p50 ? b : a))
  const sorted = REGIONS.map((x) => x.p50).sort((a, b) => a - b)
  const median = Math.round((sorted[n / 2 - 1] + sorted[n / 2]) / 2)

  return (
    <section id="latency" aria-labelledby="latency-title" className="border-b border-border">
      <div className={`${CONTAINER} py-24 sm:py-32`}>
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHead
            id="latency-title"
            kicker="[03] Network"
            title={
              <>
                41 regions.
                <br />
                One deploy.
              </>
            }
            body="Requests are served from the nearest healthy region and fail over in under 300ms. Here is what the last 24 hours looked like."
          />
          <p className="font-mono text-xs text-muted-foreground lg:max-w-56 lg:text-right">
            Drag the lens, or focus it and use ← → to inspect a region.
          </p>
        </div>

        <div data-plate="" data-reveal="" style={delay(120)} className={`${PLATE} mt-12 p-5 sm:p-8`}>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className={LABEL}>Global latency · p50 · 24h</p>
              <div className="mt-3 flex items-baseline gap-3">
                <span className="text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-3xl">{r.city}</span>
                <span className="font-mono text-sm text-primary">{r.code}</span>
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-6 font-mono sm:gap-10">
              <div>
                <dt className={LABEL}>p50</dt>
                <dd className="mt-1 text-4xl font-semibold tabular-nums tracking-[-0.04em] text-primary sm:text-5xl">
                  {r.p50}
                  <span className="ml-0.5 text-lg text-primary/60 sm:text-xl">ms</span>
                </dd>
              </div>
              <div>
                <dt className={LABEL}>p99</dt>
                <dd className="mt-1 text-4xl font-semibold tabular-nums tracking-[-0.04em] text-foreground sm:text-5xl">
                  {r.p99}
                  <span className="ml-0.5 text-lg text-muted-foreground sm:text-xl">ms</span>
                </dd>
              </div>
              <div>
                <dt className={LABEL}>rps</dt>
                <dd className="mt-1 text-4xl font-semibold tabular-nums tracking-[-0.04em] text-foreground sm:text-5xl">{r.rps}</dd>
              </div>
            </dl>
          </div>

          <div
            ref={stripRef}
            className={`relative mt-8 touch-none select-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
            style={{ height: L_H }}
            onPointerDown={(e) => {
              if (e.button !== 0) return
              e.preventDefault()
              e.currentTarget.setPointerCapture(e.pointerId)
              handleRef.current?.focus({ preventScroll: true })
              setDragging(true)
              const f = fracAt(e.clientX)
              dragFrac.current = f
              setIndex(Math.round(f * (n - 1)))
              spring.to([f])
            }}
            onPointerMove={(e) => {
              if (!dragging) return
              const f = fracAt(e.clientX)
              dragFrac.current = f
              setIndex(Math.round(f * (n - 1)))
              spring.to([f])
            }}
            onPointerUp={end}
            onPointerCancel={end}
          >
            <ChannelFilters uid={uid} />
            {width > 0 && (
              <>
                <LatencyScene width={width} active={index} />
                <Lens lensRef={lensRef} uid={uid} sceneW={width} sceneH={L_H} pressed={dragging} ring>
                  <LatencyScene width={width} active={index} detail />
                </Lens>
                <div
                  ref={handleRef}
                  role="slider"
                  tabIndex={0}
                  aria-label="Edge region"
                  aria-valuemin={0}
                  aria-valuemax={n - 1}
                  aria-valuenow={index}
                  aria-valuetext={`${r.city} (${r.code}): p50 ${r.p50} milliseconds, p99 ${r.p99} milliseconds, ${r.rps} requests per second`}
                  onKeyDown={onKey}
                  className="absolute left-0 top-0 z-20 rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                  style={{ width: D, height: D, transform: `translate(${xOf(index / (n - 1)) - D / 2}px, ${LY - D / 2}px)` }}
                />
              </>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5 font-mono text-[11px] text-muted-foreground">
            <div className="flex items-center gap-5">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-foreground/30" /> p50
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-[2px] border border-white/25" /> p99
              </span>
            </div>
            <span>
              Fastest <span className="text-foreground">{best.code}</span> · {best.p50}ms <span className="mx-2 text-white/20">/</span> Global median <span className="text-foreground">{median}ms</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Features, metrics, pricing, testimonial, CTA, footer                 */
/* ------------------------------------------------------------------ */

function Features() {
  const spark = [22, 26, 21, 30, 28, 24, 35, 31, 27, 25, 38, 33, 29, 26, 24, 31, 27, 23, 22, 25, 21, 24, 20, 22]
  const sx = (i: number) => (i / (spark.length - 1)) * 300
  const sy = (v: number) => 70 - (v - 15) * 2.2
  const path = spark.map((v, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)} ${sy(v).toFixed(1)}`).join(" ")

  const cards = [
    {
      k: "01",
      name: "Edge Functions",
      title: "V8 isolates, warm everywhere.",
      body: "TypeScript, Python and Wasm run within 50ms of 95% of the world’s internet users. Isolates boot in 0.4ms, so there is nothing to keep warm.",
      readout: "0ms",
      readoutLabel: "cold starts",
      visual: (
        <div className="space-y-1.5 font-mono text-[11.5px]">
          <p className="text-muted-foreground"><span className="text-primary">✓</span> Built geo-pricing in 1.8s</p>
          <p className="text-muted-foreground"><span className="text-primary">✓</span> Deployed to 41 regions in 4.2s</p>
          <p className="text-foreground/85">→ https://geo-pricing.vector.app</p>
        </div>
      ),
    },
    {
      k: "02",
      name: "Vector KV",
      title: "Global state, local reads.",
      body: "A strongly consistent primary with read replicas in every region. Writes confirm in one round trip, reads never leave the edge.",
      readout: "<5ms",
      readoutLabel: "p99 reads",
      visual: (
        <div className="-my-1.5 divide-y divide-border font-mono text-[11.5px]">
          {[
            ["sku:pro", "{ usd: 20 }", "1h"],
            ["flags:beta", "true", "∞"],
            ["rate:ip:7f3a", "41", "60s"],
          ].map(([k, v, t]) => (
            <div key={k} className="grid grid-cols-[1fr_1fr_auto] gap-3 py-1.5">
              <span className="truncate text-foreground/85">{k}</span>
              <span className="truncate text-primary/90">{v}</span>
              <span className="text-muted-foreground">{t}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      k: "03",
      name: "Queues",
      title: "Durable work, exactly once.",
      body: "Push from any function, consume from any region. Retries, dead-letter queues and back-pressure are built in, not bolted on.",
      readout: "1.2M",
      readoutLabel: "msgs / sec",
      visual: (
        <div className="font-mono text-[11px] text-muted-foreground">
          <div className="flex justify-between">
            <span>orders.created</span>
            <span>→ fulfil()</span>
          </div>
          <div className="relative mt-2.5 h-2 rounded-full bg-white/[0.05]">
            {[0, 1, 2, 3].map((d) => (
              <span
                key={d}
                data-anim=""
                className="absolute top-0 size-2 rounded-full bg-primary shadow-[0_0_10px_rgb(198_255_61/.7)]"
                style={{ left: `${d * 24 + 8}%`, animation: `vx-flow 2.4s linear ${d * 0.6}s infinite` }}
              />
            ))}
          </div>
        </div>
      ),
    },
    {
      k: "04",
      name: "Observability",
      title: "Every request, traced.",
      body: "Structured logs, metrics and OpenTelemetry traces for every invocation, with 30-day retention and one-click export to your own stack.",
      readout: "100%",
      readoutLabel: "requests traced",
      visual: (
        <svg viewBox="0 0 300 80" className="h-16 w-full" aria-hidden="true" preserveAspectRatio="none">
          <defs>
            <linearGradient id="vx-spark" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#c6ff3d" stopOpacity=".28" />
              <stop offset="1" stopColor="#c6ff3d" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${path} L300 80 L0 80 Z`} fill="url(#vx-spark)" />
          <path d={path} fill="none" stroke="#c6ff3d" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          <line x1="0" x2="300" y1={sy(30)} y2={sy(30)} stroke="rgb(255 255 255 / .15)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
        </svg>
      ),
    },
  ]

  return (
    <section id="platform" aria-labelledby="platform-title" className="border-b border-border">
      <div className={`${CONTAINER} py-24 sm:py-32`}>
        <SectionHead
          id="platform-title"
          kicker="[04] Platform"
          title="Everything an API needs. Nothing it doesn’t."
          body="Four primitives that compose cleanly, share one permission model and bill on one line item."
        />
        <div className="mt-14 grid gap-5 md:grid-cols-2">
          {cards.map((c, i) => (
            <article key={c.k} data-plate="" data-reveal="" style={delay(80 + (i % 2) * 110)} className={`${PLATE} flex flex-col p-6 sm:p-8`}>
              <div className="flex items-start justify-between gap-4">
                <p className={LABEL}>
                  {c.k} · {c.name}
                </p>
                <div className="text-right">
                  <p className="font-mono text-3xl font-semibold tabular-nums tracking-[-0.04em] text-foreground">{c.readout}</p>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{c.readoutLabel}</p>
                </div>
              </div>
              <h3 className="mt-6 text-xl font-semibold tracking-[-0.02em] text-foreground">{c.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{c.body}</p>
              <div className="mt-auto pt-7">
                <div className="rounded-2xl border border-border bg-black/30 p-4">{c.visual}</div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function Metrics() {
  const m = [
    ["41", "edge regions on 6 continents"],
    ["11ms", "median global latency"],
    ["2.4B", "requests served per day"],
    ["99.999%", "uptime SLA on Enterprise"],
  ]
  return (
    <section aria-label="Vector by the numbers" className="border-b border-border">
      <SpectrumRule className="-mt-[13px] mx-auto w-full max-w-6xl px-5 sm:px-8" />
      <dl className={`${CONTAINER} grid grid-cols-2 lg:grid-cols-4`}>
        {m.map(([v, k], i) => (
          <div
            key={k}
            data-reveal=""
            style={delay(i * 90)}
            className={`py-10 sm:py-14 ${i % 2 === 1 ? "border-l border-border pl-5 sm:pl-8" : "pr-5 sm:pr-8"} ${i >= 2 ? "border-t border-border lg:border-t-0" : ""} ${i === 2 ? "lg:border-l lg:pl-8" : ""}`}
          >
            <dd className="vx-split font-mono text-[34px] font-semibold tabular-nums leading-none tracking-[-0.05em] text-foreground sm:text-5xl">{v}</dd>
            <dt className="mt-3 text-sm text-muted-foreground">{k}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Pricing() {
  const plans = [
    {
      name: "Hobby",
      price: "$0",
      unit: "forever",
      blurb: "For side projects and prototypes.",
      cta: "Start for free",
      items: ["100k requests / day", "1 GB Vector KV", "3 queues", "Community support"],
    },
    {
      name: "Pro",
      price: "$20",
      unit: "per member / month",
      blurb: "For teams shipping production APIs.",
      cta: "Start 14-day trial",
      featured: true,
      items: ["10M requests included, then $0.30 / M", "50 GB KV with global replicas", "Unlimited queues + DLQs", "30-day logs and traces", "Email support, 1 business day"],
    },
    {
      name: "Enterprise",
      price: "Custom",
      unit: "annual contract",
      blurb: "For regulated and high-scale workloads.",
      cta: "Talk to sales",
      items: ["99.999% uptime SLA", "Dedicated regions and IP ranges", "SSO, SCIM and audit logs", "24/7 support with 15-min response"],
    },
  ]
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="border-b border-border">
      <div className={`${CONTAINER} py-24 sm:py-32`}>
        <SectionHead
          id="pricing-title"
          kicker="[05] Pricing"
          center
          title="Pay for requests, not regions."
          body="Every plan deploys to all 41 regions. No egress fees, no per-region pricing, no surprises."
        />
        <div className="mt-14 grid gap-5 lg:grid-cols-3">
          {plans.map((p, i) => (
            <article
              key={p.name}
              data-plate={p.featured ? "featured" : ""}
              data-reveal=""
              style={delay(80 + i * 110)} className={`${PLATE} relative flex flex-col p-7 sm:p-8 ${p.featured ? "border-primary/40 shadow-[0_0_0_1px_rgb(198_255_61/0.15),0_30px_80px_-30px_rgb(198_255_61/0.25)]" : ""}`}
            >
              {p.featured && (
                <span className="absolute right-6 top-6 rounded-full bg-primary px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-primary-foreground">
                  Most popular
                </span>
              )}
              <p className={LABEL}>{p.name}</p>
              <p className="mt-5 flex items-baseline gap-2">
                <span className="text-5xl font-semibold tabular-nums tracking-[-0.05em] text-foreground">{p.price}</span>
                <span className="text-sm text-muted-foreground">{p.unit}</span>
              </p>
              <p className="mt-3 text-[15px] text-muted-foreground">{p.blurb}</p>
              <ul className="mt-7 space-y-3 border-t border-border pt-7 text-[14px] text-foreground/85">
                {p.items.map((it) => (
                  <li key={it} className="flex gap-3">
                    <Check className={`mt-0.5 size-4 shrink-0 ${p.featured ? "text-primary" : "text-muted-foreground"}`} />
                    {it}
                  </li>
                ))}
              </ul>
              <a href="#cta" className={`mt-8 ${p.featured ? BTN_PRIMARY : BTN_GHOST} w-full`}>
                {p.cta}
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function Testimonial() {
  return (
    <section aria-labelledby="quote-title" className="border-b border-border">
      <div className={`${CONTAINER} py-24 sm:py-32`}>
        <h2 id="quote-title" className="sr-only">
          Customer story
        </h2>
        <figure data-plate="" data-reveal="" className={`${PLATE} relative overflow-hidden p-7 sm:p-12`}>
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-primary/10 blur-3xl" />
          <p className={LABEL}>Case study · Northwind</p>
          <blockquote className="mt-6 max-w-4xl text-[24px] font-medium leading-[1.3] tracking-[-0.025em] text-foreground sm:text-[34px]">
            “We moved 140 endpoints to Vector over a weekend. Our p99 dropped from 310ms to 42ms, the on-call pager went quiet,
            and the infra bill came in <span className="text-primary">38% lower</span> the next month.”
          </blockquote>
          <figcaption className="mt-10 flex flex-col gap-8 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-white/20 to-white/5 font-mono text-sm text-foreground ring-1 ring-white/10">
                DO
              </span>
              <div>
                <p className="font-semibold text-foreground">Dana Okafor</p>
                <p className="text-sm text-muted-foreground">CTO, Northwind</p>
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-6 font-mono sm:gap-10">
              {[
                ["42ms", "p99, from 310"],
                ["−38%", "infra spend"],
                ["140", "endpoints"],
              ].map(([v, k]) => (
                <div key={k}>
                  <dd className="text-2xl font-semibold tabular-nums tracking-[-0.04em] text-foreground sm:text-3xl">{v}</dd>
                  <dt className="mt-1 text-[11px] text-muted-foreground">{k}</dt>
                </div>
              ))}
            </dl>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}

/** Large glass prism: a white beam enters from the left and fans into a spectrum. */
function PrismBurst({ className = "" }: { className?: string }) {
  const id = React.useId().replace(/[^\w-]/g, "")
  const ex = 636
  const ey = 97
  return (
    <svg viewBox="0 0 1200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <defs>
        <linearGradient id={`${id}-beam`} x1="0" x2="566" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset="1" stopColor="#fff" stopOpacity=".03" />
        </linearGradient>
        <linearGradient id={`${id}-fade`} x1={ex} x2="1200" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".55" stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-mask`}>
          <rect x={ex} width={1200 - ex} height="200" fill={`url(#${id}-fade)`} />
        </mask>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#fff" stopOpacity=".2" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={`M0 112 L566 96`} stroke={`url(#${id}-beam)`} strokeWidth="8" strokeOpacity=".12" strokeLinecap="round" />
      <path d={`M0 112 L566 96`} stroke={`url(#${id}-beam)`} strokeWidth="1.4" strokeLinecap="round" />
      <g mask={`url(#${id}-mask)`} style={{ mixBlendMode: "screen" }}>
        {SPECTRUM.map((c, i) => (
          <path key={c} d={`M${ex} ${ey} L1200 ${112 + i * 15} L1200 ${127 + i * 15}Z`} fill={c} fillOpacity=".55" />
        ))}
      </g>
      <circle cx={ex} cy={ey} r="34" fill={`url(#${id}-glow)`} />
      <path d="M600 26 528 162h144Z" fill={`url(#${id}-glass)`} stroke="rgb(255 255 255 / .6)" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M566 96 636 97" stroke="#fff" strokeOpacity=".55" strokeWidth="1.4" />
      <path d="M598 34 535 155" stroke="#fff" strokeOpacity=".35" strokeWidth="1" />
    </svg>
  )
}

function CTA() {
  return (
    <section id="cta" aria-labelledby="cta-title" className="border-b border-border">
      <div className={`${CONTAINER} py-24 sm:py-32`}>
        <div data-plate="" data-reveal="" className={`${PLATE} relative isolate overflow-hidden px-6 pb-16 pt-40 text-center sm:px-12 sm:pb-24 sm:pt-52`}>
          <PrismBurst className="absolute inset-x-0 top-4 h-[150px] w-full sm:top-6 sm:h-[200px]" />
          <LineWaves className="absolute inset-0 -z-10 size-full opacity-90" lines={40} horizon={0.36} amplitude={1.1} band={0.5} speed={0.8} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{ background: "radial-gradient(ellipse 55% 55% at 50% 40%, rgb(10 10 10 / .9) 25%, transparent 100%)" }}
          />
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Get started</p>
          <h2 id="cta-title" className="vx-split mx-auto mt-5 max-w-3xl text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-foreground sm:text-6xl">
            Deploy your first function in 60 seconds.
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-base text-muted-foreground sm:text-lg">
            Free for side projects. No credit card. Bring your own framework, or none at all.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a href="#top" className={BTN_PRIMARY}>
              Create a free account <span aria-hidden="true">→</span>
            </a>
            <CopyPill command="npx vector init" />
          </div>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const cols: [string, string[]][] = [
    ["Product", ["Edge Functions", "Vector KV", "Queues", "Observability", "Pricing"]],
    ["Developers", ["Documentation", "CLI reference", "API reference", "Changelog", "Status"]],
    ["Company", ["About", "Blog", "Careers", "Security", "Contact"]],
  ]
  return (
    <footer className="relative">
      <div className={`${CONTAINER} grid gap-12 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]`}>
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">The edge API platform. Functions, KV and queues in 41 regions, one deploy away.</p>
          <a href="#latency" className={`mt-6 inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 font-mono text-[11px] text-muted-foreground hover:text-foreground ${FOCUS}`}>
            <span className="size-1.5 rounded-full bg-primary" /> All systems operational
          </a>
        </div>
        {cols.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <p className={LABEL}>{title}</p>
            <ul className="mt-5 space-y-3 text-sm">
              {links.map((l) => (
                <li key={l}>
                  <a href="#top" className={`rounded text-foreground/75 transition-colors hover:text-foreground ${FOCUS}`}>
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border">
        <div className={`${CONTAINER} flex flex-col justify-between gap-3 py-6 font-mono text-[11px] text-muted-foreground sm:flex-row`}>
          <span>© 2026 Vector Labs, Inc.</span>
          <span>SOC 2 Type II · ISO 27001 · GDPR</span>
        </div>
      </div>
    </footer>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

export function Vector() {
  const rootRef = React.useRef<HTMLDivElement>(null)

  // Scroll reveals: sections slide in and their headings settle from a chromatic split.
  React.useEffect(() => {
    const els = rootRef.current?.querySelectorAll<HTMLElement>("[data-reveal]") ?? []
    const show = (el: Element) => el.setAttribute("data-shown", "")
    if (reducedMotion() || typeof IntersectionObserver === "undefined") return void els.forEach(show)
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          show(e.target)
          io.unobserve(e.target)
        }),
      { rootMargin: "0px 0px -10% 0px", threshold: 0.06 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // Glass plates: one delegated listener feeds the specular highlight + spectral rim.
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return
    const el = (e.target as Element).closest?.<HTMLElement>("[data-plate]")
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    el.style.setProperty("--mx", `${x.toFixed(0)}px`)
    el.style.setProperty("--my", `${y.toFixed(0)}px`)
    el.style.setProperty("--ma", `${((Math.atan2(y - r.height / 2, x - r.width / 2) * 180) / Math.PI + 90).toFixed(0)}deg`)
  }

  return (
    <div
      ref={rootRef}
      style={THEME}
      onPointerMove={onPointerMove}
      className="relative min-h-screen overflow-x-clip bg-background text-foreground antialiased selection:bg-primary/30"
    >
      <style>{STYLES}</style>
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 z-[1] hidden w-full max-w-6xl -translate-x-1/2 border-x border-white/[0.04] lg:block" />
      <Nav />
      <main id="main">
        <Hero />
        <Logos />
        <CodeSamples />
        <DeviceAuth />
        <Latency />
        <Features />
        <Metrics />
        <Pricing />
        <Testimonial />
        <CTA />
      </main>
      <Footer />
    </div>
  )
}

export default Vector


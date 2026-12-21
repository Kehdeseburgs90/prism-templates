"use client"

import * as React from "react"

/**
 * Halo Studio — a light, editorial landing page for an independent design studio.
 *
 * Sections: sticky glass nav (prism wordmark, links, "Available Q1" status), hero with a
 * giant Fraunces headline over Pattern Waves and a large Prism loupe, clients strip,
 * 01 Selected work (a typographic index with a Prism loupe), 02 Services with an
 * engagement selector (capsule Prism lens + card plate readout), 03 Process (a white
 * beam through a glass prism fanning into a halftone ink spectrum), 04 Recognition
 * (numbers and awards), testimonial, 05 Contact on Gradient Waves, footer.
 *
 * Effects (all inline, no libraries):
 * - Pattern Waves: a halftone of dots / plus marks / glyphs whose size and ink breathe
 *   with a travelling silk wave, lit like cloth, with pointer ripples. Per-cell geometry
 *   and fade masks are precomputed on resize; marks are drawn as WebGL2 point sprites in
 *   one draw call (Canvas 2D sprite-atlas fallback).
 * - Hero Prism loupe: a 300px glass lens that drifts over the headline, spring-follows the
 *   pointer, can be dragged (touch) or moved with the arrow keys. It magnifies the field
 *   and the headline with RGB dispersion (three channel copies screened over black; the
 *   canvas is copied into per-channel lens canvases in the same frame it draws) and
 *   reveals registration marks, a colour bar and type specs set in 6.5px. Spectral rim,
 *   caustic, speed stretch, rAF watchdog, static under reduced motion.
 * - Misregistered headline: offset vermilion / blue ink plates split with pointer speed
 *   and settle crisp.
 * - Gradient Waves: a WebGL2 fragment shader of layered, softly blended colour bands
 *   (ultramarine, lilac, vermilion, apricot) with grain; CSS gradient fallback.
 * - Prism lenses: a round loupe over the work index (spring follow, speed stretch,
 *   RGB dispersion, press scale, watchdog) that reveals micro-credits printed on each
 *   colour chip, and a capsule lens over the engagement selector revealing prices.
 * - Glass plates: pointer-following specular sheen and a spectral rim on hover.
 * - Scroll reveals: fade/slide in with a brief chromatic split that settles crisp.
 */

/* ------------------------------------------------------------------ palette */

const PAPER = "#f4f1ea"
const INK = "#16140f"
const VERMILION = "#ff4f1f"
const ULTRAMARINE = "#2f4bff"
const APRICOT = "#ffb27a"
const LILAC = "#b7a6ff"

const THEME = {
  "--background": PAPER,
  "--foreground": INK,
  "--card": "#fcfbf7",
  "--primary": VERMILION,
  "--primary-foreground": "#fffaf5",
  "--accent": ULTRAMARINE,
  "--muted": "#e9e4d8",
  "--muted-foreground": "#6b6558",
  "--border": "#ddd6c6",
  "--ring": ULTRAMARINE,
  fontFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
} as React.CSSProperties

/* ------------------------------------------------------------ prism shared */

const STIFFNESS = 180
const DAMPING = 20
const DISPERSION = 0.5
const CHANNELS = ["r", "g", "b"] as const
const CHANNEL_MATRIX = {
  r: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0",
  g: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0",
  b: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0",
}
const HIGHLIGHT: React.CSSProperties = {
  background: [
    "radial-gradient(ellipse 38% 22% at 38% 18%, rgb(255 255 255 / 0.55), rgb(255 255 255 / 0))",
    "radial-gradient(ellipse 40% 18% at 60% 88%, rgb(255 255 255 / 0.2), rgb(255 255 255 / 0))",
    "radial-gradient(circle, rgb(255 255 255 / 0) 60%, rgb(255 255 255 / 0.1) 76%, rgb(0 0 0 / 0.16) 100%)",
  ].join(", "),
  boxShadow:
    "inset 0 0 0 1px rgb(255 255 255 / 0.45), inset 0 1.5px 1px rgb(255 255 255 / 0.7), inset 0 -6px 12px -4px rgb(0 0 0 / 0.25)",
}
const LENS_SHADOW = "shadow-[0_10px_24px_-6px_rgb(0_0_0/0.4),0_2px_4px_rgb(0_0_0/0.18)]"
const PRESS = "scale 420ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 220ms ease"
const PLATE =
  "halo-plate rounded-3xl border border-border bg-card shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)]"
const LABEL = "text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
const FOCUS = "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

function ChannelFilters({ id }: { id: string }) {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        {CHANNELS.map((c) => (
          <filter key={c} id={`${id}-${c}`} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={CHANNEL_MATRIX[c]} />
          </filter>
        ))}
      </defs>
    </svg>
  )
}

type Spring = {
  x: number
  y: number
  vx: number
  vy: number
  tx: number
  ty: number
  raf: number
  last: number
  ready: boolean
  wd: number
}

/** A 2D spring (stiffness 180, damping 20) that paints through refs, with a stall watchdog. */
function useSpring2D(paint: (s: Spring) => void) {
  const paintRef = React.useRef(paint)
  paintRef.current = paint
  const sim = React.useRef<Spring>({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, raf: 0, last: 0, ready: false, wd: 0 })
  const api = React.useMemo(() => {
    const settle = () => {
      const s = sim.current
      cancelAnimationFrame(s.raf)
      s.raf = 0
      s.x = s.tx
      s.y = s.ty
      s.vx = 0
      s.vy = 0
      paintRef.current(s)
    }
    const tick = (now: number) => {
      const s = sim.current
      const dt = Math.min(Math.max(now - s.last, 0) / 1000, 1 / 30)
      s.last = now
      s.vx += (STIFFNESS * (s.tx - s.x) - DAMPING * s.vx) * dt
      s.vy += (STIFFNESS * (s.ty - s.y) - DAMPING * s.vy) * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (Math.abs(s.tx - s.x) < 0.05 && Math.abs(s.ty - s.y) < 0.05 && Math.hypot(s.vx, s.vy) < 0.5) return settle()
      paintRef.current(s)
      s.raf = requestAnimationFrame(tick)
    }
    const to = (tx: number, ty: number, instant = false) => {
      const s = sim.current
      s.tx = tx
      s.ty = ty
      if (instant || !s.ready || reducedMotion()) {
        s.ready = true
        settle()
        return
      }
      if (!s.raf) {
        s.last = performance.now()
        s.raf = requestAnimationFrame(tick)
      }
      // Hidden tabs and throttled iframes stall rAF; never leave the lens stranded.
      clearTimeout(s.wd)
      s.wd = window.setTimeout(() => {
        if (s.raf && performance.now() - s.last > 100) settle()
      }, 500)
    }
    return { to, repaint: () => paintRef.current(sim.current), sim }
  }, [])
  React.useEffect(
    () => () => {
      cancelAnimationFrame(sim.current.raf)
      clearTimeout(sim.current.wd)
    },
    [],
  )
  return api
}

/** Element size via ResizeObserver (content box). */
function useSize<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  const [size, setSize] = React.useState({ w: 0, h: 0 })
  React.useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }),
    )
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

/** Runs `cb(running)` whenever the element's visibility (viewport + tab) changes. */
function observeActivity(el: Element, cb: (on: boolean) => void) {
  let inView = true
  const update = () => cb(inView && document.visibilityState === "visible")
  const io =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([e]) => {
          inView = e.isIntersecting
          update()
        })
      : null
  io?.observe(el)
  document.addEventListener("visibilitychange", update)
  return () => {
    io?.disconnect()
    document.removeEventListener("visibilitychange", update)
  }
}

/* ----------------------------------------------------------- pattern waves */

type MarkKind = "dot" | "plus" | "glyph"
const GLYPHS = ["·", "·", "∘", "+", "×", "✳", "◆", "●"]
const BUCKETS = 6

const hexRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const
}
const mixHex = (a: string, b: string, t: number, alpha = 1) => {
  const x = hexRgb(a)
  const y = hexRgb(b)
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * t))
  return `rgb(${c[0]} ${c[1]} ${c[2]} / ${alpha})`
}

/** A lens that taps the pattern canvas: the hero loupe registers here and the canvas
 * copies itself into the loupe's per-channel canvases in the same frame it draws. */
type LensTap = {
  /** Lens centre in canvas (hero) coordinates, diameter, magnification and channel spread. */
  x: number
  y: number
  d: number
  mag: number
  spread: number
  canvases: (HTMLCanvasElement | null)[]
  /** Called at the top of every animation frame, before the field is drawn. */
  frame: (dt: number, now: number) => void
  /** Set by PatternWaves: copy the current field into the lens canvases. */
  copy: () => void
  /** Set by PatternWaves: whether its frame loop is currently running. */
  running: boolean
}

const newTap = (): LensTap => ({
  x: -1e4,
  y: -1e4,
  d: 0,
  mag: 1.5,
  spread: 0,
  canvases: [],
  frame: () => {},
  copy: () => {},
  running: false,
})

// Fast sine via a lookup table (the field needs ~40k sines per frame).
const SIN_N = 4096
const SIN_K = SIN_N / (Math.PI * 2)
const SIN_LUT = (() => {
  const t = new Float32Array(SIN_N)
  for (let i = 0; i < SIN_N; i++) t[i] = Math.sin(i / SIN_K)
  return t
})()
const fsin = (x: number) => SIN_LUT[((x * SIN_K) | 0) & (SIN_N - 1)]
const SPRITE_STEPS = 22

/** Each visible mark is 4 floats: x, y (CSS px), radius (CSS px), bucket. Glyph marks store the glyph index as radius. */
type MarkRenderer = {
  draw: (pts: Float32Array, n: number, kind: MarkKind, sp: number, dpr: number) => void
}

const MARKS_VS = `#version 300 es
in vec4 aMark;
uniform vec2 uRes;
uniform float uDpr;
uniform float uCell;
uniform int uKind;
out float vR;
out float vBucket;
void main() {
  vec2 p = aMark.xy / uRes * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
  gl_PointSize = uCell * uDpr;
  vR = aMark.z;
  vBucket = aMark.w;
}`

const MARKS_FS = `#version 300 es
precision highp float;
in float vR;
in float vBucket;
uniform float uCell;
uniform int uKind;
uniform sampler2D uGlyphs;
out vec4 outColor;
const vec3 INK = __INK__;
const vec3 VER = __VER__;
void main() {
  vec2 q = (gl_PointCoord - 0.5) * uCell;
  float a;
  if (uKind == 0) {
    a = clamp(vR - length(q) + 0.5, 0.0, 1.0);
  } else if (uKind == 1) {
    float th = max(0.8, vR * 0.5) * 0.5;
    float arm = vR * 1.15;
    vec2 d = abs(q);
    float h = min(clamp(arm - d.x + 0.5, 0.0, 1.0), clamp(th - d.y + 0.5, 0.0, 1.0));
    float v = min(clamp(th - d.x + 0.5, 0.0, 1.0), clamp(arm - d.y + 0.5, 0.0, 1.0));
    a = max(h, v);
  } else {
    a = texture(uGlyphs, vec2((vR + gl_PointCoord.x) / ${GLYPHS.length.toFixed(1)}, gl_PointCoord.y)).a;
  }
  a *= 0.92;
  outColor = vec4(mix(INK, VER, vBucket / ${(BUCKETS - 1).toFixed(1)}) * a, a);
}`

/** WebGL2 point-sprite renderer: one draw call for the whole halftone. */
function glMarks(canvas: HTMLCanvasElement): MarkRenderer | null {
  let gl: WebGL2RenderingContext | null = null
  try {
    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false })
  } catch {
    gl = null
  }
  if (!gl) return null
  const compile = (type: number, src: string) => {
    const s = gl!.createShader(type)!
    gl!.shaderSource(s, src)
    gl!.compileShader(s)
    return gl!.getShaderParameter(s, gl!.COMPILE_STATUS) ? s : null
  }
  const vs = compile(gl.VERTEX_SHADER, MARKS_VS)
  const fs = compile(gl.FRAGMENT_SHADER, MARKS_FS.replace("__INK__", glsl(INK)).replace("__VER__", glsl(VERMILION)))
  const prog = gl.createProgram()
  if (!vs || !fs || !prog) return null
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  const loc = gl.getAttribLocation(prog, "aMark")
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0)
  const u = (n: string) => gl!.getUniformLocation(prog, n)
  const uRes = u("uRes")
  const uDpr = u("uDpr")
  const uCell = u("uCell")
  const uKind = u("uKind")
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  // Glyph atlas: white glyphs on transparent, one column per glyph.
  const tex = gl.createTexture()
  let glyphSp = 0
  const glyphAtlas = (sp: number, dpr: number) => {
    if (glyphSp === sp * dpr) return
    glyphSp = sp * dpr
    const c = Math.ceil(sp * 1.4 * dpr)
    const a = document.createElement("canvas")
    a.width = c * GLYPHS.length
    a.height = c
    const g = a.getContext("2d")
    if (!g) return
    g.fillStyle = "#fff"
    g.font = `500 ${Math.round(sp * 0.95 * dpr)}px "DM Sans", ui-sans-serif, sans-serif`
    g.textAlign = "center"
    g.textBaseline = "middle"
    GLYPHS.forEach((ch, i) => g.fillText(ch, c * i + c / 2, c / 2))
    gl!.bindTexture(gl!.TEXTURE_2D, tex)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, a)
  }
  return {
    draw: (pts, n, kind, sp, dpr) => {
      if (!gl || gl.isContextLost()) return
      if (kind === "glyph") glyphAtlas(sp, dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(uRes, canvas.width / dpr, canvas.height / dpr)
      gl.uniform1f(uDpr, dpr)
      gl.uniform1f(uCell, Math.ceil(sp * 1.4))
      gl.uniform1i(uKind, kind === "dot" ? 0 : kind === "plus" ? 1 : 2)
      gl.bufferData(gl.ARRAY_BUFFER, pts.subarray(0, n * 4), gl.STREAM_DRAW)
      gl.drawArrays(gl.POINTS, 0, n)
    },
  }
}

/** Canvas 2D fallback: sprites stamped from a pre-rendered atlas. */
function canvasMarks(canvas: HTMLCanvasElement): MarkRenderer | null {
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  const colors = Array.from({ length: BUCKETS }, (_, k) => mixHex(INK, VERMILION, k / (BUCKETS - 1), 0.92))
  let atlas: HTMLCanvasElement | null = null
  let key = ""
  let cell = 0
  const build = (kind: MarkKind, sp: number, dpr: number) => {
    const steps = kind === "glyph" ? GLYPHS.length : SPRITE_STEPS
    cell = Math.ceil(sp * 1.4 * dpr) + 2
    const a = atlas ?? document.createElement("canvas")
    a.width = cell * steps
    a.height = cell * BUCKETS
    const g = a.getContext("2d")
    if (!g) return
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const c = cell / dpr
    g.font = `500 ${Math.round(sp * 0.95)}px "DM Sans", ui-sans-serif, sans-serif`
    g.textAlign = "center"
    g.textBaseline = "middle"
    for (let b = 0; b < BUCKETS; b++) {
      g.fillStyle = colors[b]
      for (let s = 0; s < steps; s++) {
        const cx = s * c + c / 2
        const cy = b * c + c / 2
        const r = (sp * 0.5 * (s + 1)) / SPRITE_STEPS
        g.beginPath()
        if (kind === "dot") g.arc(cx, cy, r, 0, Math.PI * 2)
        else if (kind === "plus") {
          const th = Math.max(0.8, r * 0.5)
          g.rect(cx - r * 1.15, cy - th / 2, r * 2.3, th)
          g.rect(cx - th / 2, cy - r * 1.15, th, r * 2.3)
        } else g.fillText(GLYPHS[s], cx, cy)
        g.fill()
      }
    }
    atlas = a
    key = `${kind}${sp}${dpr}`
  }
  return {
    draw: (pts, n, kind, sp, dpr) => {
      if (key !== `${kind}${sp}${dpr}`) build(kind, sp, dpr)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (!atlas) return
      const half = cell / 2
      const rMax = sp * 0.5
      for (let k = 0; k < n; k++) {
        const o = k * 4
        const s =
          kind === "glyph" ? pts[o + 2] : Math.min(SPRITE_STEPS - 1, Math.max(0, Math.round((pts[o + 2] / rMax) * SPRITE_STEPS) - 1))
        ctx.drawImage(atlas, s * cell, pts[o + 3] * cell, cell, cell, pts[o] * dpr - half, pts[o + 1] * dpr - half, cell, cell)
      }
    },
  }
}

function PatternWaves({
  mark,
  className,
  tap,
}: {
  mark: MarkKind
  className?: string
  tap?: React.RefObject<LensTap>
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const markRef = React.useRef(mark)
  markRef.current = mark
  const redrawRef = React.useRef<() => void>(() => {})

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const renderer = glMarks(canvas) ?? canvasMarks(canvas)
    if (!renderer) return
    const reduce = reducedMotion()
    let W = 0
    let H = 0
    let dpr = 1
    let raf = 0
    let running = false
    let t = reduce ? 7.3 : 2.4
    let last = 0
    // Static per-cell data, rebuilt on resize: rotated coordinates and the fade mask
    // (edge vignette × wide-screen falloff × calm zones behind small text).
    let sp = 15
    let cols = 0
    let rows = 0
    let field = new Float32Array(0)
    let cellA = new Float32Array(0)
    let cellB = new Float32Array(0)
    let mask = new Float32Array(0)
    let pts = new Float32Array(0)

    const buildCells = () => {
      sp = W < 640 ? 12 : 15
      cols = Math.ceil(W / sp) + 4
      rows = Math.ceil(H / sp) + 4
      const n = cols * rows
      field = new Float32Array(n)
      cellA = new Float32Array(n)
      cellB = new Float32Array(n)
      mask = new Float32Array(n)
      const c = canvas.getBoundingClientRect()
      const quiet = Array.from(canvas.parentElement?.querySelectorAll("[data-quiet]") ?? []).flatMap((el) => {
        const r = el.getBoundingClientRect()
        // "soft" zones (the headline) only calm the field on narrow screens.
        const soft = el.getAttribute("data-quiet") === "soft"
        const floor = soft ? (c.width >= 900 ? 1 : 0.3) : 0.1
        return floor < 1 ? [{ l: r.left - c.left, t: r.top - c.top, r: r.right - c.left, b: r.bottom - c.top, floor }] : []
      })
      const wide = W >= 900
      for (let j = 0; j < rows; j++) {
        const y = (j - 2) * sp
        const off = j & 1 ? sp / 2 : 0
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i
          const x = (i - 2) * sp + off
          const u = x / 560
          const v = y / 560
          cellA[k] = u * 0.94 + v * 0.34
          cellB[k] = -u * 0.34 + v * 0.94
          const nx = x / W
          const ny = y / H
          let fade = smooth(0, 0.08, nx) * smooth(1, 0.9, nx) * smooth(0.02, 0.2, ny) * smooth(1, 0.82, ny)
          // Leave a quieter field under the headline on wide screens.
          if (wide) fade *= 0.4 + 0.6 * smooth(0.12, 0.62, nx)
          for (const q of quiet) {
            const dx = Math.max(q.l - x, 0, x - q.r)
            const dy = Math.max(q.t - y, 0, y - q.b)
            fade *= q.floor + (1 - q.floor) * smooth(0, 36, Math.hypot(dx, dy))
          }
          mask[k] = fade
        }
      }
    }

    const ripples: { x: number; y: number; t: number; s: number }[] = []
    const ptr = { x: 0, y: 0, sx: 0, sy: 0, amt: 0, inside: false, lx: -1e4, ly: -1e4, lt: 0 }

    const copy = () => {
      const lens = tap?.current
      if (!lens || !lens.d || !W) return
      for (let i = 0; i < lens.canvases.length; i++) {
        const lc = lens.canvases[i]
        const g = lc?.getContext("2d")
        if (!lc || !g) continue
        const s = lens.mag * (1 + (i - 1) * lens.spread)
        const sw = lens.d / s
        g.setTransform(1, 0, 0, 1, 0, 0)
        g.clearRect(0, 0, lc.width, lc.height)
        const sx = (lens.x - sw / 2) * dpr
        const sy = (lens.y - sw / 2) * dpr
        const sz = sw * dpr
        // Clip the source rectangle to the canvas, mapping the destination to match.
        const x0 = Math.max(sx, 0)
        const y0 = Math.max(sy, 0)
        const x1 = Math.min(sx + sz, canvas.width)
        const y1 = Math.min(sy + sz, canvas.height)
        if (x1 <= x0 || y1 <= y0) continue
        const k = lc.width / sz
        g.drawImage(canvas, x0, y0, x1 - x0, y1 - y0, (x0 - sx) * k, (y0 - sy) * k, (x1 - x0) * k, (y1 - y0) * k)
      }
    }

    const draw = () => {
      if (!W || !H || !cols) return
      const time = t
      const t1 = time * 0.33
      const t2 = time * 0.21
      const t3 = time * 0.85
      const t4 = time * 1.15 - 1.7
      const t5 = time * 0.4
      const t6 = time * 0.55
      for (let k = 0; k < field.length; k++) {
        const a = cellA[k]
        const b = cellB[k]
        const warp = 0.38 * fsin(b * 2.2 + t1) + 0.18 * fsin(a * 3.1 - t2)
        field[k] =
          0.5 +
          0.5 *
            (0.52 * fsin((a + warp) * 3.3 - t3) +
              0.3 * fsin((a * 0.55 - b * 1.25) * 4.2 - t4) +
              0.18 * fsin((b + 0.45 * fsin(a * 1.7 - t5)) * 5.6 + t6))
      }
      // Pointer swell and ripples only touch the rows they can reach.
      if (ptr.amt > 0.001) addBump(ptr.sx, ptr.sy, 0.32 * ptr.amt)
      for (const r of ripples) addRipple(r, time)

      const kind = markRef.current
      const glyph = kind === "glyph"
      const rMax = sp * 0.5
      if (pts.length < cols * rows * 4) pts = new Float32Array(cols * rows * 4)
      let n = 0
      for (let j = 1; j < rows - 1; j++) {
        const by = (j - 2) * sp
        const off = j & 1 ? sp / 2 : 0
        for (let i = 1; i < cols - 1; i++) {
          const k = j * cols + i
          const fade = mask[k]
          if (fade < 0.05) continue
          const h = field[k]
          const gx = field[k + 1] - field[k - 1]
          const gy = field[k + cols] - field[k - cols]
          // Light from the upper left: slopes that face away from it fall into shadow.
          const shade = clamp(0.5 + (gx * 0.6 + gy * 0.8) * 3.2, 0, 1)
          const ink = clamp(0.1 + 0.55 * h + 0.55 * shade - 0.2, 0, 1)
          const r = rMax * ink * fade
          if (r < 0.35) continue
          const x = (i - 2) * sp + off
          const y = by - (h - 0.5) * sp * 1.6
          const crest = smooth(0.66, 0.98, h) * (0.55 + 0.45 * shade)
          const bucket = Math.min(BUCKETS - 1, Math.round(crest * (BUCKETS - 1)))
          const o = n++ * 4
          pts[o] = x
          pts[o + 1] = y
          pts[o + 2] = glyph ? Math.min(GLYPHS.length - 1, Math.floor(Math.sqrt(ink * fade) * GLYPHS.length)) : r
          pts[o + 3] = bucket
        }
      }
      renderer.draw(pts, n, kind, sp, dpr)
      copy()
    }

    const addBump = (px: number, py: number, amp: number) => {
      const R = 360
      const j0 = Math.max(0, Math.floor((py - R) / sp) + 2)
      const j1 = Math.min(rows - 1, Math.ceil((py + R) / sp) + 2)
      const i0 = Math.max(0, Math.floor((px - R) / sp) + 1)
      const i1 = Math.min(cols - 1, Math.ceil((px + R) / sp) + 3)
      for (let j = j0; j <= j1; j++) {
        const y = (j - 2) * sp
        const off = j & 1 ? sp / 2 : 0
        for (let i = i0; i <= i1; i++) {
          const dx = (i - 2) * sp + off - px
          const dy = y - py
          field[j * cols + i] += amp * Math.exp(-(dx * dx + dy * dy) / (2 * 120 * 120))
        }
      }
    }
    const addRipple = (r: { x: number; y: number; t: number; s: number }, time: number) => {
      const age = time - r.t
      if (age < 0 || age > 3.2) return
      const env = Math.exp(-age * 1.3) * (1 - Math.exp(-age * 9)) * r.s * 0.5
      const R = age * 280 + 150
      const j0 = Math.max(0, Math.floor((r.y - R) / sp) + 2)
      const j1 = Math.min(rows - 1, Math.ceil((r.y + R) / sp) + 2)
      const i0 = Math.max(0, Math.floor((r.x - R) / sp) + 1)
      const i1 = Math.min(cols - 1, Math.ceil((r.x + R) / sp) + 3)
      for (let j = j0; j <= j1; j++) {
        const y = (j - 2) * sp
        const off = j & 1 ? sp / 2 : 0
        for (let i = i0; i <= i1; i++) {
          const d = Math.hypot((i - 2) * sp + off - r.x, y - r.y) - age * 280
          if (d < -150 || d > 150) continue
          field[j * cols + i] += env * Math.exp(-(d * d) / (2 * 60 * 60)) * Math.cos(d / 17)
        }
      }
    }

    redrawRef.current = draw
    // The GL drawing buffer is only readable in the frame it was drawn, so a copy outside
    // the loop (reduced motion, keyboard snaps) redraws the field first.
    if (tap?.current) tap.current.copy = draw

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 20)
      last = now
      t += dt
      ptr.amt += ((ptr.inside ? 1 : 0) - ptr.amt) * Math.min(1, dt * 3)
      ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 6)
      ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 6)
      while (ripples.length && t - ripples[0].t > 3.2) ripples.shift()
      tap?.current?.frame(dt, now)
      draw()
      raf = requestAnimationFrame(frame)
    }
    const setRunning = (on: boolean) => {
      if (reduce || on === running) return
      running = on
      if (tap?.current) tap.current.running = on
      cancelAnimationFrame(raf)
      if (on) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      W = rect.width
      H = rect.height
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.round(W * dpr))
      canvas.height = Math.max(1, Math.round(H * dpr))
      buildCells()
      draw()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    document.fonts?.ready.then(() => {
      if (W) resize()
    })
    const stop = observeActivity(canvas, setRunning)
    setRunning(document.visibilityState === "visible")

    const onMove = (e: PointerEvent) => {
      if (reduce) return
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      ptr.inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height
      if (!ptr.inside) return
      if (ptr.amt < 0.01) {
        ptr.sx = x
        ptr.sy = y
      }
      ptr.x = x
      ptr.y = y
      const now = performance.now()
      if (Math.hypot(x - ptr.lx, y - ptr.ly) > 70 || (now - ptr.lt > 220 && Math.hypot(x - ptr.lx, y - ptr.ly) > 12)) {
        ripples.push({ x, y, t, s: 0.55 })
        if (ripples.length > 14) ripples.shift()
        ptr.lx = x
        ptr.ly = y
        ptr.lt = now
      }
    }
    const onDown = (e: PointerEvent) => {
      if (reduce) return
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return
      ripples.push({ x, y, t, s: 1.25 })
    }
    const onLeave = () => (ptr.inside = false)
    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      stop()
      if (tap?.current) {
        tap.current.copy = () => {}
        tap.current.running = false
      }
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onDown)
      document.removeEventListener("pointerleave", onLeave)
      redrawRef.current = () => {}
    }
  }, [])

  React.useEffect(() => redrawRef.current(), [mark])

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />
}

/* ---------------------------------------------------------- gradient waves */

const glsl = (hex: string) =>
  `vec3(${hexRgb(hex)
    .map((v) => (v / 255).toFixed(4))
    .join(", ")})`

const GW_VERTEX = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() { gl_Position = vec4(P[gl_VertexID], 0.0, 1.0); }`

const GW_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPtr;
out vec4 outColor;

const vec3 SKY_TOP = ${glsl("#0b1166")};
const vec3 SKY_LOW = ${glsl("#1f2fd6")};
const vec3 C0 = ${glsl(ULTRAMARINE)};
const vec3 C1 = ${glsl(LILAC)};
const vec3 C2 = ${glsl(VERMILION)};
const vec3 C3 = ${glsl(APRICOT)};
const vec3 C4 = ${glsl("#ffe2c9")};

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 layerColor(int k) {
  if (k == 0) return C0;
  if (k == 1) return C1;
  if (k == 2) return C2;
  if (k == 3) return C3;
  return C4;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  float x = uv.x * max(asp, 1.1);
  float t = uTime;
  float compact = step(asp, 0.9);
  vec3 col = mix(SKY_LOW, SKY_TOP, smoothstep(0.25, 1.0, uv.y));
  col += 0.08 * vec3(0.6, 0.4, 1.0) * exp(-pow((uv.x - 0.75) * 2.2, 2.0) - pow((uv.y - 0.7) * 3.0, 2.0));
  for (int k = 0; k < 5; k++) {
    float i = float(k);
    float base = mix(0.6 - i * 0.12, 0.5 - i * 0.1, compact);
    float e = base
      + 0.06 * sin(x * 1.25 + t * 0.28 + i * 1.9)
      + 0.032 * sin(x * 2.7 - t * 0.41 + i * 0.8)
      + 0.014 * sin(x * 5.1 + t * 0.63 + i * 2.6);
    e += 0.05 * uPtr.y * exp(-pow((uv.x - uPtr.x) * 3.2, 2.0)) * (1.0 - i * 0.16);
    float d = uv.y - e;
    // Soft ambient shadow of this band on the bands behind it.
    col *= 1.0 - vec3(0.13, 0.16, 0.08) * exp(-max(d, 0.0) * 20.0) * smoothstep(-0.004, 0.004, d);
    vec3 lc = layerColor(k);
    vec3 nb = layerColor(k + 1 > 4 ? 4 : k + 1);
    vec3 c = mix(lc, mix(lc, nb, 0.35), 0.5 + 0.5 * sin(x * 0.9 - t * 0.2 + i));
    c = mix(c * 1.05 + 0.06, mix(c, nb, 0.28) * 0.97, smoothstep(0.0, 0.24, -d));
    float a = smoothstep(0.016, -0.016, d);
    col = mix(col, c, a);
  }
  float g = hash(gl_FragCoord.xy + fract(t * 7.0) * 311.0) - 0.5;
  col += g * 0.05;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`

const GW_FALLBACK = `linear-gradient(180deg, #0b1166 0%, #1f2fd6 34%, ${ULTRAMARINE} 46%, ${LILAC} 58%, ${VERMILION} 72%, ${APRICOT} 86%, #ffe2c9 100%)`

function GradientWaves({ className }: { className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let gl: WebGL2RenderingContext | null = null
    try {
      gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: false })
    } catch {
      gl = null
    }
    if (!gl) return setFailed(true)
    const compile = (type: number, src: string) => {
      const s = gl!.createShader(type)!
      gl!.shaderSource(s, src)
      gl!.compileShader(s)
      return gl!.getShaderParameter(s, gl!.COMPILE_STATUS) ? s : null
    }
    const vs = compile(gl.VERTEX_SHADER, GW_VERTEX)
    const fs = compile(gl.FRAGMENT_SHADER, GW_FRAGMENT)
    const prog = gl.createProgram()
    if (!vs || !fs || !prog) return setFailed(true)
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return setFailed(true)
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.useProgram(prog)
    const uRes = gl.getUniformLocation(prog, "uRes")
    const uTime = gl.getUniformLocation(prog, "uTime")
    const uPtr = gl.getUniformLocation(prog, "uPtr")
    const reduce = reducedMotion()
    let t = 9
    let last = 0
    let raf = 0
    let running = false
    let lost = false
    const ptr = { x: 0.5, y: 0, tx: 0.5, ty: 0 }

    const render = () => {
      if (lost || !gl) return
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, t)
      gl.uniform2f(uPtr, ptr.x, ptr.y)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 20)
      last = now
      t += dt
      ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 2.5)
      ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 2.5)
      render()
      raf = requestAnimationFrame(frame)
    }
    const setRunning = (on: boolean) => {
      if (reduce || on === running) return
      running = on
      cancelAnimationFrame(raf)
      if (on) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    const resize = () => {
      const r = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.round(r.width * dpr))
      canvas.height = Math.max(1, Math.round(r.height * dpr))
      render()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    const stop = observeActivity(canvas, setRunning)
    setRunning(document.visibilityState === "visible")
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      ptr.tx = clamp((e.clientX - r.left) / Math.max(r.width, 1), 0, 1)
      ptr.ty = inside ? 1 : 0
    }
    const onLost = (e: Event) => {
      e.preventDefault()
      lost = true
      cancelAnimationFrame(raf)
      setFailed(true)
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    canvas.addEventListener("webglcontextlost", onLost)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      stop()
      window.removeEventListener("pointermove", onMove)
      canvas.removeEventListener("webglcontextlost", onLost)
    }
  }, [])

  return (
    <div aria-hidden="true" className={className} style={{ background: GW_FALLBACK }}>
      {!failed && <canvas ref={canvasRef} className="absolute inset-0 size-full" />}
    </div>
  )
}

/* ------------------------------------------------------------------- data */

type Project = {
  title: string
  client: string
  discipline: string
  year: number
  weeks: number
  role: string
  lead: string
  award: string
  swatch: string
  hex: string
}

const PROJECTS: Project[] = [
  {
    title: "Northwind Atlas",
    client: "Northwind Ferries",
    discipline: "Identity · Wayfinding",
    year: 2025,
    weeks: 14,
    role: "Art direction",
    lead: "M. Ruiz",
    award: "Awwwards SOTD",
    swatch: `radial-gradient(120% 120% at 15% 10%, #d9e0ff 0%, #7d90ff 30%, ${ULTRAMARINE} 62%, #121a8c 100%)`,
    hex: "2F4BFF",
  },
  {
    title: "Kobo Ceramics",
    client: "Kōbō Kyoto",
    discipline: "Commerce · Art direction",
    year: 2025,
    weeks: 10,
    role: "Creative direction",
    lead: "A. Sato",
    award: "FWA of the Day",
    swatch: "radial-gradient(110% 90% at 25% 20%, #fbe7d2 0%, #e9b48a 38%, #b96a3e 70%, #5e2c17 100%)",
    hex: "B96A3E",
  },
  {
    title: "Season ’26",
    client: "Oslo Opera House",
    discipline: "Campaign · Motion",
    year: 2024,
    weeks: 18,
    role: "Motion direction",
    lead: "J. Lind",
    award: "D&AD Wood Pencil",
    swatch: `linear-gradient(155deg, ${INK} 0%, #34195f 45%, #c2306b 75%, ${VERMILION} 100%)`,
    hex: "34195F",
  },
  {
    title: "Fieldnotes",
    client: "Fieldnotes Journal",
    discipline: "Editorial · Type design",
    year: 2024,
    weeks: 22,
    role: "Type design",
    lead: "R. Okafor",
    award: "TDC Certificate",
    swatch: `repeating-linear-gradient(90deg, #ebe5d6 0 9px, #d8cfba 9px 10px), linear-gradient(0deg, ${INK} 0 34%, transparent 34%)`,
    hex: "EBE5D6",
  },
  {
    title: "Lumière",
    client: "Lumière Clinics",
    discipline: "Brand system · Product",
    year: 2023,
    weeks: 16,
    role: "Design lead",
    lead: "C. Moreau",
    award: "Red Dot: Best of Best",
    swatch: `radial-gradient(circle at 72% 28%, #fff6ec 0%, ${APRICOT} 30%, ${VERMILION} 62%, #a2280a 100%)`,
    hex: "FF4F1F",
  },
  {
    title: "Pantry & Co",
    client: "Pantry & Co",
    discipline: "Packaging · Retail",
    year: 2023,
    weeks: 12,
    role: "Packaging design",
    lead: "T. Nguyen",
    award: "Pentawards Silver",
    swatch: `conic-gradient(from 200deg at 32% 62%, ${LILAC}, ${ULTRAMARINE} 25%, #8fd0b9 52%, #f6efe1 74%, ${LILAC})`,
    hex: "B7A6FF",
  },
]

const credits = (p: Project) => `${p.role} — ${p.lead} · ${p.year} · ${p.weeks} wks · ${p.award}`

/* ------------------------------------------------------- work index (lens) */

type WorkSceneProps = { active: number; compact: boolean; detail?: boolean; uid: string }

const WorkScene = React.memo(function WorkScene({ active, compact, detail, uid }: WorkSceneProps) {
  const hidden = detail ? "" : "invisible"
  const cols = compact
    ? "grid-cols-[22px_minmax(0,1fr)_112px] gap-x-3"
    : "grid-cols-[44px_minmax(0,1fr)_168px_196px_52px_176px] gap-x-6"
  return (
    <div className={detail ? "size-full bg-card" : ""}>
      <div
        aria-hidden="true"
        className={`grid items-end ${cols} border-b border-border px-5 pb-3 pt-5 sm:px-8 ${LABEL}`}
      >
        <span>No.</span>
        <span>Project</span>
        {!compact && (
          <>
            <span>Client</span>
            <span>Discipline</span>
            <span>Year</span>
          </>
        )}
        <span className="text-right">Proof</span>
      </div>
      <div role="presentation">
        {PROJECTS.map((p, i) => {
          const on = i === active
          return (
            <div
              key={p.title}
              id={detail ? undefined : `${uid}-p${i}`}
              role={detail ? undefined : "option"}
              aria-selected={detail ? undefined : on}
              aria-label={detail ? undefined : `${p.title}, ${p.client}, ${p.discipline}, ${p.year}. ${credits(p)}`}
              data-row=""
              className={`relative grid items-center ${cols} border-b border-border px-5 py-4 transition-colors duration-300 last:border-b-0 sm:px-8 sm:py-5 ${
                on ? "bg-muted/60" : ""
              }`}
            >
              <span className="self-start pt-1.5 text-[11px] tabular-nums text-muted-foreground sm:pt-3">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0">
                <span
                  className={`halo-serif block truncate leading-[1.02] tracking-[-0.02em] transition-colors duration-300 ${
                    compact ? "text-[23px]" : "text-[44px]"
                  } ${on ? "italic text-foreground" : "text-foreground/85"}`}
                  style={{ fontWeight: on ? 360 : 330 }}
                >
                  {p.title}
                  {!compact && <span
                    className={`ml-3 inline-block align-middle text-primary transition-[opacity,translate] duration-300 ${
                      compact ? "text-lg" : "text-2xl"
                    } ${on ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"}`}
                  >
                    ↗
                  </span>}
                </span>
                {compact && (
                  <span className="mt-1.5 block truncate text-[12px] text-muted-foreground">
                    {p.client} · {p.year}
                  </span>
                )}
              </span>
              {!compact && (
                <>
                  <span className="text-[15px] text-foreground">{p.client}</span>
                  <span className="text-[15px] text-muted-foreground">{p.discipline}</span>
                  <span className="text-[15px] tabular-nums text-muted-foreground">{p.year}</span>
                </>
              )}
              <span
                data-swatch=""
                className={`relative ml-auto block overflow-hidden rounded-xl shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] ${
                  compact ? "h-[68px] w-[112px]" : "h-[88px] w-[176px]"
                }`}
                style={{ background: p.swatch }}
              >
                {/* crop marks */}
                {(["left-1.5 top-1.5 border-l border-t", "right-1.5 top-1.5 border-r border-t", "left-1.5 bottom-1.5 border-b border-l", "right-1.5 bottom-1.5 border-b border-r"] as const).map((c) => (
                  <span key={c} className={`absolute size-2 border-white/80 ${c}`} />
                ))}
                <span
                  className={`absolute bottom-2 left-3 text-[9px] font-medium tracking-[0.14em] ${
                    p.hex === "EBE5D6" ? "text-foreground/70" : "text-white/85"
                  }`}
                >
                  #{p.hex}
                </span>
                {/* micro-credits, printed too small to read without the loupe */}
                <span
                  className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-[3px] bg-white/90 px-[4px] py-[3px] text-center text-[#16140f] shadow-[0_1px_2px_rgb(0_0_0/0.2)] ${hidden}`}
                  style={{ fontSize: 5.5, lineHeight: 1.3 }}
                >
                  <span className="block font-semibold">{p.role} — {p.lead}</span>
                  <span className="block tabular-nums">
                    {p.year} · {p.weeks} wks · Proof {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="block text-[#c2360f]">★ {p.award}</span>
                </span>
              </span>
            </div>
          )
        })}
      </div>
      <div
        aria-hidden="true"
        className="flex items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-8"
      >
        <span className={LABEL}>Loupe ×1.5 · {compact ? "tap a row" : "hover, or use ↑ ↓"}</span>
        <span className="relative flex items-end gap-[3px]">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className={`w-px ${i % 6 === 0 ? "h-2 bg-foreground/50" : "h-1 bg-muted-foreground/40"}`} />
          ))}
          <span className={`absolute -bottom-2 left-0 whitespace-nowrap tabular-nums text-muted-foreground ${hidden}`} style={{ fontSize: 5.5 }}>
            0 · 6 · 12 · 18 · 24 wks
          </span>
        </span>
      </div>
    </div>
  )
})

function WorkIndex() {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const [rootRef, size] = useSize<HTMLDivElement>()
  const lensRef = React.useRef<HTMLDivElement>(null)
  const [active, setActive] = React.useState(0)
  const [pressed, setPressed] = React.useState(false)
  const activeRef = React.useRef(active)
  activeRef.current = active
  const hoverRef = React.useRef(false)
  const geo = React.useRef<{ rows: { top: number; bottom: number }[]; anchors: { x: number; y: number }[] }>({
    rows: [],
    anchors: [],
  })
  const compact = size.w > 0 && size.w < 720
  const D = compact ? 108 : 140
  const MAG = 1.5

  const spring = useSpring2D((s) => {
    const el = lensRef.current
    if (!el) return
    const speed = Math.min(Math.hypot(s.vx, s.vy) / 300, 4)
    const st = Math.min(speed * 0.07, 0.22)
    const spread = 0.1 * DISPERSION + speed * 0.02
    const ang = Math.atan2(s.vy, s.vx)
    el.style.transform = `translate(${s.x - D / 2}px, ${s.y - D / 2}px)`
    const body = el.firstElementChild as HTMLElement | null
    if (body) body.style.transform = `rotate(${ang}rad) scale(${1 + st}, ${1 - st * 0.55}) rotate(${-ang}rad)`
    el.querySelectorAll<HTMLElement>("[data-prism-layer]").forEach((layer, i) => {
      layer.style.transformOrigin = `${s.x}px ${s.y}px`
      layer.style.transform = `translate(${D / 2 - s.x}px, ${D / 2 - s.y}px) scale(${MAG * (1 + (i - 1) * spread)})`
    })
  })

  const measure = React.useCallback(() => {
    const root = rootRef.current
    if (!root) return
    const r = root.getBoundingClientRect()
    const ox = r.left + root.clientLeft
    const oy = r.top + root.clientTop
    const main = root.querySelector("[data-main-scene]")
    if (!main) return
    geo.current.rows = Array.from(main.querySelectorAll("[data-row]")).map((el) => {
      const b = el.getBoundingClientRect()
      return { top: b.top - oy, bottom: b.bottom - oy }
    })
    geo.current.anchors = Array.from(main.querySelectorAll("[data-swatch]")).map((el) => {
      const b = el.getBoundingClientRect()
      return { x: b.left - ox + b.width / 2, y: b.top - oy + b.height / 2 }
    })
  }, [rootRef])

  const toAnchor = React.useCallback(
    (i: number, instant = false) => {
      const a = geo.current.anchors[i]
      if (a) spring.to(a.x, a.y, instant)
    },
    [spring],
  )

  useIsoLayoutEffect(() => {
    if (!size.w) return
    measure()
    if (hoverRef.current) spring.repaint()
    else toAnchor(activeRef.current, true)
  }, [size.w, size.h, compact])

  React.useEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => {
      if (!alive) return
      measure()
      if (!hoverRef.current) toAnchor(activeRef.current, true)
    })
    return () => {
      alive = false
    }
  }, [measure, toAnchor])

  React.useEffect(() => {
    if (!hoverRef.current) toAnchor(active)
  }, [active, toAnchor])

  const local = (e: React.PointerEvent) => {
    const root = rootRef.current!
    const r = root.getBoundingClientRect()
    return { x: e.clientX - r.left - root.clientLeft, y: e.clientY - r.top - root.clientTop }
  }
  const rowAt = (y: number) => {
    const rows = geo.current.rows
    const i = rows.findIndex((b) => y >= b.top && y < b.bottom)
    return i
  }
  const follow = (e: React.PointerEvent) => {
    const { x, y } = local(e)
    const i = rowAt(y)
    const rows = geo.current.rows
    if (i >= 0 && i !== activeRef.current) setActive(i)
    // Detent: the lens is pulled towards the centre line of the row it is over.
    let ty = y
    if (i >= 0) {
      const cy = (rows[i].top + rows[i].bottom) / 2
      ty = cy + (y - cy) * 0.35
    }
    spring.to(clamp(x, D * 0.3, size.w - D * 0.3), clamp(ty, D * 0.3, size.h - D * 0.3))
  }

  const onKey = (e: React.KeyboardEvent) => {
    const n = PROJECTS.length
    const map: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowRight: active + 1,
      ArrowUp: active - 1,
      ArrowLeft: active - 1,
      Home: 0,
      End: n - 1,
    }
    if (!(e.key in map)) return
    e.preventDefault()
    hoverRef.current = false
    setActive(clamp(map[e.key], 0, n - 1))
  }

  const p = PROJECTS[active]

  return (
    <div>
      <div
        ref={rootRef}
        role="listbox"
        tabIndex={0}
        aria-label="Selected work — use arrow keys to move the loupe between projects"
        aria-activedescendant={`${uid}-p${active}`}
        onKeyDown={onKey}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") hoverRef.current = true
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" || pressed) {
            hoverRef.current = true
            follow(e)
          }
        }}
        onPointerDown={(e) => {
          setPressed(true)
          const i = rowAt(local(e).y)
          if (i >= 0) setActive(i)
          if (e.pointerType !== "mouse") {
            hoverRef.current = false
            if (i >= 0) toAnchor(i)
          } else follow(e)
        }}
        onPointerUp={() => setPressed(false)}
        onPointerCancel={() => setPressed(false)}
        onPointerLeave={() => {
          setPressed(false)
          hoverRef.current = false
          toAnchor(activeRef.current)
        }}
        className={`relative select-none ${PLATE} ${FOCUS} [@media(pointer:fine)]:cursor-none`}
      >
        <ChannelFilters id={uid} />
        <div data-main-scene="" className="overflow-hidden rounded-3xl">
          <WorkScene active={active} compact={compact} uid={uid} />
        </div>
        {size.w > 0 && (
          <div
            ref={lensRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
            style={{ width: D, height: D, scale: pressed ? "1.12" : "1", transition: PRESS }}
          >
            <div className={`relative size-full rounded-full ${LENS_SHADOW}`}>
              <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
                {CHANNELS.map((c) => (
                  <div
                    key={c}
                    data-prism-layer=""
                    className="absolute left-0 top-0"
                    style={{ width: size.w, height: size.h, filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}
                  >
                    <WorkScene active={active} compact={compact} uid={uid} detail />
                  </div>
                ))}
              </div>
              <LensRim ring={0.55} />
            </div>
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {`${p.title} for ${p.client}. ${credits(p)}.`}
      </p>
    </div>
  )
}

/* -------------------------------------------- engagement selector (capsule) */

type Plan = {
  name: string
  price: number
  unit: string
  duration: string
  team: string
  micro: string
  summary: string
  includes: string[]
}

const PLANS: Plan[] = [
  {
    name: "Sprint",
    price: 18000,
    unit: "fixed",
    duration: "2 weeks",
    team: "2 seats",
    micro: "€18k · 2 wks · 2 seats",
    summary: "A focused burst to crack one hard problem — a naming, a concept, a launch film.",
    includes: ["Discovery workshop", "One hero deliverable", "Decision deck & files"],
  },
  {
    name: "Retainer",
    price: 9500,
    unit: "per month",
    duration: "3 mo minimum",
    team: "3 seats",
    micro: "€9.5k / mo · 3 mo min",
    summary: "An embedded design partner for teams who ship every week and want a steady hand.",
    includes: ["Weekly crits & studio time", "Design system stewardship", "Priority motion & web"],
  },
  {
    name: "Launch",
    price: 64000,
    unit: "fixed",
    duration: "10–12 weeks",
    team: "5 seats",
    micro: "€64k · 12 wks · 5 seats",
    summary: "Identity, website and launch kit, built together and shipped on a date.",
    includes: ["Strategy & identity", "Marketing site build", "Launch campaign kit"],
  },
]

const TRACK_H = 60
const TRACK_PAD = 5

const TrackScene = React.memo(function TrackScene({
  width,
  value,
  detail,
}: {
  width: number
  value: number
  detail?: boolean
}) {
  const w = (width - TRACK_PAD * 2) / PLANS.length
  return (
    <div className={detail ? "absolute inset-0 bg-card" : "absolute inset-0 rounded-full"}>
      {PLANS.map((p, i) => (
        <div
          key={p.name}
          className="absolute flex flex-col items-center"
          style={{ left: TRACK_PAD + w * i, width: w, top: 0, height: TRACK_H }}
        >
          <span
            className={`absolute top-[15px] text-[15px] font-medium transition-colors ${
              i === value ? "text-foreground" : "text-muted-foreground"
            }`}
          >
            {p.name}
          </span>
          <span
            className={`absolute top-[37px] whitespace-nowrap tabular-nums text-primary ${detail ? "" : "invisible"}`}
            style={{ fontSize: 5.5, lineHeight: 1, letterSpacing: "0.04em" }}
          >
            {p.micro}
          </span>
          <span className="absolute top-[40px] flex gap-[3px]" aria-hidden="true">
            {[0, 1, 2].map((d) => (
              <span key={d} className={`size-[3px] rounded-full ${detail ? "bg-transparent" : "bg-foreground/15"}`} />
            ))}
          </span>
        </div>
      ))}
    </div>
  )
})

function useCountUp(value: number, format: (v: number) => string) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const cur = React.useRef(value)
  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const from = cur.current
    if (reducedMotion() || from === value) {
      cur.current = value
      el.textContent = format(value)
      return
    }
    const start = performance.now()
    let lastFrame = start
    let raf = 0
    const tick = (now: number) => {
      lastFrame = now
      const k = clamp((now - start) / 650, 0, 1)
      cur.current = from + (value - from) * (1 - (1 - k) ** 4)
      el.textContent = format(cur.current)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const wd = window.setTimeout(() => {
      if (performance.now() - lastFrame > 100) {
        cancelAnimationFrame(raf)
        cur.current = value
        el.textContent = format(value)
      }
    }, 500)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(wd)
    }
  }, [value])
  return ref
}

const euro = (v: number) => `€${Math.round(v).toLocaleString("en-US")}`

function EngagementSelector() {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const [trackRef, size] = useSize<HTMLDivElement>()
  const lensRef = React.useRef<HTMLDivElement>(null)
  const optRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const [value, setValue] = React.useState(0)
  const [drag, setDrag] = React.useState(false)
  const width = size.w
  const optW = (width - TRACK_PAD * 2) / PLANS.length
  const LH = TRACK_H - TRACK_PAD * 2
  const MAG = 1.35
  const centre = (i: number) => TRACK_PAD + optW * (i + 0.5)

  const spring = useSpring2D((s) => {
    const el = lensRef.current
    if (!el) return
    const lw = optW
    const speed = Math.min(Math.abs(s.vx) / 300, 4)
    const st = Math.min(speed * 0.07, 0.22)
    // Capsule: dispersion scaled by its height / width ratio.
    const spread = (0.1 * DISPERSION + speed * 0.02) * clamp((LH / Math.max(lw, 1)) * 2.2, 0.4, 1)
    const x = clamp(s.x, TRACK_PAD + lw / 2, width - TRACK_PAD - lw / 2)
    el.style.width = `${lw}px`
    el.style.transform = `translate(${x - lw / 2}px, ${TRACK_PAD}px)`
    const body = el.firstElementChild as HTMLElement | null
    if (body) body.style.transform = `scale(${1 + st}, ${1 - st * 0.55})`
    el.querySelectorAll<HTMLElement>("[data-prism-layer]").forEach((layer, i) => {
      layer.style.transformOrigin = `${x}px ${TRACK_H / 2}px`
      layer.style.transform = `translate(${lw / 2 - x}px, ${LH / 2 - TRACK_H / 2}px) scale(${MAG * (1 + (i - 1) * spread)})`
    })
  })

  useIsoLayoutEffect(() => {
    if (width) spring.to(centre(value), 0, true)
  }, [width])
  React.useEffect(() => {
    if (width && !drag) spring.to(centre(value), 0)
  }, [value, drag])

  const xAt = (e: React.PointerEvent) => {
    const r = trackRef.current!.getBoundingClientRect()
    return e.clientX - r.left - trackRef.current!.clientLeft
  }
  const nearest = (x: number) => clamp(Math.floor((x - TRACK_PAD) / Math.max(optW, 1)), 0, PLANS.length - 1)

  const choose = (i: number, focus = false) => {
    setValue(i)
    if (focus) optRefs.current[i]?.focus()
  }

  const onKey = (e: React.KeyboardEvent) => {
    const n = PLANS.length
    let next = value
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (value + 1) % n
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (value - 1 + n) % n
    else if (e.key === "Home") next = 0
    else if (e.key === "End") next = n - 1
    else return
    e.preventDefault()
    choose(next, true)
  }

  const plan = PLANS[value]
  const priceRef = useCountUp(plan.price, euro)

  return (
    <div className={`${PLATE} p-5 sm:p-7`}>
      <div className="flex items-baseline justify-between gap-4">
        <span id={`${uid}-label`} className={LABEL}>
          Engagement
        </span>
        <span className="text-[11px] text-muted-foreground">Drag the lens or use ← →</span>
      </div>
      <div
        ref={trackRef}
        role="radiogroup"
        aria-labelledby={`${uid}-label`}
        className={`relative mt-4 touch-none select-none rounded-full border border-border bg-card shadow-[inset_0_1px_3px_rgb(22_20_15/0.08)] ${
          drag ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{ height: TRACK_H }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          e.preventDefault()
          setDrag(true)
          const x = xAt(e)
          optRefs.current[nearest(x)]?.focus({ preventScroll: true })
          spring.to(x, 0)
        }}
        onPointerMove={(e) => {
          if (drag) spring.to(xAt(e), 0)
        }}
        onPointerUp={(e) => {
          if (!drag) return
          setDrag(false)
          if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
          const i = nearest(xAt(e))
          choose(i, true)
          spring.to(centre(i), 0)
        }}
        onPointerCancel={() => setDrag(false)}
      >
        <ChannelFilters id={uid} />
        {width > 0 && <TrackScene width={width} value={value} />}
        {width > 0 && (
          <div
            ref={lensRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 will-change-transform"
            style={{ height: LH, scale: drag ? "1.12" : "1", transition: PRESS }}
          >
            <div className={`relative size-full rounded-full ${LENS_SHADOW}`}>
              <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
                {CHANNELS.map((c) => (
                  <div
                    key={c}
                    data-prism-layer=""
                    className="absolute left-0 top-0"
                    style={{ width, height: TRACK_H, filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}
                  >
                    <TrackScene width={width} value={value} detail />
                  </div>
                ))}
              </div>
              <LensRim ring={0.5} spin={false} width={1.5} />
            </div>
          </div>
        )}
        {PLANS.map((p, i) => (
          <div
            key={p.name}
            ref={(el) => void (optRefs.current[i] = el)}
            role="radio"
            aria-checked={i === value}
            aria-label={`${p.name}: ${euro(p.price)} ${p.unit}, ${p.duration}`}
            tabIndex={i === value ? 0 : -1}
            onKeyDown={onKey}
            className={`absolute rounded-full ${FOCUS}`}
            style={{ left: TRACK_PAD + optW * i, width: optW, top: TRACK_PAD, height: LH }}
          />
        ))}
      </div>

      <div className={`mt-5 ${PLATE} p-6`} aria-live="polite">
        <div className="flex items-baseline justify-between">
          <span className={LABEL}>{plan.name}</span>
          <span className="text-[11px] uppercase tracking-[0.2em] text-primary">{plan.team}</span>
        </div>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-3">
          <span ref={priceRef} className="text-[clamp(2.6rem,5vw,3.6rem)] font-semibold leading-none tracking-[-0.03em] tabular-nums" />
          <span className="text-sm text-muted-foreground">{plan.unit}</span>
        </div>
        <p key={plan.name} className="halo-rise mt-4 text-[15px] leading-relaxed text-foreground/80">
          {plan.summary}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border">
          <div className="bg-card px-4 py-3">
            <dt className={LABEL}>Duration</dt>
            <dd className="mt-1 font-semibold tabular-nums">{plan.duration}</dd>
          </div>
          <div className="bg-card px-4 py-3">
            <dt className={LABEL}>Kick-off</dt>
            <dd className="mt-1 font-semibold tabular-nums">Jan 12, 2027</dd>
          </div>
        </dl>
        <ul className="mt-5 space-y-2 text-[14px]">
          {plan.includes.map((it) => (
            <li key={it} className="flex items-center gap-3">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              {it}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/* ----------------------------------------------------------------- pieces */

const INK_SPECTRUM = [
  [VERMILION, "Warm Red 172 C"],
  ["#ff7b3a", "Orange 1585 C"],
  [APRICOT, "Apricot 1565 C"],
  ["#f2cf6e", "Ochre 1215 C"],
  [LILAC, "Lilac 2635 C"],
  [ULTRAMARINE, "Ultramarine 2728 C"],
] as const

/** Logo mark: a glass prism splitting a beam into the studio's inks. */
function PrismMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <path d="M0 19.5 L12.4 17.2" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
      {[VERMILION, APRICOT, ULTRAMARINE].map((c, i) => (
        <path key={c} d={`M19.6 15.6 L32 ${11 + i * 4.2} L32 ${13.4 + i * 4.2} Z`} fill={c} />
      ))}
      <path d="M16 4.5 L26.5 25.5 H5.5 Z" fill="#fffdf8" fillOpacity="0.86" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12.6 17.1 L19.7 15.6" stroke={VERMILION} strokeWidth="0.9" strokeOpacity="0.7" />
      <path d="M15.2 9.4 L9.6 21" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

/** A white beam through a glass prism, fanning into a halftone-printed ink spectrum. */
function PrismSpectrum({ className = "" }: { className?: string }) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const ex = 506
  const ey = 170
  const n = INK_SPECTRUM.length
  const top = 40
  const bot = 300
  const fx = 985
  const edge = (i: number) => top + ((bot - top) * i) / n
  return (
    <figure className={`halo-reveal relative ${className}`} aria-label="Diagram: a brief enters the studio like white light and leaves as a spectrum of work.">
      <svg viewBox="0 0 1200 320" className="block h-auto w-full overflow-visible" role="img" aria-hidden="true">
        <defs>
          {INK_SPECTRUM.map(([c], i) => (
            <pattern key={c} id={`${uid}-ht${i}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <circle cx="3.5" cy="3.5" r="2.35" fill={c} />
            </pattern>
          ))}
          <linearGradient id={`${uid}-fade`} x1={ex} x2={fx} y1="0" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff" stopOpacity="0.15" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="1" />
          </linearGradient>
          <mask id={`${uid}-m`} maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="320">
            <rect className="halo-fan" x={ex - 4} y="0" width={fx + 4 - ex} height="320" fill={`url(#${uid}-fade)`} />
          </mask>
          <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="0.55" stopColor="#f7f3ea" stopOpacity="0.7" />
            <stop offset="1" stopColor="#e4ddcc" stopOpacity="0.85" />
          </linearGradient>
          <radialGradient id={`${uid}-shadow`}>
            <stop offset="0" stopColor={INK} stopOpacity="0.22" />
            <stop offset="1" stopColor={INK} stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* incoming beam: white light, drawn as a paper-white band with ink edges */}
        <g className="halo-beam">
          <path d={`M0 194 L410 176`} stroke={INK} strokeOpacity="0.14" strokeWidth="14" />
          <path d={`M0 194 L410 176`} stroke="#fff" strokeWidth="10" />
          <path d={`M0 189 L410 171.5 M0 199 L410 180.5`} stroke={INK} strokeOpacity="0.5" strokeWidth="0.8" />
        </g>
        <text x="8" y="160" fill={INK} fillOpacity="0.6" style={{ font: "500 11px 'DM Sans', sans-serif", letterSpacing: "0.2em" }}>
          WHITE LIGHT — YOUR BRIEF
        </text>
        {/* dispersed fan, printed as halftone over a light solid */}
        <g mask={`url(#${uid}-m)`} style={{ mixBlendMode: "multiply" }}>
          {INK_SPECTRUM.map(([c], i) => {
            const d = `M${ex} ${ey - 5 + i * 2} L${fx} ${edge(i)} L${fx} ${edge(i + 1)} L${ex} ${ey - 3 + i * 2} Z`
            return (
              <g key={c}>
                <path d={d} fill={c} fillOpacity="0.28" />
                <path d={d} fill={`url(#${uid}-ht${i})`} />
              </g>
            )
          })}
        </g>
        {INK_SPECTRUM.map(([c, label], i) => (
          <g key={label} className="halo-fan-label">
            <rect x={fx + 14} y={(edge(i) + edge(i + 1)) / 2 - 7} width="14" height="14" rx="3" fill={c} />
            <text
              x={fx + 38}
              y={(edge(i) + edge(i + 1)) / 2 + 4.5}
              fill={INK}
              fillOpacity="0.8"
              style={{ font: "500 13px 'DM Sans', sans-serif", letterSpacing: "0.14em" }}
            >
              {label.toUpperCase()}
            </text>
          </g>
        ))}
        {/* the glass prism */}
        <ellipse cx="462" cy="284" rx="140" ry="12" fill={`url(#${uid}-shadow)`} />
        <path d="M410 176 L506 170" stroke={VERMILION} strokeOpacity="0.35" strokeWidth="6" />
        <path d="M460 70 L566 272 H354 Z" fill={`url(#${uid}-glass)`} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M455 92 L372 258" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.9" />
        <path d="M466 96 L548 256" stroke={INK} strokeOpacity="0.12" strokeWidth="6" strokeLinecap="round" />
        <path d="M368 264 H552" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.5" />
      </svg>
    </figure>
  )
}

function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <PrismMark className="size-8" />
      <span className="halo-serif text-[22px] italic leading-none tracking-[-0.02em]" style={{ fontWeight: 420 }}>
        Halo
      </span>
      <span className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Studio</span>
    </span>
  )
}

function SectionHead({ n, title, aside }: { n: string; title: string; aside?: string }) {
  return (
    <div className="halo-reveal flex items-baseline gap-3 border-t border-foreground pt-4 text-[11px] uppercase tracking-[0.2em]">
      <span className="tabular-nums">{n}</span>
      <span aria-hidden="true">—</span>
      <span>{title}</span>
      {aside && <span className="ml-auto text-muted-foreground">{aside}</span>}
    </div>
  )
}

const NAV = [
  ["Work", "#work"],
  ["Services", "#services"],
  ["Process", "#process"],
  ["Studio", "#recognition"],
  ["Contact", "#contact"],
] as const

function Nav() {
  const [open, setOpen] = React.useState(false)
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-[1360px] items-center gap-3 rounded-full border border-border/80 bg-background/70 py-2 pl-5 pr-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_12px_30px_-16px_rgb(22_20_15/0.35)] backdrop-blur-xl backdrop-saturate-150"
      >
        <a href="#top" aria-label="Halo Studio, home" className={`rounded-full ${FOCUS}`}>
          <Logo />
        </a>
        <ul className="ml-6 hidden items-center gap-1 md:flex">
          {NAV.map(([l, h]) => (
            <li key={h}>
              <a
                href={h}
                className={`rounded-full px-3 py-2 text-[14px] text-foreground/75 transition-colors hover:text-foreground ${FOCUS}`}
              >
                {l}
              </a>
            </li>
          ))}
        </ul>
        <span className="ml-auto hidden items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1.5 text-[12px] sm:flex">
          <span aria-hidden="true" className="relative flex size-2">
            <span className="halo-pulse absolute inset-0 rounded-full bg-[#1f9d55]" />
            <span className="relative size-2 rounded-full bg-[#1f9d55]" />
          </span>
          Available Q1
        </span>
        <a
          href="#contact"
          className={`ml-auto rounded-full bg-foreground px-4 py-2.5 text-[13px] font-medium text-background transition-colors hover:bg-primary sm:ml-0 ${FOCUS}`}
        >
          Start a project
        </a>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="halo-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
          className={`grid size-10 place-items-center rounded-full border border-border bg-card md:hidden ${FOCUS}`}
        >
          <span aria-hidden="true" className="flex flex-col gap-1">
            <span className={`h-px w-4 bg-foreground transition-transform ${open ? "translate-y-[2.5px] rotate-45" : ""}`} />
            <span className={`h-px w-4 bg-foreground transition-transform ${open ? "-translate-y-[2.5px] -rotate-45" : ""}`} />
          </span>
        </button>
      </nav>
      <div
        id="halo-menu"
        hidden={!open}
        className="mx-auto mt-2 max-w-[1360px] rounded-3xl border border-border bg-background/90 p-3 shadow-[0_20px_40px_-20px_rgb(22_20_15/0.4)] backdrop-blur-xl md:hidden"
      >
        <ul>
          {NAV.map(([l, h]) => (
            <li key={h}>
              <a
                href={h}
                onClick={() => setOpen(false)}
                className={`halo-serif block rounded-2xl px-4 py-3 text-2xl ${FOCUS}`}
              >
                {l}
              </a>
            </li>
          ))}
        </ul>
        <p className="flex items-center gap-2 px-4 pb-2 pt-3 text-[12px] text-muted-foreground">
          <span aria-hidden="true" className="size-2 rounded-full bg-[#1f9d55]" /> Available Q1 2027 — two slots left
        </p>
      </div>
    </header>
  )
}

const MARKS: { id: MarkKind; label: string }[] = [
  { id: "dot", label: "Dots" },
  { id: "plus", label: "Plus" },
  { id: "glyph", label: "Glyph" },
]

/* ------------------------------------------------------- hero micro-print */

const MICRO_FONT: React.CSSProperties = {
  fontFamily: '"DM Sans", ui-sans-serif, sans-serif',
  fontStyle: "normal",
  fontWeight: 600,
  fontSize: 6.5,
  lineHeight: 1.25,
  letterSpacing: "0.08em",
  whiteSpace: "nowrap",
  fontVariantNumeric: "tabular-nums",
}

/** Text set in ≈6px — legible only through the hero loupe. */
function Micro({ className = "", style, children }: { className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute uppercase text-foreground ${className}`} style={{ ...MICRO_FONT, ...style }}>
      {children}
    </span>
  )
}

/** Printer's registration mark. */
function RegMark({ className = "", size = 16 }: { className?: string; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" className={`pointer-events-none absolute ${className}`}>
      <circle cx="8" cy="8" r="4.2" fill="none" stroke={INK} strokeWidth="0.6" />
      <circle cx="8" cy="8" r="1.6" fill={INK} />
      <path d="M8 0v16M0 8h16" stroke={INK} strokeWidth="0.5" />
    </svg>
  )
}

const COLOR_BAR = [
  ["#00a0e9", "C"],
  ["#e4007f", "M"],
  ["#ffe600", "Y"],
  [INK, "K"],
  ["#5c584f", "75"],
  ["#a5a093", "50"],
  ["#d8d3c6", "25"],
  [VERMILION, "172"],
  [APRICOT, "1565"],
  [ULTRAMARINE, "2728"],
  [LILAC, "2635"],
] as const

/** A press colour bar: process inks, black tints and the studio's spot colours. */
function ColorBar({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute flex flex-col gap-[2px] ${className}`}>
      <span className="flex">
        {COLOR_BAR.map(([c, l]) => (
          <span key={l} className="flex w-[9px] flex-col items-center gap-[1px]">
            <span className="block size-[8px]" style={{ background: c }} />
            <span style={{ ...MICRO_FONT, fontSize: 3.6, letterSpacing: 0 }}>{l}</span>
          </span>
        ))}
      </span>
      <span className="text-foreground/75" style={MICRO_FONT}>
        Proof 01 · Halo Studio · Index 2026 · 175 lpi · 45°
      </span>
    </span>
  )
}

type HeroCopyProps = {
  mark: MarkKind
  onMark?: (m: MarkKind) => void
  /** Lens copy: no ids, no handlers, inert, plus the micro-print. */
  detail?: boolean
  caRefs?: React.RefObject<(HTMLSpanElement | null)[]>
}

function HeadlineLines({ detail }: { detail?: boolean }) {
  return (
    <>
      <span data-hl-line="" className="halo-rise relative block w-fit">
        Brands with
        {detail && (
          <>
            <Micro className="left-[1%] top-[-15px]">Fraunces 144 · opsz 144 · wght 340 · −2% tracking · PMS 172 C</Micro>
            <span className="absolute inset-x-0 top-[31%] h-px bg-primary/50" />
            <span className="absolute inset-x-0 top-[85%] h-px" style={{ background: "rgb(47 75 255 / 0.5)" }} />
            <Micro className="left-full top-[31%] ml-2 -translate-y-1/2 text-primary">cap 0.71 em</Micro>
            <Micro className="left-full top-[85%] ml-2 -translate-y-1/2" style={{ color: ULTRAMARINE }}>
              baseline · 0.86 lead
            </Micro>
            <RegMark className="left-[calc(100%+96px)] top-[2%]" />
          </>
        )}
      </span>
      <span data-hl-line="" className="halo-rise relative block w-fit" style={{ animationDelay: "90ms" }}>
        a{" "}
        <em className="relative italic text-primary" style={{ fontWeight: 300 }}>
          halo
          {detail && (
            <Micro className="left-[22%] top-[14%] text-primary">PMS 172 C · #FF4F1F · C0 M80 Y94 K0 · solid</Micro>
          )}
        </em>{" "}
        of
        {detail && (
          <>
            <Micro className="bottom-[8%] left-0">word space 0.25 em ⟷</Micro>
            <RegMark className="left-[calc(100%+18px)] top-[34%]" />
            <Micro className="left-[calc(100%+40px)] top-[40%]">Reg. 2 / 4 · K over M</Micro>
          </>
        )}
      </span>
      <span data-hl-line="" className="halo-rise relative block w-fit" style={{ animationDelay: "180ms" }}>
        <em className="italic" style={{ fontWeight: 300 }}>
          intent
        </em>
        <span className="text-primary">.</span>
        {detail && (
          <>
            <ColorBar className="left-0 top-[100%] sm:left-[calc(100%+26px)] sm:top-[48%]" />
            <Micro className="bottom-[2%] left-[4%]">Italic 300 · opsz 144 · ss01</Micro>
            <RegMark className="left-[-22px] top-[6%] hidden sm:block" />
          </>
        )}
      </span>
    </>
  )
}

const HeroCopy = React.memo(function HeroCopy({ mark, onMark, detail, caRefs }: HeroCopyProps) {
  const q = detail ? undefined : ""
  const onKey = (e: React.KeyboardEvent) => {
    const i = MARKS.findIndex((m) => m.id === mark)
    let n = i
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % MARKS.length
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + MARKS.length) % MARKS.length
    else return
    e.preventDefault()
    onMark?.(MARKS[n].id)
    ;(e.currentTarget.children[n] as HTMLElement | undefined)?.focus()
  }
  return (
    <div
      inert={detail || undefined}
      className={`relative mx-auto flex min-h-[100svh] max-w-[1360px] flex-col px-5 pb-8 pt-24 sm:px-8 sm:pt-28 lg:min-h-[max(100svh,820px)] lg:pt-32 ${
        detail ? "pointer-events-none" : ""
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        <span data-quiet={q}>
          <span className="text-foreground">Halo Studio</span> — Independent design practice
        </span>
        <span data-quiet={q} className="hidden sm:inline">
          Lisbon · Brooklyn
        </span>
        <span data-quiet={q} className="hidden tabular-nums lg:inline">
          Index 2026 / Est. 2014
        </span>
      </div>
      <h1
        id={detail ? undefined : "hero-title"}
        data-quiet={detail ? undefined : "soft"}
        className="halo-serif relative mt-8 text-[clamp(4.1rem,11.4vw,10.6rem)] leading-[0.86] tracking-[-0.045em] text-foreground sm:mt-10"
        style={{ fontWeight: 340 }}
      >
        <HeadlineLines detail={detail} />
        {!detail &&
          // Misregistered ink plates: offset copies that split with pointer speed and settle crisp.
          (["#ff3b30", "#0a84ff"] as const).map((c, i) => (
            <span
              key={c}
              ref={(el) => {
                if (caRefs) caRefs.current[i] = el
              }}
              aria-hidden="true"
              className="halo-ca pointer-events-none absolute inset-0 select-none mix-blend-multiply motion-reduce:hidden"
              style={{ color: c, opacity: 0 }}
            >
              <HeadlineLines />
            </span>
          ))}
      </h1>

      <div
        data-quiet={q}
        className="pointer-events-none absolute right-8 top-[25%] hidden w-[230px] text-right xl:block"
        aria-hidden="true"
      >
        <div className={LABEL}>Fig. 01 — Prism loupe ×{HERO_MAG}</div>
        <p className="mt-2 text-[13px] leading-snug text-foreground/70">
          Hover the headline — the glass reads the printer’s marks set too small to see.
        </p>
        <div className="mt-3 flex justify-end gap-[3px]">
          {COLOR_BAR.map(([c, l]) => (
            <span key={l} className="size-[11px] rounded-[2px]" style={{ background: c }} />
          ))}
        </div>
      </div>

      <div className="mt-auto grid gap-8 pt-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-5">
          <p data-quiet={q} className="max-w-[30rem] text-[17px] leading-relaxed text-foreground/80 sm:text-[19px]">
            We are a nine-person studio making identities, websites and campaigns for culture, craft and science —
            slowly considered, quickly shipped.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#work"
              tabIndex={detail ? -1 : undefined}
              className={`inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[15px] font-medium text-primary-foreground shadow-[0_10px_24px_-10px_rgb(255_79_31/0.8)] transition-transform hover:-translate-y-0.5 ${FOCUS}`}
            >
              See selected work <span aria-hidden="true">↓</span>
            </a>
            <a
              href="mailto:hello@halo.studio"
              tabIndex={detail ? -1 : undefined}
              data-quiet={q}
              className={`rounded-full px-4 py-3.5 text-[15px] underline decoration-foreground/30 underline-offset-4 hover:decoration-primary ${FOCUS}`}
            >
              hello@halo.studio
            </a>
          </div>
        </div>
        <div
          className={`lg:col-span-4 lg:col-start-9 ${detail ? PLATE.replace("halo-plate ", "") : PLATE} p-5 ${
            detail ? "" : "bg-card/95"
          }`}
        >
          <div className="flex items-baseline justify-between">
            <span className={LABEL}>Now booking</span>
            <span className="text-[11px] tabular-nums text-muted-foreground">2 / 3 slots</span>
          </div>
          <div className="relative mt-2 flex items-end justify-between gap-4">
            <span className="text-[44px] font-semibold leading-none tracking-[-0.03em] tabular-nums">Q1 ’27</span>
            <span className="mb-1 flex gap-1" aria-hidden="true">
              <span className="h-2 w-7 rounded-full bg-foreground" />
              <span className="h-2 w-7 rounded-full bg-primary" />
              <span className="h-2 w-7 rounded-full bg-border" />
            </span>
            {detail && <Micro className="bottom-[-9px] right-0">Kick-off Jan 12 · Feb 09 · Mar 16 — one slot held</Micro>}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
            <span id={detail ? undefined : "surface-label"} className={LABEL}>
              Surface
            </span>
            <div
              role={detail ? undefined : "radiogroup"}
              aria-labelledby={detail ? undefined : "surface-label"}
              onKeyDown={detail ? undefined : onKey}
              className="flex rounded-full border border-border bg-background/70 p-0.5"
            >
              {MARKS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role={detail ? undefined : "radio"}
                  aria-checked={detail ? undefined : mark === m.id}
                  tabIndex={detail ? -1 : mark === m.id ? 0 : -1}
                  onClick={detail ? undefined : () => onMark?.(m.id)}
                  className={`rounded-full px-3 py-1 text-[12px] transition-colors ${FOCUS} ${
                    mark === m.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      {detail && (
        <>
          <Micro className="right-[6%] top-[38%] text-right">
            Screen 175 lpi · angle 45° · dot gain 12%
            <br />
            Ink K + PMS 172 C · uncoated 120 gsm
          </Micro>
          <RegMark className="right-[4%] top-[30%]" />
          <Micro className="right-[30%] top-[62%]">Fig. 01 — Pattern waves, frame 2 400</Micro>
        </>
      )}
    </div>
  )
})

/* ------------------------------------------------------------- hero loupe */

const HERO_MAG = 1.5
const HERO_DISPERSION = 0.32
const DRIFT_X = 0.13
const DRIFT_Y = 0.21
const SPECTRUM = `conic-gradient(from 0deg, ${VERMILION}, ${APRICOT}, #ffe08a, #8fe3c0, #5fb4ff, ${ULTRAMARINE}, ${LILAC}, #ff5f9e, ${VERMILION})`

const RING_MASK = "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)"

/** The PRISM.md highlight plus a thin spectral caustic ring (turning slowly on round lenses). */
function LensRim({ ring = 0.5, spin = true, width = 2 }: { ring?: number; spin?: boolean; width?: number }) {
  return (
    <>
      <div
        className={`pointer-events-none absolute inset-0 rounded-full ${spin ? "halo-spin" : ""}`}
        style={{
          padding: width,
          background: SPECTRUM,
          opacity: ring,
          mask: RING_MASK,
          WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
          WebkitMaskComposite: "xor",
          filter: "blur(0.4px)",
        }}
      />
      {/* Its own compositor layer: the blurred inset shadows are rastered once, not every frame. */}
      <div className="pointer-events-none absolute inset-0 rounded-full will-change-transform" style={HIGHLIGHT} />
    </>
  )
}

type HeroMotion = {
  x: number
  y: number
  vx: number
  vy: number
  tx: number
  ty: number
  mode: "idle" | "follow" | "park"
  parkUntil: number
  idleT: number
  last: number
  ready: boolean
  ca: number
  cay: number
  wd: number
}

function Hero() {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const [mark, setMark] = React.useState<MarkKind>("dot")
  const [sectionRef, size] = useSize<HTMLElement>()
  const tap = React.useRef<LensTap>(newTap())
  const lensRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const layerRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const caRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const [pressed, setPressed] = React.useState(false)
  const [dpr, setDpr] = React.useState(1)
  const [where, setWhere] = React.useState("")
  const compact = size.w > 0 && size.w < 640
  const D = compact ? 150 : size.w < 1100 ? 224 : size.w < 1280 ? 264 : 296
  const geo = React.useRef({ cx: 0, cy: 0, ax: 0, ay: 0, px: 0, py: 0, w: 0, h: 0 })
  const caOn = React.useRef(true)
  const m = React.useRef<HeroMotion>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    mode: "idle",
    parkUntil: 0,
    idleT: 0,
    last: 0,
    ready: false,
    ca: 7,
    cay: 2,
    wd: 0,
  })

  React.useEffect(() => setDpr(Math.min(window.devicePixelRatio || 1, 2)), [])

  const drift = (t: number) => {
    const g = geo.current
    return {
      x: g.cx + g.ax * Math.sin(t * DRIFT_X + g.px),
      y: g.cy + g.ay * Math.sin(t * DRIFT_Y + g.py),
    }
  }

  const paint = () => {
    const el = lensRef.current
    const s = m.current
    if (!el || !geo.current.w) return
    const speed = Math.min(Math.hypot(s.vx, s.vy) / 300, 4)
    const st = Math.min(speed * 0.07, 0.22)
    const spread = 0.1 * HERO_DISPERSION + speed * 0.02
    const ang = Math.atan2(s.vy, s.vx)
    el.style.transform = `translate(${s.x - D / 2}px, ${s.y - D / 2}px)`
    if (bodyRef.current)
      bodyRef.current.style.transform = `rotate(${ang}rad) scale(${1 + st}, ${1 - st * 0.55}) rotate(${-ang}rad)`
    layerRefs.current.forEach((layer, i) => {
      if (!layer) return
      layer.style.transformOrigin = `${s.x}px ${s.y}px`
      layer.style.transform = `translate(${D / 2 - s.x}px, ${D / 2 - s.y}px) scale(${HERO_MAG * (1 + (i - 1) * spread)})`
    })
    const t = tap.current
    t.x = s.x
    t.y = s.y
    t.d = D
    t.mag = HERO_MAG
    t.spread = spread
  }

  const paintCA = () => {
    const s = m.current
    const amt = Math.min(1, Math.hypot(s.ca, s.cay) / 1.2)
    // Settled plates are invisible; stop writing styles once they have faded out.
    const on = amt > 0.01
    if (!on && !caOn.current) return
    caOn.current = on
    caRefs.current.forEach((el, i) => {
      if (!el) return
      const k = i ? -1 : 1
      el.style.transform = `translate(${s.ca * k}px, ${s.cay * k}px)`
      el.style.opacity = on ? String(amt * 0.85) : "0"
    })
  }

  /** One step of the loupe, driven by the pattern canvas loop (same rAF as the field). */
  const step = (dt: number, now: number) => {
    const s = m.current
    s.last = now
    s.idleT += dt
    if (s.mode === "park" && now > s.parkUntil) s.mode = "idle"
    if (s.mode === "idle") {
      const d = drift(s.idleT)
      const k = Math.min(1, dt * 1.6)
      s.tx += (d.x - s.tx) * k
      s.ty += (d.y - s.ty) * k
    }
    s.vx += (STIFFNESS * (s.tx - s.x) - DAMPING * s.vx) * dt
    s.vy += (STIFFNESS * (s.ty - s.y) - DAMPING * s.vy) * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    paint()
    const decay = Math.exp(-dt * 4.5)
    s.ca *= decay
    s.cay *= decay
    paintCA()
  }
  const stepRef = React.useRef(step)
  stepRef.current = step

  /** Snap to the target (reduced motion, paused loop or stalled frames) and re-copy the field. */
  const snap = () => {
    const s = m.current
    s.x = s.tx
    s.y = s.ty
    s.vx = 0
    s.vy = 0
    paint()
    tap.current.copy()
  }
  const snapRef = React.useRef(snap)
  snapRef.current = snap

  const aim = (x: number, y: number, mode: HeroMotion["mode"], hold = 5000) => {
    const s = m.current
    const g = geo.current
    s.tx = clamp(x, D * 0.2, g.w - D * 0.2)
    s.ty = clamp(y, D * 0.2, g.h - D * 0.2)
    s.mode = mode
    s.parkUntil = performance.now() + hold
    if (!tap.current.running || reducedMotion()) return snap()
    // rAF watchdog: if frames stall, never leave the loupe stranded.
    clearTimeout(s.wd)
    s.wd = window.setTimeout(() => {
      if (performance.now() - m.current.last > 100) snapRef.current()
    }, 500)
  }

  React.useEffect(() => {
    tap.current.frame = (dt, now) => stepRef.current(dt, now)
    const s = m.current
    return () => clearTimeout(s.wd)
  }, [])

  // Measure the headline block; the idle drift wanders over it.
  useIsoLayoutEffect(() => {
    const sec = sectionRef.current
    if (!sec || !size.w) return
    const measure = () => {
      const r = sec.getBoundingClientRect()
      const lines = Array.from(sec.querySelectorAll("[data-main-copy] [data-hl-line]")).map((el) => el.getBoundingClientRect())
      if (!lines.length) return
      const l = Math.min(...lines.map((b) => b.left)) - r.left
      const rr = Math.max(...lines.map((b) => b.right)) - r.left
      const t = Math.min(...lines.map((b) => b.top)) - r.top
      const b = Math.max(...lines.map((b) => b.bottom)) - r.top
      const g = geo.current
      g.w = size.w
      g.h = size.h
      g.cx = (l + rr) / 2
      g.cy = (t + b) / 2
      g.ax = Math.max(1, (rr - l) / 2 - D * 0.28)
      g.ay = Math.max(1, (b - t) / 2 - D * 0.3)
      // Phase the drift so that a few seconds in, the loupe rests over the word "halo".
      const word = sec.querySelector("[data-main-copy] h1 em")?.getBoundingClientRect()
      if (word) {
        const T = 2.6
        const hx = word.left - r.left + word.width * 0.5
        const hy = word.top - r.top + word.height * 0.42
        g.px = Math.asin(clamp((hx - g.cx) / g.ax, -1, 1)) - DRIFT_X * T
        g.py = Math.asin(clamp((hy - g.cy) / g.ay, -1, 1)) - DRIFT_Y * T
      }
      const s = m.current
      if (!s.ready || s.mode === "idle") {
        const d = drift(s.idleT)
        s.tx = d.x
        s.ty = d.y
        if (!s.ready) {
          s.x = d.x
          s.y = d.y
        }
        s.ready = true
      }
      paint()
      tap.current.copy()
    }
    measure()
    let alive = true
    document.fonts?.ready.then(() => alive && measure())
    return () => {
      alive = false
    }
  }, [size.w, size.h, D])

  const local = (e: { clientX: number; clientY: number }) => {
    const r = sectionRef.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const interactive = (t: EventTarget | null) =>
    t instanceof Element && !!t.closest("a,button,input,[role=radio],[role=radiogroup]")

  const onMove = (e: React.PointerEvent) => {
    const s = m.current
    if (!reducedMotion()) {
      s.ca = clamp(s.ca + e.movementX * 0.09, -6, 6)
      s.cay = clamp(s.cay + e.movementY * 0.05, -3, 3)
    }
    if (e.pointerType !== "mouse" && !pressed) return
    const p = local(e)
    aim(p.x, p.y, pressed ? "park" : "follow", 2500)
  }

  const describe = () => {
    const s = m.current
    const g = geo.current
    return `Loupe at ${Math.round((s.tx / Math.max(g.w, 1)) * 100)}% across, ${Math.round((s.ty / Math.max(g.h, 1)) * 100)}% down`
  }

  const onKey = (e: React.KeyboardEvent) => {
    const big = e.shiftKey ? 3 : 1
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-24 * big, 0],
      ArrowRight: [24 * big, 0],
      ArrowUp: [0, -24 * big],
      ArrowDown: [0, 24 * big],
    }
    const s = m.current
    if (e.key in d) {
      e.preventDefault()
      aim(s.tx + d[e.key][0], s.ty + d[e.key][1], "park", 1e9)
    } else if (e.key === "Home" || e.key === "Escape") {
      e.preventDefault()
      s.mode = "idle"
      if (!tap.current.running) {
        const p = drift(s.idleT)
        aim(p.x, p.y, "idle")
      }
    } else return
    setWhere(describe())
  }

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden"
      onPointerMove={onMove}
      onPointerLeave={(e) => {
        const s = m.current
        if (s.mode === "follow") s.mode = "idle"
        if (e.pointerType === "mouse") setPressed(false)
      }}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button === 0 && !interactive(e.target)) setPressed(true)
      }}
      onPointerUp={() => setPressed(false)}
      onClick={(e) => {
        // Touch: tap anywhere on the hero to set the loupe down there.
        if (interactive(e.target) || (e.nativeEvent as PointerEvent).pointerType === "mouse") return
        const p = local(e)
        aim(p.x, p.y, "park", 5000)
      }}
    >
      <ChannelFilters id={uid} />
      <PatternWaves mark={mark} tap={tap} className="absolute inset-0 -z-10 size-full" />
      <div data-main-copy="">
        <HeroCopy mark={mark} onMark={setMark} caRefs={caRefs} />
      </div>

      {size.w > 0 && (
        <div
          ref={lensRef}
          role="group"
          tabIndex={0}
          aria-roledescription="movable loupe"
          aria-label="Prism loupe over the headline. Use the arrow keys to move it (Shift for larger steps), Escape to let it drift. It reveals the printer's marks hidden in the headline."
          onKeyDown={onKey}
          onBlur={() => {
            const s = m.current
            if (s.mode === "park") s.parkUntil = performance.now() + 2500
          }}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse") return
            e.currentTarget.setPointerCapture(e.pointerId)
            setPressed(true)
            const p = local(e)
            aim(p.x, p.y, "park", 4000)
          }}
          onPointerMove={(e) => {
            if (!pressed || e.pointerType === "mouse") return
            e.stopPropagation()
            const p = local(e)
            aim(p.x, p.y, "park", 4000)
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
            setPressed(false)
          }}
          onPointerCancel={() => setPressed(false)}
          className={`pointer-events-none absolute left-0 top-0 z-20 touch-none rounded-full will-change-transform [@media(pointer:coarse)]:pointer-events-auto ${FOCUS}`}
          style={{ width: D, height: D, scale: pressed ? "1.12" : "1", transition: PRESS }}
        >
          {/* Caustic: the light the glass throws onto the paper, fringed with spectrum. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[-5%] rounded-full mix-blend-multiply will-change-transform"
            style={{
              background: SPECTRUM,
              opacity: 0.45,
              transform: "translate(7%, 10%)",
              mask: "radial-gradient(closest-side, transparent 72%, #000 86%, transparent 100%)",
              WebkitMask: "radial-gradient(closest-side, transparent 72%, #000 86%, transparent 100%)",
            }}
          />
          <div ref={bodyRef} aria-hidden="true" className="relative size-full rounded-full">
            {/* The drop shadow lives on its own layer so the frame loop never re-rasters its blur. */}
            <div className={`absolute inset-0 rounded-full will-change-transform ${LENS_SHADOW}`} />
            <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
              {CHANNELS.map((c, i) => (
                <div
                  key={c}
                  className="absolute inset-0 overflow-hidden bg-card"
                  style={{ filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}
                >
                  <canvas
                    ref={(el) => {
                      tap.current.canvases[i] = el
                    }}
                    width={Math.round(D * dpr)}
                    height={Math.round(D * dpr)}
                    className="absolute inset-0 size-full"
                  />
                  <div
                    ref={(el) => {
                      layerRefs.current[i] = el
                    }}
                    className="absolute left-0 top-0 z-[1]"
                    style={{ width: size.w, height: size.h }}
                  >
                    <HeroCopy mark={mark} detail />
                  </div>
                </div>
              ))}
            </div>
            <LensRim ring={0.9} width={3} />
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-full mt-3 max-sm:hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-card/90 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground shadow-[0_6px_14px_-8px_rgb(22_20_15/0.5)]"
          >
            ×{HERO_MAG} loupe · <span className="[@media(pointer:coarse)]:hidden">hover</span>
            <span className="hidden [@media(pointer:coarse)]:inline">drag</span>
          </span>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {where}
      </p>
    </section>
  )
}

const CLIENTS: { name: string; cls: string; style?: React.CSSProperties }[] = [
  { name: "Northwind", cls: "font-semibold uppercase tracking-[0.18em] text-[15px]" },
  { name: "kōbō", cls: "text-[26px] font-semibold tracking-[-0.06em]" },
  { name: "OSLO OPERA", cls: "font-medium tracking-[0.32em] text-[13px]" },
  { name: "Fieldnotes", cls: "halo-serif text-[26px]", style: { fontWeight: 600 } },
  { name: "lumière", cls: "text-[24px] font-medium tracking-[-0.04em]" },
  { name: "Pantry & Co", cls: "halo-serif italic text-[24px]", style: { fontWeight: 300 } },
  { name: "MERIDIAN", cls: "font-semibold tracking-[0.1em] text-[16px]" },
  { name: "Atelier Brun", cls: "halo-serif text-[24px]", style: { fontWeight: 400 } },
]

function Clients() {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-16 pr-16">
      {CLIENTS.map((c) => (
        <li key={c.name} className={`whitespace-nowrap text-foreground/70 ${c.cls}`} style={c.style}>
          {c.name}
        </li>
      ))}
    </ul>
  )
  return (
    <section aria-label="Clients" className="border-y border-border bg-card/60">
      <div className="mx-auto flex max-w-[1360px] items-center gap-8 px-5 py-7 sm:px-8">
        <p className={`${LABEL} hidden shrink-0 md:block`}>
          Trusted by <span className="tabular-nums">60+</span> teams
        </p>
        <div className="relative flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
          <div className="halo-marquee flex">
            {row(false)}
            {row(true)}
          </div>
        </div>
      </div>
    </section>
  )
}

function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="mx-auto max-w-[1360px] scroll-mt-24 px-5 py-24 sm:px-8 lg:py-32">
      <SectionHead n="01" title="Selected work" aside="2023 — 2025" />
      <div className="mt-10 grid gap-6 lg:grid-cols-12 lg:items-end">
        <h2
          id="work-title"
          className="halo-reveal halo-serif text-[clamp(2.75rem,6.4vw,6rem)] leading-[0.92] tracking-[-0.035em] lg:col-span-7"
          style={{ fontWeight: 340 }}
        >
          Six recent <em className="italic text-primary">obsessions</em>.
        </h2>
        <p className="halo-reveal max-w-md text-[16px] leading-relaxed text-foreground/75 lg:col-span-4 lg:col-start-9" style={{ "--d": "120ms" } as React.CSSProperties}>
          Every project leaves a printed proof on the studio wall. Run the loupe across the chips — the credits
          are set in 5.5-point type, the way we sign our work.
        </p>
      </div>
      <div className="halo-reveal mt-12" style={{ "--d": "80ms" } as React.CSSProperties}>
        <WorkIndex />
      </div>
    </section>
  )
}

const SERVICES = [
  ["Brand identity", "Naming, marks, type systems, voice."],
  ["Digital product", "Websites and apps with a point of view."],
  ["Motion & film", "Launch films, idents, living logos."],
  ["Editorial", "Books, journals, reports that get kept."],
] as const

function Services() {
  return (
    <section
      id="services"
      aria-labelledby="services-title"
      className="scroll-mt-24 bg-[linear-gradient(180deg,transparent,rgb(233_228_216/0.55)_20%,rgb(233_228_216/0.55)_80%,transparent)]"
    >
      <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:py-32">
        <SectionHead n="02" title="Services" aside="Three ways in" />
        <div className="mt-10 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2
              id="services-title"
              className="halo-reveal halo-serif text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.92] tracking-[-0.035em]"
              style={{ fontWeight: 340 }}
            >
              Small team, <em className="italic">whole</em> picture.
            </h2>
            <p className="mt-6 max-w-lg text-[16px] leading-relaxed text-foreground/75">
              Strategy, design and build sit at one table. Pick the shape of engagement that fits — the lens shows
              what it costs before you ask.
            </p>
            <ul className="halo-reveal mt-10 grid gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2" style={{ "--d": "120ms" } as React.CSSProperties}>
              {SERVICES.map(([t, d], i) => (
                <li key={t} className="bg-background p-6">
                  <span className="text-[11px] tabular-nums text-primary">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="halo-serif mt-3 text-[26px] leading-tight tracking-[-0.02em]" style={{ fontWeight: 400 }}>
                    {t}
                  </h3>
                  <p className="mt-1.5 text-[14px] text-muted-foreground">{d}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="halo-reveal lg:col-span-5 lg:col-start-8" style={{ "--d": "160ms" } as React.CSSProperties}>
            <EngagementSelector />
          </div>
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  ["Listen", "Week 0–1", "Interviews, archives, a long walk around the problem. We leave with one sentence."],
  ["Frame", "Week 1–3", "Three directions, pinned to the wall and argued over. One survives, sharper."],
  ["Make", "Week 3–9", "Design and build in the same room. Weekly crits, nothing hidden in a deck."],
  ["Launch", "Week 9+", "Ship on a date, hand over the system, stay on call for the first season."],
] as const

function Process() {
  return (
    <section id="process" aria-labelledby="process-title" className="mx-auto max-w-[1360px] scroll-mt-24 px-5 py-24 sm:px-8 lg:py-32">
      <SectionHead n="03" title="Process" aside="Four movements" />
      <h2
        id="process-title"
        className="halo-reveal halo-serif mt-10 max-w-4xl text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.92] tracking-[-0.035em]"
        style={{ fontWeight: 340 }}
      >
        Slow to <em className="italic">decide</em>, quick to <em className="italic text-primary">ship</em>.
      </h2>
      <PrismSpectrum className="-mx-2 mt-12 sm:mx-0 lg:mt-16" />
      <ol className="relative mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        <span aria-hidden="true" className="absolute left-0 right-0 top-[7px] hidden h-px bg-border lg:block" />
        {STEPS.map(([t, w, d], i) => (
          <li key={t} className="halo-reveal relative" style={{ "--d": `${i * 110}ms` } as React.CSSProperties}>
            <span
              aria-hidden="true"
              className="relative block size-[15px] rounded-full border-2 bg-background"
              style={{
                borderColor: [VERMILION, APRICOT, LILAC, ULTRAMARINE][i],
                background: i === 2 ? [VERMILION, APRICOT, LILAC, ULTRAMARINE][i] : undefined,
                boxShadow: `0 0 0 6px ${["rgb(255 79 31 / .14)", "rgb(255 178 122 / .22)", "rgb(183 166 255 / .25)", "rgb(47 75 255 / .14)"][i]}`,
              }}
            />
            <div className="mt-6 flex items-baseline justify-between gap-4">
              <span className="halo-serif text-[64px] italic leading-none tracking-[-0.04em] text-foreground/90" style={{ fontWeight: 300 }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-[11px] uppercase tracking-[0.2em] tabular-nums text-muted-foreground">{w}</span>
            </div>
            <h3 className="mt-4 text-[20px] font-semibold tracking-[-0.01em]">{t}</h3>
            <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-foreground/70">{d}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

const NUMBERS = [
  ["Awards", "38", "incl. 11 Awwwards SOTD"],
  ["Launches", "140+", "since 2014"],
  ["Repeat clients", "72%", "come back within a year"],
  ["People", "9", "two cities, one table"],
] as const

const AWARDS = [
  ["2025", "Awwwards", "Site of the Day", "Northwind Atlas"],
  ["2025", "FWA", "FWA of the Day", "Kobo Ceramics"],
  ["2024", "D&AD", "Wood Pencil — Motion", "Season ’26"],
  ["2024", "Type Directors Club", "Certificate of Excellence", "Fieldnotes"],
  ["2023", "Red Dot", "Best of the Best", "Lumière"],
] as const

function Recognition() {
  return (
    <section id="recognition" aria-labelledby="rec-title" className="mx-auto max-w-[1360px] scroll-mt-24 px-5 pb-24 sm:px-8 lg:pb-32">
      <SectionHead n="04" title="Recognition" aside="Studio in numbers" />
      <h2 id="rec-title" className="sr-only">
        Recognition and studio numbers
      </h2>
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {NUMBERS.map(([l, v, s], i) => (
          <div key={l} className={`halo-reveal ${PLATE} p-5 sm:p-6`} style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
            <span className={LABEL}>{l}</span>
            <div className="mt-6 text-[clamp(2.6rem,5vw,4.25rem)] font-semibold leading-none tracking-[-0.04em] tabular-nums">{v}</div>
            <p className="mt-2 text-[13px] text-muted-foreground">{s}</p>
          </div>
        ))}
      </div>
      <table className="halo-reveal mt-12 w-full text-left text-[15px]">
        <caption className="sr-only">Selected awards</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Year</th>
            <th scope="col">Organisation</th>
            <th scope="col">Award</th>
            <th scope="col">Project</th>
          </tr>
        </thead>
        <tbody>
          {AWARDS.map(([y, o, a, p]) => (
            <tr key={a + p} className="border-t border-border last:border-b">
              <td className="py-4 pr-4 tabular-nums text-muted-foreground">{y}</td>
              <td className="py-4 pr-4 font-medium">{o}</td>
              <td className="hidden py-4 pr-4 text-foreground/75 sm:table-cell">{a}</td>
              <td className="halo-serif py-4 text-right text-[18px] italic">{p}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function Testimonial() {
  return (
    <section aria-label="Testimonial" className="border-y border-border bg-card/70">
      <figure className="mx-auto max-w-[1100px] px-5 py-24 text-center sm:px-8 lg:py-32">
        {/* The quote mark printed slightly off-register: ultramarine and vermilion plates. */}
        <span aria-hidden="true" className="halo-serif relative mx-auto block w-fit text-[120px] leading-[0.5]">
          <span className="absolute left-[3px] top-[2px] mix-blend-multiply" style={{ color: ULTRAMARINE, opacity: 0.55 }}>
            “
          </span>
          <span className="relative mix-blend-multiply text-primary">“</span>
        </span>
        <blockquote
          className="halo-reveal halo-serif mt-6 text-[clamp(1.9rem,4vw,3.4rem)] leading-[1.12] tracking-[-0.025em]"
          style={{ fontWeight: 330 }}
        >
          Halo gave us a name we’d never have found and a system our own team <em className="italic">actually enjoys</em>{" "}
          using. Bookings doubled the season we launched.
        </blockquote>
        <figcaption className="mt-10 flex items-center justify-center gap-4">
          <span
            aria-hidden="true"
            className="grid size-12 place-items-center rounded-full text-[15px] font-semibold text-white"
            style={{ background: `radial-gradient(circle at 30% 30%, ${APRICOT}, ${VERMILION} 55%, #7a1d05)` }}
          >
            IH
          </span>
          <span className="text-left">
            <span className="block font-semibold">Ingrid Halvorsen</span>
            <span className="block text-[14px] text-muted-foreground">Marketing Director, Oslo Opera House</span>
          </span>
        </figcaption>
      </figure>
    </section>
  )
}

const BUDGETS = ["< €20k", "€20–60k", "€60k +"]

function Contact() {
  const [status, setStatus] = React.useState("")
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const email = String(data.get("email") ?? "")
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setStatus("Please add an email address so we can write back.")
      return
    }
    setStatus(`Thank you${data.get("name") ? `, ${data.get("name")}` : ""} — we reply within two working days.`)
    e.currentTarget.reset()
  }
  return (
    <section id="contact" aria-labelledby="contact-title" className="scroll-mt-24 px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="relative isolate overflow-hidden rounded-[32px] sm:rounded-[44px]">
        <GradientWaves className="absolute inset-0 -z-10" />
        <div className="mx-auto grid max-w-[1320px] gap-10 px-5 pb-6 pt-16 sm:px-10 sm:pt-20 lg:min-h-[880px] lg:grid-cols-12 lg:pb-12">
          <div className="lg:col-span-8">
            <div className="flex items-baseline gap-3 border-t border-white/60 pt-4 text-[11px] uppercase tracking-[0.2em] text-white">
              <span className="tabular-nums">05</span>
              <span aria-hidden="true">—</span>
              <span>Contact</span>
            </div>
            <h2
              id="contact-title"
              className="halo-reveal halo-serif mt-8 text-[clamp(3.2rem,9vw,8.6rem)] leading-[0.88] tracking-[-0.045em] text-white"
              style={{ fontWeight: 330 }}
            >
              Let’s make
              <br />
              something <em className="halo-spectral italic">luminous</em>.
            </h2>
            <a
              href="mailto:hello@halo.studio"
              className={`halo-serif mt-8 inline-block text-[clamp(1.6rem,3.2vw,2.6rem)] italic text-white underline decoration-white/40 decoration-1 underline-offset-[10px] transition-colors hover:decoration-white ${FOCUS} focus-visible:outline-white`}
              style={{ fontWeight: 340 }}
            >
              hello@halo.studio <span aria-hidden="true">→</span>
            </a>
          </div>
          <form
            onSubmit={submit}
            aria-labelledby="brief-title"
            noValidate
            className={`halo-reveal self-end ${PLATE} bg-card/95 p-5 backdrop-blur-md sm:p-7 lg:col-span-5 lg:col-start-8`}
          >
            <div className="flex items-baseline justify-between">
              <h3 id="brief-title" className={LABEL}>
                Project brief
              </h3>
              <span className="text-[11px] tabular-nums text-muted-foreground">Reply &lt; 48 h</span>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[12px] text-muted-foreground">Name</span>
                <input
                  name="name"
                  autoComplete="name"
                  className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                  placeholder="Ada Lovelace"
                />
              </label>
              <label className="block">
                <span className="text-[12px] text-muted-foreground">Email</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                  placeholder="ada@studio.com"
                />
              </label>
            </div>
            <fieldset className="mt-4">
              <legend className="text-[12px] text-muted-foreground">Budget</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {BUDGETS.map((b, i) => (
                  <label
                    key={b}
                    className="cursor-pointer rounded-full border border-border px-3.5 py-2 text-[13px] tabular-nums transition-colors has-[:checked]:border-foreground has-[:checked]:bg-foreground has-[:checked]:text-background has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring"
                  >
                    <input type="radio" name="budget" value={b} defaultChecked={i === 1} className="sr-only" />
                    {b}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-[12px] text-muted-foreground" aria-live="polite">
                {status || "Lisbon · Brooklyn · remote"}
              </p>
              <button
                type="submit"
                className={`shrink-0 rounded-full bg-primary px-5 py-3 text-[14px] font-medium text-primary-foreground shadow-[0_10px_24px_-10px_rgb(255_79_31/0.8)] transition-transform hover:-translate-y-0.5 ${FOCUS}`}
              >
                Start a project →
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="mx-auto max-w-[1360px] px-5 pb-10 pt-20 sm:px-8">
      <div className="grid grid-cols-2 gap-10 md:grid-cols-12">
        <div className="col-span-2 md:col-span-5">
          <Logo />
          <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-muted-foreground">
            An independent design studio. Rua da Rosa 41, Lisbon — 55 Washington St, Brooklyn.
          </p>
        </div>
        {(
          [
            ["Studio", ["Work", "Services", "Process", "Journal"]],
            ["Elsewhere", ["Instagram", "Are.na", "LinkedIn", "Read.cv"]],
            ["Contact", ["hello@halo.studio", "+351 21 000 0000", "Press kit"]],
          ] as const
        ).map(([h, items], i) => (
          <nav key={h} aria-label={h} className={`md:col-span-2 ${i === 0 ? "md:col-start-7" : ""}`}>
            <h3 className={LABEL}>{h}</h3>
            <ul className="mt-4 space-y-2 text-[14px]">
              {items.map((it) => (
                <li key={it}>
                  <a href="#top" className={`rounded hover:text-primary ${FOCUS}`}>
                    {it}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p
        aria-hidden="true"
        className="halo-reveal halo-serif mt-16 select-none text-[clamp(5rem,24vw,22rem)] italic leading-[0.8] tracking-[-0.06em] text-foreground"
        style={{ fontWeight: 300 }}
      >
        Halo<span className="text-primary">.</span>
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-[12px] text-muted-foreground">
        <span>© 2026 Halo Studio Lda. All work shown with permission.</span>
        <a href="#top" className={`rounded hover:text-foreground ${FOCUS}`}>
          Back to top ↑
        </a>
      </div>
    </footer>
  )
}

const CSS = `
.halo-serif{font-family:"Fraunces",Georgia,serif;font-optical-sizing:auto}
@keyframes halo-marquee{to{transform:translateX(-50%)}}
@keyframes halo-pulse{0%{transform:scale(1);opacity:.55}100%{transform:scale(2.8);opacity:0}}
@keyframes halo-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.halo-marquee{animation:halo-marquee 50s linear infinite}
.halo-marquee:hover{animation-play-state:paused}
.halo-pulse{animation:halo-pulse 1.8s cubic-bezier(.2,.6,.3,1) infinite}
.halo-rise{animation:halo-rise .7s cubic-bezier(.2,.7,.2,1) both}
@keyframes halo-spin{to{transform:rotate(1turn)}}
.halo-spin{animation:halo-spin 16s linear infinite}
.halo-ca *{color:inherit!important}
.halo-plate{position:relative}
.halo-plate::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1.5px;background:conic-gradient(from var(--ang,0deg) at var(--mx,50%) var(--my,50%),${VERMILION},${APRICOT},#ffe08a,#8fe3c0,#5fb4ff,${ULTRAMARINE},${LILAC},#ff5f9e,${VERMILION});-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);opacity:0;transition:opacity .5s;pointer-events:none;z-index:3}
.halo-plate::after{content:"";position:absolute;inset:0;border-radius:inherit;background:radial-gradient(300px circle at var(--mx,50%) var(--my,0%),rgb(255 222 200/.7),rgb(255 236 226/.35) 45%,rgb(255 255 255/0) 75%),radial-gradient(640px circle at var(--mx,50%) var(--my,0%),rgb(226 218 255/.45),rgb(255 255 255/0) 70%);mix-blend-mode:multiply;opacity:0;transition:opacity .5s;pointer-events:none;z-index:2}
.halo-plate:hover::before{opacity:.95}
.halo-plate:hover::after{opacity:1}
.halo-js .halo-reveal{opacity:0;transform:translateY(28px);text-shadow:-7px 0 rgb(255 59 48/.5),7px 0 rgb(10 132 255/.5);transition:opacity .8s cubic-bezier(.2,.7,.2,1) var(--d,0ms),transform 1s cubic-bezier(.2,.7,.2,1) var(--d,0ms),text-shadow 1.3s cubic-bezier(.2,.7,.2,1) var(--d,0ms)}
.halo-js .halo-reveal.is-in{opacity:1;transform:none;text-shadow:0 0 rgb(255 59 48/0),0 0 rgb(10 132 255/0)}
.halo-fan{transform-box:fill-box;transform-origin:0 50%;transition:transform 1.8s cubic-bezier(.2,.7,.2,1) .25s}
.halo-js .halo-reveal:not(.is-in) .halo-fan{transform:scaleX(0)}
.halo-spectral{background:linear-gradient(100deg,#ffd9bd 0%,${APRICOT} 22%,#ff8a66 40%,#ffc0dc 58%,#cfc3ff 76%,#ffffff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;padding-right:.08em}
.halo-root ::selection{background:${VERMILION};color:#fff}
@media (prefers-reduced-motion: reduce){.halo-marquee,.halo-pulse,.halo-rise,.halo-spin{animation:none}.halo-js .halo-reveal{opacity:1;transform:none;text-shadow:none;transition:none}.halo-fan{transition:none;transform:none!important}}
`

export function Halo() {
  const rootRef = React.useRef<HTMLDivElement>(null)

  // Scroll reveals: fade/slide in with a brief chromatic split that settles crisp.
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const els = Array.from(root.querySelectorAll<HTMLElement>(".halo-reveal"))
    if (reducedMotion() || typeof IntersectionObserver === "undefined") return
    root.classList.add("halo-js")
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.classList.add("is-in")
          io.unobserve(e.target)
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // Glass plates: the specular highlight and spectral rim follow the pointer.
  const onPlateMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return
    const el = (e.target as Element).closest?.(".halo-plate") as HTMLElement | null
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    el.style.setProperty("--mx", `${x}px`)
    el.style.setProperty("--my", `${y}px`)
    el.style.setProperty("--ang", `${Math.round((Math.atan2(y - r.height / 2, x - r.width / 2) * 180) / Math.PI)}deg`)
  }

  return (
    <div
      ref={rootRef}
      onPointerMove={onPlateMove}
      className="halo-root min-h-screen overflow-x-clip bg-background text-foreground"
      style={THEME}
    >
      <style>{CSS}</style>
      <a
        href="#work"
        className="sr-only z-[60] rounded-full bg-foreground px-4 py-2 text-background focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to work
      </a>
      <Nav />
      <main>
        <Hero />
        <Clients />
        <Work />
        <Services />
        <Process />
        <Recognition />
        <Testimonial />
        <div className="h-16 sm:h-24" aria-hidden="true" />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}

export default Halo

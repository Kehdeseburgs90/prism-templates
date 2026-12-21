"use client"

import * as React from "react"

/**
 * Resonance — a landing page for a music studio that runs in the browser.
 *
 * Dark, warm palette (near-black, charcoal plates, hot coral-magenta and
 * amber on cream type) with Syne display headlines and Space Grotesk UI.
 *
 * Sections: sticky glass nav, hero (luminous strands, huge headline, play
 * button with a live BPM / bar.beat readout, CTA), "made with Resonance"
 * artist strip, features grid, mixer console showcase, genre preset selector,
 * collaboration, pricing (Free / Pro / Studio), artist testimonial, closing
 * CTA, footer.
 *
 * Effects (all written inline, inspired by React Bits):
 * - Strands: WebGL2 ribbons of light that undulate like sound waves, with
 *   tapered ends, additive glow, a 120 BPM beat pulse when playing and a
 *   gentle bend towards the pointer. Pauses off-screen / in hidden tabs,
 *   draws a single static frame under prefers-reduced-motion, and falls back
 *   to a CSS gradient when WebGL2 is unavailable.
 * - Wake Slider: a slider drawn as a row of vertical bars. Bars near the thumb
 *   rise in a wake proportional to the drag velocity and spring back.
 *
 * Prism twists:
 * - Hero centrepiece: a large glass lens rides the strands (slow drift, beat
 *   pulse), spring-follows the pointer over the hero, drags on touch and moves
 *   with the arrow keys (role="slider"). It magnifies the headline (3 channel-
 *   filtered copies, screen-blended) and the strands (the same WebGL frame
 *   re-rendered zoomed per channel, copied into each channel layer) with RGB
 *   dispersion, a rotating spectral caustic rim and a hidden micro layer of
 *   frequency / bar annotations and a fine waveform grid.
 * - The headline has RGB-offset copies behind it that split with pointer speed
 *   and the beat, then settle crisp.
 * - Prism light motif: strands enter a glass prism and fan out into a spectrum
 *   of stems (features ornament, logo mark, CTA burst).
 * - Every card plate gets a pointer-tracked specular and a spectral conic rim on
 *   hover; sections reveal with a brief chromatic split (IntersectionObserver;
 *   disabled under prefers-reduced-motion).
 * - The Master fader is a Wake Slider whose thumb is a glass lens: it
 *   magnifies the bars with RGB dispersion and reveals a hidden micro dB scale.
 * - The genre preset control is a radiogroup with a capsule lens gliding
 *   between options; each preset's BPM and key are only legible through it.
 *   Picking a preset recolours and re-energises every Strands canvas.
 */

// ---------------------------------------------------------------------------
// Palette & shared constants
// ---------------------------------------------------------------------------

const THEME = {
  "--background": "#0c0908",
  "--foreground": "#f7ecdf",
  "--card": "#16100e",
  "--primary": "#ff4d6d",
  "--primary-foreground": "#1d0a0f",
  "--accent": "#ffb547",
  "--muted": "#221916",
  "--muted-foreground": "#a8968a",
  "--border": "#2f2521",
  "--ring": "#ff6b85",
} as React.CSSProperties

const DISPLAY: React.CSSProperties = { fontFamily: '"Syne", "Space Grotesk", sans-serif' }
const PLATE =
  "rounded-3xl border border-border bg-card shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)]"
const LABEL = "text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
const FOCUS = "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"

const STIFFNESS = 180
const DAMPING = 20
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

type Preset = {
  name: string
  bpm: number
  key: string
  swing: number
  drive: number
  reverb: number
  mood: string
  colors: [string, string, string, string]
}

const PRESETS: Preset[] = [
  {
    name: "Lo-fi",
    bpm: 78,
    key: "Ab maj",
    swing: 58,
    drive: 34,
    reverb: 62,
    mood: "Dusty keys, tape wobble, a kick that sits back in the pocket.",
    colors: ["#ffb547", "#ff8a5c", "#e65f7d", "#ffe0b8"],
  },
  {
    name: "House",
    bpm: 120,
    key: "F min",
    swing: 54,
    drive: 62,
    reverb: 44,
    mood: "Four-on-the-floor, open hats and a bassline that won't sit still.",
    colors: ["#ff4d6d", "#ffb547", "#ff2e93", "#ff7a3d"],
  },
  {
    name: "Ambient",
    bpm: 64,
    key: "D maj",
    swing: 50,
    drive: 18,
    reverb: 92,
    mood: "Slow swells, granular pads and a long, glowing tail.",
    colors: ["#b48cff", "#ff7aa8", "#ffd28a", "#7fd6c8"],
  },
  {
    name: "Drill",
    bpm: 142,
    key: "C# min",
    swing: 52,
    drive: 90,
    reverb: 24,
    mood: "Sliding 808s, stuttered hats and hard, cold edges.",
    colors: ["#ff2a3d", "#ff3db4", "#9fd4ff", "#ffb547"],
  },
]

/** Shared transport clock so every canvas pulses on the same beat. */
const TRANSPORT = { start: 0 }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smoothstep = (s: number) => s * s * (3 - 2 * s)
const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ")
const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect
const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function useWidth<T extends HTMLElement>(ref: React.RefObject<T | null>) {
  const [width, setWidth] = React.useState(0)
  React.useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return width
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

// ---------------------------------------------------------------------------
// Strands — WebGL2 ribbons of light
// ---------------------------------------------------------------------------

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uView;
uniform float uTime;
uniform float uLevel;
uniform float uPulse;
uniform float uGlow;
uniform float uGain;
uniform float uCount;
uniform float uSpan;
uniform float uOffset;
uniform vec3 uMouse;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
out vec4 outColor;

vec3 pal(float k) {
  k = clamp(k, 0.0, 1.0) * 3.0;
  if (k < 1.0) return mix(uC0, uC1, k);
  if (k < 2.0) return mix(uC1, uC2, k - 1.0);
  return mix(uC2, uC3, k - 2.0);
}

void main() {
  // uView maps this canvas onto a (possibly larger) virtual canvas: lens views zoom in.
  vec2 fc = uView.xy + gl_FragCoord.xy * uView.z;
  vec2 p = (fc - 0.5 * uRes) / uRes.y;
  float hw = 0.5 * uRes.x / uRes.y;
  float xn = p.x / hw;
  float env = pow(max(cos(clamp(xn * 0.98, -1.0, 1.0) * 1.5707963), 0.0), 0.85);
  float fade = smoothstep(0.0, 0.32, env);
  vec3 col = vec3(0.0);
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    if (fi >= uCount) break;
    float k = fi / max(uCount - 1.0, 1.0);
    float ph = fi * 1.37;
    float t = uTime;
    float y = 0.55 * sin(xn * (2.1 + 0.33 * fi) + t * (0.8 + 0.11 * fi) + ph)
            + 0.32 * sin(xn * (4.9 - 0.21 * fi) - t * (1.25 + 0.07 * fi) + ph * 2.1)
            + 0.16 * sin(xn * (10.0 + fi) + t * 2.6 + ph * 0.7) * (0.3 + uLevel);
    float amp = (0.05 + 0.17 * uLevel + 0.06 * uPulse) * uSpan;
    y = y * amp * env + (k - 0.5) * 0.07 * uSpan * env + uOffset;
    float dx = p.x - uMouse.x;
    y += clamp(uMouse.y - y, -0.14, 0.14) * 0.5 * uMouse.z * exp(-dx * dx * 9.0) * env;
    float d = abs(p.y - y);
    float w = (0.0021 + 0.0016 * uLevel + 0.0016 * uPulse) * (0.2 + 0.8 * env);
    float core = exp(-d * d / (w * w));
    float halo = pow(w * 4.0 / (d + w * 4.0), 2.0) * 0.42 * uGlow;
    float bloom = exp(-d / (0.04 + 0.06 * uGlow)) * 0.06 * uGlow;
    vec3 c = pal(k);
    col += (c * (core * 1.25 + halo + bloom) + vec3(1.0, 0.94, 0.88) * core * 0.35) * fade;
  }
  col *= uGain * (1.0 + uPulse * 0.25);
  col = 1.0 - exp(-col * 1.15);
  float a = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
  outColor = vec4(col, a);
}`

/** Everything the strands shader needs for one frame (shared by the hero and its lens views). */
type StrandsFrame = {
  time: number
  level: number
  pulse: number
  glow: number
  gain: number
  count: number
  span: number
  offset: number
  mouse: number[]
  colors: number[][]
}

type StrandsRenderer = {
  /**
   * Draw `f` as seen on a virtual canvas of `res` px; `view` = [offsetX, offsetY, scale] (GL px).
   * `pass` 0/1/2 writes only the R/G/B channel (pass 0 clears) — used for lens dispersion.
   */
  render: (f: StrandsFrame, res: [number, number], view?: [number, number, number], pass?: number) => void
  destroy: () => void
}

function createStrandsRenderer(canvas: HTMLCanvasElement): StrandsRenderer | null {
  let gl: WebGL2RenderingContext | null = null
  try {
    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false })
  } catch {
    gl = null
  }
  if (!gl) return null
  const g = gl
  const compile = (type: number, src: string) => {
    const sh = g.createShader(type)!
    g.shaderSource(sh, src)
    g.compileShader(sh)
    return g.getShaderParameter(sh, g.COMPILE_STATUS) ? sh : null
  }
  const vs = compile(g.VERTEX_SHADER, VERT)
  const fs = compile(g.FRAGMENT_SHADER, FRAG)
  const prog = g.createProgram()
  if (!vs || !fs || !prog) return null
  g.attachShader(prog, vs)
  g.attachShader(prog, fs)
  g.linkProgram(prog)
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) return null
  const vao = g.createVertexArray()
  const buf = g.createBuffer()
  g.bindVertexArray(vao)
  g.bindBuffer(g.ARRAY_BUFFER, buf)
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
  const loc = g.getAttribLocation(prog, "aPos")
  g.enableVertexAttribArray(loc)
  g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0)
  const u = (n: string) => g.getUniformLocation(prog, n)
  const U = {
    res: u("uRes"), view: u("uView"), time: u("uTime"), level: u("uLevel"), pulse: u("uPulse"), glow: u("uGlow"),
    gain: u("uGain"), count: u("uCount"), span: u("uSpan"), offset: u("uOffset"), mouse: u("uMouse"),
    c: [u("uC0"), u("uC1"), u("uC2"), u("uC3")],
  }
  return {
    render(f, res, view = [0, 0, 1], pass) {
      g.viewport(0, 0, canvas.width, canvas.height)
      if (!pass) {
        g.colorMask(true, true, true, true)
        g.clearColor(0, 0, 0, 0)
        g.clear(g.COLOR_BUFFER_BIT)
      }
      if (pass !== undefined) {
        // Each pass adds one colour channel; alpha keeps the max coverage.
        g.enable(g.BLEND)
        g.blendEquationSeparate(g.FUNC_ADD, g.MAX)
        g.blendFuncSeparate(g.ONE, g.ONE, g.ONE, g.ONE)
        g.colorMask(pass === 0, pass === 1, pass === 2, true)
      } else g.disable(g.BLEND)
      g.useProgram(prog)
      g.bindVertexArray(vao)
      g.uniform2f(U.res, res[0], res[1])
      g.uniform3f(U.view, view[0], view[1], view[2])
      g.uniform1f(U.time, f.time)
      g.uniform1f(U.level, f.level)
      g.uniform1f(U.pulse, f.pulse)
      g.uniform1f(U.glow, f.glow)
      g.uniform1f(U.gain, f.gain)
      g.uniform1f(U.count, f.count)
      g.uniform1f(U.span, f.span)
      g.uniform1f(U.offset, f.offset)
      g.uniform3f(U.mouse, f.mouse[0], f.mouse[1], f.mouse[2])
      f.colors.forEach((c, i) => g.uniform3f(U.c[i], c[0], c[1], c[2]))
      g.drawArrays(g.TRIANGLES, 0, 3)
    },
    destroy() {
      g.deleteBuffer(buf)
      g.deleteVertexArray(vao)
      g.deleteProgram(prog)
      g.deleteShader(vs)
      g.deleteShader(fs)
    },
  }
}

type StrandsProps = {
  palette: readonly string[]
  energy: number
  glow: number
  gain: number
  bpm: number
  playing: boolean
  count?: number
  span?: number
  offset?: number
  className?: string
  /** Render scale on top of the (capped) device pixel ratio. */
  resolution?: number
  /**
   * External drive: the owner calls `frame()` from its own rAF and can re-render
   * the same frame elsewhere (the hero lens). No internal loop.
   */
  driver?: React.MutableRefObject<StrandsDriver | null>
  /** Driven mode only: props changed / canvas resized while the owner may be idle. */
  onInvalidate?: () => void
}

type StrandsDriver = {
  /** Advance + draw; returns the frame so it can be re-rendered through a lens. */
  frame: (dt: number, snap: boolean) => StrandsFrame
  /** Backing size of the main canvas in GL px. */
  res: () => [number, number]
  /** Bend the strands towards a point given in canvas CSS pixels. */
  attract: (x: number, y: number, strength: number) => void
}

function Strands(props: StrandsProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const live = React.useRef(props)
  live.current = props
  const redraw = React.useRef<(() => void) | null>(null)
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const renderer = createStrandsRenderer(canvas)
    if (!renderer) return setFailed(true)

    const reduce = reducedMotion()
    const st = {
      time: 7.3,
      level: live.current.energy / 100,
      play: 0,
      glow: live.current.glow / 100,
      gain: live.current.gain,
      colors: live.current.palette.map(hexToRgb) as number[][],
      mouse: [0, 0, 0] as number[],
      mt: [0, 0, 0] as number[],
      raf: 0,
      last: 0,
      onscreen: true,
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * (live.current.resolution ?? 1)
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr))
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
    }

    const draw = (dt: number, snap: boolean): StrandsFrame => {
      const p = live.current
      const k = (rate: number) => (snap ? 1 : 1 - Math.exp(-dt * rate))
      st.play += ((p.playing ? 1 : 0) - st.play) * k(4)
      const energy = p.energy / 100
      st.level += (energy * (0.55 + 0.45 * st.play) - st.level) * k(3)
      st.glow += (0.35 + (p.glow / 100) * 1.4 - st.glow) * k(3)
      st.gain += (p.gain - st.gain) * k(5)
      const target = p.palette.map(hexToRgb)
      st.colors = st.colors.map((c, i) => c.map((v, j) => v + (target[i][j] - v) * k(2.5)))
      for (let i = 0; i < 3; i++) st.mouse[i] += (st.mt[i] - st.mouse[i]) * k(5)
      let pulse = 0
      if (st.play > 0.01 && !reduce) {
        const beats = ((performance.now() - TRANSPORT.start) / 1000) * (p.bpm / 60)
        const ph = beats - Math.floor(beats)
        pulse = Math.exp(-ph * 6) * st.play
      }
      st.time += dt * (0.45 + 0.4 * (p.bpm / 120)) * (0.6 + 0.9 * st.level + 0.5 * st.play)
      resize()
      const f: StrandsFrame = {
        time: st.time, level: st.level, pulse, glow: st.glow, gain: st.gain, count: p.count ?? 7,
        span: p.span ?? 1, offset: p.offset ?? 0, mouse: st.mouse, colors: st.colors,
      }
      renderer.render(f, [canvas.width, canvas.height])
      return f
    }

    const driver = live.current.driver
    if (driver) {
      driver.current = {
        frame: draw,
        res: () => [canvas.width, canvas.height],
        attract: (x, y, strength) => {
          const h = Math.max(canvas.clientHeight, 1)
          st.mt[0] = (x - canvas.clientWidth / 2) / h
          st.mt[1] = (h / 2 - y) / h
          st.mt[2] = strength
        },
      }
      redraw.current = () => live.current.onInvalidate?.()
      const dro = new ResizeObserver(() => live.current.onInvalidate?.())
      dro.observe(canvas)
      return () => {
        dro.disconnect()
        driver.current = null
        redraw.current = null
        renderer.destroy()
      }
    }

    const tick = (now: number) => {
      const dt = Math.min((now - st.last) / 1000, 1 / 20)
      st.last = now
      draw(dt, false)
      st.raf = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(st.raf)
      st.raf = 0
    }
    const start = () => {
      if (reduce || st.raf || !st.onscreen || document.hidden) return
      st.last = performance.now()
      st.raf = requestAnimationFrame(tick)
    }
    redraw.current = () => {
      if (!st.raf) draw(0, true)
    }

    draw(0, true)
    start()

    const io = new IntersectionObserver(([e]) => {
      st.onscreen = e.isIntersecting
      if (st.onscreen) start()
      else stop()
    })
    io.observe(canvas)
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener("visibilitychange", onVis)
    const ro = new ResizeObserver(() => {
      if (!st.raf) draw(0, true)
    })
    ro.observe(canvas)
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      st.mt[0] = (e.clientX - r.left - r.width / 2) / Math.max(r.height, 1)
      st.mt[1] = (r.height / 2 - (e.clientY - r.top)) / Math.max(r.height, 1)
      st.mt[2] = inside && e.pointerType !== "touch" ? 1 : 0
    }
    const onLeave = () => (st.mt[2] = 0)
    window.addEventListener("pointermove", onMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)

    return () => {
      stop()
      redraw.current = null
      io.disconnect()
      ro.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      renderer.destroy()
    }
  }, [])


  const { palette, energy, glow, gain, bpm, playing } = props
  React.useEffect(() => {
    redraw.current?.()
  }, [palette, energy, glow, gain, bpm, playing])

  if (failed) {
    return (
      <div
        aria-hidden="true"
        className={cn("absolute inset-0", props.className)}
        style={{
          background: `radial-gradient(60% 18% at 50% 50%, ${palette[0]}66, transparent 70%), radial-gradient(40% 10% at 40% 54%, ${palette[2]}55, transparent 70%), radial-gradient(45% 12% at 62% 46%, ${palette[1]}55, transparent 70%)`,
        }}
      />
    )
  }
  return <canvas ref={canvasRef} aria-hidden="true" className={cn("absolute inset-0 size-full", props.className)} />
}

// ---------------------------------------------------------------------------
// Wake Slider (+ optional Prism lens thumb)
// ---------------------------------------------------------------------------

type WakeSliderProps = {
  label: string
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step: number
  format: (v: number) => string
  /** Short format for micro / major tick labels. */
  tickFormat?: (v: number) => string
  bars?: number
  lens?: boolean
  hint?: string
  magnification?: number
  dispersion?: number
}

const BAR_SPRING = { k: 320, c: 15 }

type WakeLayout = {
  height: number
  barTop: number
  base: number
  inset: number
  rest: number
  D: number
  lensY: number
}
const LENS_LAYOUT: WakeLayout = { height: 184, barTop: 52, base: 112, inset: 48, rest: 22, D: 72, lensY: 120 }
const ROW_LAYOUT: WakeLayout = { height: 116, barTop: 46, base: 96, inset: 20, rest: 18, D: 0, lensY: 0 }

type WakeSceneProps = {
  width: number
  bars: number
  layout: WakeLayout
  label: string
  display: string
  hint?: string
  min: number
  max: number
  lens: boolean
  tickFormat: (v: number) => string
  detail?: boolean
}

const WakeScene = React.memo(function WakeScene({
  width, bars, layout, label, display, hint, min, max, lens, tickFormat, detail,
}: WakeSceneProps) {
  const { inset, barTop, base, rest } = layout
  const track = Math.max(1, width - inset * 2)
  const slot = track / bars
  const gap = Math.max(2, Math.min(5, slot * 0.32))
  const range = max - min || 1
  const fine = 40
  const marks = 5
  return (
    <div className={detail ? "absolute inset-0 bg-card" : "absolute inset-0 rounded-3xl bg-card"}>
      <div className="absolute inset-x-5 top-4 flex items-baseline justify-between gap-3">
        <span className={LABEL}>{label}</span>
        <span className="flex items-baseline gap-2">
          {hint && <span className="hidden text-xs text-muted-foreground sm:inline">{hint}</span>}
          <span className="text-lg font-semibold tabular-nums tracking-tight text-foreground">{display}</span>
        </span>
      </div>
      {Array.from({ length: bars }, (_, i) => {
        const t = i / Math.max(bars - 1, 1)
        const col = `color-mix(in oklab, var(--accent) ${Math.round((1 - t) * 100)}%, var(--primary))`
        return (
          <span
            key={i}
            data-wbar={i}
            className="absolute rounded-[3px] bg-foreground/10 data-[on=true]:bg-[var(--c)]"
            style={{
              left: inset + i * slot + gap / 2,
              width: Math.max(slot - gap, 1),
              bottom: layout.height - base,
              height: rest,
              ["--c" as string]: col,
            }}
          >
            <span
              data-wcap=""
              className="absolute inset-x-0 top-0 h-[3px] rounded-full bg-foreground opacity-0 shadow-[0_0_10px_2px_var(--accent)]"
            />
          </span>
        )
      })}
      {lens && (
        <>
          <div className="absolute h-px bg-border" style={{ left: inset, width: track, top: base + 4 }} />
          {Array.from({ length: fine + 1 }, (_, i) => {
            const major = i % (fine / (marks - 1)) === 0
            return (
              <div
                key={i}
                className={cn("absolute w-px", major ? "bg-foreground/50" : "bg-muted-foreground/35")}
                style={{ left: inset + (track * i) / fine, top: base + 7, height: major ? 7 : 4 }}
              />
            )
          })}
          {detail &&
            Array.from({ length: fine + 1 }, (_, i) =>
              i % (track / fine < 16 ? 2 : 1) === 0 ? (
                <span
                  key={i}
                  className="absolute -translate-x-1/2 whitespace-nowrap tabular-nums text-accent"
                  style={{ left: inset + (track * i) / fine, top: base + 15, fontSize: 5.5, lineHeight: 1 }}
                >
                  {tickFormat(min + (range * i) / fine)}
                </span>
              ) : null,
            )}
          {Array.from({ length: marks }, (_, i) => (
            <span
              key={i}
              className="absolute -translate-x-1/2 whitespace-nowrap text-[11px] tabular-nums text-muted-foreground"
              style={{ left: inset + (track * i) / (marks - 1), top: base + 34 }}
            >
              {tickFormat(min + (range * i) / (marks - 1))}
            </span>
          ))}
          {detail && (
            <span
              className="absolute whitespace-nowrap uppercase tracking-[0.2em] text-accent/80"
              style={{ left: inset, top: barTop - 9, fontSize: 5.5, lineHeight: 1 }}
            >
              true peak · −1.0 dBTP ceiling · LUFS-I −14.2 · 48 kHz / 24-bit
            </span>
          )}
        </>
      )}
      {!lens && (
        <div
          data-wthumb=""
          className="absolute left-0 w-[3px] rounded-full bg-foreground shadow-[0_0_12px_2px_rgb(255_77_109/0.55)]"
          style={{ top: barTop - 6, height: base - barTop + 12 }}
        />
      )}
    </div>
  )
})

function WakeSlider({
  label, value, onChange, min, max, step, format, tickFormat, bars = 40, lens = false, hint,
  magnification = 1.55, dispersion = 0.5,
}: WakeSliderProps) {
  const layout = lens ? LENS_LAYOUT : ROW_LAYOUT
  const { inset, D, lensY, height } = layout
  const uid = React.useId().replace(/[^\w-]/g, "")
  const rootRef = React.useRef<HTMLDivElement>(null)
  const lensRef = React.useRef<HTMLDivElement>(null)
  const width = useWidth(rootRef)
  const [active, setActive] = React.useState(false)
  const activeRef = React.useRef(false)
  const range = max - min || 1
  const decimals = (String(step).split(".")[1] ?? "").length
  const snap = (v: number) => Number(clamp(min + Math.round((v - min) / step) * step, min, max).toFixed(decimals))
  const valueRef = React.useRef(value)
  valueRef.current = value
  const track = Math.max(1, width - inset * 2)
  const t = (value - min) / range

  const sim = React.useRef({
    pos: t, vel: 0, target: t, raf: 0, last: 0,
    h: new Float32Array(bars), hv: new Float32Array(bars),
  })

  const paint = () => {
    const root = rootRef.current
    if (!root || !width) return
    const s = sim.current
    const maxH = layout.base - layout.barTop
    const pos = clamp(s.pos, 0, 1)
    root.querySelectorAll<HTMLElement>("[data-wbar]").forEach((el) => {
      const i = Number(el.dataset.wbar)
      const on = (i + 0.5) / bars <= pos + 1e-6 ? "true" : "false"
      if (el.dataset.on !== on) el.dataset.on = on
      const lift = clamp(s.h[i], -0.15, 1.2)
      el.style.height = `${Math.max(3, layout.rest + lift * (maxH - layout.rest))}px`
      const cap = el.firstElementChild as HTMLElement | null
      if (cap) cap.style.opacity = String(clamp(lift * 1.4, 0, 1))
    })
    const cx = inset + clamp(s.pos, -0.03, 1.03) * track
    const thumb = root.querySelector<HTMLElement>("[data-wthumb]")
    if (thumb) thumb.style.transform = `translateX(${cx - 1.5}px)`
    const el = lensRef.current
    if (el) {
      const speed = Math.min(Math.abs(s.vel), 4)
      const stretch = Math.min(speed * 0.07, 0.22)
      const spread = clamp(dispersion, 0, 1) * 0.1 + speed * 0.02
      el.style.transform = `translate(${cx - D / 2}px, ${lensY - D / 2}px)`
      const body = el.firstElementChild as HTMLElement | null
      if (body) body.style.transform = `scale(${1 + stretch}, ${1 - stretch * 0.55})`
      el.querySelectorAll<HTMLElement>("[data-prism-layer]").forEach((layer, i) => {
        layer.style.transformOrigin = `${cx}px ${lensY}px`
        layer.style.transform = `translate(${D / 2 - cx}px, ${D / 2 - lensY}px) scale(${magnification * (1 + (i - 1) * spread)})`
      })
    }
  }
  const paintRef = React.useRef(paint)
  paintRef.current = paint
  useIsoLayoutEffect(() => paintRef.current())

  React.useEffect(() => {
    const s = sim.current
    s.target = t
    const settle = () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      s.pos = s.target
      s.vel = 0
      s.h.fill(0)
      s.hv.fill(0)
      paintRef.current()
    }
    if (reducedMotion()) return settle()
    if (!s.raf) {
      const tick = (now: number) => {
        const dt = Math.min((now - s.last) / 1000, 1 / 30)
        s.last = now
        s.vel += (STIFFNESS * (s.target - s.pos) - DAMPING * s.vel) * dt
        s.pos += s.vel * dt
        const amp = smoothstep(clamp(Math.abs(s.vel) / 1.6, 0, 1))
        const dir = Math.sign(s.vel) || 1
        const r = 1.5 + 5.5 * amp
        const behind = r * 1.6
        const ahead = r * 0.7
        const hc = s.pos * bars - 0.5
        let moving = Math.abs(s.target - s.pos) > 1e-4 || Math.abs(s.vel) > 1e-3
        for (let i = 0; i < bars; i++) {
          const d = i - hc
          const R = d * dir < 0 ? behind : ahead
          const goal = Math.abs(d) < R ? amp * Math.cos((Math.PI * d) / (2 * R)) ** 2 : 0
          s.hv[i] += (BAR_SPRING.k * (goal - s.h[i]) - BAR_SPRING.c * s.hv[i]) * dt
          s.h[i] += s.hv[i] * dt
          if (Math.abs(s.h[i]) > 2e-3 || Math.abs(s.hv[i]) > 2e-3) moving = true
        }
        if (!moving) return settle()
        paintRef.current()
        s.raf = requestAnimationFrame(tick)
      }
      s.last = performance.now()
      s.raf = requestAnimationFrame(tick)
    }
    // Hidden tabs throttle animation frames; never leave the bars stale.
    const watchdog = setTimeout(() => {
      if (s.raf && performance.now() - s.last > 100) settle()
    }, 500)
    return () => clearTimeout(watchdog)
  }, [t])

  React.useEffect(() => () => cancelAnimationFrame(sim.current.raf), [])

  const commit = (v: number) => {
    const next = snap(v)
    if (next === valueRef.current) return
    valueRef.current = next
    onChange(next)
  }
  const valueAt = (clientX: number) => {
    const r = rootRef.current?.getBoundingClientRect()
    return r ? min + ((clientX - r.left - inset) / track) * range : min
  }
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    activeRef.current = false
    setActive(false)
  }
  const onKey = (e: React.KeyboardEvent) => {
    const page = Math.max(step, range / 10)
    const delta: Record<string, number> = {
      ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: page, PageDown: -page,
    }
    let next: number
    if (e.key in delta) next = valueRef.current + delta[e.key]
    else if (e.key === "Home") next = min
    else if (e.key === "End") next = max
    else return
    e.preventDefault()
    commit(next)
  }

  const display = format(value)
  const sceneProps: WakeSceneProps = {
    width, bars, layout, label, display, hint, min, max, lens, tickFormat: tickFormat ?? format,
  }
  const thumbSize = lens ? D : 28

  return (
    <div
      ref={rootRef}
      data-dragging={active || undefined}
      data-plate=""
      className={cn("relative w-full touch-none select-none", PLATE, active ? "cursor-grabbing" : "cursor-grab")}
      style={{ height }}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        e.preventDefault()
        rootRef.current?.querySelector<HTMLElement>('[role="slider"]')?.focus({ preventScroll: true })
        activeRef.current = true
        setActive(true)
        commit(valueAt(e.clientX))
      }}
      onPointerMove={(e) => {
        if (activeRef.current) commit(valueAt(e.clientX))
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {lens && <ChannelFilters uid={uid} />}
      <div className="absolute inset-0 overflow-hidden rounded-3xl">
        <WakeScene {...sceneProps} />
      </div>
      {lens && width > 0 && (
        <div
          ref={lensRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
          style={{ width: D, height: D, scale: active ? "1.12" : "1", transition: PRESS }}
        >
          <div className={cn("relative size-full rounded-full", LENS_SHADOW)}>
            <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
              {CHANNELS.map((c) => (
                <div
                  key={c}
                  data-prism-layer=""
                  className="absolute left-0 top-0"
                  style={{ width, height, filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}
                >
                  <WakeScene {...sceneProps} detail />
                </div>
              ))}
            </div>
            <div className="absolute inset-0 rounded-full" style={HIGHLIGHT} />
          </div>
        </div>
      )}
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={display}
        onKeyDown={onKey}
        className={cn("absolute left-0 top-0 rounded-full", FOCUS)}
        style={{
          width: thumbSize,
          height: lens ? D : layout.base - layout.barTop + 12,
          transform: `translate(${inset + t * track - thumbSize / 2}px, ${
            lens ? lensY - D / 2 : layout.barTop - 6
          }px)`,
        }}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Preset selector — radiogroup with a capsule Prism lens
// ---------------------------------------------------------------------------

const SEG_H = 76
const SEG_PAD = 6

type SegSceneProps = { width: number; detail?: boolean }

const SegScene = React.memo(function SegScene({ width, detail }: SegSceneProps) {
  const ow = (width - SEG_PAD * 2) / PRESETS.length
  return (
    <div className={detail ? "absolute inset-0 bg-card" : "absolute inset-0 rounded-full bg-card"}>
      {PRESETS.map((p, i) => (
        <div
          key={p.name}
          className="absolute flex flex-col items-center justify-center"
          style={{ left: SEG_PAD + i * ow, width: ow, top: 0, height: SEG_H }}
        >
          <span className="text-[15px] font-semibold tracking-tight text-foreground" style={{ ...DISPLAY, marginTop: -6 }}>
            {p.name}
          </span>
          {detail ? (
            <span className="mt-[3px] whitespace-nowrap tabular-nums uppercase tracking-[0.14em] text-accent" style={{ fontSize: 6, lineHeight: 1 }}>
              {p.bpm} bpm · {p.key}
            </span>
          ) : (
            <span className="mt-[3px] h-[6px] w-6 rounded-full bg-foreground/10" />
          )}
        </div>
      ))}
    </div>
  )
})

function PresetLens({ index, onChange }: { index: number; onChange: (i: number) => void }) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const rootRef = React.useRef<HTMLDivElement>(null)
  const lensRef = React.useRef<HTMLDivElement>(null)
  const btnRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const width = useWidth(rootRef)
  const [pressed, setPressed] = React.useState(false)
  const n = PRESETS.length
  const ow = Math.max(1, (width - SEG_PAD * 2) / n)
  const lh = SEG_H - SEG_PAD * 2
  const mag = 1.32
  const sim = React.useRef({ pos: index, vel: 0, target: index, raf: 0, last: 0 })

  const paint = () => {
    const el = lensRef.current
    if (!el || !width) return
    const s = sim.current
    const cx = SEG_PAD + (clamp(s.pos, -0.1, n - 0.9) + 0.5) * ow
    const cy = SEG_H / 2
    const speed = Math.min(Math.abs(s.vel) * 0.45, 4)
    const stretch = Math.min(speed * 0.07, 0.22)
    const spread = (0.1 * 0.6 + speed * 0.02) * (lh / ow)
    el.style.width = `${ow}px`
    el.style.transform = `translate(${cx - ow / 2}px, ${SEG_PAD}px)`
    const body = el.firstElementChild as HTMLElement | null
    if (body) body.style.transform = `scale(${1 + stretch}, ${1 - stretch * 0.55})`
    el.querySelectorAll<HTMLElement>("[data-prism-layer]").forEach((layer, i) => {
      layer.style.transformOrigin = `${cx}px ${cy}px`
      layer.style.transform = `translate(${ow / 2 - cx}px, ${lh / 2 - cy}px) scale(${mag * (1 + (i - 1) * spread)})`
    })
  }
  const paintRef = React.useRef(paint)
  paintRef.current = paint
  useIsoLayoutEffect(() => paintRef.current(), [width])

  React.useEffect(() => {
    const s = sim.current
    s.target = index
    const settle = () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      s.pos = s.target
      s.vel = 0
      paintRef.current()
    }
    if (reducedMotion()) return settle()
    if (!s.raf) {
      const tick = (now: number) => {
        const dt = Math.min((now - s.last) / 1000, 1 / 30)
        s.last = now
        s.vel += (STIFFNESS * (s.target - s.pos) - DAMPING * s.vel) * dt
        s.pos += s.vel * dt
        if (Math.abs(s.target - s.pos) < 1e-3 && Math.abs(s.vel) < 1e-3) return settle()
        paintRef.current()
        s.raf = requestAnimationFrame(tick)
      }
      s.last = performance.now()
      s.raf = requestAnimationFrame(tick)
    }
    const watchdog = setTimeout(() => {
      if (s.raf && performance.now() - s.last > 100) settle()
    }, 500)
    return () => clearTimeout(watchdog)
  }, [index])
  React.useEffect(() => () => cancelAnimationFrame(sim.current.raf), [])

  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
    let next: number
    if (e.key in map) next = (index + map[e.key] + n) % n
    else if (e.key === "Home") next = 0
    else if (e.key === "End") next = n - 1
    else return
    e.preventDefault()
    onChange(next)
    btnRefs.current[next]?.focus()
  }

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label="Genre preset"
      data-plate=""
      className="relative w-full select-none rounded-full border border-border bg-card shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)]"
      style={{ height: SEG_H }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
    >
      <ChannelFilters uid={uid} />
      <div className="absolute inset-0 overflow-hidden rounded-full">
        <SegScene width={width} />
      </div>
      {width > 0 && (
        <div
          ref={lensRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
          style={{ height: lh, scale: pressed ? "1.12" : "1", transition: PRESS }}
        >
          <div className={cn("relative size-full rounded-full", LENS_SHADOW)}>
            <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
              {CHANNELS.map((c) => (
                <div
                  key={c}
                  data-prism-layer=""
                  className="absolute left-0 top-0"
                  style={{ width, height: SEG_H, filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}
                >
                  <SegScene width={width} detail />
                </div>
              ))}
            </div>
            <div className="absolute inset-0 rounded-full" style={HIGHLIGHT} />
          </div>
        </div>
      )}
      {PRESETS.map((p, i) => (
        <button
          key={p.name}
          ref={(el) => void (btnRefs.current[i] = el)}
          type="button"
          role="radio"
          aria-checked={i === index}
          aria-label={`${p.name}, ${p.bpm} BPM, ${p.key}`}
          tabIndex={i === index ? 0 : -1}
          onClick={() => onChange(i)}
          onKeyDown={onKey}
          className={cn("absolute rounded-full", FOCUS)}
          style={{ left: SEG_PAD + i * ow, top: SEG_PAD, width: ow, height: lh }}
        />
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------

function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <PrismMark />
      <span className="text-[19px] font-bold tracking-[-0.03em]" style={DISPLAY}>
        Resonance
      </span>
    </span>
  )
}

function Icon({ d }: { d: string }) {
  return (
    <span className="grid size-10 place-items-center rounded-2xl border border-border bg-muted text-accent">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
    </span>
  )
}

function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0 text-primary">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

function SectionHead({ eyebrow, title, sub, id, center }: { eyebrow: string; title: React.ReactNode; sub?: string; id: string; center?: boolean }) {
  return (
    <div data-reveal="" className={cn(center ? "mx-auto max-w-3xl text-center" : "max-w-2xl")}>
      <p className={cn(LABEL, "text-accent")}>{eyebrow}</p>
      <h2 id={id} className="mt-4 text-[34px] font-bold leading-[0.98] tracking-[-0.04em] sm:text-[56px]" style={DISPLAY}>
        {title}
      </h2>
      {sub && <p className="mt-5 text-[17px] leading-relaxed text-muted-foreground">{sub}</p>}
    </div>
  )
}

const btnPrimary = cn(
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-[0_10px_30px_-8px_rgb(255_77_109/0.7)] transition hover:brightness-110",
  FOCUS,
)
const btnGhost = cn(
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-foreground/[0.03] px-6 text-[15px] font-medium text-foreground transition hover:bg-foreground/[0.07]",
  FOCUS,
)

function PlayIcon({ playing }: { playing: boolean }) {
  return playing ? (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <rect x="6" y="5" width="4" height="14" rx="1.2" />
      <rect x="14" y="5" width="4" height="14" rx="1.2" />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
    </svg>
  )
}

/** bar.beat.sixteenth readout written into every `[data-beat]` node while playing. */
function useBeatCounter(playing: boolean, bpm: number) {
  React.useEffect(() => {
    const write = () => {
      let text = "001.1.1"
      if (playing) {
        const sixteenths = Math.floor(((performance.now() - TRANSPORT.start) / 1000) * (bpm / 60) * 4)
        const bar = Math.floor(sixteenths / 16) + 1
        const beat = Math.floor((sixteenths % 16) / 4) + 1
        const six = (sixteenths % 4) + 1
        text = `${String(bar).padStart(3, "0")}.${beat}.${six}`
      }
      document.querySelectorAll<HTMLElement>("[data-beat]").forEach((el) => {
        if (el.textContent !== text) el.textContent = text
      })
    }
    write()
    if (!playing) return
    const id = window.setInterval(write, 60)
    return () => clearInterval(id)
  }, [playing, bpm])
}

// ---------------------------------------------------------------------------
// Page-wide styles: glass plate specular + spectral rim, scroll reveals,
// prism ornament motion. Plain CSS so it costs nothing per frame.
// ---------------------------------------------------------------------------

const SPECTRUM = ["#ff3b5c", "#ff8a3d", "#ffd447", "#6dff9e", "#3ddcff", "#5b7bff", "#b05cff"] as const
const SPECTRAL_CONIC = `#ff4d6d, #ffb547, #fff27a, #6dffb5, #4dd7ff, #8d7bff, #ff5cd6, #ff4d6d`

const GLOBAL_CSS = `
.rs-root [data-plate]{position:relative}
.rs-root [data-plate]::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:3;opacity:0;transition:opacity .45s ease;
  background:radial-gradient(560px circle at var(--mx,50%) var(--my,-30%),rgb(255 255 255/.085),rgb(255 226 200/.03) 34%,transparent 62%)}
.rs-root [data-plate]::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;z-index:3;opacity:0;transition:opacity .45s ease;
  background:conic-gradient(from var(--ang,0deg) at var(--mx,50%) var(--my,50%),${SPECTRAL_CONIC});
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.rs-root [data-plate]:hover::before{opacity:1}
.rs-root [data-plate]:hover::after{opacity:.9}
.rs-root [data-plate][data-glow]::after{opacity:.5}
.rs-root [data-reveal]{transition:opacity .9s cubic-bezier(.2,.75,.2,1),transform 1s cubic-bezier(.2,.75,.2,1),text-shadow 1.2s cubic-bezier(.2,.75,.2,1);transition-delay:var(--rd,0ms)}
.rs-root [data-reveal="out"]{opacity:0;transform:translate3d(0,34px,0);text-shadow:-8px 0 rgb(255 42 85/.8),8px 0 rgb(42 216 255/.8)}
@keyframes rs-shimmer{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes rs-flow{to{stroke-dashoffset:-320}}
.rs-root .rs-ray{animation:rs-shimmer 3.8s ease-in-out infinite}
.rs-root .rs-flow{stroke-dasharray:70 250;animation:rs-flow 3.2s linear infinite}
@media (prefers-reduced-motion:reduce){
  .rs-root [data-reveal]{transition:none!important;opacity:1!important;transform:none!important;text-shadow:none!important}
  .rs-root .rs-ray,.rs-root .rs-flow{animation:none}
}
`

/** Pointer-tracked specular + rim angle for every `[data-plate]`, and scroll reveals. */
function usePrismPage(rootRef: React.RefObject<HTMLDivElement | null>) {
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const plate = (e.target as Element | null)?.closest?.<HTMLElement>("[data-plate]")
      if (!plate) return
      const r = plate.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      plate.style.setProperty("--mx", `${x.toFixed(1)}px`)
      plate.style.setProperty("--my", `${y.toFixed(1)}px`)
      plate.style.setProperty("--ang", `${((Math.atan2(y - r.height / 2, x - r.width / 2) * 180) / Math.PI).toFixed(1)}deg`)
    }
    root.addEventListener("pointermove", onMove, { passive: true })

    let io: IntersectionObserver | null = null
    if (!reducedMotion() && typeof IntersectionObserver !== "undefined") {
      const els = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"))
      io = new IntersectionObserver(
        (entries) => {
          for (const en of entries) {
            if (!en.isIntersecting) continue
            ;(en.target as HTMLElement).dataset.reveal = "in"
            io?.unobserve(en.target)
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      )
      const vh = window.innerHeight
      for (const el of els) {
        if (el.getBoundingClientRect().top < vh * 0.92) continue // already on screen: never hide it
        el.dataset.reveal = "out"
        io.observe(el)
      }
    }
    return () => {
      root.removeEventListener("pointermove", onMove)
      io?.disconnect()
    }
  }, [rootRef])
}

// ---------------------------------------------------------------------------
// Prism light motif — strands enter a glass prism and fan out as a spectrum
// ---------------------------------------------------------------------------

function PrismMark({ size = 28 }: { size?: number }) {
  const id = React.useId().replace(/[^\w-]/g, "")
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="27" height="27" rx="8.5" fill="#1d1311" stroke="rgb(255 255 255 / 0.14)" />
      <path d="M2.5 15.6 C5 14.2 7.5 15.8 11.3 14.3" fill="none" stroke="#ffb547" strokeWidth="1.6" strokeLinecap="round" />
      {["#ff4d6d", "#ffd447", "#5cffb0", "#4dd7ff", "#a77bff"].map((c, i) => (
        <path key={c} d={`M17.4 14.9 L25.6 ${10.6 + i * 2.3}`} stroke={c} strokeWidth="1.25" strokeLinecap="round" />
      ))}
      <path d="M14 5.6 L21.4 20.6 H6.6 Z" fill={`url(#${id}-g)`} stroke="#f7ecdf" strokeOpacity="0.9" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  )
}

function PrismOrnament({ colors, className }: { colors: readonly string[]; className?: string }) {
  const id = React.useId().replace(/[^\w-]/g, "")
  const entry = [271, 196]
  const exit = [394, 208]
  const stems = ["Drums", "808", "Keys", "Vox", "Pads", "FX", "Air"]
  const ray = (i: number) => {
    const y0 = 96 + i * 37
    return `M${exit[0]} ${exit[1] - 1.5 + i * 0.5} L640 ${y0} L640 ${y0 + 30} L${exit[0]} ${exit[1] + i * 0.5} Z`
  }
  return (
    <svg viewBox="0 0 640 380" className={className} role="img" aria-label="Four strands of sound enter a glass prism and fan out into a spectrum of stems">
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.26" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.25" />
        </linearGradient>
        {SPECTRUM.map((c, i) => (
          <linearGradient key={c} id={`${id}-r${i}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={c} stopOpacity="0.95" />
            <stop offset="1" stopColor={c} stopOpacity="0.05" />
          </linearGradient>
        ))}
        <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id={`${id}-soft`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>
      {/* incoming strands */}
      <g fill="none" strokeLinecap="round">
        {colors.map((c, i) => {
          const y = 120 + i * 52
          const d = `M0 ${y} C 70 ${y - 46 + i * 18}, 150 ${y + 40 - i * 22}, ${entry[0]} ${entry[1]}`
          return (
            <g key={i}>
              <path d={d} stroke={c} strokeOpacity="0.35" strokeWidth="5" filter={`url(#${id}-soft)`} />
              <path d={d} stroke={c} strokeWidth="1.6" />
              <path d={d} className="rs-flow" stroke="#fff4e6" strokeWidth="1.6" style={{ animationDelay: `${-i * 0.7}s` }} />
            </g>
          )
        })}
      </g>
      {/* spectrum */}
      <g filter={`url(#${id}-blur)`} opacity="0.75">
        {SPECTRUM.map((_, i) => (
          <path key={i} d={ray(i)} fill={`url(#${id}-r${i})`} />
        ))}
      </g>
      {SPECTRUM.map((c, i) => (
        <g key={c} className="rs-ray" style={{ animationDelay: `${-i * 0.45}s` }}>
          <path d={ray(i)} fill={`url(#${id}-r${i})`} opacity="0.8" />
          <text x="632" y={96 + i * 37 + 19} textAnchor="end" fontSize="10.5" letterSpacing="1.6" fill={c} style={{ textTransform: "uppercase" }}>
            {stems[i]}
          </text>
        </g>
      ))}
      {/* beam inside the glass */}
      <path d={`M${entry[0]} ${entry[1]} L${exit[0]} ${exit[1]}`} stroke="#fff6ea" strokeWidth="7" strokeOpacity="0.35" filter={`url(#${id}-soft)`} />
      <path d={`M${entry[0]} ${entry[1]} L${exit[0]} ${exit[1]}`} stroke="#fffaf2" strokeWidth="1.8" />
      {/* prism */}
      <path d="M330 34 L446 334 H214 Z" fill={`url(#${id}-glass)`} stroke={`url(#${id}-edge)`} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M330 34 L214 334" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.2" />
      <path d="M330 60 L236 318" stroke="#fff" strokeOpacity="0.16" strokeWidth="6" strokeLinecap="round" />
      <path d="M232 326 H428" stroke="#fff" strokeOpacity="0.22" strokeWidth="1" />
      <g opacity="0.55" filter={`url(#${id}-soft)`}>
        {SPECTRUM.map((c, i) => (
          <ellipse key={c} cx={280 + i * 17} cy="350" rx="12" ry="3" fill={c} />
        ))}
      </g>
      <text x="8" y="104" fontSize="10.5" letterSpacing="1.6" fill="#a8968a" style={{ textTransform: "uppercase" }}>
        mix bus in
      </text>
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Hero — content (rendered once for real, 3× inside the lens), micro detail,
// and the Prism lens centrepiece that rides the strands.
// ---------------------------------------------------------------------------

const H1_TYPE = "text-[48px] font-extrabold leading-[0.9] tracking-[-0.055em] sm:text-[96px] lg:text-[148px]"
const HERO_GRADIENT =
  "bg-[radial-gradient(70%_55%_at_50%_48%,rgb(255_77_109/0.17),transparent_70%),radial-gradient(40%_40%_at_85%_8%,rgb(255_181_71/0.09),transparent_70%),radial-gradient(35%_35%_at_10%_90%,rgb(180_140_255/0.07),transparent_70%)]"

function HeadlineLines({ tone }: { tone?: "r" | "c" }) {
  const solid = tone === "r" ? "text-[#ff2a55]" : tone === "c" ? "text-[#2ad8ff]" : ""
  return (
    <>
      <span className={cn("block", solid)}>Make it</span>
      <span
        data-line2=""
        className={cn(
          "block pb-[0.08em] pr-[0.04em]",
          solid || "bg-gradient-to-r from-accent via-[#ff7a5c] to-primary bg-clip-text text-transparent",
        )}
      >
        resonate.
      </span>
    </>
  )
}

function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 bg-background">
      <div className={cn("absolute inset-0", HERO_GRADIENT)} />
      <div className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.025)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.025)_1px,transparent_1px)] bg-[size:96px_96px] [mask-image:radial-gradient(70%_60%_at_50%_45%,#000,transparent)]" />
    </div>
  )
}

type HeroContentProps = {
  copy?: boolean
  playing: boolean
  tempo: number
  preset: Preset
  onToggle?: () => void
  h1Ref?: React.Ref<HTMLDivElement>
  abRefs?: React.MutableRefObject<(HTMLDivElement | null)[]>
}

const HeroContent = React.memo(function HeroContent({ copy, playing, tempo, preset, onToggle, h1Ref, abRefs }: HeroContentProps) {
  const chip = "inline-flex items-center gap-2 rounded-full border border-border py-1.5 pl-1.5 pr-4 text-[13px] text-muted-foreground"
  const chipInner = (
    <>
      <span className="flex items-center gap-1.5 rounded-full bg-primary/15 py-0.5 pl-1 pr-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
        <PrismMark size={16} />
        New
      </span>
      <span className="sm:hidden">Live 8-person sessions</span>
      <span className="hidden sm:inline">Live sessions for up to 8 collaborators</span>
      <span aria-hidden="true" className="text-foreground">→</span>
    </>
  )
  const playCls =
    "relative grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_0_6px_rgb(255_77_109/0.18),0_12px_30px_-6px_rgb(255_77_109/0.8)] transition active:scale-95"
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-5 pb-14 pt-12 text-center sm:px-8 sm:pb-14 sm:pt-12">
      {copy ? (
        <span className={cn(chip, "bg-card")}>{chipInner}</span>
      ) : (
        <a href="#collab" className={cn(chip, "bg-card/85", FOCUS)}>
          {chipInner}
        </a>
      )}
      <div ref={h1Ref} className="relative mt-7">
        {copy ? (
          <div className={H1_TYPE} style={DISPLAY}>
            <HeadlineLines />
          </div>
        ) : (
          <>
            {/* RGB-offset copies sit behind the crisp headline: only the fringes show */}
            {(["r", "c"] as const).map((t, i) => (
              <div
                key={t}
                ref={(el) => void (abRefs && (abRefs.current[i] = el))}
                aria-hidden="true"
                className={cn(H1_TYPE, "pointer-events-none absolute inset-0 select-none opacity-0 mix-blend-screen will-change-[transform,opacity]")}
                style={DISPLAY}
              >
                <HeadlineLines tone={t} />
              </div>
            ))}
            <h1 id="hero-title" className={cn(H1_TYPE, "relative")} style={DISPLAY}>
              <HeadlineLines />
            </h1>
          </>
        )}
      </div>
      <p className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-foreground/75 sm:text-lg">
        A complete music studio in your browser — a 128-track mixer, 1.2M cleared sounds and real-time collaboration.
        Nothing to install. Press play.
      </p>

      <div className="mt-10 flex w-full flex-col items-center gap-4 sm:mt-12 sm:flex-row sm:justify-center">
        <div className={cn("flex items-center gap-3 rounded-full border border-foreground/10 p-2 pr-5", "bg-background/80")}>
          {copy ? (
            <span className={playCls}>
              <PlayIcon playing={playing} />
            </span>
          ) : (
            <button
              type="button"
              onClick={onToggle}
              aria-pressed={playing}
              aria-label={playing ? "Pause demo session" : "Play demo session"}
              className={cn(playCls, FOCUS)}
            >
              {playing && <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-primary/40 [animation-duration:1s] motion-reduce:hidden" />}
              <span className="relative"><PlayIcon playing={playing} /></span>
            </button>
          )}
          <div className="text-left">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold tabular-nums tracking-tight">{tempo}</span>
              <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">bpm</span>
              <span className="mx-1.5 h-4 w-px self-center bg-border" />
              <span data-beat="" className="font-mono text-sm tabular-nums text-accent">001.1.1</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {playing ? "Playing" : "Demo"} · {preset.name} · {preset.key}
            </p>
          </div>
        </div>
        {copy ? (
          <span className={cn(btnPrimary, "h-[72px] px-8 text-base")}>
            Start a session — free <span aria-hidden="true">→</span>
          </span>
        ) : (
          <a href="#pricing" className={cn(btnPrimary, "h-[72px] px-8 text-base")}>
            Start a session — free
            <span aria-hidden="true">→</span>
          </a>
        )}
      </div>
      <p className="mt-5 text-[13px] text-muted-foreground">
        No credit card · Works in Chrome, Safari, Edge &amp; Firefox · 48 kHz / 24-bit
      </p>
    </div>
  )
})

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
const noteOf = (f: number) => {
  const m = Math.round(69 + 12 * Math.log2(f / 440))
  return `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`
}
/** Lens x (0–1) → pitch on a five-octave log scale. */
const freqAt = (u: number) => 55 * Math.pow(2, clamp(u, 0, 1) * 5)

/** The micro-scale only legible through the hero lens: waveform grid + annotations. */
const HeroMicro = React.memo(function HeroMicro({ W, bandY }: { W: number; bandY: number }) {
  const band = 360
  const top = bandY - band / 2
  const labels = React.useMemo(() => {
    let seed = 17
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const extras = ["Q 0.71 · bell", "attack 4 ms", "sidechain ← kick", "−6.0 dB · bus A", "swing 54 %", "LUFS −14.2", "pan L 12", "tape sat 0.3"]
    return Array.from({ length: Math.max(18, Math.round(W / 34)) }, (_, i) => {
      const f = 55 * Math.pow(2, (((i * 7) % 60) / 12))
      const text =
        i % 4 === 3
          ? extras[(i >> 2) % extras.length]
          : `${f < 1000 ? Math.round(f) : (f / 1000).toFixed(2) + "k"} Hz · ${noteOf(f)} · bar ${17 + (i % 6)}.${1 + ((i * 3) % 4)}`
      return { x: 0.03 + rnd() * 0.94, y: 0.08 + rnd() * 0.84, text, hot: i % 3 === 0 }
    })
  }, [W])
  const wave = React.useMemo(() => {
    const pts: string[] = []
    for (let x = 0; x <= W; x += 3) {
      const y = Math.sin(x * 0.11) * 7 * Math.sin(x * 0.006 + 1) + Math.sin(x * 0.37) * 1.6
      pts.push(`${x},${(y + 14).toFixed(1)}`)
    }
    return pts.join(" ")
  }, [W])
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-0 right-0" style={{ top, height: band }}>
      <div
        className="absolute inset-0 [mask-image:linear-gradient(transparent,#000_18%,#000_82%,transparent)]"
        style={{
          backgroundImage:
            "linear-gradient(rgb(255 181 71 / 0.13) 1px, transparent 1px), linear-gradient(90deg, rgb(255 181 71 / 0.13) 1px, transparent 1px), linear-gradient(rgb(255 236 220 / 0.06) 1px, transparent 1px), linear-gradient(90deg, rgb(255 236 220 / 0.06) 1px, transparent 1px)",
          backgroundSize: "48px 48px, 48px 48px, 8px 8px, 8px 8px",
        }}
      />
      <svg className="absolute left-0" style={{ top: band / 2 - 14 }} width={W} height={28}>
        <polyline points={wave} fill="none" stroke="#ffb547" strokeOpacity="0.55" strokeWidth="0.6" />
      </svg>
      <div className="absolute inset-x-0 h-[3px] bg-[repeating-linear-gradient(90deg,rgb(255_236_220/0.5)_0_1px,transparent_1px_8px)]" style={{ top: band / 2 + 18 }} />
      <div className="absolute inset-x-0 h-[7px] bg-[repeating-linear-gradient(90deg,rgb(255_236_220/0.7)_0_1px,transparent_1px_48px)]" style={{ top: band / 2 + 18 }} />
      {Array.from({ length: Math.ceil(W / 48) }, (_, i) => (
        <span key={i} className="absolute whitespace-nowrap tabular-nums text-foreground/70" style={{ left: i * 48 + 2, top: band / 2 + 27, fontSize: 5.5, lineHeight: 1 }}>
          {i % 2 ? `${Math.round(freqAt((i * 48) / W))} Hz` : `bar ${17 + (i >> 3)}.${((i >> 1) % 4) + 1}`}
        </span>
      ))}
      {labels.map((l, i) => (
        <span
          key={i}
          className={cn("absolute whitespace-nowrap tabular-nums uppercase tracking-[0.12em]", l.hot ? "text-accent" : "text-foreground/65")}
          style={{ left: `${l.x * 100}%`, top: `${l.y * 100}%`, fontSize: 5.5, lineHeight: 1 }}
        >
          <span className="mr-[3px] inline-block size-[3px] translate-y-[-1px] rounded-full bg-current align-middle" />
          {l.text}
        </span>
      ))}
      <span className="absolute -translate-x-1/2 whitespace-nowrap uppercase tracking-[0.2em] text-primary" style={{ left: "50%", top: band / 2 - 30, fontSize: 6, lineHeight: 1 }}>
        transport · bar <span data-beat="">001.1.1</span> · 220 Hz · A3 · 48 kHz
      </span>
    </div>
  )
})

type StrandsLook = Pick<StrandsProps, "palette" | "energy" | "glow" | "gain" | "bpm" | "playing">

type HeroProps = {
  strandProps: StrandsLook
  playing: boolean
  tempo: number
  preset: Preset
  onToggle: () => void
}

const HERO_MAG = 1.5
const HERO_DISPERSION = 0.7

function Hero({ strandProps, playing, tempo, preset, onToggle }: HeroProps) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const secRef = React.useRef<HTMLElement>(null)
  const h1Ref = React.useRef<HTMLDivElement>(null)
  const lensRef = React.useRef<HTMLDivElement>(null)
  const readoutRef = React.useRef<HTMLSpanElement>(null)
  const abRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const driver = React.useRef<StrandsDriver | null>(null)
  const [geo, setGeo] = React.useState({ W: 0, H: 0, bandY: 0 })
  const geoRef = React.useRef(geo)
  geoRef.current = geo
  const [pressed, setPressed] = React.useState(false)
  const [aria, setAria] = React.useState({ pct: 50, text: "A3 · 220 Hz" })
  const transport = React.useRef({ playing, tempo })
  transport.current = { playing, tempo }

  const { W, H, bandY } = geo
  const D = W >= 1024 ? 272 : W >= 640 ? 212 : 150
  const bandH = Math.round(W >= 1024 ? H * 0.62 : H * 0.58)
  const bandTop = Math.round(bandY - bandH / 2)

  useIsoLayoutEffect(() => {
    const sec = secRef.current
    const h1 = h1Ref.current
    if (!sec || !h1) return
    const measure = () => {
      const r = sec.getBoundingClientRect()
      const line = h1.querySelector("[data-line2]")?.getBoundingClientRect()
      const by = Math.round(line ? line.top - r.top + line.height * 0.5 : r.height * 0.45)
      const w = Math.round(r.width)
      const h = Math.round(r.height)
      setGeo((g) => (g.W === w && g.H === h && g.bandY === by ? g : { W: w, H: h, bandY: by }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(sec)
    ro.observe(h1)
    return () => ro.disconnect()
  }, [])

  type Mode = "idle" | "hover" | "drag" | "key" | "hold"
  const sim = React.useRef({
    x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, mode: "idle" as Mode, holdUntil: 0, t: -0.6,
    ab: 5, abAng: 0, raf: 0, last: 0, placed: false, px: 0, py: 0, pt: 0, readout: "",
  })
  const lensGL = React.useRef<{ canvas: HTMLCanvasElement; r: StrandsRenderer } | null>(null)
  const lens2d = React.useRef<CanvasRenderingContext2D[]>([])

  const idlePoint = (t: number): [number, number] => {
    const g = geoRef.current
    const ax = Math.min(g.W * 0.3, 430)
    return [g.W / 2 + ax * Math.sin(t * 0.3), g.bandY - D * 0.14 + D * 0.12 * Math.sin(t * 0.6 + 0.8)]
  }
  const clampPt = (x: number, y: number): [number, number] => {
    const g = geoRef.current
    return [clamp(x, D * 0.3, g.W - D * 0.3), clamp(y, D * 0.3, g.H - D * 0.3)]
  }

  /** Advance the lens by dt seconds (0 + snap = settle), render strands, paint everything. */
  const step = (dt: number, snap: boolean) => {
    const s = sim.current
    const g = geoRef.current
    if (!g.W) return
    const now = performance.now()
    if (s.mode === "hold" && now > s.holdUntil) s.mode = "idle"
    s.t += dt
    if (s.mode === "idle") [s.tx, s.ty] = idlePoint(s.t)
    if (!s.placed || snap) {
      s.x = s.tx
      s.y = s.ty
      s.vx = s.vy = 0
      s.placed = true
    } else {
      s.vx += (STIFFNESS * (s.tx - s.x) - DAMPING * s.vx) * dt
      s.vy += (STIFFNESS * (s.ty - s.y) - DAMPING * s.vy) * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
    }
    let pulse = 0
    const tp = transport.current
    if (tp.playing && !snap) {
      const beats = ((now - TRANSPORT.start) / 1000) * (tp.tempo / 60)
      pulse = Math.exp(-(beats - Math.floor(beats)) * 6)
    }
    const speed = Math.min(Math.hypot(s.vx, s.vy) / 320, 4)
    const stretch = Math.min(speed * 0.07, 0.22)
    const spread = HERO_DISPERSION * 0.1 + speed * 0.02 + pulse * 0.025
    const ang = Math.atan2(s.vy, s.vx)

    // Chromatic aberration on the headline: kicked by motion / beat, settles crisp.
    s.ab = snap ? 0 : Math.max(s.ab * Math.exp(-dt * 4.2), (speed - 0.9) * 1.6, pulse * 3)
    if (speed > 0.25) s.abAng = ang
    const [r, c] = abRefs.current
    const op = s.ab < 0.06 ? 0 : Math.min(0.95, s.ab / 1.6)
    const dx = Math.cos(s.abAng) * s.ab
    const dy = Math.sin(s.abAng) * s.ab * 0.5
    if (r) {
      r.style.opacity = String(op)
      r.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`
    }
    if (c) {
      c.style.opacity = String(op)
      c.style.transform = `translate(${(-dx).toFixed(2)}px, ${(-dy).toFixed(2)}px)`
    }

    // Strands bend towards the lens, then render — so the lens copies this exact frame.
    const drv = driver.current
    const bandTop = g.bandY - bandH / 2
    let frame: StrandsFrame | null = null
    if (drv) {
      drv.attract(s.x, s.y - bandTop, 0.85)
      frame = drv.frame(dt, snap)
    }

    const el = lensRef.current
    if (!el) return
    el.style.transform = `translate(${s.x - D / 2}px, ${s.y - D / 2}px)`
    const body = el.firstElementChild as HTMLElement | null
    const bp = 1 + pulse * 0.035
    if (body)
      body.style.transform = `rotate(${ang}rad) scale(${(1 + stretch) * bp}, ${(1 - stretch * 0.55) * bp}) rotate(${-ang}rad)`
    const lg = lensGL.current
    const res = drv?.res()
    el.querySelectorAll<HTMLElement>("[data-prism-layer]").forEach((layer, i) => {
      const m = HERO_MAG * (1 + (i - 1) * spread)
      layer.querySelectorAll<HTMLElement>("[data-world]").forEach((w) => {
        w.style.transformOrigin = `${s.x}px ${s.y}px`
        w.style.transform = `translate(${D / 2 - s.x}px, ${D / 2 - s.y}px) scale(${m})`
      })
      // The same strands frame, re-rendered zoomed around the lens centre — channel i
      // at magnification m into a small offscreen GL canvas (one context for all three).
      if (!lg || !frame || !res) return
      const sr = res[0] / g.W
      const half = D / (2 * m)
      lg.r.render(frame, res, [(s.x - half) * sr, (bandH - (s.y + half - bandTop)) * sr, (2 * half * sr) / lg.canvas.width], i)
    })
    // Copy it (small: ~D² px) into each channel layer, between the backdrop and the text,
    // so the magnified letters occlude the strands exactly like the real hero.
    if (lg && frame)
      for (const ctx of lens2d.current) {
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
        ctx.drawImage(lg.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height)
      }
    const tag = readoutRef.current?.parentElement
    if (tag) {
      const side = s.x > g.W * 0.62 ? "l" : "r"
      if (tag.dataset.side !== side) {
        tag.dataset.side = side
        tag.style.left = side === "r" ? "88%" : "auto"
        tag.style.right = side === "l" ? "88%" : "auto"
      }
    }
    const f = freqAt(s.x / g.W)
    const txt = `${noteOf(f)} · ${Math.round(f)} Hz`
    if (txt !== s.readout && readoutRef.current) {
      s.readout = txt
      readoutRef.current.textContent = txt
    }
  }
  const stepRef = React.useRef(step)
  stepRef.current = step

  const loop = React.useRef({ running: false, invalidate: () => {} })
  React.useEffect(
    () => () => {
      lensGL.current?.r.destroy()
      lensGL.current = null
    },
    [],
  )

  React.useEffect(() => {
    if (!W) return
    const lens = lensRef.current
    // The lens view is magnified glow — ~0.8 px per CSS px is visually lossless and much cheaper.
    const cd = Math.min(window.devicePixelRatio || 1, 1.25) * 0.8
    if (!lensGL.current) {
      const canvas = document.createElement("canvas")
      const r = createStrandsRenderer(canvas)
      if (r) lensGL.current = { canvas, r }
    }
    const px = Math.round(D * cd)
    if (lensGL.current) {
      lensGL.current.canvas.width = px
      lensGL.current.canvas.height = px
    }
    lens2d.current = []
    lens?.querySelectorAll<HTMLCanvasElement>("canvas[data-lens-2d]").forEach((c) => {
      c.width = px
      c.height = px
      const ctx = c.getContext("2d")
      if (ctx) lens2d.current.push(ctx)
    })
    const s = sim.current
    const reduce = reducedMotion()
    let onscreen = true
    const tick = (now: number) => {
      const dt = Math.min((now - s.last) / 1000, 1 / 20)
      s.last = now
      stepRef.current(dt, false)
      s.raf = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      loop.current.running = false
    }
    const start = () => {
      if (reduce || s.raf || !onscreen || document.hidden) return
      s.last = performance.now()
      s.raf = requestAnimationFrame(tick)
      loop.current.running = true
    }
    loop.current.invalidate = () => {
      if (!loop.current.running) stepRef.current(0, true)
    }
    stepRef.current(0, !s.placed || reduce)
    start()
    const io = new IntersectionObserver(([e]) => {
      onscreen = e.isIntersecting
      if (onscreen) start()
      else stop()
    })
    if (secRef.current) io.observe(secRef.current)
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener("visibilitychange", onVis)
    // rAF watchdog: throttled frames (background iframes etc.) must not leave the lens stale.
    const watchdog = window.setInterval(() => {
      if (s.raf && performance.now() - s.last > 100) stepRef.current(0, true)
    }, 500)
    return () => {
      stop()
      io.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      clearInterval(watchdog)
    }
  }, [W, H, bandY, D])

  const toLocal = (e: { clientX: number; clientY: number }) => {
    const r = secRef.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top] as const
  }
  const moveTo = (x: number, y: number, mode: Mode) => {
    const s = sim.current
    s.mode = mode
    ;[s.tx, s.ty] = clampPt(x, y)
    if (reducedMotion() || !loop.current.running) {
      s.x = s.tx
      s.y = s.ty
      stepRef.current(0, true)
    }
  }
  const syncAria = () => {
    const s = sim.current
    const f = freqAt(s.tx / Math.max(W, 1))
    setAria({ pct: Math.round((s.tx / Math.max(W, 1)) * 100), text: `${noteOf(f)} · ${Math.round(f)} Hz` })
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const s = sim.current
    if (e.pointerType !== "mouse" && s.mode !== "drag") return
    const [px, py] = toLocal(e)
    const now = performance.now()
    if (now - s.pt < 80 && !reducedMotion()) {
      const d = Math.hypot(px - s.px, py - s.py)
      if (d * 0.1 > s.ab) {
        s.ab = Math.min(6, d * 0.1)
        s.abAng = Math.atan2(py - s.py, px - s.px)
      }
    }
    s.px = px
    s.py = py
    s.pt = now
    if (s.mode === "drag") return moveTo(px, py, "drag")
    if (s.mode === "key" || reducedMotion()) return
    moveTo(px, py, "hover")
  }
  const endDrag = (e: React.PointerEvent) => {
    const s = sim.current
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    setPressed(false)
    if (s.mode === "drag") {
      s.mode = e.pointerType === "mouse" ? "hover" : "hold"
      s.holdUntil = performance.now() + 4000
      syncAria()
    }
  }

  const onKey = (e: React.KeyboardEvent) => {
    const s = sim.current
    const stepPx = (e.shiftKey ? 3 : 1) * Math.max(12, W * 0.02)
    const dirs: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    let x = s.mode === "idle" || s.mode === "hover" ? s.x : s.tx
    let y = s.mode === "idle" || s.mode === "hover" ? s.y : s.ty
    if (e.key in dirs) {
      x += dirs[e.key][0] * stepPx
      y += dirs[e.key][1] * stepPx
    } else if (e.key === "Home") x = 0
    else if (e.key === "End") x = W
    else if (e.key === "PageUp") x += W * 0.1
    else if (e.key === "PageDown") x -= W * 0.1
    else if (e.key === "Escape") {
      s.mode = "idle"
      return
    } else return
    e.preventDefault()
    moveTo(x, y, "key")
    syncAria()
  }

  const lensLayers = W > 0 && (
    <div
      ref={lensRef}
      className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
      style={{ width: D, height: D, scale: pressed ? "1.12" : "1", transition: PRESS }}
    >
      <div className={cn("relative size-full rounded-full will-change-transform", LENS_SHADOW)}>
        <div
          aria-hidden="true"
          className="absolute left-[18%] top-[96%] h-[16%] w-[78%] rounded-[50%] opacity-40 blur-[10px] mix-blend-screen"
          style={{ background: `linear-gradient(100deg, transparent, ${SPECTRUM.join(", ")}, transparent)` }}
        />
        <div aria-hidden="true" className="absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,rgb(255_77_109/0.28),rgb(255_181_71/0.08)_60%,transparent)]" />
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-full bg-black shadow-[0_30px_60px_-18px_rgb(0_0_0/0.7)]" style={{ isolation: "isolate" }}>
          {CHANNELS.map((c) => (
            <div key={c} data-prism-layer="" className="absolute inset-0" style={{ filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}>
              <div data-world="" className="absolute left-0 top-0 will-change-transform" style={{ width: W, height: H }}>
                <HeroBackdrop />
              </div>
              <canvas data-lens-2d="" className="absolute inset-0 size-full" />
              <div data-world="" className="absolute left-0 top-0 flex flex-col will-change-transform" style={{ width: W, height: H }}>
                <HeroContent copy playing={playing} tempo={tempo} preset={preset} />
                <HeroMicro W={W} bandY={bandY} />
              </div>
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="absolute inset-0 rounded-full" style={HIGHLIGHT} />
        {/* spectral caustic ring */}
        <div
          aria-hidden="true"
          className="absolute -inset-[2px] animate-[spin_16s_linear_infinite] rounded-full opacity-60 motion-reduce:animate-none"
          style={{
            background: `conic-gradient(from 0deg, ${SPECTRAL_CONIC})`,
            WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 3.5px), #000 calc(100% - 2.5px), #000 calc(100% - 1px), transparent)",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 3.5px), #000 calc(100% - 2.5px), #000 calc(100% - 1px), transparent)",
          }}
        />
      </div>
      <span
        aria-hidden="true"
        className="absolute left-[88%] top-[2%] hidden whitespace-nowrap rounded-full sm:block border border-foreground/15 bg-background/70 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-foreground/80 tabular-nums shadow-[0_8px_20px_-8px_rgb(0_0_0/0.6)]"
      >
        <span className="mr-1.5 inline-block size-1.5 rounded-full bg-[conic-gradient(#ff4d6d,#ffb547,#6dffb5,#4dd7ff,#b05cff,#ff4d6d)] align-middle" />
        <span ref={readoutRef}>A3 · 220 Hz</span> · ×{HERO_MAG}
      </span>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Prism lens position — magnifies the hero and reveals hidden frequency annotations"
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={aria.pct}
        aria-valuetext={`${aria.pct}% across · ${aria.text}`}
        onKeyDown={onKey}
        onFocus={() => {
          const s = sim.current
          const f = freqAt(s.x / Math.max(W, 1))
          setAria({ pct: Math.round((s.x / Math.max(W, 1)) * 100), text: `${noteOf(f)} · ${Math.round(f)} Hz` })
        }}
        onBlur={() => {
          const s = sim.current
          if (s.mode === "key") {
            s.mode = "hold"
            s.holdUntil = performance.now() + 3000
          }
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          e.preventDefault()
          setPressed(true)
          const [px, py] = toLocal(e)
          moveTo(px, py, "drag")
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={cn("pointer-events-none absolute inset-0 touch-none rounded-full [@media(pointer:coarse)]:pointer-events-auto", FOCUS)}
      />
    </div>
  )

  return (
    <section
      ref={secRef}
      id="top"
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[620px] flex-col overflow-hidden sm:min-h-[calc(100svh-68px)]"
      onPointerMove={onPointerMove}
      onPointerLeave={(e) => {
        const s = sim.current
        if (e.pointerType === "mouse" && s.mode === "hover") s.mode = "idle"
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return
        if ((e.target as Element).closest("a,button,[role=slider]")) return
        const s = sim.current
        const [px, py] = toLocal(e)
        if (Math.hypot(px - s.x, py - s.y) > D / 2) return
        setPressed(true)
        moveTo(px, py, "drag")
      }}
      onPointerUp={endDrag}
    >
      <ChannelFilters uid={uid} />
      <div className="absolute inset-0 -z-20">
        <HeroBackdrop />
      </div>
      {W > 0 && (
        <div className="absolute inset-x-0 -z-10" style={{ top: bandTop, height: bandH }}>
          <Strands {...strandProps} count={8} span={W >= 1024 ? 1.55 : 1.4} resolution={typeof window !== "undefined" && window.devicePixelRatio > 1.5 ? 0.7 : 0.85} driver={driver} onInvalidate={() => loop.current.invalidate()} />
        </div>
      )}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-b from-transparent to-background" />
      <HeroContent playing={playing} tempo={tempo} preset={preset} onToggle={onToggle} h1Ref={h1Ref} abRefs={abRefs} />
      {lensLayers}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const ARTISTS = ["Saltwater Club", "KŌRI", "Velvet Arcade", "MONO/POLY", "Halcyon Tapes", "Juno Vale"]

const FEATURES = [
  { label: "Engine", stat: "2.9 ms", title: "Zero-latency audio engine", body: "A WebAssembly DSP core on AudioWorklet. Record, monitor and play live without a buffer in sight.", icon: "M3 12h3l3-8 4 16 3-8h5" },
  { label: "Tracks", stat: "128", title: "A mixer that doesn't flinch", body: "128 tracks, sidechains, buses and 60+ stock effects — all at 48 kHz / 24-bit in a browser tab.", icon: "M6 4v16M12 4v16M18 4v16M4 8h4M10 15h4M16 10h4" },
  { label: "Vault", stat: "1.2M", title: "Every sound, cleared", body: "1.2 million royalty-free one-shots, loops and multisampled instruments, key- and tempo-matched on drop.", icon: "M4 7l8-4 8 4-8 4-8-4zM4 12l8 4 8-4M4 17l8 4 8-4" },
  { label: "Collab", stat: "8 live", title: "Jam with anyone, anywhere", body: "Share a link and eight people can edit the same session at once, with cursors, comments and version history.", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6M2 20c0-3 3-5 6-5s6 2 6 5M16 15c3 0 6 2 6 5" },
  { label: "Mastering", stat: "−14 LUFS", title: "Release-ready in one click", body: "Reference-matched mastering that lands on streaming loudness targets without squashing the life out of it.", icon: "M12 3v18M5 8v8M19 8v8M8.5 5v14M15.5 5v14" },
  { label: "Export", stat: "WAV·MIDI", title: "Your work, your files", body: "Export stems, MIDI and lossless masters, or round-trip a session to Ableton, Logic and FL Studio.", icon: "M12 4v11M7 10l5 5 5-5M5 20h14" },
]

const PLANS = [
  { name: "Free", price: "$0", per: "forever", blurb: "Everything you need to finish your first track.", cta: "Start free", features: ["16 tracks per session", "10,000 vault sounds", "MP3 & WAV export", "2 collaborators"] },
  { name: "Pro", price: "$12", per: "per month", blurb: "For producers releasing music every month.", cta: "Go Pro", featured: true, features: ["128 tracks, all effects", "Full 1.2M-sound vault", "Stems, MIDI & mastering", "8 live collaborators", "Version history, 1 year"] },
  { name: "Studio", price: "$29", per: "per seat / month", blurb: "For labels, schools and production teams.", cta: "Talk to us", features: ["Everything in Pro", "Shared team libraries", "Label-grade stem delivery", "SSO & admin controls", "Priority human support"] },
]

export function Resonance() {
  const [presetIndex, setPresetIndex] = React.useState(1)
  const preset = PRESETS[presetIndex]
  const [tempo, setTempo] = React.useState(120)
  const [drive, setDrive] = React.useState(preset.drive)
  const [reverb, setReverb] = React.useState(preset.reverb)
  const [master, setMaster] = React.useState(-6)
  const [playing, setPlaying] = React.useState(false)
  useBeatCounter(playing, tempo)
  const rootRef = React.useRef<HTMLDivElement>(null)
  usePrismPage(rootRef)
  const [announce, setAnnounce] = React.useState("")
  const gain = master <= -60 ? 0 : Math.pow(10, master / 20) * 1.35

  const choosePreset = (i: number) => {
    const p = PRESETS[i]
    setPresetIndex(i)
    setTempo(p.bpm)
    setDrive(p.drive)
    setReverb(p.reverb)
    setAnnounce(`${p.name} preset loaded: ${p.bpm} BPM, ${p.key}.`)
  }
  const togglePlay = () => {
    if (!playing) TRANSPORT.start = performance.now()
    setPlaying(!playing)
    setAnnounce(!playing ? `Playing at ${tempo} BPM.` : "Paused.")
  }

  const strandProps = { palette: preset.colors, energy: drive, glow: reverb, gain, bpm: tempo, playing }
  const dB = (v: number) => (v <= -60 ? "−∞ dB" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)} dB`)
  const dBShort = (v: number) => (v <= -60 ? "−∞" : `${v < 0 ? "−" : v > 0 ? "+" : ""}${Math.abs(Math.round(v))}`)

  return (
    <div
      ref={rootRef}
      className="rs-root min-h-screen overflow-x-clip bg-background text-foreground antialiased selection:bg-primary/40"
      style={{ ...THEME, fontFamily: '"Space Grotesk", system-ui, sans-serif' }}
    >
      <style>{GLOBAL_CSS}</style>
      <a href="#main" className={cn("sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground", FOCUS)}>
        Skip to content
      </a>
      <div aria-live="polite" className="sr-only">
        {announce}
      </div>

      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-foreground/[0.06] bg-background/60 backdrop-blur-xl backdrop-saturate-150">
        <nav aria-label="Primary" className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="#top" className={cn("rounded-lg", FOCUS)} aria-label="Resonance home">
            <Logo />
          </a>
          <ul className="hidden items-center gap-1 md:flex">
            {[["Features", "#features"], ["Mixer", "#mixer"], ["Presets", "#presets"], ["Collab", "#collab"], ["Pricing", "#pricing"]].map(([t, h]) => (
              <li key={t}>
                <a href={h} className={cn("rounded-full px-3.5 py-2 text-sm text-muted-foreground transition hover:text-foreground", FOCUS)}>
                  {t}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <a href="#pricing" className={cn("hidden rounded-full px-3.5 py-2 text-sm text-muted-foreground hover:text-foreground sm:inline-flex", FOCUS)}>
              Sign in
            </a>
            <a href="#pricing" className={cn("inline-flex h-10 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background transition hover:bg-foreground/90", FOCUS)}>
              Open studio
            </a>
          </div>
        </nav>
      </header>

      <main id="main">
        {/* Hero */}
        <Hero strandProps={strandProps} playing={playing} tempo={tempo} preset={preset} onToggle={togglePlay} />

        {/* Artists */}
        <section aria-labelledby="artists-title" className="border-y border-foreground/[0.06] bg-card/40">
          <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-5 py-10 sm:px-8 lg:flex-row lg:gap-12">
            <h2 id="artists-title" className={cn(LABEL, "shrink-0")}>Made with Resonance</h2>
            <ul className="flex flex-1 flex-wrap items-center justify-center gap-x-10 gap-y-4 lg:justify-between">
              {ARTISTS.map((a, i) => (
                <li key={a} className={cn("text-[19px] font-bold tracking-[-0.02em] text-foreground/55", i % 2 ? "italic" : "")} style={DISPLAY}>
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Features */}
        <section id="features" aria-labelledby="features-title" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <SectionHead
              id="features-title"
              eyebrow="The studio"
              title={<>A whole studio.<br />Zero install.</>}
              sub="Resonance is built like a desktop DAW and loads like a web page. One signal goes in; every stem, bus and master comes out — split cleanly, like light through glass."
            />
            <div data-reveal="" className="relative" style={{ ["--rd" as string]: "120ms" }}>
              <div aria-hidden="true" className="absolute inset-[10%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(255_77_109/0.18),transparent)] blur-2xl" />
              <PrismOrnament colors={preset.colors} className="h-auto w-full" />
            </div>
          </div>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <li key={f.title} data-plate="" data-reveal="" style={{ ["--rd" as string]: `${(i % 3) * 90}ms` }} className={cn(PLATE, "flex flex-col p-7")}>
                <div className="flex items-start justify-between">
                  <Icon d={f.icon} />
                  <div className="text-right">
                    <p className={LABEL}>{f.label}</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{f.stat}</p>
                  </div>
                </div>
                <h3 className="mt-8 text-xl font-semibold tracking-tight">{f.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{f.body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Mixer */}
        <section id="mixer" aria-labelledby="mixer-title" className="relative scroll-mt-20 border-t border-foreground/[0.06] bg-[radial-gradient(60%_50%_at_50%_0%,rgb(255_77_109/0.08),transparent_70%)]">
          <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <SectionHead
                id="mixer-title"
                eyebrow="Mixer console"
                title={<>Faders that<br />feel the move.</>}
                sub="Every fader in Resonance is a wake slider — push it hard and the meter surges behind your hand. Drag one, or use the arrow keys. The output scope reacts live."
              />
              <button type="button" onClick={togglePlay} aria-pressed={playing} className={cn(btnGhost, "shrink-0 self-start lg:self-auto")}>
                <PlayIcon playing={playing} />
                {playing ? "Pause session" : "Play session"}
              </button>
            </div>

            <div data-reveal="" className="mt-14 grid gap-5 lg:grid-cols-[1.05fr_1fr]">
              <div data-plate="" className={cn(PLATE, "relative min-h-[320px] overflow-hidden lg:min-h-0")}>
                <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:100%_25%,10%_100%]" />
                <Strands {...strandProps} count={6} span={1.3} />
                <div className="absolute inset-x-6 top-5 flex items-start justify-between">
                  <div>
                    <p className={LABEL}>Output scope</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums tracking-tight">{dB(master)}</p>
                  </div>
                  <span className={cn("inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 text-xs backdrop-blur", playing ? "text-primary" : "text-muted-foreground")}>
                    <span className={cn("size-1.5 rounded-full", playing ? "bg-primary" : "bg-muted-foreground")} />
                    {playing ? "Live" : "Idle"}
                  </span>
                </div>
                <dl className="absolute inset-x-6 bottom-5 grid grid-cols-3 gap-3 text-left">
                  {[["Tempo", `${tempo} bpm`], ["Key", preset.key], ["Preset", preset.name]].map(([k, v]) => (
                    <div key={k}>
                      <dt className={LABEL}>{k}</dt>
                      <dd className="mt-1 text-[15px] font-semibold tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="flex flex-col gap-4">
                <WakeSlider label="Tempo" hint="Ch 1" value={tempo} onChange={setTempo} min={60} max={180} step={1} format={(v) => `${v} BPM`} />
                <WakeSlider label="Drive" hint="Ch 2" value={drive} onChange={setDrive} min={0} max={100} step={1} format={(v) => `${v}%`} />
                <WakeSlider label="Reverb" hint="Ch 3" value={reverb} onChange={setReverb} min={0} max={100} step={1} format={(v) => `${v}%`} />
              </div>
            </div>
            <div data-reveal="" className="mt-5">
              <WakeSlider
                lens
                label="Master"
                hint="Stereo out · drag the lens"
                value={master}
                onChange={setMaster}
                min={-60}
                max={0}
                step={0.5}
                bars={48}
                format={dB}
                tickFormat={dBShort}
              />
            </div>
          </div>
        </section>

        {/* Presets */}
        <section id="presets" aria-labelledby="presets-title" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
          <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <SectionHead
              id="presets-title"
              eyebrow="Genre presets"
              title={<>Pick a vibe.<br />Start mid-groove.</>}
              sub="Presets load a tempo, key, swing, drum kit and mix bus in one move — and recolour the whole studio. The lens shows each preset's tempo and key before you commit."
            />
            <div data-plate="" data-reveal="" style={{ ["--rd" as string]: "120ms" }} className={cn(PLATE, "overflow-hidden p-5 sm:p-7")}>
              <PresetLens index={presetIndex} onChange={choosePreset} />
              <div className="relative mt-5 h-44 overflow-hidden rounded-2xl border border-border bg-background">
                <Strands {...strandProps} count={7} span={1.6} />
              </div>
              <div className="mt-6 grid grid-cols-3 gap-4">
                {[["Tempo", `${preset.bpm}`, "bpm"], ["Key", preset.key, ""], ["Swing", `${preset.swing}`, "%"]].map(([k, v, unit]) => (
                  <div key={k}>
                    <p className={LABEL}>{k}</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
                      {v}
                      <span className="ml-1 text-sm font-medium text-muted-foreground">{unit}</span>
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{preset.mood}</p>
            </div>
          </div>
        </section>

        {/* Collab */}
        <section id="collab" aria-labelledby="collab-title" className="scroll-mt-20 border-y border-foreground/[0.06] bg-card/30">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <SectionHead
                id="collab-title"
                eyebrow="Collaboration"
                title={<>Send a link.<br />Jam in real time.</>}
                sub="No more bouncing stems over email. Everyone hears the same session, edits land instantly, and every take is saved."
              />
              <ul className="mt-8 space-y-3 text-[15px]">
                {["Live cursors and per-track presence", "Comments pinned to a bar and beat", "Unlimited undo across everyone's edits", "View-only links for clients and labels"].map((t) => (
                  <li key={t} className="flex gap-3 text-foreground/85">
                    <Check />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <figure data-plate="" data-reveal="" style={{ ["--rd" as string]: "120ms" }} className={cn(PLATE, "p-5 sm:p-6")} aria-label="Shared session preview">
              <div className="flex items-center justify-between">
                <div>
                  <p className={LABEL}>Session · Night Bus v7</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums tracking-tight">3 people editing</p>
                </div>
                <div className="flex -space-x-2">
                  {[["AO", "#ff4d6d"], ["MK", "#ffb547"], ["JV", "#b48cff"]].map(([n, c]) => (
                    <span key={n} className="grid size-9 place-items-center rounded-full border-2 border-card text-xs font-bold text-primary-foreground" style={{ background: c }}>
                      {n}
                    </span>
                  ))}
                </div>
              </div>
              <div className="relative mt-6 space-y-2.5">
                {[
                  ["Drums", "#ff4d6d", [[0, 100]]],
                  ["808", "#ff7a3d", [[0, 22], [25, 47], [50, 72], [75, 100]]],
                  ["Keys", "#ffb547", [[12, 50], [62, 100]]],
                  ["Vox", "#b48cff", [[25, 46], [56, 88]]],
                ].map(([name, color, clips]) => (
                  <div key={name as string} className="flex items-center gap-3">
                    <span className="w-12 shrink-0 text-xs text-muted-foreground">{name as string}</span>
                    <div className="relative h-9 flex-1 rounded-lg bg-foreground/[0.04]">
                      {(clips as number[][]).map(([a, b]) => (
                        <span
                          key={a}
                          className="absolute inset-y-1 overflow-hidden rounded-md"
                          style={{ left: `${a}%`, width: `${b - a - 0.6}%`, background: `${color}33`, boxShadow: `inset 0 0 0 1px ${color}66` }}
                        >
                          <span className="absolute inset-x-1 top-1/2 h-3 -translate-y-1/2 bg-[repeating-linear-gradient(90deg,currentColor_0_2px,transparent_2px_5px)] opacity-60" style={{ color: color as string }} />
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
                <div aria-hidden="true" className="absolute inset-y-[-8px] left-[calc(3rem+0.75rem+38%)] w-px bg-foreground">
                  <span className="absolute -left-[5px] -top-1 size-[11px] rotate-45 rounded-[2px] bg-foreground" />
                </div>
                <span aria-hidden="true" className="absolute left-[calc(3rem+0.75rem+64%)] top-[30%] rounded-full rounded-tl-none bg-accent px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                  Mika
                </span>
                <span aria-hidden="true" className="absolute left-[calc(3rem+0.75rem+18%)] top-[80%] rounded-full rounded-tl-none bg-[#b48cff] px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                  Jules
                </span>
              </div>
              <figcaption className="mt-6 flex gap-3 rounded-2xl border border-border bg-background/60 p-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">AO</span>
                <div className="text-sm">
                  <p className="text-foreground/90">
                    <span className="font-semibold">Ama</span> <span className="text-muted-foreground">· bar 17.3</span>
                  </p>
                  <p className="mt-0.5 text-muted-foreground">Can we push the hats +2 dB here and ride the vox down into the drop?</p>
                </div>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" aria-labelledby="pricing-title" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
          <SectionHead id="pricing-title" center eyebrow="Pricing" title="Start free. Scale when it hits." sub="Every plan includes the full engine and the mixer. Upgrade for tracks, sounds and seats." />
          <ul className="mt-14 grid gap-5 lg:grid-cols-3">
            {PLANS.map((p, i) => (
              <li
                key={p.name}
                data-plate=""
                data-glow={p.featured ? "" : undefined}
                data-reveal=""
                style={{ ["--rd" as string]: `${i * 90}ms` }}
                className={cn(
                  PLATE,
                  "relative flex flex-col p-7 sm:p-8",
                  p.featured && "border-primary/60 bg-[linear-gradient(180deg,rgb(255_77_109/0.12),transparent_45%),var(--card)] shadow-[0_30px_80px_-30px_rgb(255_77_109/0.55)]",
                )}
              >
                <div className="flex items-center justify-between">
                  <h3 className={LABEL}>{p.name}</h3>
                  {p.featured && <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">Most popular</span>}
                </div>
                <p className="mt-5 flex items-baseline gap-2">
                  <span className="text-5xl font-semibold tabular-nums tracking-tight">{p.price}</span>
                  <span className="text-sm text-muted-foreground">{p.per}</span>
                </p>
                <p className="mt-3 text-[15px] text-muted-foreground">{p.blurb}</p>
                <ul className="mt-7 flex-1 space-y-3 text-[15px]">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-3 text-foreground/85">
                      <Check />
                      {f}
                    </li>
                  ))}
                </ul>
                <a href="#top" className={cn(p.featured ? btnPrimary : btnGhost, "mt-8 w-full")}>
                  {p.cta}
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* Testimonial */}
        <section aria-labelledby="quote-title" className="border-t border-foreground/[0.06]">
          <div className="mx-auto max-w-5xl px-5 py-24 sm:px-8 sm:py-32">
            <h2 id="quote-title" className="sr-only">What artists say</h2>
            <figure data-reveal="">
              <svg width="44" height="34" viewBox="0 0 44 34" aria-hidden="true" className="text-primary">
                <path fill="currentColor" d="M0 34V20C0 8 6 1 17 0l2 5c-6 2-9 6-9 12h8v17H0zm25 0V20c0-12 6-19 17-20l2 5c-6 2-9 6-9 12h8v17H25z" />
              </svg>
              <blockquote className="mt-8 text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] sm:text-[44px]" style={DISPLAY}>
                I wrote, mixed and mastered our last EP on a laptop in a tour van. Resonance is the first browser tool that{" "}
                <span className="text-primary">never once felt like a browser tool.</span>
              </blockquote>
              <figcaption className="mt-10 flex items-center gap-4">
                <span className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-accent to-primary text-sm font-bold text-primary-foreground">AO</span>
                <span>
                  <span className="block font-semibold">Ama Okafor</span>
                  <span className="block text-sm text-muted-foreground">Producer, Saltwater Club · 41M streams</span>
                </span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* CTA */}
        <section aria-labelledby="cta-title" className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 sm:pb-32">
          <div data-plate="" data-reveal="" className={cn(PLATE, "relative isolate overflow-hidden px-6 py-16 text-center sm:px-12 sm:py-24")}>
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_50%_120%,rgb(255_77_109/0.35),transparent_70%),radial-gradient(40%_60%_at_80%_-10%,rgb(255_181_71/0.18),transparent_70%)]" />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 opacity-[0.22] [mask-image:radial-gradient(75%_95%_at_50%_100%,#000_20%,transparent_75%)]"
              style={{ background: `conic-gradient(from 270deg at 50% 112%, transparent 12deg, ${SPECTRUM.map((c, i) => `${c} ${22 + i * 20}deg ${32 + i * 20}deg, transparent ${34 + i * 20}deg ${40 + i * 20}deg`).join(", ")}, transparent 175deg)` }}
            />
            <div aria-hidden="true" className="mx-auto mb-6 w-fit rounded-2xl border border-border bg-background/60 p-2 shadow-[0_10px_30px_-10px_rgb(255_77_109/0.5)]">
              <PrismMark size={40} />
            </div>
            <p className={cn(LABEL, "text-accent")}>Free forever plan</p>
            <h2 id="cta-title" className="mx-auto mt-5 max-w-3xl text-[44px] font-extrabold leading-[0.95] tracking-[-0.05em] sm:text-[80px]" style={DISPLAY}>
              Your next track starts at {tempo}&nbsp;BPM.
            </h2>
            <p className="mx-auto mt-6 max-w-md text-[17px] text-muted-foreground">Open the studio, pick a preset and press play. You'll be making sound before this page finishes loading.</p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a href="#top" className={btnPrimary}>Open the studio <span aria-hidden="true">→</span></a>
              <a href="#features" className={btnGhost}>See all features</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-foreground/[0.06]">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">The music studio that lives in a tab. Made in Lisbon and Lagos by people who still own synths.</p>
          </div>
          {[
            ["Product", ["Studio", "Sound vault", "Mastering", "Changelog"]],
            ["Learn", ["Tutorials", "Sample packs", "Community", "Help center"]],
            ["Company", ["About", "Careers", "Press kit", "Contact"]],
          ].map(([title, links]) => (
            <nav key={title as string} aria-label={title as string}>
              <h2 className={LABEL}>{title as string}</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {(links as string[]).map((l) => (
                  <li key={l}>
                    <a href="#top" className={cn("rounded text-foreground/75 hover:text-foreground", FOCUS)}>{l}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mx-auto flex max-w-7xl flex-col gap-2 border-t border-foreground/[0.06] px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between sm:px-8">
          <p>© 2026 Resonance Audio, Inc.</p>
          <p>Privacy · Terms · Cookies</p>
        </div>
      </footer>
    </div>
  )
}

export default Resonance

"use client"

import * as React from "react"

/**
 * Quanta — treasury & yield for modern teams. A dark fintech landing page in
 * the Prism house style, with the Prism lens as its visual identity.
 *
 * Sections: sticky glass nav (prism logo mark), hero (sliced-wave field,
 * chromatic headline, CTAs, live treasury-yield pill, glass-prism treasury
 * card and a large floating Prism lens), spectral prism divider + trusted-by
 * strip, key stats, "Refraction" (one beam of idle cash split by a glass prism
 * into the allocation spectrum), yield calculator showcase, features
 * (cash management, T-bills, cards, controls), security & compliance,
 * pricing, CFO testimonial, FAQ, closing CTA and a footer with disclosures.
 *
 * Effects (all original, written inline; inspired by React Bits):
 * - SlicedWaves: a WebGL2 field of vertical glowing bars whose heights follow
 *   travelling, interfering waves; each bar is sliced into LED segments with a
 *   mint→cyan gradient, bloom, rotation and edge fade. Rendered within a pixel
 *   budget (soft glow hides the upscale), pauses off-screen and in hidden tabs,
 *   renders one static frame for reduced motion, and falls back to a CSS
 *   gradient without WebGL2. Its amplitude and colour follow the risk profile.
 * - Hero Prism lens: a large glass lens that drifts along the wave crest,
 *   spring-follows the pointer over the hero (stiffness 180 / damping 20, speed
 *   stretch), can be dragged and moved with the arrow keys (role="slider").
 *   Inside, the wave field is re-rendered by the same shader at lens
 *   resolution with per-channel zoom (red/cyan dispersion growing toward the
 *   rim), the hero text and card are rendered three more times behind
 *   feColorMatrix R/G/B filters with screen blending, and a micro ticker
 *   (rate · tenor · size per bar, CUSIPs on the card) is only legible through
 *   the glass. Rim highlight plus a slowly rotating spectral caustic ring.
 * - Spectral light: beam-through-prism logo, eyebrow marks, divider and CTA
 *   ornament; the hero headline splits into RGB with pointer motion and
 *   settles crisp.
 * - Glass plates: every card plate gets a pointer-following specular highlight
 *   and a conic spectral rim on hover; sections reveal with a brief chromatic
 *   split (IntersectionObserver + CSS, none under reduced motion).
 * - WakeSlider: the deposit control — a row of bars that fill up to the value,
 *   with a velocity-driven wake of raised bars around the thumb that springs
 *   back to rest.
 * - Prism lens on the projected-balance chart (month slider) revealing hidden
 *   micro-labels with RGB dispersion, and a capsule Prism lens on the risk
 *   profile segmented control revealing each option's APY.
 */

/* ------------------------------------------------------------------------ */
/* Palette & shared constants                                                */
/* ------------------------------------------------------------------------ */

const PALETTE = {
  "--background": "#050b16",
  "--foreground": "#e6eef8",
  "--card": "#0a1524",
  "--primary": "#34e5a1",
  "--primary-foreground": "#02140c",
  "--accent": "#3ad4ff",
  "--muted": "#0f1c30",
  "--muted-foreground": "#8899b3",
  "--border": "#1a2940",
  "--ring": "#3ad4ff",
} as React.CSSProperties

const PRIMARY_RGB: [number, number, number] = [52, 229, 161]
const ACCENT_RGB: [number, number, number] = [58, 212, 255]
const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
const SANS = '"Manrope", ui-sans-serif, system-ui, sans-serif'

const PLATE =
  "qp rounded-3xl border border-border bg-card shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)]"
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

/** Page-level CSS for the glass plates, scroll reveals and the lens caustic (inline: one file, no imports). */
const PAGE_CSS = `
.qp{isolation:isolate}
.qp:not(.absolute){position:relative}
.qp::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:3;
  background:radial-gradient(360px circle at var(--mx,50%) var(--my,-30%),rgb(255 255 255/.085),rgb(255 255 255/.02) 40%,transparent 70%);
  opacity:0;transition:opacity .5s ease}
.qp::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;z-index:4;
  background:conic-gradient(from 200deg at var(--mx,50%) var(--my,0%),#34e5a1,#3ad4ff,#8b7bff,#ff6fb5,#ffc46b,#34e5a1);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);
  opacity:0;transition:opacity .5s ease}
.qp:hover::before{opacity:1}
.qp:hover::after{opacity:.8}
.qp:focus-within::after{opacity:.5}
.q-glass::after{opacity:.38}
.q-glass:hover::after{opacity:.9}
@keyframes q-spin{to{transform:rotate(1turn)}}
.q-spin{animation:q-spin 16s linear infinite}
@keyframes q-flow{to{stroke-dashoffset:-48}}
.q-flow{animation:q-flow 1.6s linear infinite}
.qr,.qr-g>*{opacity:0;transform:translate3d(0,28px,0);
  filter:drop-shadow(-5px 0 0 rgb(255 61 127/.6)) drop-shadow(5px 0 0 rgb(58 212 255/.6))}
.qr:not([data-done]),.qr-g:not([data-done])>*{transition:opacity .7s ease,transform .9s cubic-bezier(.2,.75,.2,1),filter 1s ease .12s;
  transition-delay:calc(var(--i,0)*90ms)}
.qr[data-in],.qr-g[data-in]>*{opacity:1;transform:none;
  filter:drop-shadow(0 0 0 rgb(255 61 127/0)) drop-shadow(0 0 0 rgb(58 212 255/0))}
.qr[data-done],.qr-g[data-done]>*{filter:none}
@media (prefers-reduced-motion:reduce){
  .q-spin,.q-flow{animation:none}
  .qr,.qr-g>*{opacity:1;transform:none;filter:none;transition:none}
}
`

/** Fades a block in with a brief chromatic split that settles crisp (none under reduced motion). */
function useReveal<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const show = () => {
      el.dataset.in = ""
      setTimeout(() => (el.dataset.done = ""), 1700)
    }
    if (reducedMotion() || typeof IntersectionObserver === "undefined") {
      el.dataset.in = ""
      el.dataset.done = ""
      return
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        show()
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.04 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect
const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const fmtUSD = (v: number, cents = true) => (cents ? usd : usd0).format(v)
const fmtCompact = (v: number, digits = 1) => {
  if (v >= 1e6) return `$${(v / 1e6).toFixed(v >= 1e7 ? 1 : digits + 1).replace(/\.0+$/, "")}M`
  if (v >= 1e3) return `$${(v / 1e3).toFixed(digits).replace(/\.0+$/, "")}k`
  return `$${Math.round(v)}`
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const fmtDate = (d: Date, year = false) =>
  `${MONTHS[d.getMonth()]} ${d.getDate()}${year ? `, ${d.getFullYear()}` : ""}`

function useSize<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  const [size, setSize] = React.useState({ width: 0, height: 0 })
  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    setSize({ width: Math.round(r.width), height: Math.round(r.height) })
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(([entry]) =>
      setSize({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) }),
    )
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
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

/* ------------------------------------------------------------------------ */
/* Risk profiles & projection model (illustrative)                          */
/* ------------------------------------------------------------------------ */

type Risk = "reserve" | "balanced" | "growth"
type WaveTheme = { a: number[]; b: number[]; c: number[]; amp: number }

const RISKS: Record<
  Risk,
  { label: string; apy: number; wiggle: number; band: number; mix: string; liquidity: string; theme: WaveTheme }
> = {
  reserve: {
    label: "Reserve",
    apy: 4.31,
    wiggle: 0.04,
    band: 0,
    mix: "Government money market funds",
    liquidity: "Same day",
    theme: { a: [0.3, 0.85, 1.0], b: [0.14, 0.4, 1.0], c: [0.55, 0.75, 1.0], amp: 0.62 },
  },
  balanced: {
    label: "Balanced",
    apy: 4.92,
    wiggle: 0.07,
    band: 0.0018,
    mix: "Laddered T-bills + MMF",
    liquidity: "T+1",
    theme: { a: [0.22, 0.95, 0.66], b: [0.2, 0.78, 1.0], c: [0.3, 0.7, 1.0], amp: 0.92 },
  },
  growth: {
    label: "Growth",
    apy: 5.46,
    wiggle: 0.16,
    band: 0.0055,
    mix: "T-bills + short IG credit",
    liquidity: "T+2",
    theme: { a: [0.62, 1.0, 0.55], b: [0.2, 0.92, 0.62], c: [0.24, 0.85, 1.0], amp: 1.22 },
  },
}
const RISK_ORDER: Risk[] = ["reserve", "balanced", "growth"]

const DEPOSIT_STEPS = (() => {
  const out: number[] = []
  for (let e = 3; e <= 6; e++)
    for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5]) {
      const v = m * 10 ** e
      if (v <= 5e6) out.push(v)
    }
  return out
})()

const START = new Date(2027, 0, 14)
const DAY_MS = 86400000
const MONTH_DATES = Array.from({ length: 13 }, (_, m) => new Date(2027, m, 14))
const MONTH_DAY = MONTH_DATES.map((d) => Math.round((d.getTime() - START.getTime()) / DAY_MS))
const DAYS = MONTH_DAY[12]

type Series = { bal: Float64Array; up: Float64Array; lo: Float64Array; apy: number[]; deposit: number }

function buildSeries(deposit: number, risk: Risk): Series {
  const r = RISKS[risk]
  const apy = Array.from({ length: 13 }, (_, m) => r.apy + r.wiggle * Math.sin(m * 0.85 + 0.6) - 0.1 * (m / 12))
  const bal = new Float64Array(DAYS + 1)
  const up = new Float64Array(DAYS + 1)
  const lo = new Float64Array(DAYS + 1)
  bal[0] = up[0] = lo[0] = deposit
  let m = 0
  for (let d = 1; d <= DAYS; d++) {
    while (m < 11 && d - 1 >= MONTH_DAY[m + 1]) m++
    bal[d] = bal[d - 1] * (1 + apy[m] / 100 / 365)
    const spread = deposit * r.band * Math.sqrt(d / DAYS)
    up[d] = bal[d] + spread
    lo[d] = bal[d] - spread
  }
  return { bal, up, lo, apy, deposit }
}

const balanceAt = (s: Series, months: number) => {
  const m = clamp(months, 0, 12)
  const i = Math.min(Math.floor(m), 11)
  const day = MONTH_DAY[i] + (MONTH_DAY[i + 1] - MONTH_DAY[i]) * (m - i)
  const d0 = Math.floor(day)
  const d1 = Math.min(d0 + 1, DAYS)
  return s.bal[d0] + (s.bal[d1] - s.bal[d0]) * (day - d0)
}

/* ------------------------------------------------------------------------ */
/* Sliced Waves — WebGL2 background                                         */
/* ------------------------------------------------------------------------ */

const WAVE_VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const WAVE_FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uAmp;
uniform float uSpacing;
uniform float uAngle;
uniform float uFade;
uniform float uGain;
uniform float uCentre;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
uniform vec3 uPointer;
// Lens mode: xy = lens centre in field CSS px, z = lens diameter (CSS px), w = 1 when on.
uniform vec4 uLens;
// Per-channel magnification (R, G, B) for chromatic dispersion.
uniform vec3 uK;
// Extra dispersion that grows towards the rim (r²), so the centre stays crisp.
uniform float uRim;
out vec4 outColor;

float field(float u, float t, float seed) {
  float slow = sin(u * 2.3 + t * 0.21 + seed);
  float a = sin(u * 5.4 - t * 0.62 + seed * 1.3);
  float b = sin(u * 11.9 + t * 0.94 + seed * 2.7);
  float c = sin(u * 24.0 - t * 1.7 + seed * 4.1);
  float v = 0.42 * a + 0.26 * b * (0.6 + 0.4 * slow) + 0.12 * c + 0.2 * slow;
  return clamp(0.5 + 0.5 * v, 0.0, 1.0);
}

vec3 sceneAt(vec2 frag) {
  vec2 mid = uRes * 0.5;
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  vec2 q = frag - mid;
  vec2 p = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y) + mid;

  float sp = uSpacing;
  float col = floor(p.x / sp);
  float halfW = sp * 0.29;
  float cell = max(sp * 0.46, 4.0);
  float px = 1.0 / uDpr;
  vec3 acc = vec3(0.0);

  for (int r = 0; r < 2; r++) {
    float fr = float(r);
    float seed = fr * 2.1;
    for (int k = -1; k <= 1; k++) {
      float cx = (col + float(k) + 0.5) * sp;
      float u = cx / max(uRes.x, 1.0);
      float h = field(u, uTime, seed);
      float pd = (cx - uPointer.x) / (uRes.x * 0.06);
      h = clamp(h + uPointer.z * 0.38 * exp(-pd * pd), 0.0, 1.25);
      float centre = uRes.y * (uCentre + fr * 0.06 + 0.045 * sin(u * 3.2 + uTime * 0.27 + fr * 2.0));
      float hh = uRes.y * (0.012 + mix(0.27, 0.16, fr) * uAmp * pow(h, 1.8));
      float dx = p.x - cx;
      float dy = p.y - centre;
      float ady = abs(dy);

      float gy = 1.0 - smoothstep(hh * 0.4, hh + sp * 3.5, ady);
      // Neighbour columns only add glow, and far-off pixels get nothing: skip the work.
      if (gy <= 0.0) continue;

      float g = clamp(dy / max(hh, 1.0) * 0.5 + 0.5, 0.0, 1.0);
      vec3 tint = mix(uColA, uColB, clamp(g * 0.55 + u * 0.75 - 0.15, 0.0, 1.0));
      tint = mix(tint, uColC, fr * 0.55);
      float energy = (0.45 + 1.0 * h) * mix(1.0, 0.62, fr);

      if (k == 0) {
        float bx = 1.0 - smoothstep(halfW - px, halfW + px, abs(dx));
        float by = 1.0 - smoothstep(hh - px, hh + px, ady);
        float f = 1.0 - abs(fract(ady / cell) - 0.5) * 2.0;
        float edge = 2.0 * px / cell;
        float slice = smoothstep(0.34 - edge, 0.34 + edge, f);
        float tip = exp(-pow((hh - ady) / (cell * 1.4), 2.0));
        acc += tint * bx * by * slice * energy * (1.0 + 1.3 * tip);
      }
      float gx = exp(-dx * dx / (sp * sp * 0.85)) * (1.0 - smoothstep(sp, sp * 1.5, abs(dx)));
      acc += tint * gx * gy * 0.15 * energy;
    }
  }

  vec3 m = 1.0 - exp(-acc * uGain * 1.2);
  vec2 uv = frag / uRes;
  float fx = smoothstep(0.0, uFade, uv.x) * smoothstep(0.0, uFade, 1.0 - uv.x);
  float fy = smoothstep(0.0, uFade * 0.7, uv.y) * smoothstep(0.0, uFade * 0.9, 1.0 - uv.y);
  return m * fx * fy;
}

void main() {
  vec3 m;
  if (uLens.w > 0.5) {
    vec2 q = vec2(gl_FragCoord.x, uLens.z * uDpr - gl_FragCoord.y) / uDpr - uLens.z * 0.5;
    float r2 = dot(q, q) / (0.25 * uLens.z * uLens.z);
    // Corners of the square canvas are hidden by the round lens: skip them.
    if (r2 > 1.02) {
      outColor = vec4(0.0);
      return;
    }
    r2 = min(r2, 1.0);
    vec3 k = uK * (1.0 + vec3(-1.0, 0.0, 1.0) * uRim * r2 * r2);
    // Two taps: red from the inner zoom, cyan (G+B) from the outer — red/cyan fringes at 2/3 the cost.
    vec3 a = sceneAt(uLens.xy + q / k.x);
    vec3 b = sceneAt(uLens.xy + q / k.z);
    m = vec3(a.r, b.g, b.b);
  } else {
    m = sceneAt(vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr);
  }
  outColor = vec4(m, max(m.r, max(m.g, m.b)));
}`

type WaveUniforms = {
  w: number
  h: number
  dpr: number
  time: number
  amp: number
  spacing: number
  angle: number
  fade: number
  gain: number
  centre: number
  a: number[]
  b: number[]
  c: number[]
  ptr: [number, number, number]
  lens?: { x: number; y: number; d: number; k: [number, number, number]; rim: number }
}

/** Compiles the sliced-wave program on a canvas; shared by the background and the hero lens. */
function createWaveRenderer(canvas: HTMLCanvasElement) {
  let gl: WebGL2RenderingContext | null = null
  try {
    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" })
  } catch {
    gl = null
  }
  if (!gl) return null
  const compile = (type: number, src: string) => {
    const sh = gl!.createShader(type)
    if (!sh) return null
    gl!.shaderSource(sh, src)
    gl!.compileShader(sh)
    return gl!.getShaderParameter(sh, gl!.COMPILE_STATUS) ? sh : null
  }
  const vs = compile(gl.VERTEX_SHADER, WAVE_VERT)
  const fs = compile(gl.FRAGMENT_SHADER, WAVE_FRAG)
  const prog = gl.createProgram()
  if (!vs || !fs || !prog) return null
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  const vao = gl.createVertexArray()
  const names = ["uRes", "uDpr", "uTime", "uAmp", "uSpacing", "uAngle", "uFade", "uGain", "uCentre", "uColA", "uColB", "uColC", "uPointer", "uLens", "uK", "uRim"]
  const U = Object.fromEntries(names.map((n) => [n, gl!.getUniformLocation(prog, n)]))
  const draw = (u: WaveUniforms) => {
    const g = gl!
    if (g.isContextLost()) return
    g.viewport(0, 0, canvas.width, canvas.height)
    g.clearColor(0, 0, 0, 0)
    g.clear(g.COLOR_BUFFER_BIT)
    g.useProgram(prog)
    g.bindVertexArray(vao)
    g.uniform2f(U.uRes, u.w, u.h)
    g.uniform1f(U.uDpr, u.dpr)
    g.uniform1f(U.uTime, u.time)
    g.uniform1f(U.uAmp, u.amp)
    g.uniform1f(U.uSpacing, u.spacing)
    g.uniform1f(U.uAngle, u.angle)
    g.uniform1f(U.uFade, u.fade)
    g.uniform1f(U.uGain, u.gain)
    g.uniform1f(U.uCentre, u.centre)
    g.uniform3fv(U.uColA, u.a)
    g.uniform3fv(U.uColB, u.b)
    g.uniform3fv(U.uColC, u.c)
    g.uniform3f(U.uPointer, u.ptr[0], u.ptr[1], u.ptr[2])
    const l = u.lens
    g.uniform4f(U.uLens, l ? l.x : 0, l ? l.y : 0, l ? l.d : 0, l ? 1 : 0)
    g.uniform3f(U.uK, l ? l.k[0] : 1, l ? l.k[1] : 1, l ? l.k[2] : 1)
    g.uniform1f(U.uRim, l ? l.rim : 0)
    g.drawArrays(g.TRIANGLES, 0, 3)
  }
  return { gl, draw }
}

/** What the hero lens needs to mirror the wave field after every frame. */
type WaveFrame = {
  canvas: HTMLCanvasElement
  /** CSS size of the field and canvas pixels per CSS px. */
  w: number
  h: number
  scale: number
  time: number
  amp: number
  /** Smoothed swell strength the shader used this frame. */
  swell: number
  /** rAF timestamp of the frame (or performance.now() for one-off draws). */
  now: number
  /** Everything the shader used, so a lens can re-render the same field at its own zoom. */
  uniforms: WaveUniforms
}

type WaveControl = { redraw: () => void; running: () => boolean }

/** Same maths as the shader's `field()` and ribbon centre, for placing things on the crest. */
const waveField = (u: number, t: number, seed: number) => {
  const slow = Math.sin(u * 2.3 + t * 0.21 + seed)
  const a = Math.sin(u * 5.4 - t * 0.62 + seed * 1.3)
  const b = Math.sin(u * 11.9 + t * 0.94 + seed * 2.7)
  const c = Math.sin(u * 24.0 - t * 1.7 + seed * 4.1)
  const v = 0.42 * a + 0.26 * b * (0.6 + 0.4 * slow) + 0.12 * c + 0.2 * slow
  return clamp(0.5 + 0.5 * v, 0, 1)
}
const waveCentre = (u: number, t: number, centre: number) => centre + 0.045 * Math.sin(u * 3.2 + t * 0.27)

type SlicedWavesProps = {
  theme: WaveTheme
  /** Rotation in degrees. */
  rotation?: number
  /** Bar pitch in CSS px. */
  spacing?: number
  gain?: number
  /** Vertical centre of the main ribbon, 0–1. */
  centre?: number
  fade?: number
  className?: string
  /** Called right after every rendered frame (same rAF), e.g. to copy pixels into a lens. */
  onFrame?: React.MutableRefObject<((f: WaveFrame) => void) | null>
  /** When set, this drives the swell instead of the mouse (x, y in CSS px; z 0–1). */
  swell?: React.MutableRefObject<{ x: number; y: number; z: number }>
  /** Lets a lens ask for a one-off frame while the loop is paused. */
  control?: React.MutableRefObject<WaveControl | null>
}

/** Fragment budget: software GL stays fluid, and the soft glow hides the upscale. */
const WAVE_PIXEL_BUDGET = 320000

function SlicedWaves({
  theme,
  rotation = 0,
  spacing = 14,
  gain = 1,
  centre = 0.6,
  fade = 0.16,
  className,
  onFrame,
  swell,
  control,
}: SlicedWavesProps) {
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = React.useState(false)
  const opts = React.useRef({ theme, rotation, spacing, gain, centre, fade })
  opts.current = { theme, rotation, spacing, gain, centre, fade }
  const api = React.useRef<{ themeChanged: () => void } | null>(null)

  React.useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const renderer = createWaveRenderer(canvas)
    if (!renderer) {
      setFailed(true)
      return
    }

    const reduced = reducedMotion()
    const t0 = opts.current.theme
    const cur = { a: [...t0.a], b: [...t0.b], c: [...t0.c], amp: t0.amp }
    const ptr = { x: -9999, y: 0, z: 0, tz: 0 }
    let w = 1
    let h = 1
    let dpr = 1
    let time = reduced ? 4.2 : 1.5
    let raf = 0
    let last = 0
    let onScreen = true
    let lost = false

    const draw = (now = performance.now()) => {
      if (lost) return
      const o = opts.current
      if (swell) {
        ptr.x = swell.current.x
        ptr.y = swell.current.y
        if (!raf) ptr.z = swell.current.z
      }
      const u: WaveUniforms = {
        w,
        h,
        dpr,
        time,
        amp: cur.amp,
        spacing: o.spacing,
        angle: (o.rotation * Math.PI) / 180,
        fade: o.fade,
        gain: o.gain,
        centre: o.centre,
        a: cur.a,
        b: cur.b,
        c: cur.c,
        ptr: [ptr.x, ptr.y, ptr.z],
      }
      renderer.draw(u)
      // The drawing buffer is still valid inside this task, so the lens can copy it now.
      onFrame?.current?.({ canvas, w, h, scale: dpr, time, amp: cur.amp, swell: ptr.z, now, uniforms: u })
    }
    const snapTheme = () => {
      const t = opts.current.theme
      cur.a = [...t.a]
      cur.b = [...t.b]
      cur.c = [...t.c]
      cur.amp = t.amp
    }
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 20)
      last = now
      time += dt
      const k = 1 - Math.exp(-dt * 3.2)
      const t = opts.current.theme
      for (const key of ["a", "b", "c"] as const) for (let i = 0; i < 3; i++) cur[key][i] += (t[key][i] - cur[key][i]) * k
      cur.amp += (t.amp - cur.amp) * k
      const tz = swell ? swell.current.z : ptr.tz
      ptr.z += (tz - ptr.z) * (1 - Math.exp(-dt * 5))
      draw(now)
      raf = requestAnimationFrame(tick)
    }
    const running = () => raf !== 0
    const start = () => {
      if (running() || reduced || !onScreen || document.hidden || lost) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }
    const resize = () => {
      const r = wrap.getBoundingClientRect()
      w = Math.max(1, r.width)
      h = Math.max(1, r.height)
      dpr = Math.min(window.devicePixelRatio || 1, 2, 2400 / Math.max(w, 1), Math.sqrt(WAVE_PIXEL_BUDGET / (w * h)))
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      draw()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      if (onScreen) start()
      else stop()
    })
    io.observe(wrap)
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener("visibilitychange", onVis)
    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect()
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      ptr.tz = inside && e.pointerType === "mouse" ? 1 : 0
      if (inside) {
        ptr.x = e.clientX - r.left
        ptr.y = e.clientY - r.top
      }
    }
    if (!reduced && !swell) window.addEventListener("pointermove", onMove, { passive: true })
    const onLost = (e: Event) => {
      e.preventDefault()
      lost = true
      stop()
      if (control) control.current = null
      setFailed(true)
    }
    canvas.addEventListener("webglcontextlost", onLost)
    api.current = {
      themeChanged: () => {
        if (!running()) {
          snapTheme()
          draw()
          return
        }
        // Throttled frames (background tab, off-screen iframe): never leave a stale colour.
        setTimeout(() => {
          if (running() && performance.now() - last > 100) {
            snapTheme()
            draw()
          }
        }, 500)
      },
    }
    if (control) control.current = { redraw: () => draw(), running }
    start()
    return () => {
      if (control) control.current = null
      stop()
      ro.disconnect()
      io.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      window.removeEventListener("pointermove", onMove)
      canvas.removeEventListener("webglcontextlost", onLost)
      api.current = null
    }
  }, [])

  React.useEffect(() => {
    api.current?.themeChanged()
  }, [theme])

  return (
    <div ref={wrapRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className ?? ""}`}>
      {failed ? (
        <div className="absolute inset-0" style={waveFallback(theme, centre, spacing)} />
      ) : (
        <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      )}
    </div>
  )
}

const waveFallback = (theme: WaveTheme, centre: number, spacing: number): React.CSSProperties => ({
  background: `radial-gradient(60% 45% at 50% ${centre * 100}%, rgb(${theme.a.map((v) => Math.round(v * 255)).join(" ")} / 0.28), transparent 70%), repeating-linear-gradient(90deg, rgb(52 229 161 / 0.09) 0 4px, transparent 4px ${spacing}px)`,
  maskImage: "linear-gradient(to bottom, transparent, black 30%, black 75%, transparent)",
})

/* ------------------------------------------------------------------------ */
/* Wake Slider — deposit amount                                             */
/* ------------------------------------------------------------------------ */

const mixRgb = (t: number) =>
  `rgb(${PRIMARY_RGB.map((c, i) => Math.round(c + (ACCENT_RGB[i] - c) * t)).join(" ")})`

type WakeSliderProps = {
  steps: number[]
  index: number
  onIndexChange: (i: number) => void
  format: (v: number) => string
  labelledBy: string
  ticks: number[]
}

const WAKE_H = 92
const BAR_REST = 20

function WakeSlider({ steps, index, onIndexChange, format, labelledBy, ticks }: WakeSliderProps) {
  const [rootRef, { width }] = useSize<HTMLDivElement>()
  const n = steps.length
  const count = width ? clamp(Math.floor(width / 9), 26, 56) : 0
  const frac = index / (n - 1)
  const barRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const thumbRef = React.useRef<HTMLDivElement>(null)
  const indexRef = React.useRef(index)
  indexRef.current = index
  const [dragging, setDragging] = React.useState(false)
  const sim = React.useRef({
    pos: frac,
    vel: 0,
    target: frac,
    h: new Float64Array(64).fill(1),
    hv: new Float64Array(64),
    filled: [] as (boolean | undefined)[],
    dragging: false,
    raf: 0,
    last: 0,
  })

  const paint = () => {
    const s = sim.current
    const pos = clamp(s.pos, 0, 1)
    for (let i = 0; i < count; i++) {
      const el = barRefs.current[i]
      if (!el) continue
      el.style.transform = `scaleY(${s.h[i].toFixed(4)})`
      const filled = (i + 0.5) / count <= pos + 0.5 / count
      if (s.filled[i] !== filled) {
        s.filled[i] = filled
        const t = i / Math.max(count - 1, 1)
        el.style.background = filled
          ? `linear-gradient(to top, ${mixRgb(t)}, ${mixRgb(Math.min(1, t + 0.25))})`
          : "rgb(136 153 179 / 0.16)"
        el.style.boxShadow = filled ? `0 0 14px -2px ${mixRgb(t).replace(")", " / 0.55)")}` : "none"
      }
    }
    if (thumbRef.current) thumbRef.current.style.transform = `translateX(${pos * width}px)`
  }
  const paintRef = React.useRef(paint)
  paintRef.current = paint

  const kick = React.useCallback(() => {
    const s = sim.current
    if (reducedMotion()) {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      s.pos = s.target
      s.vel = 0
      s.h.fill(1)
      s.hv.fill(0)
      paintRef.current()
      return
    }
    if (s.raf) return
    const tick = (now: number) => {
      const dt = Math.min((now - s.last) / 1000, 1 / 30)
      s.last = now
      const k = s.dragging ? 520 : 210
      const c = s.dragging ? 42 : 24
      s.vel += (k * (s.target - s.pos) - c * s.vel) * dt
      s.pos += s.vel * dt
      const cnt = Math.max(barRefs.current.filter(Boolean).length, 1)
      const energy = Math.min(Math.abs(s.vel) * 1.4, 1.5)
      const dir = Math.sign(s.vel)
      const sigma = 1.6 + energy * 2.6
      let moving = Math.abs(s.target - s.pos) > 1e-4 || Math.abs(s.vel) > 1e-3 || s.dragging
      for (let i = 0; i < cnt; i++) {
        const d = ((i + 0.5) / cnt - s.pos) * cnt
        const trail = d + dir * energy * 2.2
        const goal = 1 + energy * 2.7 * Math.exp(-(trail * trail) / (2 * sigma * sigma))
        s.hv[i] += (260 * (goal - s.h[i]) - 13 * s.hv[i]) * dt
        s.h[i] += s.hv[i] * dt
        if (Math.abs(goal - s.h[i]) > 1e-3 || Math.abs(s.hv[i]) > 1e-2) moving = true
      }
      if (!moving) {
        s.raf = 0
        s.pos = s.target
        s.vel = 0
        s.h.fill(1)
        s.hv.fill(0)
        paintRef.current()
        return
      }
      paintRef.current()
      s.raf = requestAnimationFrame(tick)
    }
    s.last = performance.now()
    s.raf = requestAnimationFrame(tick)
  }, [])

  useIsoLayoutEffect(() => {
    sim.current.filled = []
    paintRef.current()
  }, [count, width])

  React.useEffect(() => {
    const s = sim.current
    if (!s.dragging) s.target = frac
    kick()
    const watchdog = setTimeout(() => {
      if (s.raf && performance.now() - s.last > 100) {
        cancelAnimationFrame(s.raf)
        s.raf = 0
        s.pos = s.target
        s.vel = 0
        s.h.fill(1)
        s.hv.fill(0)
        paintRef.current()
      }
    }, 500)
    return () => clearTimeout(watchdog)
  }, [frac, kick])

  React.useEffect(() => () => cancelAnimationFrame(sim.current.raf), [])

  const fracAt = (clientX: number) => {
    const r = rootRef.current?.getBoundingClientRect()
    return r ? clamp((clientX - r.left) / Math.max(r.width, 1), 0, 1) : 0
  }
  const set = (i: number) => {
    const next = clamp(Math.round(i), 0, n - 1)
    if (next !== indexRef.current) {
      indexRef.current = next
      onIndexChange(next)
    }
  }
  const dragTo = (clientX: number) => {
    const f = fracAt(clientX)
    sim.current.target = f
    set(f * (n - 1))
    kick()
  }
  const end = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    const s = sim.current
    if (!s.dragging) return
    s.dragging = false
    setDragging(false)
    s.target = indexRef.current / (n - 1)
    kick()
  }

  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4 }
    let next: number
    if (e.key in map) next = indexRef.current + map[e.key]
    else if (e.key === "Home") next = 0
    else if (e.key === "End") next = n - 1
    else return
    e.preventDefault()
    set(next)
  }

  const value = steps[index]

  return (
    <div>
      <div
        ref={rootRef}
        role="slider"
        tabIndex={0}
        aria-labelledby={labelledBy}
        aria-valuemin={steps[0]}
        aria-valuemax={steps[n - 1]}
        aria-valuenow={value}
        aria-valuetext={format(value)}
        data-dragging={dragging || undefined}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.preventDefault()
          e.currentTarget.setPointerCapture(e.pointerId)
          e.currentTarget.focus({ preventScroll: true })
          sim.current.dragging = true
          setDragging(true)
          dragTo(e.clientX)
        }}
        onPointerMove={(e) => {
          if (sim.current.dragging) dragTo(e.clientX)
        }}
        onPointerUp={end}
        onPointerCancel={end}
        className={`relative w-full touch-none select-none rounded-xl ${dragging ? "cursor-grabbing" : "cursor-grab"} ${FOCUS}`}
        style={{ height: WAKE_H }}
      >
        <div className="absolute inset-x-0 bottom-[14px] h-px bg-border" />
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              barRefs.current[i] = el
            }}
            className="absolute bottom-[18px] origin-bottom rounded-full"
            style={{
              left: `calc(${((i + 0.5) / count) * 100}% - 2px)`,
              width: 4,
              height: BAR_REST,
              background: "rgb(136 153 179 / 0.16)",
            }}
          />
        ))}
        <div ref={thumbRef} className="pointer-events-none absolute left-0 top-0 h-full" aria-hidden="true">
          <div className="absolute bottom-[8px] h-[74px] w-[2px] -translate-x-1/2 rounded-full bg-gradient-to-t from-white/90 to-white/0" />
          <div
            className="absolute bottom-[8px] size-[14px] -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-primary shadow-[0_0_0_5px_rgb(52_229_161/0.18),0_0_18px_rgb(52_229_161/0.6)] transition-[scale] duration-300"
            style={{ scale: dragging ? "1.25" : "1" }}
          />
        </div>
      </div>
      <div className="relative mt-1 h-4" aria-hidden="true">
        {ticks.map((t) => {
          const i = steps.indexOf(t)
          const f = i / (n - 1)
          return (
            <span
              key={t}
              className="absolute text-[10px] tabular-nums text-muted-foreground"
              style={{
                left: `${f * 100}%`,
                transform: `translateX(${f === 0 ? "0" : f === 1 ? "-100%" : "-50%"})`,
                fontFamily: MONO,
              }}
            >
              {fmtCompact(t, 0)}
            </span>
          )
        })}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Prism capsule segmented control — risk profile                           */
/* ------------------------------------------------------------------------ */

const SEG_H = 52
const SEG_LENS_H = 42
const SEG_PAD = 5

const SegScene = React.memo(function SegScene({
  width,
  selected,
  detail,
}: {
  width: number
  selected: number
  detail?: boolean
}) {
  const seg = (width - SEG_PAD * 2) / RISK_ORDER.length
  return (
    <div className={detail ? "absolute inset-0 bg-muted" : "absolute inset-0 rounded-full bg-muted"} style={{ width, height: SEG_H }}>
      {RISK_ORDER.map((r, i) => (
        <div
          key={r}
          className="absolute flex flex-col items-center justify-center"
          style={{ left: SEG_PAD + seg * i, width: seg, top: 0, height: SEG_H }}
        >
          <span
            className={`text-[13px] font-semibold tracking-tight ${i === selected ? "text-foreground" : "text-muted-foreground"}`}
            style={{ lineHeight: 1, transform: detail ? "translateY(-4px)" : undefined }}
          >
            {RISKS[r].label}
          </span>
          {detail && (
            <span className="text-primary" style={{ fontFamily: MONO, fontSize: 6, lineHeight: 1, marginTop: 1 }}>
              {RISKS[r].apy.toFixed(2)}% APY · {RISKS[r].liquidity}
            </span>
          )}
        </div>
      ))}
      {Array.from({ length: RISK_ORDER.length - 1 }, (_, i) => (
        <div
          key={i}
          className="absolute w-px bg-foreground/10"
          style={{ left: SEG_PAD + seg * (i + 1), top: 16, height: SEG_H - 32 }}
        />
      ))}
    </div>
  )
})

function PrismSegmented({
  value,
  onChange,
  labelledBy,
}: {
  value: Risk
  onChange: (r: Risk) => void
  labelledBy: string
}) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const [rootRef, { width }] = useSize<HTMLDivElement>()
  const lensRef = React.useRef<HTMLDivElement>(null)
  const btnRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const selected = RISK_ORDER.indexOf(value)
  const [pressed, setPressed] = React.useState(false)
  const sim = React.useRef({ pos: selected, vel: 0, target: selected, raf: 0, last: 0 })
  const seg = (width - SEG_PAD * 2) / RISK_ORDER.length
  const mag = 1.32
  const dispersion = 0.6

  const paint = () => {
    const el = lensRef.current
    if (!el || !width) return
    const s = sim.current
    const w = seg
    const cx = SEG_PAD + seg * (clamp(s.pos, -0.1, 2.1) + 0.5)
    const cy = SEG_H / 2
    const speed = Math.min(Math.abs(s.vel), 4)
    const stretch = Math.min(speed * 0.07, 0.22)
    const spread = (0.1 * dispersion + speed * 0.02) * (SEG_LENS_H / w) * 1.2
    el.style.width = `${w}px`
    el.style.transform = `translate(${cx - w / 2}px, ${cy - SEG_LENS_H / 2}px)`
    const body = el.firstElementChild as HTMLElement | null
    if (body) body.style.transform = `scale(${1 + stretch}, ${1 - stretch * 0.55})`
    el.querySelectorAll<HTMLElement>("[data-prism-layer]").forEach((layer, i) => {
      layer.style.transformOrigin = `${cx}px ${cy}px`
      layer.style.transform = `translate(${w / 2 - cx}px, ${SEG_LENS_H / 2 - cy}px) scale(${mag * (1 + (i - 1) * spread)})`
    })
  }
  const paintRef = React.useRef(paint)
  paintRef.current = paint
  useIsoLayoutEffect(() => paintRef.current(), [width])

  React.useEffect(() => {
    const s = sim.current
    s.target = selected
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
  }, [selected])
  React.useEffect(() => () => cancelAnimationFrame(sim.current.raf), [])

  const choose = (i: number, focus = false) => {
    const next = (i + RISK_ORDER.length) % RISK_ORDER.length
    onChange(RISK_ORDER[next])
    if (focus) btnRefs.current[next]?.focus()
  }

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="relative w-full select-none rounded-full border border-border"
      style={{ height: SEG_H }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
    >
      <ChannelFilters uid={uid} />
      <div className="absolute inset-0 overflow-hidden rounded-full">
        <SegScene width={width} selected={selected} />
      </div>
      {width > 0 && (
        <div
          ref={lensRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
          style={{ height: SEG_LENS_H, scale: pressed ? "1.12" : "1", transition: PRESS }}
        >
          <div className={`relative size-full rounded-full ${LENS_SHADOW}`}>
            <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
              {CHANNELS.map((c) => (
                <div
                  key={c}
                  data-prism-layer=""
                  className="absolute left-0 top-0"
                  style={{ width, height: SEG_H, filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}
                >
                  <SegScene width={width} selected={selected} detail />
                </div>
              ))}
            </div>
            <div className="absolute inset-0 rounded-full" style={HIGHLIGHT} />
          </div>
        </div>
      )}
      {RISK_ORDER.map((r, i) => (
        <button
          key={r}
          ref={(el) => {
            btnRefs.current[i] = el
          }}
          type="button"
          role="radio"
          aria-checked={i === selected}
          aria-label={`${RISKS[r].label}: ${RISKS[r].apy.toFixed(2)}% APY, ${RISKS[r].mix}`}
          tabIndex={i === selected ? 0 : -1}
          onClick={() => choose(i)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowDown") choose(selected + 1, true)
            else if (e.key === "ArrowLeft" || e.key === "ArrowUp") choose(selected - 1, true)
            else if (e.key === "Home") choose(0, true)
            else if (e.key === "End") choose(RISK_ORDER.length - 1, true)
            else return
            e.preventDefault()
          }}
          className={`absolute top-[5px] cursor-pointer rounded-full bg-transparent ${FOCUS} focus-visible:outline-offset-2`}
          style={{ left: SEG_PAD + seg * i, width: seg, height: SEG_LENS_H }}
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Yield chart with the Prism month lens                                    */
/* ------------------------------------------------------------------------ */

const PAD = { l: 14, r: 62, t: 26, b: 34 }

type ChartSceneProps = { width: number; height: number; series: Series; idp: string; detail?: boolean }

const ChartScene = React.memo(function ChartScene({ width, height, series, idp, detail }: ChartSceneProps) {
  const pw = Math.max(1, width - PAD.l - PAD.r)
  const ph = Math.max(1, height - PAD.t - PAD.b)
  const dep = series.deposit
  const lo = dep * 0.996
  const hi = dep * 1.064
  const x = (day: number) => PAD.l + (day / DAYS) * pw
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * ph
  const pts = (arr: Float64Array, step = 3) => {
    let d = ""
    for (let i = 0; i <= DAYS; i += step) d += `${i ? "L" : "M"}${x(i).toFixed(1)},${y(arr[i]).toFixed(1)}`
    if (DAYS % step) d += `L${x(DAYS).toFixed(1)},${y(arr[DAYS]).toFixed(1)}`
    return d
  }
  const line = pts(series.bal, 2)
  const area = `${line}L${x(DAYS)},${PAD.t + ph}L${x(0)},${PAD.t + ph}Z`
  const hasBand = series.up[DAYS] - series.lo[DAYS] > 1e-6
  const band = hasBand
    ? `${pts(series.up, 4)}${pts(series.lo, 4).replace("M", "L").split("L").slice(1).reverse().map((p) => `L${p}`).join("")}Z`
    : ""
  const grid = [0, 0.015, 0.03, 0.045, 0.06].map((k) => dep * (1 + k))
  const fine = Array.from({ length: 25 }, (_, i) => dep * (1 + i * 0.0025))

  return (
    <div className={detail ? "absolute inset-0 bg-card" : "absolute inset-0 bg-card"} style={{ width, height }}>
      <svg width={width} height={height} className="absolute inset-0" aria-hidden="true">
        <defs>
          <linearGradient id={`${idp}-area`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--primary)" stopOpacity="0.32" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${idp}-line`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="var(--accent)" />
            <stop offset="1" stopColor="var(--primary)" />
          </linearGradient>
        </defs>
        {detail &&
          fine.map((v, i) =>
            i % 6 ? (
              <line key={i} x1={PAD.l} x2={PAD.l + pw} y1={y(v)} y2={y(v)} stroke="var(--foreground)" strokeOpacity="0.05" strokeWidth="0.5" />
            ) : null,
          )}
        {grid.map((v, i) => (
          <line
            key={i}
            x1={PAD.l}
            x2={PAD.l + pw}
            y1={y(v)}
            y2={y(v)}
            stroke="var(--foreground)"
            strokeOpacity={i === 0 ? 0.16 : 0.07}
            strokeDasharray={i === 0 ? undefined : "2 4"}
          />
        ))}
        {hasBand && <path d={band} fill="var(--accent)" fillOpacity="0.08" />}
        <path d={area} fill={`url(#${idp}-area)`} />
        <path d={line} fill="none" stroke={`url(#${idp}-line)`} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
        {MONTH_DAY.map((d, m) => (
          <circle key={m} cx={x(d)} cy={y(series.bal[d])} r={detail ? 1.6 : 2.4} fill="var(--card)" stroke="var(--primary)" strokeWidth="1.25" />
        ))}
        {Array.from({ length: Math.floor(DAYS / 7) + 1 }, (_, wk) => (
          <line
            key={wk}
            x1={x(wk * 7)}
            x2={x(wk * 7)}
            y1={PAD.t + ph + 4}
            y2={PAD.t + ph + (detail ? 7 : 5)}
            stroke="var(--foreground)"
            strokeOpacity={detail ? 0.4 : 0.16}
            strokeWidth={detail ? 0.5 : 1}
          />
        ))}
      </svg>
      {grid.map((v, i) => (
        <span
          key={i}
          className="absolute -translate-y-1/2 text-[10px] tabular-nums text-muted-foreground"
          style={{ left: PAD.l + pw + 10, top: y(v), fontFamily: MONO }}
        >
          {fmtCompact(v, v >= 1e6 ? 2 : 1)}
        </span>
      ))}
      {MONTH_DATES.map((d, m) =>
        m % (width < 480 ? 3 : 1) === 0 ? (
          <span
            key={m}
            className="absolute -translate-x-1/2 text-[10px] text-muted-foreground"
            style={{ left: x(MONTH_DAY[m]), top: PAD.t + ph + 12, fontFamily: MONO }}
          >
            {MONTHS[d.getMonth()]}
          </span>
        ) : null,
      )}
      {detail && (
        <>
          {fine.map((v, i) =>
            i % 6 ? (
              <span
                key={`f${i}`}
                className="absolute -translate-y-1/2 tabular-nums text-muted-foreground"
                style={{ left: PAD.l + pw + 10, top: y(v), fontFamily: MONO, fontSize: 5.5, lineHeight: 1 }}
              >
                {fmtUSD(v, false)}
              </span>
            ) : null,
          )}
          {Array.from({ length: Math.floor(DAYS / 7) + 1 }, (_, wk) =>
            wk % 4 ? (
              <span
                key={`w${wk}`}
                className="absolute -translate-x-1/2 text-muted-foreground"
                style={{ left: x(wk * 7), top: PAD.t + ph + 9, fontFamily: MONO, fontSize: 5.5, lineHeight: 1 }}
              >
                {fmtDate(new Date(START.getTime() + wk * 7 * DAY_MS))}
              </span>
            ) : null,
          )}
          {MONTH_DAY.map((d, m) => (
            <div
              key={`m${m}`}
              className="absolute flex -translate-x-1/2 flex-col items-center tabular-nums"
              style={{ left: x(d), top: y(series.bal[d]) + 6, fontFamily: MONO, fontSize: 5.5, lineHeight: 1.25 }}
            >
              <span className="text-muted-foreground">{fmtDate(MONTH_DATES[m])}{m === 12 ? " '28" : ""}</span>
              <span className="font-medium text-foreground">{fmtUSD(series.bal[d])}</span>
              <span className="text-primary">{series.apy[Math.min(m, 12)].toFixed(2)}% APY</span>
            </div>
          ))}
        </>
      )}
    </div>
  )
})

function YieldChart({
  series,
  month,
  onMonthChange,
}: {
  series: Series
  month: number
  onMonthChange: (m: number) => void
}) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const [rootRef, { width }] = useSize<HTMLDivElement>()
  const height = width && width < 520 ? 250 : 320
  const D = width && width < 520 ? 84 : 100
  const mag = 1.55
  const dispersion = 0.55
  const lensRef = React.useRef<HTMLDivElement>(null)
  const monthRef = React.useRef(month)
  monthRef.current = month
  const [active, setActive] = React.useState(false)
  const sim = React.useRef({ pos: month, vel: 0, target: month, raf: 0, last: 0, dragging: false })
  const pw = Math.max(1, width - PAD.l - PAD.r)
  const ph = Math.max(1, height - PAD.t - PAD.b)
  const lo = series.deposit * 0.996
  const hi = series.deposit * 1.064
  const geo = React.useRef({ pw, ph, lo, hi, D, series })
  geo.current = { pw, ph, lo, hi, D, series }

  const point = (t: number) => {
    const g = geo.current
    const m = clamp(t, 0, 12)
    const i = Math.min(Math.floor(m), 11)
    const day = MONTH_DAY[i] + (MONTH_DAY[i + 1] - MONTH_DAY[i]) * (m - i)
    return {
      x: PAD.l + (day / DAYS) * g.pw,
      y: PAD.t + (1 - (balanceAt(g.series, m) - g.lo) / (g.hi - g.lo)) * g.ph,
    }
  }

  const paint = () => {
    const el = lensRef.current
    if (!el || !width) return
    const s = sim.current
    const { x: cx, y: cy } = point(s.pos)
    const d = geo.current.D
    const speed = Math.min(Math.abs(s.vel) / 3, 4)
    const stretch = Math.min(speed * 0.07, 0.22)
    const spread = 0.1 * dispersion + speed * 0.02
    el.style.width = `${d}px`
    el.style.height = `${d}px`
    el.style.transform = `translate(${cx - d / 2}px, ${cy - d / 2}px)`
    const body = el.firstElementChild as HTMLElement | null
    if (body) body.style.transform = `scale(${1 + stretch}, ${1 - stretch * 0.55})`
    el.querySelectorAll<HTMLElement>("[data-prism-layer]").forEach((layer, i) => {
      layer.style.transformOrigin = `${cx}px ${cy}px`
      layer.style.transform = `translate(${d / 2 - cx}px, ${d / 2 - cy}px) scale(${mag * (1 + (i - 1) * spread)})`
    })
  }
  const paintRef = React.useRef(paint)
  paintRef.current = paint
  useIsoLayoutEffect(() => paintRef.current(), [width, height, series, D])

  const run = React.useCallback(() => {
    const s = sim.current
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
        if (!s.dragging && Math.abs(s.target - s.pos) < 1e-3 && Math.abs(s.vel) < 1e-3) return settle()
        paintRef.current()
        s.raf = requestAnimationFrame(tick)
      }
      s.last = performance.now()
      s.raf = requestAnimationFrame(tick)
    }
  }, [])

  React.useEffect(() => {
    const s = sim.current
    if (!s.dragging) s.target = month
    run()
    const watchdog = setTimeout(() => {
      if (s.raf && performance.now() - s.last > 100) {
        cancelAnimationFrame(s.raf)
        s.raf = 0
        s.pos = s.target
        s.vel = 0
        paintRef.current()
      }
    }, 500)
    return () => clearTimeout(watchdog)
  }, [month, run])
  React.useEffect(() => () => cancelAnimationFrame(sim.current.raf), [])

  const monthAt = (clientX: number) => {
    const r = rootRef.current?.getBoundingClientRect()
    if (!r) return 0
    const day = ((clientX - r.left - PAD.l) / pw) * DAYS
    let m = 0
    while (m < 11 && day > MONTH_DAY[m + 1]) m++
    return clamp(m + (day - MONTH_DAY[m]) / (MONTH_DAY[m + 1] - MONTH_DAY[m]), 0, 12)
  }
  const commit = (m: number) => {
    const next = clamp(Math.round(m), 0, 12)
    if (next !== monthRef.current) {
      monthRef.current = next
      onMonthChange(next)
    }
  }
  const end = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    const s = sim.current
    if (!s.dragging) return
    s.dragging = false
    setActive(false)
    s.target = monthRef.current
    run()
  }

  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3 }
    let next: number
    if (e.key in map) next = monthRef.current + map[e.key]
    else if (e.key === "Home") next = 0
    else if (e.key === "End") next = 12
    else return
    e.preventDefault()
    commit(next)
  }

  const p = width ? point(month) : { x: 0, y: 0 }
  const bal = series.bal[MONTH_DAY[month]]

  return (
    <div
      ref={rootRef}
      className={`relative w-full touch-none select-none ${active ? "cursor-grabbing" : "cursor-grab"}`}
      style={{ height }}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        rootRef.current?.querySelector<HTMLElement>('[role="slider"]')?.focus({ preventScroll: true })
        const s = sim.current
        s.dragging = true
        setActive(true)
        const m = monthAt(e.clientX)
        s.target = m
        commit(m)
        run()
      }}
      onPointerMove={(e) => {
        const s = sim.current
        if (!s.dragging) return
        const m = monthAt(e.clientX)
        s.target = m
        commit(m)
        run()
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <ChannelFilters uid={uid} />
      <div className="absolute inset-0 overflow-hidden rounded-2xl">
        {width > 0 && <ChartScene width={width} height={height} series={series} idp={`${uid}-m`} />}
      </div>
      {width > 0 && (
        <div
          ref={lensRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
          style={{ width: D, height: D, scale: active ? "1.12" : "1", transition: PRESS }}
        >
          <div className={`relative size-full rounded-full ${LENS_SHADOW}`}>
            <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
              {CHANNELS.map((c) => (
                <div
                  key={c}
                  data-prism-layer=""
                  className="absolute left-0 top-0"
                  style={{ width, height, filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}
                >
                  <ChartScene width={width} height={height} series={series} idp={`${uid}-${c}`} detail />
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
        aria-label="Projection month"
        aria-valuemin={0}
        aria-valuemax={12}
        aria-valuenow={month}
        aria-valuetext={`${fmtDate(MONTH_DATES[month], true)}: projected balance ${fmtUSD(bal)} at ${series.apy[month].toFixed(2)}% APY`}
        onKeyDown={onKey}
        className={`absolute left-0 top-0 z-20 rounded-full ${FOCUS}`}
        style={{ width: D, height: D, transform: `translate(${p.x - D / 2}px, ${p.y - D / 2}px)` }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Yield calculator showcase                                                */
/* ------------------------------------------------------------------------ */

function YieldCalculator({ risk, setRisk }: { risk: Risk; setRisk: (r: Risk) => void }) {
  const [depIdx, setDepIdx] = React.useState(DEPOSIT_STEPS.indexOf(250000))
  const [month, setMonth] = React.useState(8)
  const deposit = DEPOSIT_STEPS[depIdx]
  const series = React.useMemo(() => buildSeries(deposit, risk), [deposit, risk])
  const bal = series.bal[MONTH_DAY[month]]
  const earned = bal - deposit
  const yearEnd = series.bal[DAYS] - deposit
  const r = RISKS[risk]
  const blended = (series.bal[DAYS] / deposit - 1) * 100

  return (
    <div className={`${PLATE} relative overflow-hidden`}>
      <div className="relative grid lg:grid-cols-[390px_1fr]">
        <div className="flex flex-col gap-7 border-b border-border p-6 sm:p-8 lg:border-b-0 lg:border-r">
          <div>
            <div className="flex items-baseline justify-between">
              <span id="dep-label" className={LABEL}>
                Deposit amount
              </span>
              <span className="text-[11px] text-muted-foreground" style={{ fontFamily: MONO }}>
                drag · ← →
              </span>
            </div>
            <div className="mt-2 text-4xl font-semibold tabular-nums tracking-tight text-foreground sm:text-[44px]" aria-hidden="true">
              {fmtUSD(deposit, false)}
            </div>
            <div className="mt-4">
              <WakeSlider
                steps={DEPOSIT_STEPS}
                index={depIdx}
                onIndexChange={setDepIdx}
                format={(v) => fmtUSD(v, false)}
                labelledBy="dep-label"
                ticks={[1000, 10000, 100000, 1000000, 5000000]}
              />
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-baseline justify-between">
              <span id="risk-label" className={LABEL}>
                Risk profile
              </span>
              <span className="text-[11px] text-muted-foreground">APY under the lens</span>
            </div>
            <PrismSegmented value={risk} onChange={setRisk} labelledBy="risk-label" />
            <p className="mt-3 text-sm text-muted-foreground">
              {r.mix} · <span className="text-foreground">{r.liquidity}</span> liquidity
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-border bg-background/40 p-4">
              <dt className={LABEL}>12-mo yield</dt>
              <dd className="mt-1.5 text-xl font-semibold tabular-nums text-primary">+{fmtUSD(yearEnd)}</dd>
            </div>
            <div className="rounded-2xl border border-border bg-background/40 p-4">
              <dt className={LABEL}>Effective</dt>
              <dd className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">{blended.toFixed(2)}%</dd>
            </div>
          </dl>
        </div>

        <div className="flex min-w-0 flex-col p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className={LABEL}>Projected balance</span>
              <div className="mt-2 text-4xl font-semibold tabular-nums tracking-tight text-foreground sm:text-5xl">
                {fmtUSD(bal)}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span style={{ fontFamily: MONO }} className="text-[13px]">
                  {fmtDate(MONTH_DATES[month], true)}
                </span>
                <span>
                  {month === 0 ? "Deposit day" : `Month ${month}`} ·{" "}
                  <span className="tabular-nums text-primary">+{fmtUSD(earned)}</span> earned
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-border bg-background/50 px-3 py-1.5 text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-accent shadow-[0_0_8px_var(--accent)]" />
              Drag the lens · reveals daily detail
            </div>
          </div>
          <div className="mt-6 flex-1">
            <YieldChart series={series} month={month} onMonthChange={setMonth} />
          </div>
          <p className="sr-only" aria-live="polite">
            {`${fmtUSD(deposit, false)} in ${r.label}: projected ${fmtUSD(bal)} on ${fmtDate(MONTH_DATES[month], true)}, ${series.apy[month].toFixed(2)}% APY.`}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Page pieces                                                              */
/* ------------------------------------------------------------------------ */

const SPECTRUM = ["#34e5a1", "#3ad4ff", "#8b7bff", "#d68bff"] as const
const BG_HEX = "#050b16"
const BG_RGB = "5 11 22"

function Logo() {
  const id = React.useId().replace(/[^\w-]/g, "")
  return (
    <a href="#top" className={`flex items-center gap-2.5 rounded-lg ${FOCUS}`} aria-label="Quanta home">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.06" />
          </linearGradient>
        </defs>
        <rect width="30" height="30" rx="9" fill="#0d1a2c" />
        <rect x="0.5" y="0.5" width="29" height="29" rx="8.5" fill="none" stroke="#fff" strokeOpacity="0.08" />
        <path d="M2.5 17.6 L11.6 15.6" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
        {SPECTRUM.slice(0, 3).map((c, i) => (
          <path key={c} d={`M18.4 ${14.3 + i * 0.7} L28 ${10.6 + i * 4.2}`} stroke={c} strokeWidth="1.5" strokeLinecap="round" />
        ))}
        <path d="M15 6 L22.6 21.6 H7.4 Z" fill={`url(#${id}-g)`} stroke="#fff" strokeOpacity="0.75" strokeWidth="0.9" strokeLinejoin="round" />
      </svg>
      <span className="text-[17px] font-extrabold tracking-tight text-foreground">Quanta</span>
    </a>
  )
}

function Nav() {
  const links = [
    ["Product", "#features"],
    ["Yield", "#yield"],
    ["Security", "#security"],
    ["Pricing", "#pricing"],
    ["FAQ", "#faq"],
  ]
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-background/70 backdrop-blur-md backdrop-saturate-150">
      <nav aria-label="Primary" className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <ul className="hidden items-center gap-1 md:flex">
          {links.map(([l, h]) => (
            <li key={l}>
              <a href={h} className={`rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground ${FOCUS}`}>
                {l}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <a href="#cta" className={`hidden rounded-full px-4 py-2 text-sm font-medium text-foreground/80 hover:text-foreground sm:block ${FOCUS}`}>
            Sign in
          </a>
          <a
            href="#cta"
            className={`rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-[0_0_24px_-4px_rgb(52_229_161/0.6)] transition hover:brightness-110 ${FOCUS}`}
          >
            Open account
          </a>
        </div>
      </nav>
    </header>
  )
}

/** A white beam entering a glass prism and fanning into the Quanta spectrum. */
function PrismDivider({ className = "" }: { className?: string }) {
  const id = React.useId().replace(/[^\w-]/g, "")
  return (
    <div aria-hidden="true" className={`pointer-events-none relative h-10 ${className}`}>
      <div className="absolute left-0 right-1/2 top-1/2 mr-3 h-px bg-gradient-to-r from-transparent via-white/25 to-white/80 shadow-[0_0_10px_rgb(255_255_255/0.5)]" />
      <svg className="absolute left-1/2 top-1/2 ml-3 h-8 w-1/2 -translate-y-1/2" viewBox="0 0 600 32" preserveAspectRatio="none">
        <defs>
          {SPECTRUM.map((c, i) => (
            <linearGradient key={c} id={`${id}-${i}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={c} stopOpacity="0.95" />
              <stop offset="1" stopColor={c} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {SPECTRUM.map((c, i) => (
          <path key={c} d={`M0 ${15 + i * 0.7} L600 ${3 + i * 8.6}`} stroke={`url(#${id}-${i})`} strokeWidth="1.4" vectorEffect="non-scaling-stroke" fill="none" />
        ))}
      </svg>
      <svg className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" width="30" height="28" viewBox="0 0 30 28">
        <path d="M15 2 L28 26 H2 Z" fill="rgb(255 255 255 / 0.08)" stroke="rgb(255 255 255 / 0.7)" strokeWidth="1" strokeLinejoin="round" />
        <path d="M15 5 L9 17" stroke="#fff" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />
      </svg>
    </div>
  )
}

/** Larger beam-through-prism ornament (CTA). */
function PrismMark({ className = "" }: { className?: string }) {
  const id = React.useId().replace(/[^\w-]/g, "")
  return (
    <svg className={className} width="220" height="72" viewBox="0 0 220 72" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
          <stop offset="1" stopColor="#8b7bff" stopOpacity="0.08" />
        </linearGradient>
        {SPECTRUM.map((c, i) => (
          <linearGradient key={c} id={`${id}-${i}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={c} />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      <path d="M0 42 L96 39" stroke={`url(#${id}-b)`} strokeWidth="2" strokeLinecap="round" />
      {SPECTRUM.map((c, i) => (
        <path key={c} d={`M124 ${36 + i * 1.6} L220 ${14 + i * 15}`} stroke={`url(#${id}-${i})`} strokeWidth="2.2" strokeLinecap="round" />
      ))}
      <path d="M110 8 L136 60 H84 Z" fill={`url(#${id}-g)`} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M109 14 L89 56" stroke="#fff" strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round" />
    </svg>
  )
}

function TickerPill({ detail }: { detail?: boolean }) {
  return (
    <a
      href="#yield"
      className={`group inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-2 pr-4 text-[13px] transition hover:border-primary/40 ${detail ? "" : "backdrop-blur-md"} ${FOCUS}`}
    >
      <span className="flex items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
        <span className="relative flex size-1.5">
          {!detail && <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70 motion-reduce:animate-none" />}
          <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
        </span>
        Live
      </span>
      <span className="text-foreground/85">
        Treasury yield <span className="font-medium text-foreground" style={{ fontFamily: MONO }}>4.92%</span> APY
      </span>
      <span className="text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden="true">
        →
      </span>
    </a>
  )
}

/** Shared epoch so every copy of the hero (live + lens layers) shows the same cents. */
const ACCRUAL_EPOCH = typeof performance === "undefined" ? 0 : performance.now()

function Accrued({ perSecond, start }: { perSecond: number; start: number }) {
  const at = () => start + ((performance.now() - ACCRUAL_EPOCH) / 1000) * perSecond
  const [v, setV] = React.useState(start)
  React.useEffect(() => {
    if (reducedMotion()) return
    setV(at())
    const id = setInterval(() => setV(at()), 250)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perSecond, start])
  return <>{fmtUSD(v)}</>
}

/** Glass prism plate: bevel, refraction streak and a spectral rim (brighter on hover). */
const GLASS =
  "qp q-glass rounded-3xl border border-white/10 shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)]"

function HeroCard({ detail, cardRef }: { detail?: boolean; cardRef?: React.Ref<HTMLDivElement> }) {
  const ladder = [
    ["4-week T-bill", "4.94%", 0.92, "912797KX4 · settles T+0 · $3.10M"],
    ["13-week T-bill", "4.89%", 0.84, "912797LB1 · settles T+1 · $2.85M"],
    ["26-week T-bill", "4.78%", 0.7, "912797MH7 · settles T+1 · $1.79M"],
    ["Gov MMF", "4.31%", 0.5, "QGVXX · same day · $2.87M"],
  ] as const
  return (
    <div
      ref={cardRef}
      className={`${detail ? "rounded-3xl border border-white/10" : GLASS} relative w-full max-w-[420px] overflow-hidden p-6 sm:p-7 ${detail ? "bg-transparent" : "bg-card/70 backdrop-blur-md"}`}
      style={{
        boxShadow: detail
          ? "inset 0 1px 0 rgb(255 255 255 / 0.14)"
          : "0 30px 80px -30px rgb(0 0 0 / 0.7), 0 2px 6px -2px rgb(0 0 0 / 0.12), inset 0 1px 0 rgb(255 255 255 / 0.14), inset 0 0 0 1px rgb(255 255 255 / 0.03), inset 0 -40px 60px -50px rgb(58 212 255 / 0.35)",
      }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px bg-[linear-gradient(90deg,transparent,#34e5a1,#3ad4ff,#8b7bff,transparent)] opacity-90" />
      <div aria-hidden="true" className="pointer-events-none absolute -inset-x-10 -top-1/2 h-[200%] rotate-[18deg] bg-[linear-gradient(90deg,transparent_42%,rgb(255_255_255/0.055)_47%,rgb(255_255_255/0.015)_53%,transparent_58%)]" />
      {!detail && (
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-[conic-gradient(from_200deg,rgb(52_229_161/0.0),rgb(52_229_161/0.18),rgb(58_212_255/0.2),rgb(139_123_255/0.18),rgb(52_229_161/0))] blur-2xl" />
      )}
      <div className="relative">
        <div className="flex items-center justify-between">
          <span className={LABEL}>Treasury balance</span>
          <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
            Earning
          </span>
        </div>
        <div className="mt-2 text-[34px] font-semibold leading-tight tabular-nums tracking-tight text-foreground sm:text-[38px]">$12,480,220.18</div>
        {detail && (
          <div className="tabular-nums text-muted-foreground" style={{ fontFamily: MONO, fontSize: 5.5, lineHeight: 1.2 }}>
            Acct ••4021 · custodian BNY · ledger 2027-01-14 09:41:07 ET · NAV $1.0000 · 7-day SEC 4.88%
          </div>
        )}
        <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
          Accrued today
          <span className="tabular-nums text-primary" style={{ fontFamily: MONO }}>
            +<Accrued perSecond={0.0195 * 6} start={1682.41} />
          </span>
        </div>
        <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="w-[62%] bg-primary" />
          <div className="w-[23%] bg-accent" />
          <div className="w-[15%] bg-[#8b7bff]" />
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
          <span>T-bills 62%</span>
          <span>MMF 23%</span>
          <span>Operating 15%</span>
        </div>
        <ul className="mt-5 space-y-2.5 border-t border-white/[0.08] pt-4">
          {ladder.map(([k, v, w, micro]) => (
            <li key={k} className="relative flex items-center gap-3 text-sm">
              <span className="w-28 shrink-0 text-foreground/80">{k}</span>
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span className="block h-full rounded-full bg-gradient-to-r from-primary/40 to-primary" style={{ width: `${w * 100}%` }} />
              </span>
              <span className="w-12 text-right tabular-nums text-foreground" style={{ fontFamily: MONO }}>
                {v}
              </span>
              {detail && (
                <span className="absolute left-0 top-full whitespace-nowrap text-primary/90" style={{ fontFamily: MONO, fontSize: 5.5, lineHeight: 1.1 }}>
                  CUSIP {micro}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Headline with a chromatic split that follows pointer motion and settles crisp. */
function HeroHeadline({ detail }: { detail?: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  React.useEffect(() => {
    const host = ref.current
    if (detail || !host) return
    const layers = Array.from(host.querySelectorAll<HTMLElement>("[data-ab]"))
    const st = { x: 9, y: -2, vx: 0, vy: 0, raf: 0, last: 0 }
    const apply = () => {
      const m = Math.hypot(st.x, st.y)
      layers.forEach((l, i) => {
        const k = i ? 1 : -1
        l.style.transform = `translate3d(${(k * st.x).toFixed(2)}px, ${(k * st.y).toFixed(2)}px, 0)`
        const o = Math.min(m / 2.2, 1) * 0.9
        l.style.opacity = String(o)
        // Hidden when settled so the blend layers cost nothing.
        l.style.display = o < 0.01 ? "none" : ""
      })
    }
    const settle = () => {
      cancelAnimationFrame(st.raf)
      st.raf = 0
      st.x = st.y = st.vx = st.vy = 0
      apply()
    }
    if (reducedMotion()) return settle()
    const tick = (now: number) => {
      const dt = Math.min((now - st.last) / 1000, 1 / 30)
      st.last = now
      st.vx += (-110 * st.x - 12 * st.vx) * dt
      st.vy += (-110 * st.y - 12 * st.vy) * dt
      st.x = clamp(st.x + st.vx * dt, -8, 8)
      st.y = clamp(st.y + st.vy * dt, -5, 5)
      if (Math.abs(st.x) + Math.abs(st.y) < 0.02 && Math.abs(st.vx) + Math.abs(st.vy) < 0.05) return settle()
      apply()
      st.raf = requestAnimationFrame(tick)
    }
    const kick = () => {
      if (st.raf) return
      st.last = performance.now()
      st.raf = requestAnimationFrame(tick)
    }
    const section = host.closest("section")
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !section) return
      const r = section.getBoundingClientRect()
      if (e.clientY < r.top || e.clientY > r.bottom) return
      st.vx = clamp(st.vx + e.movementX * 3.2, -160, 160)
      st.vy = clamp(st.vy + e.movementY * 2.2, -110, 110)
      kick()
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    apply()
    kick()
    const watchdog = setTimeout(() => {
      if (st.raf && performance.now() - st.last > 100) settle()
    }, 500)
    return () => {
      clearTimeout(watchdog)
      cancelAnimationFrame(st.raf)
      window.removeEventListener("pointermove", onMove)
    }
  }, [detail])

  const plain = (
    <>
      Idle cash is
      <br />a quiet cost.
    </>
  )
  return (
    <h1
      id={detail ? undefined : "hero-title"}
      className="mt-7 text-[44px] font-extrabold leading-[1.02] tracking-[-0.035em] text-foreground sm:text-6xl lg:text-[80px]"
    >
      <span ref={ref} className="relative block">
        Idle cash is
        <br />
        <span className="bg-gradient-to-r from-primary via-[#5fe9c0] to-accent bg-clip-text text-transparent">a quiet cost.</span>
        {!detail &&
          ["#ff3d7f", "#3ad4ff"].map((c) => (
            <span
              key={c}
              data-ab=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 select-none"
              style={{ color: c, mixBlendMode: "screen", opacity: 0, willChange: "transform" }}
            >
              {plain}
            </span>
          ))}
      </span>
      {detail && (
        <span className="block tabular-nums text-primary/90" style={{ fontFamily: MONO, fontSize: 5.5, lineHeight: 1.4, letterSpacing: 0 }}>
          $8.4M idle at 0.00% ≈ −$412,000 / yr · −$1,129 / day · −$0.78 / min — measured across 2,400 finance teams
        </span>
      )}
    </h1>
  )
}

const HeroContent = React.memo(function HeroContent({
  detail,
  stageRef,
  cardRef,
}: {
  detail?: boolean
  stageRef?: React.Ref<HTMLDivElement>
  cardRef?: React.Ref<HTMLDivElement>
}) {
  return (
    <div className="relative mx-auto grid max-w-7xl items-center px-5 pb-14 pt-10 sm:px-8 sm:pt-16 lg:min-h-[calc(100svh-64px-84px)] lg:grid-cols-[1fr_420px] lg:gap-x-12 lg:pb-40 lg:pt-6">
      <div className="max-w-2xl">
        <TickerPill detail={detail} />
        <HeroHeadline detail={detail} />
        <p className="mt-6 max-w-xl text-base leading-relaxed text-foreground/70 sm:text-lg">
          Quanta puts your operating cash to work in U.S. Treasuries and government money market funds — with same-day
          liquidity, corporate cards and approvals built in.<span className="hidden sm:inline"> One account, every dollar earning.</span>
        </p>
        {detail && (
          <p className="tabular-nums text-muted-foreground" style={{ fontFamily: MONO, fontSize: 5.5, lineHeight: 1.3 }}>
            Sweep threshold $250k · nightly 18:00 ET · ladder 4/8/13/26 wk · reinvest at maturity · audit log #A-20270114-0931
          </p>
        )}
        <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-9">
          <a
            href="#cta"
            className={`rounded-full bg-primary px-5 py-3 text-[15px] font-semibold text-primary-foreground shadow-[0_10px_40px_-8px_rgb(52_229_161/0.7)] transition hover:brightness-110 sm:px-6 sm:py-3.5 ${FOCUS}`}
          >
            Open an account
          </a>
          <a
            href="#yield"
            className={`rounded-full border border-white/15 bg-white/[0.04] px-5 py-3 text-[15px] font-semibold text-foreground transition hover:bg-white/[0.08] sm:px-6 sm:py-3.5 ${detail ? "" : "backdrop-blur-md"} ${FOCUS}`}
          >
            Project your yield
          </a>
        </div>
        <p className="mt-6 hidden text-xs text-muted-foreground sm:block">
          Rates shown are illustrative. Not a bank; banking services via program partners.
        </p>
      </div>
      <div ref={stageRef} aria-hidden="true" className="relative h-[250px] lg:hidden">
        <span className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-[conic-gradient(#34e5a1,#3ad4ff,#8b7bff,#34e5a1)]" />
          Drag the prism — it reads every bar
        </span>
      </div>
      <div className="flex justify-center lg:-mt-24 lg:justify-end">
        <HeroCard detail={detail} cardRef={cardRef} />
      </div>
    </div>
  )
})

type Shade = { axis: "x" | "y"; stops: [number, number][] }
type HeroGeo = {
  W: number
  H: number
  boxH: number
  centre: number
  lg: boolean
  shade: Shade
  fadeH: number
  /** Idle/keyboard lens stays below this line (keeps it off the mobile CTAs). */
  stageTop: number
  /** Treasury card rect in hero coordinates (it occludes the field inside the lens). */
  card: { x: number; y: number; w: number; h: number }
}

const shadeCss = (s: Shade) =>
  `linear-gradient(${s.axis === "x" ? 90 : 180}deg, ${s.stops.map(([p, a]) => `rgb(${BG_RGB} / ${a}) ${(p * 100).toFixed(2)}%`).join(", ")})`
const shadeAt = (s: Shade, t: number) => {
  const st = s.stops
  if (t <= st[0][0]) return st[0][1]
  for (let i = 1; i < st.length; i++)
    if (t <= st[i][0]) return st[i - 1][1] + ((st[i][1] - st[i - 1][1]) * (t - st[i - 1][0])) / Math.max(st[i][0] - st[i - 1][0], 1e-6)
  return st[st.length - 1][1]
}

const HERO_SPACING = 15
const LENS_MAG = 1.5
const LENS_DISPERSION = 0.22
/** Extra rim-only dispersion for the wave field inside the lens. */
const LENS_RIM = 0.075
/** How much the bars under an idle lens swell towards it (the shader's pointer bump). */
const IDLE_SWELL = 0.45
const TENORS = ["T+0", "T+1", "4W", "13W", "26W", "MMF", "T+0", "8W"]

/** Live reading of the bar under the lens (also used as the slider's value text). */
const readBar = (x: number, W: number, t: number) => {
  const col = Math.floor(x / HERO_SPACING)
  const h = waveField(((col + 0.5) * HERO_SPACING) / Math.max(W, 1), t, 0)
  return {
    rate: 4.18 + h * 1.05,
    tenor: TENORS[((col % TENORS.length) + TENORS.length) % TENORS.length],
    size: 0.3 + h * 2.1,
  }
}

type LensMode = "idle" | "follow" | "drag" | "parked"

function HeroLens({
  geo,
  hostRef,
  frameRef,
  control,
  swell,
  scene,
}: {
  geo: HeroGeo
  hostRef: React.RefObject<HTMLElement | null>
  frameRef: React.MutableRefObject<((f: WaveFrame) => void) | null>
  control: React.MutableRefObject<WaveControl | null>
  swell: React.MutableRefObject<{ x: number; y: number; z: number }>
  scene: React.ReactNode
}) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const D = geo.W < 640 ? 150 : geo.W < 1024 ? 210 : geo.W < 1360 ? 260 : 280
  const lensRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const glCanvasRef = React.useRef<HTMLCanvasElement>(null)
  const overlayRef = React.useRef<HTMLCanvasElement>(null)
  const layerRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const glRef = React.useRef<{ canvas: HTMLCanvasElement; r: ReturnType<typeof createWaveRenderer> } | null>(null)
  const g = React.useRef({ ...geo, D })
  g.current = { ...geo, D }
  const ready = geo.W > 0
  const [reading, setReading] = React.useState({ now: 50, text: "Prism lens over the yield field" })
  const s = React.useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    px: 0,
    py: 0,
    mode: "idle" as LensMode,
    last: 0,
    lastNow: -1,
    raf: 0,
    idleT: 0,
    init: false,
    wave: null as WaveFrame | null,
    uniforms: null as WaveUniforms | null,
    ks: [LENS_MAG, LENS_MAG, LENS_MAG],
    speed: 0,
    frame: 0,
    leaveTimer: 0,
    parkTimer: 0,
  }).current

  const idlePoint = () => {
    const G = g.current
    const t = s.wave?.time ?? 1.5
    const [a, b] = G.lg ? [0.44, 0.8] : [0.3, 0.7]
    const x = G.W * (a + (b - a) * (0.5 + 0.5 * Math.sin(s.idleT * 0.16 - 0.5)))
    // Ride the crest: average the bar tips around x so the lens straddles them.
    const amp = s.uniforms?.amp ?? 0.9
    const sw = IDLE_SWELL
    let tip = 0
    const span = G.lg ? 4 : 2
    for (let i = -span; i <= span; i++) {
      const cx = (Math.floor(x / HERO_SPACING) + i + 0.5) * HERO_SPACING
      const u = cx / Math.max(G.W, 1)
      const pd = (cx - s.x) / (G.W * 0.06)
      const h = clamp(waveField(u, t, 0) + sw * 0.38 * Math.exp(-pd * pd), 0, 1.25)
      tip += G.boxH * (waveCentre(u, t, G.centre) - (0.012 + 0.27 * amp * Math.pow(h, 1.8)))
    }
    // Small screens show a narrow slice of the field: sit on the ribbon's centre line instead.
    const y = G.lg ? tip / (span * 2 + 1) + G.D * 0.16 : G.boxH * waveCentre(x / Math.max(G.W, 1), t, G.centre) - G.D * 0.12
    return [x, y] as const
  }
  const clampPos = (x: number, y: number) => {
    const G = g.current
    const r = G.D / 2
    const minY = s.mode === "idle" || s.mode === "parked" ? Math.max(r + 8, G.stageTop + r + 6) : r + 8
    return [clamp(x, r + 4, Math.max(r + 4, G.W - r - 4)), clamp(y, minY, Math.max(minY, G.H - r - 8))] as const
  }

  const paint = () => {
    const lens = lensRef.current
    if (!lens || !g.current.W) return
    const R = g.current.D / 2
    const speed = Math.min(Math.hypot(s.vx, s.vy) / 420, 4)
    s.speed = speed
    const stretch = Math.min(speed * 0.07, 0.22)
    const spread = 0.1 * LENS_DISPERSION + speed * 0.02
    s.ks = [LENS_MAG * (1 - spread), LENS_MAG, LENS_MAG * (1 + spread)]
    // `translate` (not `transform`) so the press `scale` grows the lens in place.
    lens.style.translate = `${(s.x - R).toFixed(2)}px ${(s.y - R).toFixed(2)}px`
    if (bodyRef.current) {
      const a = Math.atan2(s.vy, s.vx)
      bodyRef.current.style.transform =
        stretch > 0.002 ? `rotate(${a}rad) scale(${1 + stretch}, ${1 - stretch * 0.55}) rotate(${-a}rad)` : ""
    }
    layerRefs.current.forEach((layer, i) => {
      if (!layer) return
      layer.style.transformOrigin = `${s.x}px ${s.y}px`
      layer.style.transform = `translate(${R - s.x}px, ${R - s.y}px) scale(${s.ks[i]})`
    })
    swell.current = { x: s.x, y: s.y, z: s.mode === "idle" ? IDLE_SWELL : 0.6 }
  }

  /** Copy the wave pixels (plus shade, fade and the micro ticker) into the three channel canvases. */
  const copy = (f: WaveFrame | null) => {
    const G = g.current
    const overlay = overlayRef.current
    const glCanvas = glCanvasRef.current
    if (!G.W || !overlay || !glCanvas) return
    const R = G.D / 2
    const cd = Math.min(window.devicePixelRatio || 1, 1.25)
    const px = Math.round(G.D * cd)
    const half = R / s.ks[0] + 2
    if (f) s.uniforms = f.uniforms
    // Re-render the field at lens resolution with true per-channel zoom (crisp LEDs, real dispersion).
    if (s.uniforms && glRef.current === null) glRef.current = { canvas: glCanvas, r: createWaveRenderer(glCanvas) }
    const lensGL = glRef.current?.r && !glRef.current.r.gl.isContextLost() ? glRef.current.r : null
    if (lensGL && s.uniforms) {
      if (glCanvas.width !== px) glCanvas.width = glCanvas.height = px
      // The LED grid is fine-pitched: keep its centre crisp and let the rim (r⁴) and motion split it.
      const sp = 0.004 + s.speed * 0.02
      lensGL.draw({ ...s.uniforms, dpr: px / G.D, lens: { x: s.x, y: s.y, d: G.D, k: [LENS_MAG * (1 - sp), LENS_MAG, LENS_MAG * (1 + sp)], rim: LENS_RIM } })
    }
    if (overlay.width !== px) overlay.width = overlay.height = px
    const ctx = overlay.getContext("2d")
    if (!ctx) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = "source-over"
    ctx.clearRect(0, 0, px, px)
    const at = (k: number) => {
      const m = cd * k
      ctx.setTransform(m, 0, 0, m, cd * R - s.x * m, cd * R - s.y * m)
    }
    at(s.ks[1])
    const x0 = s.x - half
    const y0 = s.y - half
    // Fallback without a second context: copy (and zoom) the background canvas instead.
    if (!lensGL && f) ctx.drawImage(f.canvas, x0 * f.scale, y0 * f.scale, 2 * half * f.scale, 2 * half * f.scale, x0, y0, 2 * half, 2 * half)
    const top = Math.max(y0, 0)
    const bot = Math.min(y0 + 2 * half, G.boxH)
    if (bot > top) {
      const sh = G.shade
      const grad = sh.axis === "x" ? ctx.createLinearGradient(0, 0, G.W, 0) : ctx.createLinearGradient(0, 0, 0, G.boxH)
      sh.stops.forEach(([p, a]) => grad.addColorStop(clamp(p, 0, 1), `rgba(5,11,22,${a})`))
      ctx.fillStyle = grad
      ctx.fillRect(x0, top, 2 * half, bot - top)
      const fy = Math.max(top, G.boxH - G.fadeH)
      if (bot > fy) {
        const fade = ctx.createLinearGradient(0, G.boxH - G.fadeH, 0, G.boxH)
        fade.addColorStop(0, "rgba(5,11,22,0)")
        fade.addColorStop(1, "rgba(5,11,22,1)")
        ctx.fillStyle = fade
        ctx.fillRect(x0, fy, 2 * half, bot - fy)
      }
    }
    if (bot < y0 + 2 * half) {
      ctx.fillStyle = BG_HEX
      ctx.fillRect(x0, Math.max(bot, y0), 2 * half, y0 + 2 * half - Math.max(bot, y0))
    }
    // The glass card occludes the field (its text copies are screen-blended on top).
    const c = G.card
    if (c.w && c.x < s.x + half && c.x + c.w > x0 && c.y < s.y + half && c.y + c.h > y0) {
      ctx.fillStyle = "rgba(11,23,38,0.9)"
      ctx.beginPath()
      ctx.roundRect(c.x, c.y, c.w, c.h, 24)
      ctx.fill()
    }
    // Hidden detail: a vertical micro ticker above every bar, only legible through the glass.
    // Drawn once per channel at that channel's zoom and summed, so it disperses like the glass.
    const t = s.uniforms?.time ?? 1.5
    const amp = s.uniforms?.amp ?? 0.9
    const sw = s.uniforms?.ptr[2] ?? 0
    const c0 = Math.floor(x0 / HERO_SPACING) - 1
    const c1 = Math.ceil((s.x + half) / HERO_SPACING) + 1
    const bars: { cx: number; tipY: number; foot: number; rate: string; rest: string; dim: number; col: number }[] = []
    for (let col = c0; s.uniforms && col <= c1; col++) {
      const cx = (col + 0.5) * HERO_SPACING
      const u = cx / G.W
      if (u < 0.03 || u > 0.97) continue
      let h = waveField(u, t, 0)
      const pd = (cx - swell.current.x) / (G.W * 0.06)
      h = clamp(h + sw * 0.38 * Math.exp(-pd * pd), 0, 1.25)
      const cy = G.boxH * waveCentre(u, t, G.centre)
      const hh = G.boxH * (0.012 + 0.27 * amp * Math.pow(h, 1.8))
      const tipY = cy - hh
      if (c.w && cx > c.x && cx < c.x + c.w && tipY > c.y && tipY < c.y + c.h + 20) continue
      const dim = 1 - (G.shade.axis === "x" ? shadeAt(G.shade, cx / G.W) : shadeAt(G.shade, tipY / G.boxH)) * 0.8
      const r = readBar(cx, G.W, t)
      const hv = Math.min(h, 1)
      bars.push({ cx, tipY, foot: cy + hh, rate: `${(4.18 + hv * 1.05).toFixed(2)}%`, rest: ` · ${r.tenor} · $${(0.3 + hv * 2.1).toFixed(1)}M`, dim, col })
    }
    ctx.globalCompositeOperation = "lighter"
    ctx.font = `500 5.5px ${MONO}`
    ctx.textBaseline = "middle"
    const tones = [
      ["rgb(52,0,0)", "rgb(230,0,0)"],
      ["rgb(0,229,0)", "rgb(0,238,0)"],
      ["rgb(0,0,161)", "rgb(0,0,248)"],
    ]
    for (let i = 0; i < 3; i++) {
      at(s.ks[i])
      for (const b of bars) {
        ctx.globalAlpha = b.dim
        ctx.fillStyle = tones[i][0]
        ctx.fillRect(b.cx - 3, b.tipY - 3.4, 6, 0.7)
        ctx.save()
        ctx.translate(b.cx + 1.9, b.tipY - 6)
        ctx.rotate(-Math.PI / 2)
        ctx.fillText(b.rate, 0, 0)
        ctx.fillStyle = tones[i][1]
        ctx.globalAlpha = b.dim * 0.8
        ctx.fillText(b.rest, ctx.measureText(b.rate).width, 0)
        ctx.restore()
        ctx.globalAlpha = b.dim * 0.5
        ctx.fillText(String(b.col).padStart(3, "0"), b.cx - 4.5, b.foot + 6)
      }
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = "source-over"
  }

  const step = (now: number) => {
    if (now === s.lastNow) return
    s.lastNow = now
    // Real-time spring even when frames are slow: integrate up to 100 ms in 1/60 s sub-steps.
    const dt = s.last ? clamp((now - s.last) / 1000, 0, 0.1) : 0
    s.last = now
    const reduced = reducedMotion()
    if (s.mode === "idle" && !reduced) s.idleT += dt
    let tx: number, ty: number
    if (s.mode === "idle") [tx, ty] = idlePoint()
    else if (s.mode === "parked") [tx, ty] = [s.tx, s.ty]
    else [tx, ty] = [s.px, s.py]
    ;[tx, ty] = clampPos(tx, ty)
    s.tx = tx
    s.ty = ty
    if (!s.init || reduced) {
      s.init = true
      s.x = tx
      s.y = ty
      s.vx = s.vy = 0
    } else {
      const n = Math.max(1, Math.ceil(dt * 60))
      const h = dt / n
      for (let i = 0; i < n; i++) {
        s.vx += (STIFFNESS * (tx - s.x) - DAMPING * s.vx) * h
        s.vy += (STIFFNESS * (ty - s.y) - DAMPING * s.vy) * h
        s.x += s.vx * h
        s.y += s.vy * h
      }
    }
    paint()
  }
  const stepRef = React.useRef(step)
  stepRef.current = step
  const copyRef = React.useRef(copy)
  copyRef.current = copy

  const moving = () =>
    s.mode === "follow" || s.mode === "drag" || Math.abs(s.tx - s.x) > 0.1 || Math.abs(s.ty - s.y) > 0.1 || Math.hypot(s.vx, s.vy) > 0.5

  /** Own loop, only while the wave loop is paused (off-screen, reduced motion, no WebGL). */
  const kick = React.useCallback(() => {
    if (s.raf || control.current?.running()) return
    const tick = (now: number) => {
      s.raf = 0
      stepRef.current(now)
      if (control.current) control.current.redraw()
      else copyRef.current(null)
      if (moving() && !control.current?.running()) s.raf = requestAnimationFrame(tick)
    }
    s.raf = requestAnimationFrame(tick)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const settle = () => {
    cancelAnimationFrame(s.raf)
    s.raf = 0
    s.x = s.tx
    s.y = s.ty
    s.vx = s.vy = 0
    paint()
    if (control.current) control.current.redraw()
    else copy(null)
  }
  const watch = () => {
    setTimeout(() => {
      if (performance.now() - s.last > 100 && moving()) {
        s.mode = s.mode === "idle" ? "idle" : "parked"
        settle()
      }
    }, 500)
  }

  React.useEffect(() => {
    frameRef.current = (f) => {
      s.wave = f
      s.uniforms = f.uniforms
      stepRef.current(f.now)
      // A slowly drifting lens only needs a fresh interior every other frame.
      s.frame++
      if (s.mode === "idle" && s.speed < 0.15 && s.frame % 2 === 1 && control.current?.running()) return
      copyRef.current(f)
    }
    // The first background frame may have been drawn before this hook was attached.
    if (control.current) control.current.redraw()
    return () => {
      frameRef.current = null
      cancelAnimationFrame(s.raf)
      clearTimeout(s.leaveTimer)
      clearTimeout(s.parkTimer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // (Re)place the lens whenever the hero is laid out again.
  useIsoLayoutEffect(() => {
    if (!geo.W) return
    s.last = 0
    stepRef.current(performance.now())
    if (control.current) control.current.redraw()
    else copyRef.current(null)
  }, [geo.W, geo.H, geo.boxH, geo.centre, D])

  // Pointer: hover follows (mouse), the lens itself is draggable (touch, pen, mouse).
  React.useEffect(() => {
    const host = hostRef.current
    const lens = lensRef.current
    if (!host || !lens) return
    const local = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top] as const
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || s.mode === "drag" || reducedMotion()) return
      ;[s.px, s.py] = local(e)
      s.mode = "follow"
      lens.style.pointerEvents = "none"
      clearTimeout(s.leaveTimer)
      clearTimeout(s.parkTimer)
      kick()
    }
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || s.mode === "drag") return
      lens.style.pointerEvents = ""
      clearTimeout(s.leaveTimer)
      s.leaveTimer = window.setTimeout(() => {
        if (s.mode === "follow") {
          s.mode = "idle"
          kick()
        }
      }, 700)
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const [x, y] = local(e)
      if (Math.hypot(x - s.x, y - s.y) < g.current.D / 2) lens.style.scale = "1.12"
    }
    const onUp = () => {
      if (s.mode !== "drag") lens.style.scale = ""
    }
    host.addEventListener("pointermove", onMove)
    host.addEventListener("pointerleave", onLeave)
    host.addEventListener("pointerdown", onDown)
    window.addEventListener("pointerup", onUp)
    return () => {
      host.removeEventListener("pointermove", onMove)
      host.removeEventListener("pointerleave", onLeave)
      host.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
    }
  }, [hostRef, kick, s, ready])

  const announce = () => {
    const G = g.current
    const r = readBar(s.tx, G.W, s.wave?.time ?? 1.5)
    setReading({
      now: Math.round((s.tx / Math.max(G.W, 1)) * 100),
      text: `Lens at ${Math.round((s.tx / Math.max(G.W, 1)) * 100)}% across the yield field: ${r.rate.toFixed(2)}% · ${r.tenor} · $${r.size.toFixed(1)}M`,
    })
  }

  const localOf = (e: React.PointerEvent) => {
    const r = hostRef.current?.getBoundingClientRect()
    return r ? ([e.clientX - r.left, e.clientY - r.top] as const) : ([s.x, s.y] as const)
  }
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    if (s.mode !== "drag") return
    e.currentTarget.style.scale = ""
    s.mode = "parked"
    s.tx = s.px
    s.ty = s.py
    announce()
    kick()
    watch()
    clearTimeout(s.parkTimer)
    s.parkTimer = window.setTimeout(() => {
      if (s.mode === "parked") {
        s.mode = "idle"
        kick()
      }
    }, 4000)
  }

  const onKey = (e: React.KeyboardEvent) => {
    const G = g.current
    const stepPx = Math.max(G.W / 40, 12)
    if (s.mode !== "parked") {
      s.tx = s.x
      s.ty = s.y
    }
    let { tx, ty } = s
    if (e.key === "ArrowRight") tx += stepPx
    else if (e.key === "ArrowLeft") tx -= stepPx
    else if (e.key === "ArrowUp") ty -= stepPx
    else if (e.key === "ArrowDown") ty += stepPx
    else if (e.key === "PageUp") tx += stepPx * 5
    else if (e.key === "PageDown") tx -= stepPx * 5
    else if (e.key === "Home") tx = 0
    else if (e.key === "End") tx = G.W
    else if (e.key === "Escape") {
      s.mode = "idle"
      kick()
      return
    } else return
    e.preventDefault()
    clearTimeout(s.parkTimer)
    s.mode = "parked"
    ;[s.tx, s.ty] = clampPos(tx, ty)
    announce()
    kick()
    watch()
  }

  if (!geo.W) return null
  return (
    <div
      ref={lensRef}
      role="slider"
      tabIndex={0}
      aria-label="Prism lens — magnifies the live yield field. Arrow keys move it, Escape lets it drift."
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={reading.now}
      aria-valuetext={reading.text}
      onKeyDown={onKey}
      onFocus={() => {
        if (s.mode !== "parked") {
          s.tx = s.x
          s.ty = s.y
        }
        announce()
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        e.currentTarget.focus({ preventScroll: true })
        e.currentTarget.style.scale = "1.12"
        clearTimeout(s.parkTimer)
        const [x, y] = localOf(e)
        // Grab offset: keep the point under the finger fixed.
        s.px = x
        s.py = y
        s.mode = "drag"
        kick()
      }}
      onPointerMove={(e) => {
        if (s.mode !== "drag") return
        ;[s.px, s.py] = localOf(e)
        kick()
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className="absolute left-0 top-0 z-30 cursor-grab touch-none select-none rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-ring active:cursor-grabbing"
      style={{ width: D, height: D, transition: PRESS, willChange: "translate, scale" }}
    >
      <ChannelFilters uid={uid} />
      <div aria-hidden="true" className="pointer-events-none absolute -inset-[18%] rounded-full bg-[radial-gradient(circle,rgb(58_212_255/0.16),rgb(52_229_161/0.06)_45%,transparent_70%)]" />
      <div
        aria-hidden="true"
        className="q-spin pointer-events-none absolute -inset-[9%] rounded-full opacity-45"
        style={{
          background: "conic-gradient(from 90deg, #34e5a1, #3ad4ff, #8b7bff, #ff4d8d, #ffc46b, #34e5a1)",
          WebkitMask: "radial-gradient(closest-side, transparent 84%, #000 90%, transparent 100%)",
          mask: "radial-gradient(closest-side, transparent 84%, #000 90%, transparent 100%)",
        }}
      />
      <div ref={bodyRef} aria-hidden="true" className="relative size-full rounded-full shadow-[0_30px_60px_-20px_rgb(0_0_0/0.75),0_10px_24px_-6px_rgb(0_0_0/0.4),0_2px_4px_rgb(0_0_0/0.18)]">
        <div className="absolute inset-0 overflow-hidden rounded-full" style={{ isolation: "isolate", background: BG_HEX }}>
          <canvas ref={glCanvasRef} className="absolute inset-0 size-full" />
          <canvas ref={overlayRef} className="absolute inset-0 size-full" />
          {CHANNELS.map((c, i) => (
            <div key={c} className="absolute inset-0 overflow-hidden" style={{ filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}>
              <div
                ref={(el) => {
                  layerRefs.current[i] = el
                }}
                inert
                className="absolute left-0 top-0"
                style={{ width: geo.W, height: geo.H }}
              >
                {scene}
              </div>
            </div>
          ))}
        </div>
        <div
          className="q-spin pointer-events-none absolute -inset-px rounded-full opacity-60"
          style={{
            background: "conic-gradient(from 0deg, #ff4d8d, #ffc46b, #34e5a1, #3ad4ff, #8b7bff, #ff4d8d)",
            WebkitMask: "radial-gradient(circle, transparent 66%, #000 69%, #000 70.5%, transparent 72.5%)",
            mask: "radial-gradient(circle, transparent 66%, #000 69%, #000 70.5%, transparent 72.5%)",
          }}
        />
        <div className="pointer-events-none absolute inset-0 rounded-full" style={HIGHLIGHT} />
        <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_24px_rgb(58_212_255/0.25),inset_8px_0_18px_-10px_rgb(255_77_141/0.45),inset_-8px_0_18px_-10px_rgb(58_212_255/0.5)]" />
      </div>
    </div>
  )
}

function Hero({ risk }: { risk: Risk }) {
  const sectionRef = React.useRef<HTMLElement>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const cardRef = React.useRef<HTMLDivElement>(null)
  const frameRef = React.useRef<((f: WaveFrame) => void) | null>(null)
  const control = React.useRef<WaveControl | null>(null)
  const swell = React.useRef({ x: -9999, y: 0, z: 0 })
  const [geo, setGeo] = React.useState<HeroGeo>({
    W: 0,
    H: 0,
    boxH: 0,
    centre: 0.64,
    lg: true,
    shade: { axis: "x", stops: [[0, 0]] },
    fadeH: 160,
    stageTop: 0,
    card: { x: 0, y: 0, w: 0, h: 0 },
  })

  useIsoLayoutEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      const W = Math.round(r.width)
      const H = Math.round(r.height)
      const lg = W >= 1024
      const cr = cardRef.current?.getBoundingClientRect()
      const card = cr ? { x: cr.left - r.left, y: cr.top - r.top, w: cr.width, h: cr.height } : { x: 0, y: 0, w: 0, h: 0 }
      let next: HeroGeo
      if (lg) {
        next = {
          W,
          H,
          boxH: H,
          centre: 0.66,
          lg,
          shade: { axis: "x", stops: [[0, 0.94], [0.3, 0.84], [0.5, 0.3], [0.62, 0]] },
          fadeH: 150,
          stageTop: 0,
          card,
        }
      } else {
        const st = stageRef.current?.getBoundingClientRect()
        const top = st ? st.top - r.top : H * 0.6
        const mid = st ? top + st.height / 2 : H * 0.7
        const boxH = Math.min(H, Math.round(mid + 170))
        next = {
          W,
          H,
          boxH,
          centre: mid / boxH,
          lg,
          shade: { axis: "y", stops: [[0, 0.94], [(top - 12) / boxH, 0.9], [(top + 56) / boxH, 0]] },
          fadeH: 110,
          stageTop: top,
          card,
        }
      }
      setGeo((p) =>
        p.W === next.W &&
        p.H === next.H &&
        p.boxH === next.boxH &&
        Math.abs(p.centre - next.centre) < 1e-4 &&
        Math.abs(p.card.x - next.card.x) + Math.abs(p.card.y - next.card.y) + Math.abs(p.card.w - next.card.w) + Math.abs(p.card.h - next.card.h) < 1
          ? p
          : next,
      )
    }
    measure()
    // Web fonts can shift the stack without resizing the section.
    document.fonts?.ready.then(measure).catch(() => {})
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const scene = React.useMemo(() => <HeroContent detail />, [])

  return (
    <section ref={sectionRef} id="top" aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: geo.boxH || "100%" }}>
        <SlicedWaves
          theme={RISKS[risk].theme}
          centre={geo.centre}
          spacing={HERO_SPACING}
          onFrame={frameRef}
          swell={swell}
          control={control}
        />
        <div aria-hidden="true" className="absolute inset-0" style={{ background: shadeCss(geo.shade) }} />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0"
          style={{ height: geo.fadeH, background: `linear-gradient(to bottom, rgb(${BG_RGB} / 0), rgb(${BG_RGB} / 1))` }}
        />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 right-[8%] size-[520px] rounded-full bg-[radial-gradient(circle,rgb(139_123_255/0.12),transparent_65%)]" />
      <HeroContent stageRef={stageRef} cardRef={cardRef} />
      <HeroLens geo={geo} hostRef={sectionRef} frameRef={frameRef} control={control} swell={swell} scene={scene} />
      <p className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground lg:flex" aria-hidden="true">
        <span className="size-1.5 rounded-full bg-[conic-gradient(#34e5a1,#3ad4ff,#8b7bff,#34e5a1)]" />
        Hover the field — the prism reads every bar
      </p>
    </section>
  )
}

function TrustedBy() {
  const logos: [string, string][] = [
    ["Lattice Labs", "font-extrabold tracking-tight"],
    ["northwind", "font-medium lowercase tracking-wide"],
    ["HALCYON", "font-bold tracking-[0.25em] text-[15px]"],
    ["Ferrous/AI", "font-semibold"],
    ["Meridian Bio", "font-light italic"],
    ["oakline", "font-extrabold lowercase"],
  ]
  return (
    <section aria-label="Trusted by" className="relative border-b border-white/[0.06] bg-background/60">
      <PrismDivider className="-mt-5" />
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-5 pb-9 pt-4 sm:px-8 lg:flex-row lg:gap-12">
        <p className="shrink-0 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Trusted by 2,400+ finance teams</p>
        <ul className="grid w-full grid-cols-3 items-center gap-x-6 gap-y-5 sm:grid-cols-6">
          {logos.map(([name, cls]) => (
            <li key={name} className={`text-center text-lg text-foreground/55 ${cls}`}>
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function SectionHead({ eyebrow, title, copy, id }: { eyebrow: string; title: React.ReactNode; copy?: string; id: string }) {
  const ref = useReveal<HTMLDivElement>()
  return (
    <div ref={ref} className="qr max-w-2xl">
      <p className="inline-flex items-center gap-3 text-[12px] font-medium uppercase tracking-[0.2em] text-primary" style={{ fontFamily: MONO }}>
        <svg width="34" height="14" viewBox="0 0 34 14" aria-hidden="true">
          <path d="M0 7.5 L11 7" stroke="#fff" strokeWidth="1.2" />
          {SPECTRUM.slice(0, 3).map((c, i) => (
            <path key={c} d={`M19 ${6.4 + i * 0.6} L34 ${2 + i * 5}`} stroke={c} strokeWidth="1.3" />
          ))}
          <path d="M15 1.5 L20.5 12.5 H9.5 Z" fill="rgb(255 255 255 / 0.1)" stroke="#fff" strokeOpacity="0.75" strokeWidth="0.9" strokeLinejoin="round" />
        </svg>
        {eyebrow}
      </p>
      <h2 id={id} className="mt-4 text-balance text-[34px] font-bold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-5xl">
        {title}
      </h2>
      {copy && <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{copy}</p>}
    </div>
  )
}

function Stats() {
  const ref = useReveal<HTMLUListElement>()
  const stats = [
    ["Assets on platform", "$4.2B", "+38% YoY"],
    ["Treasury yield", "4.92%", "APY, net of fees"],
    ["Liquidity", "T+0", "same-day withdrawals"],
    ["FDIC sweep coverage", "$5M", "across program banks"],
  ]
  return (
    <section aria-label="Key figures" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
      <ul ref={ref} className="qr-g grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map(([l, v, s], i) => (
          <li key={l} className={`${PLATE} overflow-hidden p-5 sm:p-7`} style={{ "--i": i } as React.CSSProperties}>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-5 top-0 h-px sm:inset-x-7"
              style={{ background: `linear-gradient(90deg, transparent, ${SPECTRUM[i]}, transparent)` }}
            />
            <p className={LABEL}>{l}</p>
            <p className="mt-3 text-[32px] font-semibold leading-none tabular-nums tracking-tight text-foreground sm:text-5xl" style={{ fontFamily: MONO }}>
              {v}
            </p>
            <p className="mt-3 text-[13px] text-muted-foreground">{s}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground/80">Figures are illustrative for this template.</p>
    </section>
  )
}

const REFRACT = [
  { label: "T-bill ladder", sub: "4–26 wk · held in your name", pct: "62%", rate: "4.94%", y: 64 },
  { label: "Gov money market", sub: "Same-day liquidity", pct: "23%", rate: "4.31%", y: 172 },
  { label: "Operating cash", sub: "Instant · FDIC sweep", pct: "15%", rate: "3.10%", y: 280 },
  { label: "Card spend", sub: "Cashback on every card", pct: "∞", rate: "1.5%", y: 388 },
]

/** One beam of idle cash refracted through a glass prism into the allocation spectrum. */
function Refraction() {
  const id = React.useId().replace(/[^\w-]/g, "")
  const art = useReveal<HTMLDivElement>()
  const list = useReveal<HTMLUListElement>()
  const exitX = (y: number) => 600 + ((y - 70) * 145) / 310
  const exits = [234, 246, 258, 270]
  const END = 872
  return (
    <section aria-labelledby="refract-title" className="relative overflow-hidden py-24">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(139_123_255/0.10),rgb(58_212_255/0.05)_50%,transparent)]" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead
          id="refract-title"
          eyebrow="Refraction"
          title="One balance in. Every dollar refracted to work."
          copy="Quanta splits idle cash by horizon — what you need today stays liquid, everything else is laddered into Treasuries. Rebalanced every night, automatically."
        />
        <div ref={art} className="qr relative mt-14 aspect-[1200/460] w-full">
          <svg viewBox="0 0 1200 460" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.6" stopColor="#fff" stopOpacity="0.55" />
                <stop offset="1" stopColor="#fff" stopOpacity="1" />
              </linearGradient>
              <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
                <stop offset="0.55" stopColor="#9fe8ff" stopOpacity="0.05" />
                <stop offset="1" stopColor="#8b7bff" stopOpacity="0.12" />
              </linearGradient>
              <radialGradient id={`${id}-halo`}>
                <stop offset="0" stopColor="#3ad4ff" stopOpacity="0.28" />
                <stop offset="1" stopColor="#3ad4ff" stopOpacity="0" />
              </radialGradient>
              {SPECTRUM.map((c, i) => (
                <linearGradient key={c} id={`${id}-r${i}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor={c} stopOpacity="0.85" />
                  <stop offset="1" stopColor={c} stopOpacity="0.08" />
                </linearGradient>
              ))}
            </defs>
            <ellipse cx="600" cy="250" rx="260" ry="200" fill={`url(#${id}-halo)`} />
            <path d="M0 246 L516 248.5 L516 251.5 L0 254 Z" fill={`url(#${id}-beam)`} />
            <path d="M0 250 L516 250" stroke="#fff" strokeOpacity="0.12" strokeWidth="14" strokeLinecap="round" />
            <path d="M200 250 L516 250" stroke="#fff" strokeWidth="1.6" className="q-flow" strokeDasharray="10 14" strokeOpacity="0.9" />
            {REFRACT.map((r, i) => {
              const ye = exits[i]
              const xe = exitX(ye)
              return (
                <g key={r.label}>
                  <path d={`M${xe} ${ye - 2} L${END} ${r.y - 18} L${END} ${r.y + 18} L${xe} ${ye + 2} Z`} fill={`url(#${id}-r${i})`} style={{ mixBlendMode: "screen" }} />
                  <path d={`M${xe} ${ye} L${END} ${r.y}`} stroke={SPECTRUM[i]} strokeWidth="1.6" strokeDasharray="6 10" className="q-flow" />
                  <circle cx={END} cy={r.y} r="4" fill={SPECTRUM[i]} />
                  <circle cx={END} cy={r.y} r="10" fill={SPECTRUM[i]} opacity="0.18" />
                </g>
              )
            })}
            <path d={`M516 250 L${exitX(exits[0])} ${exits[0]} L${exitX(exits[3])} ${exits[3]} Z`} fill="#fff" fillOpacity="0.16" />
            <path d="M600 70 L745 380 L455 380 Z" fill={`url(#${id}-glass)`} stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M598 84 L466 370" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M604 84 L736 370" stroke="#3ad4ff" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round" />
            <path d="M470 372 L730 372" stroke="#8b7bff" strokeOpacity="0.4" strokeWidth="1" />
          </svg>
          <div className="absolute left-0 top-[34%] -translate-y-full pb-3">
            <p className={LABEL}>Idle balance</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl" style={{ fontFamily: MONO }}>
              $12.48M
            </p>
            <p className="text-sm text-muted-foreground">earning 0.00% today</p>
          </div>
          <ul className="absolute inset-y-0 right-0 hidden w-[25%] lg:block">
            {REFRACT.map((r, i) => (
              <li
                key={r.label}
                className={`${PLATE} absolute right-0 flex w-full -translate-y-1/2 items-center gap-3 !rounded-2xl px-4 py-3`}
                style={{ top: `${(r.y / 460) * 100}%` }}
              >
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: SPECTRUM[i], boxShadow: `0 0 12px ${SPECTRUM[i]}` }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-foreground">{r.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{r.sub}</span>
                </span>
                <span className="text-right">
                  <span className="block text-base font-semibold tabular-nums" style={{ fontFamily: MONO, color: SPECTRUM[i] }}>
                    {r.rate}
                  </span>
                  <span className="block text-[11px] tabular-nums text-muted-foreground">{r.pct}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <ul ref={list} className="qr-g mt-8 grid grid-cols-2 gap-3 lg:hidden">
          {REFRACT.map((r, i) => (
            <li key={r.label} className={`${PLATE} !rounded-2xl p-4`} style={{ "--i": i } as React.CSSProperties}>
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full" style={{ background: SPECTRUM[i], boxShadow: `0 0 10px ${SPECTRUM[i]}` }} aria-hidden="true" />
                <span className="text-sm font-semibold text-foreground">{r.label}</span>
              </span>
              <span className="mt-2 block text-xl font-semibold tabular-nums" style={{ fontFamily: MONO, color: SPECTRUM[i] }}>
                {r.rate}
              </span>
              <span className="block text-xs text-muted-foreground">{r.sub}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Showcase({ risk, setRisk }: { risk: Risk; setRisk: (r: Risk) => void }) {
  const ref = useReveal<HTMLDivElement>()
  return (
    <section id="yield" aria-labelledby="yield-title" className="relative scroll-mt-20">
      <div className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHead
            id="yield-title"
            eyebrow="Yield calculator"
            title={
              <>
                See every dollar compound,
                <br className="hidden sm:block" /> day by day.
              </>
            }
          />
          <p className="max-w-sm text-muted-foreground">
            Pick a deposit and a risk profile. Slide the glass lens across the curve to read the exact projected balance
            and rate for any month.
          </p>
        </div>
        <div ref={ref} className="qr">
          <YieldCalculator risk={risk} setRisk={setRisk} />
        </div>
        <p className="mt-4 text-xs text-muted-foreground/80">
          Projections are hypothetical, compounded daily at illustrative rates, and are not a guarantee of future returns.
        </p>
      </div>
    </section>
  )
}

function FeatureVisual({ kind }: { kind: number }) {
  if (kind === 0)
    return (
      <div className="flex h-full items-end gap-1.5 px-1" aria-hidden="true">
        {[34, 42, 30, 55, 48, 62, 58, 70, 66, 80, 76, 92].map((h, i) => (
          <div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-primary/15 to-primary/70" style={{ height: `${h}%` }} />
        ))}
      </div>
    )
  if (kind === 1)
    return (
      <ul className="space-y-2 text-[12px]" style={{ fontFamily: MONO }} aria-hidden="true">
        {[
          ["Mar 04", "4w", "4.94%"],
          ["Apr 01", "8w", "4.91%"],
          ["May 27", "13w", "4.89%"],
          ["Aug 26", "26w", "4.78%"],
        ].map(([d, t, y]) => (
          <li key={d} className="flex items-center justify-between rounded-lg border border-border bg-background/50 px-3 py-2">
            <span className="text-muted-foreground">{d}</span>
            <span className="text-foreground/70">{t}</span>
            <span className="text-primary">{y}</span>
          </li>
        ))}
      </ul>
    )
  if (kind === 2)
    return (
      <div className="relative mx-auto h-full max-w-[260px]" aria-hidden="true">
        <div className="absolute inset-x-6 top-3 h-full rotate-[-6deg] rounded-2xl border border-white/10 bg-gradient-to-br from-[#123] to-[#0a1424]" />
        <div className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-white/15 bg-[linear-gradient(135deg,#0e3a33,#0b1d33_55%,#0c3b4f)] p-4 shadow-[0_20px_40px_-20px_rgb(0_0_0/0.8)]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold tracking-tight text-foreground">Quanta</span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-primary">Corporate</span>
          </div>
          <div className="flex items-end justify-between">
            <span className="text-[13px] tracking-[0.2em] text-foreground/80" style={{ fontFamily: MONO }}>
              •••• 4021
            </span>
            <span className="text-[11px] text-foreground/60">1.5% back</span>
          </div>
        </div>
      </div>
    )
  return (
    <div className="space-y-2 text-[12px]" aria-hidden="true">
      <div className="rounded-lg border border-border bg-background/50 px-3 py-2.5">
        <div className="flex justify-between">
          <span className="text-foreground/80">Wire to Northwind LLC</span>
          <span className="text-foreground" style={{ fontFamily: MONO }}>
            $480,000
          </span>
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-primary">CFO ✓</span>
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-primary">Controller ✓</span>
          <span className="rounded-full border border-dashed border-border px-2 py-0.5 text-muted-foreground">CEO</span>
        </div>
      </div>
      <div className="flex justify-between rounded-lg border border-border bg-background/50 px-3 py-2.5">
        <span className="text-muted-foreground">Card limit · Eng team</span>
        <span className="text-foreground" style={{ fontFamily: MONO }}>
          $25k / mo
        </span>
      </div>
    </div>
  )
}

function Features() {
  const ref = useReveal<HTMLUListElement>()
  const items = [
    ["Cash management", "Auto-sweep idle balances above your operating floor into yield every night — and back the moment you need them."],
    ["Treasury bills", "Build a ladder of 4- to 26-week T-bills held in your name at our custodian. Rolls automatically at maturity."],
    ["Corporate cards", "Unlimited physical and virtual cards with per-team limits, real-time receipts and 1.5% cashback."],
    ["Controls & approvals", "Multi-step approvals on wires, granular roles, spend policies and a tamper-evident audit trail."],
  ]
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-20 border-t border-white/[0.06] py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead
          id="features-title"
          eyebrow="The platform"
          title="Everything a modern treasury needs. Nothing it doesn't."
          copy="Quanta replaces the patchwork of business checking, brokerage portals and spreadsheets with one account your whole finance team can run."
        />
        <ul ref={ref} className="qr-g mt-14 grid gap-4 md:grid-cols-2">
          {items.map(([t, c], i) => (
            <li key={t} className={`${PLATE} flex flex-col overflow-hidden p-7`} style={{ "--i": i % 2 } as React.CSSProperties}>
              <div className="h-40">
                <FeatureVisual kind={i} />
              </div>
              <p className={`${LABEL} mt-7`}>0{i + 1}</p>
              <h3 className="mt-2 text-xl font-bold tracking-tight text-foreground">{t}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{c}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Security() {
  const badges = [
    ["SOC 2", "Type II audited annually"],
    ["FDIC*", "Sweep up to $5M per entity"],
    ["SIPC", "Securities held in custody"],
    ["FIDO2", "Hardware-key sign-in"],
    ["AES-256", "Encryption at rest"],
    ["24/7", "Fraud monitoring"],
  ]
  const ref = useReveal<HTMLUListElement>()
  const points = [
    "Treasuries are held in your company's name at a qualified custodian — never lent out.",
    "Every action is permissioned, approved and written to an immutable audit log.",
    "Independent annual audits, quarterly penetration tests and a public bug bounty.",
  ]
  return (
    <section id="security" aria-labelledby="security-title" className="scroll-mt-20 border-t border-white/[0.06] py-24">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
          <SectionHead
            id="security-title"
            eyebrow="Security & compliance"
            title="Built like a bank vault. Audited like one, too."
          />
          <ul className="mt-8 space-y-4">
            {points.map((p) => (
              <li key={p} className="flex gap-3 text-foreground/80">
                <svg className="mt-1 size-4 shrink-0 text-primary" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M3 8.5l3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <ul ref={ref} className="qr-g grid grid-cols-2 gap-3 sm:grid-cols-3">
          {badges.map(([k, v], i) => (
            <li key={k} className={`${PLATE} p-5`} style={{ "--i": i } as React.CSSProperties}>
              <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground" style={{ fontFamily: MONO }}>
                {k}
              </p>
              <p className="mt-2 text-[13px] leading-snug text-muted-foreground">{v}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Pricing() {
  const ref = useReveal<HTMLUListElement>()
  const plans = [
    {
      name: "Starter",
      price: "$0",
      per: "/month",
      apy: "4.62%",
      blurb: "For early teams getting their runway to work.",
      items: ["Up to $1M in treasury", "Gov MMF & T-bill ladder", "5 virtual cards", "Email support"],
      cta: "Start free",
    },
    {
      name: "Growth",
      price: "$249",
      per: "/month",
      apy: "4.92%",
      blurb: "For scaling teams with real treasury needs.",
      items: ["Unlimited treasury", "Custom T-bill ladders", "Unlimited cards & policies", "Multi-step approvals", "Priority support"],
      cta: "Start 30-day trial",
      featured: true,
    },
    {
      name: "Enterprise",
      price: "Custom",
      per: "",
      apy: "5.10%+",
      blurb: "For multi-entity groups and public companies.",
      items: ["Multi-entity consolidation", "Dedicated treasury desk", "ERP & SSO / SCIM", "Custom SLAs"],
      cta: "Talk to sales",
    },
  ]
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-20 border-t border-white/[0.06] py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center [&>div]:mx-auto">
          <SectionHead id="pricing-title" eyebrow="Pricing" title="Simple plans. Yield on every one." />
        </div>
        <ul ref={ref} className="qr-g mt-14 grid gap-4 lg:grid-cols-3">
          {plans.map((p, i) => (
            <li
              key={p.name}
              className={`${PLATE} relative flex flex-col p-7 ${p.featured ? "q-glass border-primary/40 bg-[linear-gradient(180deg,rgb(52_229_161/0.08),transparent_40%)] lg:-translate-y-3" : ""}`}
              style={{ "--i": i } as React.CSSProperties}
            >
              {p.featured && (
                <span className="absolute right-6 top-6 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-primary-foreground">
                  Most popular
                </span>
              )}
              <p className={LABEL}>{p.name}</p>
              <p className="mt-4 flex items-baseline gap-1">
                <span className="text-5xl font-semibold tabular-nums tracking-tight text-foreground">{p.price}</span>
                <span className="text-muted-foreground">{p.per}</span>
              </p>
              <p className="mt-3 text-muted-foreground">{p.blurb}</p>
              <div className="mt-6 flex items-center justify-between rounded-2xl border border-border bg-background/50 px-4 py-3">
                <span className="text-sm text-muted-foreground">Treasury APY</span>
                <span className="text-lg font-medium tabular-nums text-primary" style={{ fontFamily: MONO }}>
                  {p.apy}
                </span>
              </div>
              <ul className="mt-6 flex-1 space-y-3">
                {p.items.map((it) => (
                  <li key={it} className="flex items-center gap-3 text-[15px] text-foreground/80">
                    <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                    {it}
                  </li>
                ))}
              </ul>
              <a
                href="#cta"
                className={`mt-8 rounded-full px-5 py-3 text-center text-[15px] font-semibold transition ${FOCUS} ${
                  p.featured
                    ? "bg-primary text-primary-foreground hover:brightness-110"
                    : "border border-white/15 bg-white/[0.04] text-foreground hover:bg-white/[0.08]"
                }`}
              >
                {p.cta}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-center text-xs text-muted-foreground/80">APYs are illustrative, variable and shown net of plan fees.</p>
      </div>
    </section>
  )
}

function Testimonial() {
  const ref = useReveal<HTMLElement>()
  return (
    <section aria-labelledby="quote-title" className="border-t border-white/[0.06] py-24">
      <h2 id="quote-title" className="sr-only">
        Customer story
      </h2>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <figure ref={ref} className={`${PLATE} qr relative grid overflow-hidden lg:grid-cols-[1.6fr_1fr]`}>
          <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative p-8 sm:p-12">
            <svg width="36" height="28" viewBox="0 0 36 28" aria-hidden="true" className="text-primary">
              <path d="M0 28V16C0 7 5 1.5 14 0l1.5 4C10 5.5 8 9 8 13h7v15H0zm20 0V16c0-9 5-14.5 14-16l1.5 4C30 5.5 28 9 28 13h7v15H20z" fill="currentColor" />
            </svg>
            <blockquote className="mt-6 text-2xl font-semibold leading-snug tracking-tight text-foreground sm:text-[32px]">
              “We moved $38M of runway into T-bills in nine days without opening a brokerage account. Quanta pays for our
              entire finance stack several times over — and the board deck now writes itself.”
            </blockquote>
            <figcaption className="mt-8 flex items-center gap-4">
              <span className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-primary-foreground" aria-hidden="true">
                PR
              </span>
              <span>
                <span className="block font-semibold text-foreground">Priya Raman</span>
                <span className="block text-sm text-muted-foreground">CFO, Lattice Labs</span>
              </span>
            </figcaption>
          </div>
          <dl className="relative grid grid-cols-2 border-t border-border lg:grid-cols-1 lg:border-l lg:border-t-0">
            {[
              ["Moved into T-bills", "$38M"],
              ["Annual yield", "$1.86M"],
              ["Time to set up", "9 days"],
            ].map(([k, v], i) => (
              <div key={k} className={`flex flex-col justify-center p-7 ${i ? "border-border lg:border-t" : ""} ${i === 2 ? "col-span-2 border-t lg:col-span-1" : ""} ${i === 1 ? "border-l lg:border-l-0" : ""}`}>
                <dt className={LABEL}>{k}</dt>
                <dd className="mt-2 text-4xl font-semibold tabular-nums tracking-tight text-foreground" style={{ fontFamily: MONO }}>
                  {v}
                </dd>
              </div>
            ))}
          </dl>
        </figure>
      </div>
    </section>
  )
}

function FAQ() {
  const ref = useReveal<HTMLDivElement>()
  const qs = [
    ["Is Quanta a bank?", "No. Quanta is a financial technology company. Deposit accounts are provided by our FDIC-member program banks, and Treasury and money market fund holdings are custodied by a registered broker-dealer, member SIPC."],
    ["How quickly can I access my money?", "Balances in the Reserve profile are available same day. T-bill positions can be sold before maturity and typically settle T+1; Growth holdings settle T+2."],
    ["Where does the yield come from?", "Directly from short-dated U.S. Treasury bills and government money market funds — and, in Growth, a sleeve of short investment-grade credit. We charge a flat platform fee; we don't take a spread on your yield."],
    ["Who owns the Treasuries?", "Your company does. T-bills are held in an account titled in your entity's name, never rehypothecated or lent out."],
    ["Can I set approval rules on withdrawals?", "Yes. Any transfer, wire or ladder change can require one or more approvers by amount, destination or role."],
  ]
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 border-t border-white/[0.06] py-24">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.5fr]">
        <SectionHead id="faq-title" eyebrow="FAQ" title="Questions, answered." copy="Can't find what you need? Our treasury desk replies within one business hour." />
        <div ref={ref} className="qr divide-y divide-border border-y border-border">
          {qs.map(([q, a], i) => (
            <details key={q} className="group" open={i === 0}>
              <summary className={`flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-lg font-semibold text-foreground [&::-webkit-details-marker]:hidden ${FOCUS}`}>
                {q}
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition group-open:rotate-45 group-open:text-primary" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="-mt-1 pb-6 pr-12 leading-relaxed text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function CTA({ risk }: { risk: Risk }) {
  const ref = useReveal<HTMLDivElement>()
  return (
    <section id="cta" aria-labelledby="cta-title" className="scroll-mt-20 px-5 pb-24 sm:px-8">
      <div ref={ref} className={`${PLATE} qr relative mx-auto max-w-7xl overflow-hidden`}>
        <SlicedWaves theme={RISKS[risk].theme} rotation={-7} spacing={13} centre={0.62} gain={0.75} fade={0.2} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_55%_at_50%_45%,rgb(10_21_36/0.96),rgb(10_21_36/0.6)_60%,transparent_85%)]" />
        <div className="relative mx-auto flex max-w-2xl flex-col items-center px-6 py-20 text-center sm:py-28">
          <PrismMark className="mb-8" />
          <h2 id="cta-title" className="text-4xl font-extrabold tracking-[-0.035em] text-foreground sm:text-6xl">
            Give your cash a job.
          </h2>
          <p className="mt-5 max-w-lg text-lg text-foreground/70">
            Open an account in about ten minutes. Your first dollar can be earning Treasury yield by tomorrow.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <a href="#top" className={`rounded-full bg-primary px-6 py-3.5 text-[15px] font-semibold text-primary-foreground shadow-[0_10px_40px_-8px_rgb(52_229_161/0.7)] hover:brightness-110 ${FOCUS}`}>
              Open an account
            </a>
            <a href="#faq" className={`rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 text-[15px] font-semibold text-foreground hover:bg-white/[0.08] ${FOCUS}`}>
              Book a treasury demo
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const cols: [string, string[]][] = [
    ["Product", ["Treasury", "Cash management", "Cards", "Approvals"]],
    ["Company", ["About", "Careers", "Press", "Contact"]],
    ["Resources", ["Rates", "Security", "Docs", "Status"]],
  ]
  return (
    <footer className="border-t border-white/[0.06]">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-muted-foreground">Treasury and yield for modern teams.</p>
          </div>
          {cols.map(([h, ls]) => (
            <nav key={h} aria-label={h}>
              <p className={LABEL}>{h}</p>
              <ul className="mt-4 space-y-2.5">
                {ls.map((l) => (
                  <li key={l}>
                    <a href="#top" className={`rounded text-sm text-foreground/75 hover:text-foreground ${FOCUS}`}>
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-14 space-y-3 border-t border-border pt-8 text-xs leading-relaxed text-muted-foreground/85">
          <p>
            Quanta is a fictional company created for this template. Quanta is a financial technology company, not a bank.
            Banking services would be provided by FDIC-member program banks; *FDIC insurance covers bank failure only and
            sweep coverage depends on program bank capacity.
          </p>
          <p>
            Investments in Treasury bills and money market funds are not FDIC insured, not bank guaranteed and may lose
            value. All rates, balances, projections and customer figures on this page are illustrative and do not
            represent actual or guaranteed returns. Past performance is no guarantee of future results.
          </p>
          <p className="pt-2">© 2027 Quanta Technologies, Inc. (fictional)</p>
        </div>
      </div>
    </footer>
  )
}

/* ------------------------------------------------------------------------ */
/* Page                                                                     */
/* ------------------------------------------------------------------------ */

export function Quanta() {
  const [risk, setRisk] = React.useState<Risk>("balanced")
  return (
    <div
      className="min-h-screen overflow-x-clip bg-background text-foreground antialiased selection:bg-primary/30"
      style={{ ...PALETTE, fontFamily: SANS }}
      onPointerMove={(e) => {
        // One delegated listener drives the specular highlight on every glass plate.
        const plate = (e.target as Element).closest?.(".qp") as HTMLElement | null
        if (!plate) return
        const r = plate.getBoundingClientRect()
        plate.style.setProperty("--mx", `${e.clientX - r.left}px`)
        plate.style.setProperty("--my", `${e.clientY - r.top}px`)
      }}
    >
      <style>{PAGE_CSS}</style>
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero risk={risk} />
        <TrustedBy />
        <Stats />
        <Refraction />
        <Showcase risk={risk} setRisk={setRisk} />
        <Features />
        <Security />
        <Pricing />
        <Testimonial />
        <FAQ />
        <CTA risk={risk} />
      </main>
      <Footer />
    </div>
  )
}

export default Quanta

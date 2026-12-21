"use client"

/**
 * Lumen — landing page template for an AI research copilot (dark, Prism style).
 *
 * Sections: sticky glass nav (spectral prism logo) · hero (aurora, Prism hero
 * lens over the headline, chromatic headline, invite-code slots, secondary
 * CTA, trust line, product preview) · logo strip · feature grid · Prism
 * reading-lens showcase · how it works (beam → prism → spectrum ornament, 3
 * steps) · pricing (3 tiers + Prism billing toggle) · testimonial · FAQ
 * (disclosures) · final CTA (second aurora) · footer.
 *
 * Effects (all written inline, only `react` is imported):
 * - Aurora: WebGL2 fragment shader of noise-driven violet → teal → pink light
 *   curtains (inspired by React Bits "Aurora"). Pauses off-screen / hidden tab,
 *   renders one static frame for reduced motion, CSS gradient fallback.
 * - Prism hero lens: a large glass lens drifts on a slow Lissajous path over
 *   the headline, spring-follows the pointer, can be dragged or driven with
 *   the arrow keys (WAI-ARIA slider over the four headline words). It
 *   magnifies the aurora (copied from the WebGL canvas every frame into three
 *   per-channel canvases) and the headline (rendered three times behind
 *   feColorMatrix R/G/B filters, screen-blended over black) with RGB
 *   dispersion, and reveals citation footnotes printed under each word that
 *   are only legible through the glass. Spectral caustic rim, rAF watchdog.
 * - Chromatic headline: red / cyan offset copies of the headline split with
 *   pointer and scroll velocity, then settle crisp.
 * - Spectral light: a white beam enters a glass prism and fans into a soft
 *   spectrum (logo mark + "How it works" ornament).
 * - Glass plates: pointer-following specular highlight and a conic spectral
 *   rim on hover. Scroll reveals with a brief chromatic split.
 * - Code Slots: six-slot invite code driven by one real input (inspired by
 *   React Bits "Code Slots"): digits drop in with a springy roll, blinking
 *   caret, paste, Backspace/Delete/arrows/Home/End, shake on a wrong code,
 *   cascading checks on the right one (try 424242), live-region status.
 * - Prism reading lens: a draggable / keyboard slider glass lens over a paper
 *   excerpt. It magnifies with RGB dispersion and reveals micro-citations that
 *   are only legible through the lens. Spring, speed stretch, press scale,
 *   detents on claims, rAF watchdog.
 * - Prism billing toggle: a capsule lens glides between Monthly / Yearly and
 *   reveals each option's hidden note ("save 20%").
 */

import * as React from "react"

/* ───────────────────────────── palette & constants ───────────────────────────── */

const PALETTE = {
  "--background": "#07060f",
  "--foreground": "#eceaff",
  "--card": "#0f0d1c",
  "--primary": "#8b7bff",
  "--primary-foreground": "#0b0820",
  "--accent": "#38e1c6",
  "--muted": "#181530",
  "--muted-foreground": "#9d99bd",
  "--border": "#24203d",
  "--ring": "#a79cff",
} as React.CSSProperties

const FONT_UI = '"Inter Tight", ui-sans-serif, system-ui, sans-serif'
const FONT_SERIF = '"Instrument Serif", ui-serif, Georgia, serif'
const AURORA_COLORS: [string, string, string] = ["#7d6bff", "#38e1c6", "#ff6fcf"]
const DANGER = "#ff8a9e"
const DEMO_CODE = "424242"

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
const PLATE =
  "rounded-3xl border border-border bg-card shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)]"
const LABEL = "text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
const FOCUS = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const KEYFRAMES = `
@keyframes lm-drop{0%{transform:translateY(-80%) rotateX(75deg) scale(.7);opacity:0;filter:blur(3px)}55%{transform:translateY(9%) rotateX(-14deg) scale(1.05);opacity:1;filter:blur(0)}78%{transform:translateY(-4%) rotateX(5deg) scale(.99)}100%{transform:none;opacity:1}}
@keyframes lm-blink{0%,42%,100%{opacity:1}52%,90%{opacity:0}}
@keyframes lm-shake{0%,100%{transform:translateX(0)}14%{transform:translateX(-10px)}28%{transform:translateX(9px)}42%{transform:translateX(-7px)}57%{transform:translateX(5px)}71%{transform:translateX(-3px)}85%{transform:translateX(1px)}}
@keyframes lm-check{0%{transform:scale(.2) rotate(-35deg);opacity:0}60%{transform:scale(1.22) rotate(5deg);opacity:1}100%{transform:none;opacity:1}}
@keyframes lm-flash{0%{box-shadow:0 0 0 0 rgb(56 225 198/0)}40%{box-shadow:0 0 0 5px rgb(56 225 198/.22),0 0 28px rgb(56 225 198/.5)}100%{box-shadow:0 0 0 0 rgb(56 225 198/0),0 0 16px rgb(56 225 198/.22)}}
@keyframes lm-roll{0%{transform:translateY(55%);opacity:0;filter:blur(3px)}100%{transform:none;opacity:1;filter:none}}
@keyframes lm-rise{0%{transform:translateY(16px);opacity:0}100%{transform:none;opacity:1}}
@keyframes lm-pulse{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes lm-spin{to{transform:rotate(1turn)}}
@keyframes lm-spin-r{to{transform:rotate(-1turn)}}
@keyframes lm-beam{0%{stroke-dashoffset:700}100%{stroke-dashoffset:-500}}
@keyframes lm-band{0%,100%{opacity:.62}50%{opacity:1}}
.lm-plate{position:relative}
.lm-plate::before{content:"";position:absolute;inset:0;z-index:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .5s ease;background:radial-gradient(380px circle at var(--mx,50%) var(--my,0%),rgb(255 255 255/.07),transparent 60%),radial-gradient(160px circle at var(--mx,50%) var(--my,0%),rgb(167 156 255/.12),transparent 70%)}
.lm-plate::after{content:"";position:absolute;inset:0;z-index:2;border-radius:inherit;padding:1.5px;pointer-events:none;opacity:0;transition:opacity .5s ease;background:conic-gradient(from var(--ma,0deg) at var(--mx,50%) var(--my,50%),#ff4d6d,#ff9a3c,#ffe066,#5dff9b,#3fd5ff,#7d6bff,#ff5fd2,#ff4d6d);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.lm-plate:hover::before,.lm-plate:focus-within::before{opacity:1}
.lm-plate:hover::after{opacity:.75}
.lm-rim::after{opacity:.55}
[data-reveal=on] [data-rv]{opacity:0;transform:translateY(34px);text-shadow:-7px 0 rgb(255 61 127/.6),7px 0 rgb(46 230 255/.6);transition:opacity .9s cubic-bezier(.22,1,.36,1) var(--d,0ms),transform 1.05s cubic-bezier(.22,1,.36,1) var(--d,0ms),text-shadow 1.1s cubic-bezier(.22,1,.36,1) calc(var(--d,0ms) + 140ms),border-color .3s ease}
[data-reveal=on] [data-rv].lm-in{opacity:1;transform:none;text-shadow:0 0 rgb(255 61 127/0),0 0 rgb(46 230 255/0)}
@media (prefers-reduced-motion: reduce){[data-rv]{opacity:1!important;transform:none!important;text-shadow:none!important;transition:none!important}}
@media (prefers-reduced-motion: reduce){.lm-anim,.lm-anim *{animation-duration:1ms!important;animation-delay:0ms!important;animation-iteration-count:1!important}}
`

/* ───────────────────────────── helpers ───────────────────────────── */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect
const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

function usePrefersReducedMotion() {
  const [reduce, setReduce] = React.useState(false)
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const on = () => setReduce(mq.matches)
    on()
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return reduce
}

function useWidth<T extends HTMLElement>() {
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

type Sim = { pos: number[]; vel: number[]; target: number[]; raf: number; last: number }
const makeSim = (n: number): Sim => ({
  pos: Array(n).fill(0),
  vel: Array(n).fill(0),
  target: Array(n).fill(0),
  raf: 0,
  last: 0,
})

/** Spring `s.pos` towards `s.target` on rAF, painting through `paint`. Includes the rAF watchdog. */
function driveSpring(s: Sim, paint: () => void, eps: number) {
  const settle = () => {
    cancelAnimationFrame(s.raf)
    s.raf = 0
    s.pos = [...s.target]
    s.vel = s.vel.map(() => 0)
    paint()
  }
  if (reducedMotion()) return settle()
  if (!s.raf) {
    const tick = (now: number) => {
      const dt = Math.min((now - s.last) / 1000, 1 / 30)
      s.last = now
      let moving = false
      for (let i = 0; i < s.pos.length; i++) {
        s.vel[i] += (STIFFNESS * (s.target[i] - s.pos[i]) - DAMPING * s.vel[i]) * dt
        s.pos[i] += s.vel[i] * dt
        if (Math.abs(s.target[i] - s.pos[i]) > eps || Math.abs(s.vel[i]) > eps * 10) moving = true
      }
      if (!moving) return settle()
      paint()
      s.raf = requestAnimationFrame(tick)
    }
    s.last = performance.now()
    s.raf = requestAnimationFrame(tick)
  }
  // Hidden tabs and throttled iframes stall rAF; never leave a lens stranded mid-flight.
  setTimeout(() => {
    if (s.raf && performance.now() - s.last > 100) settle()
  }, 500)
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

/* ───────────────────────────── Aurora (WebGL2) ───────────────────────────── */

const AURORA_VERT = `#version 300 es
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const AURORA_FRAG = `#version 300 es
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform float uGain;
uniform float uSeed;
out vec4 outColor;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}
vec3 ramp(float x){
  x = clamp(x, 0.0, 1.0);
  return x < 0.5 ? mix(uC0, uC1, x * 2.0) : mix(uC1, uC2, (x - 0.5) * 2.0);
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float t = uTime + uSeed * 37.0;
  vec3 col = vec3(0.0);

  for (int k = 0; k < 3; k++){
    float fk = float(k);
    float x = (uv.x - 0.5) * min(aspect, 2.2) * (0.85 + fk * 0.3) + fk * 4.1 + uSeed;
    float warp = fbm(vec2(x * 0.55 + t * 0.035 * (1.0 + fk * 0.4), fk * 3.1 + t * 0.025));
    float h = 0.52 + fk * 0.08 + (warp - 0.5) * 0.95;
    float folds = fbm(vec2(x * 6.5 + warp * 6.0 - t * 0.09, t * 0.05 + fk * 7.0));
    float rays = pow(smoothstep(0.33, 0.78, folds), 1.8);
    float d = uv.y - h;
    float edge = smoothstep(-0.05, 0.025, d);
    float rise = exp(-max(d, 0.0) * (2.8 + fk * 1.1));
    float a = edge * rise * (0.1 + 1.35 * rays);
    a += exp(-abs(d) * 26.0) * 0.7 * rays;
    float hue = uv.x * 0.95 + (warp - 0.5) * 0.55 + max(d, 0.0) * 0.3;
    col += ramp(hue) * a * (fk < 0.5 ? 1.0 : fk < 1.5 ? 0.55 : 0.35);
  }

  // Soft fade into the page background below the curtains and at the sides.
  col *= smoothstep(0.08, 0.6, uv.y);
  col *= 0.55 + 0.45 * smoothstep(0.0, 0.35, 1.0 - abs(uv.x - 0.5) * 1.4);
  col = 1.0 - exp(-col * uGain);
  float alpha = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
  outColor = vec4(col, alpha);
}`

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function Aurora({
  className = "",
  colors = AURORA_COLORS,
  gain = 1.6,
  seed = 0,
  exposeRef,
  preserve = false,
  scale = 0.6,
}: {
  className?: string
  colors?: [string, string, string]
  gain?: number
  seed?: number
  /** Receives the live canvas so a lens can sample it. */
  exposeRef?: React.RefObject<HTMLCanvasElement | null>
  /** Keep the drawing buffer so other code can drawImage() from it at any time. */
  preserve?: boolean
  /** Internal resolution relative to the (capped) device pixel ratio. */
  scale?: number
}) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const [failed, setFailed] = React.useState(false)
  const reduce = usePrefersReducedMotion()

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let gl: WebGL2RenderingContext | null = null
    try {
      gl = canvas.getContext("webgl2", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        preserveDrawingBuffer: preserve,
      })
    } catch {
      gl = null
    }
    if (!gl) return setFailed(true)

    const compile = (type: number, src: string) => {
      const sh = gl!.createShader(type)!
      gl!.shaderSource(sh, src)
      gl!.compileShader(sh)
      return gl!.getShaderParameter(sh, gl!.COMPILE_STATUS) ? sh : null
    }
    const vs = compile(gl.VERTEX_SHADER, AURORA_VERT)
    const fs = compile(gl.FRAGMENT_SHADER, AURORA_FRAG)
    const prog = gl.createProgram()
    if (!vs || !fs || !prog) return setFailed(true)
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return setFailed(true)
    gl.useProgram(prog)
    const u = (n: string) => gl!.getUniformLocation(prog, n)
    const uTime = u("uTime")
    const uRes = u("uRes")
    ;(["uC0", "uC1", "uC2"] as const).forEach((n, i) => gl!.uniform3fv(u(n), hexToRgb(colors[i])))
    gl.uniform1f(u("uGain"), gain)
    gl.uniform1f(u("uSeed"), seed)
    gl.clearColor(0, 0, 0, 0)

    let time = 8 + seed * 3
    let raf = 0
    let last = 0
    let visible = true
    let alive = true

    const draw = () => {
      if (!alive || !gl) return
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, time)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const loop = (now: number) => {
      time += Math.min((now - last) / 1000, 0.05)
      last = now
      draw()
      raf = requestAnimationFrame(loop)
    }
    const update = () => {
      const run = !reduce && visible && !document.hidden
      if (run && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(loop)
      } else if (!run && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }
    const resize = () => {
      // The aurora is soft, so render below device resolution (DPR capped at 2).
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * scale
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr))
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      draw()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      update()
    })
    io.observe(canvas)
    const onLost = (e: Event) => {
      e.preventDefault()
      alive = false
      cancelAnimationFrame(raf)
      raf = 0
      setFailed(true)
    }
    canvas.addEventListener("webglcontextlost", onLost)
    document.addEventListener("visibilitychange", update)
    resize()
    update()

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener("webglcontextlost", onLost)
      document.removeEventListener("visibilitychange", update)
      gl?.deleteProgram(prog)
      gl?.deleteShader(vs)
      gl?.deleteShader(fs)
    }
  }, [reduce, colors, gain, seed, preserve, scale])

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      {/* Static gradient: the fallback when WebGL is unavailable. */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: failed ? 1 : 0,
          background: [
            `radial-gradient(60% 45% at 30% 18%, ${colors[0]}66, transparent 70%)`,
            `radial-gradient(50% 40% at 62% 12%, ${colors[1]}55, transparent 70%)`,
            `radial-gradient(45% 38% at 85% 24%, ${colors[2]}44, transparent 70%)`,
          ].join(", "),
        }}
      />
      {!failed && (
        <canvas
          ref={(el) => {
            canvasRef.current = el
            if (exposeRef) exposeRef.current = el
          }}
          className="absolute inset-0 size-full"
        />
      )}
    </div>
  )
}

/* ───────────────────────────── Code Slots ───────────────────────────── */

type CodeStatus = "idle" | "checking" | "error" | "success"

function CodeSlots({ onSuccess }: { onSuccess: () => void }) {
  const LEN = 6
  const uid = React.useId().replace(/[^\w-]/g, "")
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [slots, setSlots] = React.useState<string[]>(() => Array(LEN).fill(""))
  const [cursor, setCursor] = React.useState(0)
  const [focused, setFocused] = React.useState(false)
  const [status, setStatus] = React.useState<CodeStatus>("idle")
  const [message, setMessage] = React.useState("")
  const [stamp, setStamp] = React.useState<number[]>(() => Array(LEN).fill(0))
  const [shakeKey, setShakeKey] = React.useState(0)
  const timers = React.useRef<number[]>([])
  const locked = status === "checking" || status === "success"

  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const verify = (code: string) => {
    setStatus("checking")
    setMessage("Checking your invite…")
    later(() => {
      if (code === DEMO_CODE) {
        setStatus("success")
        setMessage("Invite accepted. Welcome to Lumen.")
        later(onSuccess, reducedMotion() ? 0 : LEN * 80 + 650)
      } else {
        setStatus("error")
        setShakeKey((k) => k + 1)
        setMessage("That code didn’t match an invite. Check it and try again.")
        later(() => {
          setSlots(Array(LEN).fill(""))
          setCursor(0)
          setStatus((s) => (s === "error" ? "idle" : s))
        }, 1100)
      }
    }, 380)
  }

  const commit = (next: string[], nextCursor: number, landed: number[]) => {
    if (landed.length) {
      setStamp((st) => st.map((v, i) => (landed.includes(i) ? v + 1 : v)))
    }
    setSlots(next)
    setCursor(clamp(nextCursor, 0, LEN - 1))
    if (status === "error") {
      setStatus("idle")
      setMessage("")
    }
    if (next.every(Boolean)) verify(next.join(""))
  }

  const insert = (digits: string, at: number) => {
    const next = [...slots]
    const landed: number[] = []
    let i = at
    for (const d of digits) {
      if (i >= LEN) break
      next[i] = d
      landed.push(i)
      i++
    }
    commit(next, i, landed)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (locked) return
    const k = e.key
    if (/^\d$/.test(k) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault()
      insert(k, cursor)
    } else if (k === "Backspace") {
      e.preventDefault()
      const next = [...slots]
      if (next[cursor]) {
        next[cursor] = ""
        commit(next, cursor, [])
      } else if (cursor > 0) {
        next[cursor - 1] = ""
        commit(next, cursor - 1, [])
      }
    } else if (k === "Delete") {
      e.preventDefault()
      const next = [...slots]
      next[cursor] = ""
      commit(next, cursor, [])
    } else if (k === "ArrowLeft") {
      e.preventDefault()
      setCursor((c) => Math.max(0, c - 1))
    } else if (k === "ArrowRight") {
      e.preventDefault()
      const filled = slots.findIndex((d) => !d)
      setCursor((c) => Math.min(c + 1, filled === -1 ? LEN - 1 : filled))
    } else if (k === "Home") {
      e.preventDefault()
      setCursor(0)
    } else if (k === "End") {
      e.preventDefault()
      const filled = slots.findIndex((d) => !d)
      setCursor(filled === -1 ? LEN - 1 : filled)
    }
  }

  // Mobile keyboards, autofill and IME arrive here rather than through keydown.
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (locked) return
    const digits = e.target.value.replace(/\D/g, "").slice(0, LEN)
    const prev = slots.join("")
    if (digits === prev) return
    const next = Array.from({ length: LEN }, (_, i) => digits[i] ?? "")
    const landed = next.map((d, i) => (d && d !== slots[i] ? i : -1)).filter((i) => i >= 0)
    commit(next, digits.length, landed)
  }

  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    if (locked) return
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LEN)
    if (!digits) return
    const from = digits.length === LEN ? 0 : cursor
    insert(digits, from)
  }

  const pickSlot = (clientX: number) => {
    const el = inputRef.current
    if (!el || locked) return
    const r = el.getBoundingClientRect()
    const i = clamp(Math.floor(((clientX - r.left) / r.width) * LEN), 0, LEN - 1)
    const firstEmpty = slots.findIndex((d) => !d)
    setCursor(firstEmpty === -1 ? i : Math.min(i, firstEmpty))
  }

  const reset = () => {
    timers.current.forEach(clearTimeout)
    setSlots(Array(LEN).fill(""))
    setCursor(0)
    setStatus("idle")
    setMessage("")
    inputRef.current?.focus()
  }

  return (
    <div className="lm-anim">
      <div
        key={shakeKey}
        className="relative mx-auto w-fit"
        style={{ animation: status === "error" ? "lm-shake 560ms cubic-bezier(.36,.07,.19,.97)" : undefined }}
      >
        <div className="flex items-center gap-1.5 sm:gap-2" aria-hidden="true" style={{ perspective: 400 }}>
          {slots.map((d, i) => {
            const active = focused && !locked && i === cursor
            const tone =
              status === "success"
                ? "border-accent/70 bg-accent/10"
                : status === "error"
                  ? "border-[#ff8a9e]/70 bg-[#ff8a9e]/10"
                  : active
                    ? "border-primary bg-primary/10 shadow-[0_0_0_4px_rgb(139_123_255/0.18),0_0_24px_rgb(139_123_255/0.35)]"
                    : d
                      ? "border-white/15 bg-white/[0.06]"
                      : "border-white/10 bg-white/[0.03]"
            return (
              <React.Fragment key={i}>
                {i === 3 && <span className="mx-0.5 h-px w-2 rounded bg-white/25 sm:mx-1 sm:w-3" />}
                <div
                  className={`relative grid h-14 w-11 place-items-center overflow-hidden rounded-2xl border backdrop-blur-sm transition-[border-color,background-color,box-shadow] duration-200 sm:h-[68px] sm:w-14 ${tone}`}
                  style={
                    status === "success"
                      ? { animation: `lm-flash 700ms ease-out ${i * 80}ms both` }
                      : undefined
                  }
                >
                  {status === "success" ? (
                    <svg
                      viewBox="0 0 24 24"
                      className="size-6 text-accent sm:size-7"
                      style={{ animation: `lm-check 520ms cubic-bezier(.34,1.56,.64,1) ${i * 80}ms both` }}
                    >
                      <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : d ? (
                    <span
                      key={stamp[i]}
                      className="text-[26px] font-semibold tabular-nums sm:text-[30px]"
                      style={{
                        color: status === "error" ? DANGER : undefined,
                        animation: "lm-drop 520ms cubic-bezier(.22,1,.36,1) both",
                        transformOrigin: "50% 0%",
                      }}
                    >
                      {d}
                    </span>
                  ) : active ? (
                    <span className="h-7 w-[2px] rounded-full bg-primary" style={{ animation: "lm-blink 1.1s steps(1) infinite" }} />
                  ) : (
                    <span className="size-1 rounded-full bg-white/20" />
                  )}
                </div>
              </React.Fragment>
            )
          })}
        </div>
        <input
          ref={inputRef}
          id={`${uid}-code`}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={LEN}
          value={slots.join("")}
          readOnly={locked}
          aria-label="6-digit invite code"
          aria-describedby={`${uid}-hint ${uid}-status`}
          aria-invalid={status === "error" || undefined}
          onKeyDown={onKeyDown}
          onChange={onChange}
          onPaste={onPaste}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onPointerUp={(e) => pickSlot(e.clientX)}
          className="absolute inset-0 size-full cursor-text rounded-2xl bg-transparent text-[16px] text-transparent caret-transparent outline-none selection:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-ring/60"
          style={{ letterSpacing: "2em" }}
        />
      </div>
      <div className="mt-4 flex min-h-5 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13px]">
        <p id={`${uid}-status`} role="status" aria-live="polite" className="text-center">
          {status === "error" ? (
            <span style={{ color: DANGER }}>{message}</span>
          ) : status === "success" ? (
            <span className="text-accent">{message}</span>
          ) : status === "checking" ? (
            <span className="text-muted-foreground" style={{ animation: "lm-pulse 1s ease-in-out infinite" }}>
              {message}
            </span>
          ) : (
            <span id={`${uid}-hint`} className="text-muted-foreground">
              Demo invite — try{" "}
              <button
                type="button"
                onClick={() => insert(DEMO_CODE, 0)}
                className={`rounded font-medium tabular-nums text-foreground underline decoration-primary/60 decoration-dashed underline-offset-4 hover:decoration-primary ${FOCUS}`}
              >
                424242
              </button>
            </span>
          )}
        </p>
        {status === "success" && (
          <button type="button" onClick={reset} className={`rounded text-muted-foreground underline underline-offset-4 hover:text-foreground ${FOCUS}`}>
            Use another code
          </button>
        )}
      </div>
    </div>
  )
}

function InviteCard() {
  const [welcome, setWelcome] = React.useState(false)
  const headRef = React.useRef<HTMLHeadingElement>(null)
  React.useEffect(() => {
    if (welcome) headRef.current?.focus()
  }, [welcome])

  return (
    <div
      id="invite"
      className="lm-plate relative mx-auto w-full max-w-[540px] scroll-mt-28 rounded-[28px] border border-white/10 bg-card/55 p-5 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-xl sm:p-7"
    >
      {welcome ? (
        <div className="lm-anim py-4 text-center" style={{ animation: "lm-rise 600ms cubic-bezier(.22,1,.36,1) both" }}>
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full border border-accent/50 bg-accent/10 shadow-[0_0_40px_rgb(56_225_198/0.35)]">
            <svg viewBox="0 0 24 24" className="size-7 text-accent" aria-hidden="true">
              <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2 ref={headRef} tabIndex={-1} className="text-3xl tracking-tight outline-none sm:text-4xl">
            Welcome to <span style={{ fontFamily: FONT_SERIF }} className="italic text-accent">Lumen</span>
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-[15px] text-muted-foreground">
            Seat <span className="tabular-nums text-foreground">#0042</span> is reserved. We’ve sent your workspace link — your first
            literature map is already indexing.
          </p>
          <button
            type="button"
            onClick={() => setWelcome(false)}
            className={`mt-5 rounded-full border border-white/15 px-4 py-2 text-sm text-foreground hover:bg-white/5 ${FOCUS}`}
          >
            Enter a different code
          </button>
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className={LABEL}>Private beta</span>
            <span className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-accent shadow-[0_0_8px_var(--accent)]" />
              <span className="tabular-nums">312</span> seats left this week
            </span>
          </div>
          <p className="mb-4 text-center text-[15px] text-foreground/90">
            Have an invite? <span className="text-muted-foreground">Enter your 6-digit code</span>
          </p>
          <CodeSlots onSuccess={() => setWelcome(true)} />
        </>
      )}
    </div>
  )
}

/* ───────────────────────────── Prism reading lens ───────────────────────────── */

const CLAIMS = [
  {
    cite: "Nature 2024 · p.12 · conf 0.94",
    source: "Nature",
    year: 2024,
    page: 12,
    conf: 0.94,
    claim: "Microglial engulfment peaks 2.3 h after sleep onset",
  },
  {
    cite: "Cell Rep 2023 · p.7 · conf 0.88",
    source: "Cell Reports",
    year: 2023,
    page: 7,
    conf: 0.88,
    claim: "Bmal1 knockout cuts pruning by 41%",
  },
  {
    cite: "Neuron 2022 · p.4 · conf 0.91",
    source: "Neuron",
    year: 2022,
    page: 4,
    conf: 0.91,
    claim: "The rhythm persists in constant darkness",
  },
  {
    cite: "PNAS 2025 · p.19 · conf 0.79",
    source: "PNAS",
    year: 2025,
    page: 19,
    conf: 0.79,
    claim: "Human PET shows a matching diurnal trough",
  },
]

function Claim({ i, detail, children }: { i: number; detail?: boolean; children: React.ReactNode }) {
  return (
    <mark className="rounded-[4px] bg-primary/[0.16] px-0.5 text-foreground underline decoration-primary/50 decoration-1 underline-offset-[5px] [box-decoration-break:clone]">
      {children}
      <span data-anchor={i} className="relative inline-block h-[1em] w-0">
        {detail && (
          <span
            className="absolute bottom-full right-0 mb-[3px] whitespace-nowrap rounded-[2px] bg-accent/15 px-[2px] font-medium tabular-nums text-accent"
            style={{ fontSize: 5.5, lineHeight: 1.25 }}
          >
            [{CLAIMS[i].cite}]
          </span>
        )}
      </span>
    </mark>
  )
}

const PaperScene = React.memo(function PaperScene({ detail }: { detail?: boolean }) {
  const micro = (s: string) =>
    detail ? (
      <span className="absolute -left-4 top-[0.55em] font-medium tabular-nums text-muted-foreground/80 sm:-left-5" style={{ fontSize: 5.5 }}>
        {s}
      </span>
    ) : null
  return (
    <div className={`${detail ? "bg-card" : ""} px-6 pb-7 pt-5 sm:px-9 sm:pb-9 sm:pt-6`}>
      <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-primary" />
          <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Lumen Reader</span>
        </div>
        <span className="text-[11px] tabular-nums text-muted-foreground">Paper 3 of 128 · p.1</span>
      </div>
      <p className="mt-5 text-[11px] uppercase tracking-[0.18em] text-accent/90">Preprint · Neuroscience</p>
      <h3 className="mt-2 text-[22px] leading-[1.15] tracking-tight text-foreground sm:text-[26px]" style={{ fontFamily: FONT_SERIF }}>
        Circadian gating of synaptic pruning in the adolescent cortex
      </h3>
      <p className="mt-1.5 text-[12px] text-muted-foreground">Okafor, Lindqvist, Tanaka et al. · 2025</p>
      <div className="mt-5 space-y-4 text-[14.5px] leading-[1.95] text-foreground/70 sm:text-[15px]">
        <p className="relative">
          {micro("¶1")}
          Synaptic pruning during adolescence is often modelled as a steady, activity-dependent process. Across six cohorts we
          find it is strongly time-of-day dependent: <Claim i={0} detail={detail}>microglial engulfment peaks 2.3 h after sleep onset</Claim>{" "}
          and falls to baseline by late morning.
        </p>
        <p className="relative">
          {micro("¶2")}
          The rhythm requires the core clock. <Claim i={1} detail={detail}>Knocking out Bmal1 reduced pruning by 41%</Claim>, while
          sleep deprivation alone produced a smaller, transient effect.
        </p>
        <p className="relative">
          {micro("¶3")}
          Crucially, <Claim i={2} detail={detail}>the effect persisted under constant darkness</Claim>, arguing against a purely
          light-driven mechanism. Early <Claim i={3} detail={detail}>human PET data show a matching diurnal trough</Claim> in
          cortical synaptic density.
        </p>
      </div>
    </div>
  )
})

function ReadingLens({ onClaim }: { onClaim: (i: number) => void }) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const [rootRef, size] = useWidth<HTMLDivElement>()
  const sceneRef = React.useRef<HTMLDivElement>(null)
  const lensRef = React.useRef<HTMLDivElement>(null)
  const handleRef = React.useRef<HTMLDivElement>(null)
  const sim = React.useRef(makeSim(2))
  const detents = React.useRef<{ x: number; y: number }[]>([])
  const [idx, setIdx] = React.useState(0)
  const idxRef = React.useRef(0)
  const [dragging, setDragging] = React.useState(false)
  const [ready, setReady] = React.useState(false)
  const D = size.w < 520 ? 136 : 168
  const MAG = size.w < 520 ? 1.4 : 1.5
  const DISPERSION = 0.5

  const paint = () => {
    const s = sim.current
    const [x, y] = s.pos
    const speed = Math.min(Math.hypot(s.vel[0], s.vel[1]) / 260, 4)
    const stretch = Math.min(speed * 0.07, 0.22)
    const spread = DISPERSION * 0.1 + speed * 0.02
    const angle = Math.atan2(s.vel[1], s.vel[0])
    const lens = lensRef.current
    if (lens) {
      lens.style.transform = `translate(${x - D / 2}px, ${y - D / 2}px)`
      const body = lens.firstElementChild as HTMLElement | null
      if (body) body.style.transform = `rotate(${angle}rad) scale(${1 + stretch}, ${1 - stretch * 0.55}) rotate(${-angle}rad)`
      lens.querySelectorAll<HTMLElement>("[data-prism-layer]").forEach((layer, i) => {
        layer.style.transformOrigin = `${x}px ${y}px`
        layer.style.transform = `translate(${D / 2 - x}px, ${D / 2 - y}px) scale(${MAG * (1 + (i - 1) * spread)})`
      })
    }
    if (handleRef.current) handleRef.current.style.transform = `translate(${s.target[0] - D / 2}px, ${s.target[1] - D / 2}px)`
  }
  const paintRef = React.useRef(paint)
  paintRef.current = paint
  const go = () => driveSpring(sim.current, () => paintRef.current(), 0.05)

  const select = (i: number, move = true) => {
    const n = clamp(i, 0, CLAIMS.length - 1)
    if (n !== idxRef.current) {
      idxRef.current = n
      setIdx(n)
      onClaim(n)
    }
    const p = detents.current[n]
    if (move && p) {
      sim.current.target = [p.x, p.y]
      go()
    }
  }

  // Measure the claim anchors in the live scene; they are the lens detents.
  const measure = React.useCallback(() => {
    const scene = sceneRef.current
    if (!scene) return
    const r = scene.getBoundingClientRect()
    detents.current = Array.from(scene.querySelectorAll<HTMLElement>("[data-anchor]")).map((a) => {
      const b = a.getBoundingClientRect()
      return { x: clamp(b.left - r.left - 44, D * 0.45, r.width - D * 0.45), y: b.top - r.top + 2 }
    })
    const p = detents.current[idxRef.current]
    if (p) {
      sim.current.target = [p.x, p.y]
      if (!ready) {
        sim.current.pos = [p.x, p.y]
        setReady(true)
      }
      go()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, D])

  useIsoLayoutEffect(() => {
    if (!size.w) return
    measure()
    paintRef.current()
  }, [size.w, size.h, measure])

  React.useEffect(() => {
    let live = true
    document.fonts?.ready.then(() => live && measure())
    return () => {
      live = false
    }
  }, [measure])

  React.useEffect(() => () => cancelAnimationFrame(sim.current.raf), [])

  const local = (e: React.PointerEvent) => {
    const r = rootRef.current!.getBoundingClientRect()
    return [
      clamp(e.clientX - r.left, D * 0.3, size.w - D * 0.3),
      clamp(e.clientY - r.top, D * 0.3, size.h - D * 0.3),
    ]
  }
  const nearest = (x: number, y: number) => {
    let best = 0
    let bd = Infinity
    detents.current.forEach((p, i) => {
      const d = Math.hypot(p.x - x, (p.y - y) * 1.6)
      if (d < bd) {
        bd = d
        best = i
      }
    })
    return best
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    const [x, y] = local(e)
    const [lx, ly] = sim.current.pos
    handleRef.current?.focus({ preventScroll: true })
    if (Math.hypot(x - lx, y - ly) <= D / 2 + 6) {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      setDragging(true)
      sim.current.target = [x, y]
      go()
    } else {
      select(nearest(x, y))
    }
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    const [x, y] = local(e)
    sim.current.target = [x, y]
    select(nearest(x, y), false)
    go()
  }
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    setDragging(false)
    const [x, y] = sim.current.target
    select(nearest(x, y))
    const p = detents.current[nearest(x, y)]
    if (p) {
      sim.current.target = [p.x, p.y]
      go()
    }
  }

  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
      PageDown: 1,
      PageUp: -1,
    }
    if (e.key in map) select(idxRef.current + map[e.key])
    else if (e.key === "Home") select(0)
    else if (e.key === "End") select(CLAIMS.length - 1)
    else return
    e.preventDefault()
  }

  const c = CLAIMS[idx]
  return (
    <div
      ref={rootRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className={`lm-plate relative select-none overflow-hidden ${PLATE} ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
    >
      <ChannelFilters uid={uid} />
      <div ref={sceneRef}>
        <PaperScene />
      </div>

      {ready && size.w > 0 && (
        <div
          ref={lensRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
          style={{ width: D, height: D, scale: dragging ? "1.12" : "1", transition: PRESS }}
        >
          <div className={`relative size-full rounded-full ${LENS_SHADOW}`}>
            <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
              {CHANNELS.map((ch) => (
                <div
                  key={ch}
                  data-prism-layer=""
                  className="absolute left-0 top-0"
                  style={{ width: size.w, height: size.h, filter: `url(#${uid}-${ch})`, mixBlendMode: "screen" }}
                >
                  <PaperScene detail />
                </div>
              ))}
            </div>
            <div className="absolute inset-0 rounded-full" style={HIGHLIGHT} />
          </div>
        </div>
      )}

      <div
        ref={handleRef}
        role="slider"
        tabIndex={0}
        aria-label="Reading lens — move between highlighted claims"
        aria-valuemin={1}
        aria-valuemax={CLAIMS.length}
        aria-valuenow={idx + 1}
        aria-valuetext={`Claim ${idx + 1} of ${CLAIMS.length}: ${c.claim}. Source ${c.source} ${c.year}, page ${c.page}, confidence ${c.conf.toFixed(2)}`}
        onKeyDown={onKey}
        className="absolute left-0 top-0 touch-none rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        style={{ width: D, height: D }}
      />
    </div>
  )
}

function LensShowcase() {
  const [idx, setIdx] = React.useState(0)
  const c = CLAIMS[idx]
  return (
    <section id="lens" aria-labelledby="lens-title" className="relative scroll-mt-20 py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/3 -z-0 mx-auto h-[420px] max-w-4xl rounded-full bg-primary/10 blur-[120px]"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.25fr] lg:gap-14">
        <div data-rv="">
          <p className={LABEL}>The Prism lens</p>
          <h2 id="lens-title" className="mt-4 text-[40px] leading-[1.02] tracking-[-0.03em] sm:text-[54px]">
            Every claim has a <span style={{ fontFamily: FONT_SERIF }} className="font-normal italic text-primary">receipt.</span>
          </h2>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted-foreground">
            Drag the lens across the paper — or focus it and use the arrow keys. Lumen splits each highlighted claim into its
            source, page and a calibrated confidence, printed too small to read anywhere but under glass.
          </p>
          <div className={`lm-plate mt-8 p-5 ${PLATE}`} aria-live="polite">
            <div className="flex items-baseline justify-between">
              <span className={LABEL}>Claim under lens</span>
              <span className="text-[12px] tabular-nums text-muted-foreground">
                {idx + 1} / {CLAIMS.length}
              </span>
            </div>
            <p className="mt-3 min-h-[48px] text-[15px] leading-snug text-foreground">{c.claim}</p>
            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <span className={LABEL}>Confidence</span>
                <div className="mt-1 text-4xl font-semibold tabular-nums tracking-tight text-foreground">
                  <span key={idx} className="lm-anim inline-block" style={{ animation: "lm-roll 420ms cubic-bezier(.22,1,.36,1) both" }}>
                    {c.conf.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="text-right text-[13px] text-muted-foreground">
                <div className="text-foreground">
                  {c.source} <span className="tabular-nums">{c.year}</span>
                </div>
                <div className="tabular-nums">page {c.page}</div>
              </div>
            </div>
            <div className="mt-4 flex gap-1.5" aria-hidden="true">
              {CLAIMS.map((_, i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i === idx ? "bg-primary" : i < idx ? "bg-primary/35" : "bg-white/10"}`}
                />
              ))}
            </div>
          </div>
        </div>
        <div data-rv="" style={{ "--d": "120ms" } as React.CSSProperties}>
          <ReadingLens onClaim={setIdx} />
        </div>
      </div>
    </section>
  )
}

/* ───────────────────────────── Prism billing toggle ───────────────────────────── */

type Billing = "monthly" | "yearly"
const BILLING: { value: Billing; label: string; hint: string }[] = [
  { value: "monthly", label: "Monthly", hint: "cancel anytime" },
  { value: "yearly", label: "Yearly", hint: "save 20%" },
]

const ToggleScene = React.memo(function ToggleScene({ value, detail }: { value: Billing; detail?: boolean }) {
  return (
    <div className={`absolute inset-0 grid grid-cols-2 px-1 ${detail ? "bg-card" : "rounded-full bg-card"}`}>
      {BILLING.map((o) => (
        <div key={o.value} className="relative flex items-center justify-center">
          <span className={`text-[14px] font-medium ${o.value === value ? "text-foreground" : "text-muted-foreground"}`}>{o.label}</span>
          {detail && (
            <span
              className={`absolute left-1/2 top-[calc(50%+8px)] -translate-x-1/2 whitespace-nowrap font-semibold uppercase tracking-[0.12em] ${o.value === "yearly" ? "text-accent" : "text-muted-foreground"}`}
              style={{ fontSize: 5.5 }}
            >
              {o.hint}
            </span>
          )}
        </div>
      ))}
    </div>
  )
})

function BillingToggle({ value, onChange }: { value: Billing; onChange: (v: Billing) => void }) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const [rootRef, size] = useWidth<HTMLDivElement>()
  const lensRef = React.useRef<HTMLDivElement>(null)
  const btnRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const sim = React.useRef(makeSim(1))
  const [pressed, setPressed] = React.useState(false)
  const H = 56
  const PAD = 4
  const MAG = 1.25
  const t = value === "yearly" ? 1 : 0

  const paint = () => {
    const lens = lensRef.current
    if (!lens || !size.w) return
    const s = sim.current
    const ow = (size.w - PAD * 2) / 2
    const w = ow
    const h = H - PAD * 2
    const cx = PAD + ow / 2 + clamp(s.pos[0], -0.05, 1.05) * ow
    const cy = H / 2
    const speed = Math.min(Math.abs(s.vel[0]), 4)
    const stretch = Math.min(speed * 0.07, 0.22)
    const spread = (0.1 * 0.6 + speed * 0.02) * (h / w)
    lens.style.width = `${w}px`
    lens.style.transform = `translate(${cx - w / 2}px, ${PAD}px)`
    const body = lens.firstElementChild as HTMLElement | null
    if (body) body.style.transform = `scale(${1 + stretch}, ${1 - stretch * 0.55})`
    lens.querySelectorAll<HTMLElement>("[data-prism-layer]").forEach((layer, i) => {
      layer.style.transformOrigin = `${cx}px ${cy}px`
      layer.style.transform = `translate(${w / 2 - cx}px, ${h / 2 - cy}px) scale(${MAG * (1 + (i - 1) * spread)})`
    })
  }
  const paintRef = React.useRef(paint)
  paintRef.current = paint
  useIsoLayoutEffect(() => paintRef.current(), [size.w])

  React.useEffect(() => {
    sim.current.target = [t]
    driveSpring(sim.current, () => paintRef.current(), 1e-4)
  }, [t])
  React.useEffect(() => () => cancelAnimationFrame(sim.current.raf), [])

  const pick = (i: number) => {
    const v = BILLING[clamp(i, 0, 1)].value
    onChange(v)
    btnRefs.current[clamp(i, 0, 1)]?.focus()
  }

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label="Billing period"
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      className="relative mx-auto w-[280px] select-none rounded-full border border-border shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)]"
      style={{ height: H }}
    >
      <ChannelFilters uid={uid} />
      <div className="absolute inset-0 overflow-hidden rounded-full">
        <ToggleScene value={value} />
      </div>
      {size.w > 0 && (
        <div
          ref={lensRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
          style={{ height: H - PAD * 2, scale: pressed ? "1.12" : "1", transition: PRESS }}
        >
          <div className={`relative size-full rounded-full ${LENS_SHADOW}`}>
            <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
              {CHANNELS.map((ch) => (
                <div
                  key={ch}
                  data-prism-layer=""
                  className="absolute left-0 top-0"
                  style={{ width: size.w, height: H, filter: `url(#${uid}-${ch})`, mixBlendMode: "screen" }}
                >
                  <ToggleScene value={value} detail />
                </div>
              ))}
            </div>
            <div className="absolute inset-0 rounded-full" style={HIGHLIGHT} />
          </div>
        </div>
      )}
      <div className="absolute inset-0 grid grid-cols-2 p-1">
        {BILLING.map((o, i) => (
          <button
            key={o.value}
            ref={(el) => void (btnRefs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            aria-label={o.value === "yearly" ? "Yearly, save 20%" : "Monthly, cancel anytime"}
            tabIndex={value === o.value ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (["ArrowRight", "ArrowDown"].includes(e.key)) pick(i + 1)
              else if (["ArrowLeft", "ArrowUp"].includes(e.key)) pick(i - 1)
              else if (e.key === "Home") pick(0)
              else if (e.key === "End") pick(1)
              else return
              e.preventDefault()
            }}
            className="cursor-pointer rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        ))}
      </div>
    </div>
  )
}

/* ───────────────────────────── Prism hero lens ───────────────────────────── */

const HERO_NOTES = [
  { word: "Research", note: "Nature 2024 · p.12", conf: 0.94 },
  { word: "that", note: "Cell Rep 2023 · p.7", conf: 0.88 },
  { word: "cites", note: "Neuron 2022 · p.4", conf: 0.91 },
  { word: "itself.", note: "PNAS 2025 · p.19", conf: 0.79 },
]
const H1_CLS =
  "mx-auto max-w-5xl text-[52px] font-semibold leading-[0.98] tracking-[-0.045em] sm:text-[84px] lg:text-[100px]"
const WORD_GRADIENTS = [
  "",
  "",
  "linear-gradient(90deg,#b7adff,#a2c8ff)",
  "linear-gradient(90deg,#a2c8ff,#8fe9ff 45%,#5ff0d6)",
]
const HERO_DISPERSION = 0.5

/** "live" is the real page; "lens" adds micro-notes; "r" / "c" are the chromatic-split copies. */
type Tone = "live" | "lens" | "r" | "c"

function MicroNote({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[2px] bg-accent/15 px-[3px] font-medium not-italic tracking-normal tabular-nums text-accent ${className}`}
      style={{ fontFamily: FONT_UI, fontSize: 7, lineHeight: 1.35 }}
    >
      {children}
    </span>
  )
}

function HeroWord({ i, tone, children }: { i: number; tone: Tone; children: React.ReactNode }) {
  const n = HERO_NOTES[i]
  const grad = WORD_GRADIENTS[i]
  return (
    <span data-hw={tone === "live" ? i : undefined} className="relative">
      <span
        className={grad && (tone === "live" || tone === "lens") ? "-mr-[0.08em] bg-clip-text pr-[0.08em] text-transparent" : undefined}
        style={grad && (tone === "live" || tone === "lens") ? { backgroundImage: grad } : undefined}
      >
        {children}
      </span>
      {tone === "lens" && (
        <>
          <MicroNote className="top-[92%]">[{n.note}]</MicroNote>
          <span
            className="absolute -right-[7px] top-[14%] font-semibold not-italic tracking-normal text-accent"
            style={{ fontFamily: FONT_UI, fontSize: 8 }}
          >
            {i + 1}
          </span>
        </>
      )}
    </span>
  )
}

function HeadlineText({ tone }: { tone: Tone }) {
  return (
    <>
      <HeroWord i={0} tone={tone}>
        Research
      </HeroWord>{" "}
      <HeroWord i={1} tone={tone}>
        that
      </HeroWord>
      <br />
      <span style={{ fontFamily: FONT_SERIF }} className="pr-3 font-normal italic tracking-[-0.02em]">
        <HeroWord i={2} tone={tone}>
          cites
        </HeroWord>{" "}
        <HeroWord i={3} tone={tone}>
          itself.
        </HeroWord>
      </span>
    </>
  )
}

/** Badge, headline and lede. Rendered once live, and three more times inside the hero lens. */
const HeroCopy = React.memo(function HeroCopy({ lens = false }: { lens?: boolean }) {
  const badgeCls =
    "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3.5 text-[13px] text-foreground/85"
  const badge = (
    <>
      <span className="rounded-full bg-primary/25 px-2 py-0.5 text-[11px] font-medium text-[#cfc8ff]">New</span>
      <span className="sm:hidden">Prism lens: every claim, sourced</span>
      <span className="hidden sm:inline">Prism lens: see the source behind every sentence</span>
      <span aria-hidden="true">→</span>
    </>
  )
  return (
    <>
      {lens ? (
        <span className={badgeCls}>{badge}</span>
      ) : (
        <a href="#lens" className={`${badgeCls} backdrop-blur-md hover:bg-white/[0.07] ${FOCUS}`}>
          {badge}
        </a>
      )}
      <div className="relative mt-7">
        {!lens && (
          <>
            <div
              aria-hidden="true"
              data-ab="r"
              className={`${H1_CLS} pointer-events-none absolute inset-x-0 top-0 select-none text-[#ff3d7f]`}
              style={{ mixBlendMode: "screen", opacity: 0 }}
            >
              <HeadlineText tone="r" />
            </div>
            <div
              aria-hidden="true"
              data-ab="c"
              className={`${H1_CLS} pointer-events-none absolute inset-x-0 top-0 select-none text-[#2ee6ff]`}
              style={{ mixBlendMode: "screen", opacity: 0 }}
            >
              <HeadlineText tone="c" />
            </div>
          </>
        )}
        {lens ? (
          <div className={H1_CLS}>
            <HeadlineText tone="lens" />
          </div>
        ) : (
          <h1 id="hero-title" className={`relative ${H1_CLS}`}>
            <HeadlineText tone="live" />
          </h1>
        )}
      </div>
      <p className="mx-auto mt-6 max-w-[38rem] text-[16px] leading-relaxed text-foreground/70 sm:text-[18px]">
        Lumen reads{" "}
        <span className="relative">
          214 million papers
          {lens && <MicroNote className="top-[88%]">[snapshot 2026-12-01]</MicroNote>}
        </span>{" "}
        so you don’t have to — then drafts answers you can defend, with every claim pinned to{" "}
        <span className="relative">
          the page it came from
          {lens && <MicroNote className="top-[88%]">[page anchor · DOI]</MicroNote>}
        </span>
        .
      </p>
    </>
  )
})

type Box = { x: number; y: number; w: number; h: number }
type HeroLensState = {
  pos: number[]
  vel: number[]
  target: number[]
  mode: "drift" | "drag" | "key"
  hover: number[] | null
  parkUntil: number
  key: number
  t: number
  ab: number[]
  last: number
  raf: number
  running: boolean
  D: number
  mag: number
  stage: Box
  h1: Box
  aur: Box
  words: number[][]
  text: number[]
  abEls: HTMLElement[]
  abOn: boolean
  ready: boolean
}

function HeroLens({
  sectionRef,
  stageRef,
  auroraRef,
}: {
  sectionRef: React.RefObject<HTMLElement | null>
  stageRef: React.RefObject<HTMLDivElement | null>
  auroraRef: React.RefObject<HTMLCanvasElement | null>
}) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const reduce = usePrefersReducedMotion()
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const handleRef = React.useRef<HTMLDivElement>(null)
  const layerRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [stage, setStage] = React.useState<Box | null>(null)
  const [D, setD] = React.useState(0)
  const [ready, setReady] = React.useState(false)
  const [pressed, setPressed] = React.useState(false)
  const [idx, setIdx] = React.useState(2)
  const box0 = { x: 0, y: 0, w: 0, h: 0 }
  const S = React.useRef<HeroLensState>({
    pos: [0, 0],
    vel: [0, 0],
    target: [0, 0],
    mode: "drift",
    hover: null,
    parkUntil: 0,
    key: 2,
    t: 2.2,
    ab: [7, 0],
    last: 0,
    raf: 0,
    running: false,
    D: 0,
    mag: 1.5,
    stage: box0,
    h1: box0,
    aur: box0,
    words: [],
    text: [0, 0],
    abEls: [],
    abOn: true,
    ready: false,
  })

  const yRange = () => {
    const { h1, D: d } = S.current
    const a = h1.y + d / 2 - 22
    const b = h1.y + h1.h - 10
    return a < b ? [a, b] : [(a + b) / 2, (a + b) / 2]
  }
  const clampX = (x: number) => {
    const { stage: st, D: d } = S.current
    return clamp(x, st.x + d * 0.3, st.x + st.w - d * 0.3)
  }
  const roam = (p: number[]) => {
    const [a, b] = yRange()
    return [clampX(p[0]), clamp(p[1], a, b)]
  }
  const lissajous = (t: number) => {
    const { text, D: d } = S.current
    const [a, b] = yRange()
    const ax = Math.max(0, (text[1] - text[0]) / 2 - d * 0.16)
    return [(text[0] + text[1]) / 2 + ax * Math.sin(t * 0.2 - 0.75), (a + b) / 2 + ((b - a) / 2) * Math.sin(t * 0.43 + 0.6)]
  }

  const scratchRef = React.useRef<HTMLCanvasElement | null>(null)
  const grabRef = React.useRef<HTMLCanvasElement | null>(null)
  /**
   * Copy the aurora under the lens into the lens canvas, once per channel at that channel's
   * magnification: each pass is isolated to R, G or B (multiply) and summed additively, which is
   * the same as screen-blending three channel layers over black.
   */
  const drawCanvas = (x: number, y: number, spread: number) => {
    const s = S.current
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext("2d", { alpha: false })
    const scratch = (scratchRef.current ??= document.createElement("canvas"))
    if (scratch.width !== cv.width) {
      scratch.width = cv.width
      scratch.height = cv.height
    }
    const sx = scratch.getContext("2d", { alpha: false })
    if (!ctx || !sx) return
    const px = cv.width
    const src = auroraRef.current
    // Read the WebGL canvas once per frame, at the widest (least magnified) channel's footprint.
    const grab = (grabRef.current ??= document.createElement("canvas"))
    if (grab.width !== px) {
      grab.width = px
      grab.height = px
    }
    const gx = grab.getContext("2d", { alpha: false })
    const live = !!(gx && src && src.width > 1 && s.aur.w > 0)
    const half0 = s.D / (2 * s.mag * (1 - spread))
    if (live && gx && src) {
      const kx = src.width / s.aur.w
      const ky = src.height / s.aur.h
      gx.fillStyle = "#07060f"
      gx.fillRect(0, 0, px, px)
      gx.drawImage(src, (x - half0 - s.aur.x) * kx, (y - half0 - s.aur.y) * ky, 2 * half0 * kx, 2 * half0 * ky, 0, 0, px, px)
    }
    ctx.globalCompositeOperation = "source-over"
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, px, px)
    ctx.globalCompositeOperation = "lighter"
    for (let i = 0; i < 3; i++) {
      const m = s.mag * (1 + (i - 1) * spread)
      const half = s.D / (2 * m)
      sx.globalCompositeOperation = "source-over"
      sx.fillStyle = "#07060f"
      sx.fillRect(0, 0, px, px)
      if (live) {
        const k = px / (2 * half0)
        sx.drawImage(grab, (half0 - half) * k, (half0 - half) * k, 2 * half * k, 2 * half * k, 0, 0, px, px)
      } else {
        // Same three glows as the Aurora's CSS fallback.
        const k = px / (2 * half)
        sx.setTransform(k, 0, 0, k, -(x - half) * k, -(y - half) * k)
        const W = s.stage.x * 2 + s.stage.w
        const glows: [number, number, number, string][] = [
          [0.3, 0.18, 0.4, AURORA_COLORS[0]],
          [0.62, 0.12, 0.33, AURORA_COLORS[1]],
          [0.85, 0.24, 0.27, AURORA_COLORS[2]],
        ]
        glows.forEach(([gx, gy, a, c]) => {
          const g = sx.createRadialGradient(gx * W, gy * 780, 0, gx * W, gy * 780, W * 0.32)
          g.addColorStop(0, `${c}${Math.round(a * 255).toString(16).padStart(2, "0")}`)
          g.addColorStop(1, `${c}00`)
          sx.fillStyle = g
          sx.fillRect(x - half, y - half, half * 2, half * 2)
        })
        sx.setTransform(1, 0, 0, 1, 0, 0)
      }
      sx.globalCompositeOperation = "multiply"
      sx.fillStyle = ["#ff0000", "#00ff00", "#0000ff"][i]
      sx.fillRect(0, 0, px, px)
      ctx.drawImage(scratch, 0, 0)
    }
  }

  const paint = () => {
    const s = S.current
    if (!s.ready) return
    const [x, y] = s.pos
    const d = s.D
    const speed = Math.min(Math.hypot(s.vel[0], s.vel[1]) / 260, 4)
    const stretch = Math.min(speed * 0.07, 0.22)
    const spread = HERO_DISPERSION * 0.1 + speed * 0.02
    const angle = Math.atan2(s.vel[1], s.vel[0])
    const tr = `translate(${x - d / 2}px, ${y - d / 2}px)`
    if (wrapRef.current) wrapRef.current.style.transform = tr
    if (handleRef.current) handleRef.current.style.transform = tr
    if (bodyRef.current)
      bodyRef.current.style.transform = `rotate(${angle}rad) scale(${1 + stretch}, ${1 - stretch * 0.55}) rotate(${-angle}rad)`
    layerRefs.current.forEach((layer, i) => {
      if (!layer) return
      layer.style.transformOrigin = `${x - s.stage.x}px ${y - s.stage.y}px`
      layer.style.transform = `translate(${d / 2 - x}px, ${d / 2 - y}px) scale(${s.mag * (1 + (i - 1) * spread)})`
    })
    drawCanvas(x, y, spread)
    const [ax, ay] = s.ab
    const a = Math.hypot(ax, ay)
    if (a >= 0.06 || s.abOn) {
      s.abOn = a >= 0.06
      s.abEls.forEach((el, i) => {
        const sign = i === 0 ? 1 : -1
        el.style.opacity = s.abOn ? String(Math.min(1, a / 2.2) * 0.9) : "0"
        el.style.transform = s.abOn ? `translate(${(ax * sign).toFixed(2)}px, ${(ay * sign).toFixed(2)}px)` : "none"
      })
    }
  }
  const paintRef = React.useRef(paint)
  paintRef.current = paint

  /** Move the lens to its target instantly (reduced motion, or no running loop). */
  const snap = () => {
    const s = S.current
    s.pos = [...s.target]
    s.vel = [0, 0]
    s.ab = [0, 0]
    paintRef.current()
  }

  const measure = React.useCallback(() => {
    const sec = sectionRef.current
    const stg = stageRef.current
    const h1 = stg?.querySelector("h1")
    if (!sec || !stg || !h1) return
    const s = S.current
    const sr = sec.getBoundingClientRect()
    const rel = (r: DOMRect): Box => ({ x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height })
    const st = rel(stg.getBoundingClientRect())
    s.stage = st
    s.h1 = rel(h1.getBoundingClientRect())
    const wordBoxes = Array.from(stg.querySelectorAll<HTMLElement>("[data-hw]")).map((el) => rel(el.getBoundingClientRect()))
    s.words = wordBoxes.map((b) => [b.x + b.w / 2, b.y + b.h * 0.55])
    s.text = wordBoxes.length
      ? [Math.min(...wordBoxes.map((b) => b.x)), Math.max(...wordBoxes.map((b) => b.x + b.w))]
      : [s.h1.x, s.h1.x + s.h1.w]
    s.abEls = Array.from(stg.querySelectorAll<HTMLElement>("[data-ab]"))
    const cv = auroraRef.current
    if (cv) s.aur = rel(cv.getBoundingClientRect())
    const d = sr.width < 640 ? 152 : sr.width < 1024 ? 216 : 276
    s.D = d
    s.mag = sr.width < 640 ? 1.45 : 1.55
    setD(d)
    setStage((p) =>
      p && Math.abs(p.x - st.x) < 0.5 && Math.abs(p.y - st.y) < 0.5 && Math.abs(p.w - st.w) < 0.5 && Math.abs(p.h - st.h) < 0.5
        ? p
        : st,
    )
    if (s.mode === "key") s.target = roam(s.words[s.key] ?? s.target)
    else if (!s.running || reducedMotion()) s.target = reducedMotion() ? roam(s.words[2] ?? [0, 0]) : roam(lissajous(s.t))
    if (!s.ready || !s.running) {
      s.ready = true
      snap()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Size the per-channel lens canvases (the aurora is soft, so 0.75 × capped DPR is plenty).
  useIsoLayoutEffect(() => {
    if (!D) return
    const px = Math.round(D * Math.min(window.devicePixelRatio || 1, 2) * 0.7)
    const cv = canvasRef.current
    if (cv && cv.width !== px) {
      cv.width = px
      cv.height = px
    }
    paintRef.current()
  }, [D, stage])

  // Measure on resize, after fonts load and after the hero's entrance animation; then fade the lens in.
  React.useEffect(() => {
    const sec = sectionRef.current
    if (!sec) return
    measure()
    const ro = new ResizeObserver(() => measure())
    ro.observe(sec)
    if (stageRef.current) ro.observe(stageRef.current)
    let live = true
    document.fonts?.ready.then(() => live && measure())
    const t1 = window.setTimeout(() => {
      measure()
      setReady(true)
    }, reducedMotion() ? 0 : 950)
    // The aurora paints its first frame asynchronously; repaint once it exists.
    const t2 = window.setTimeout(() => paintRef.current(), 300)
    return () => {
      live = false
      ro.disconnect()
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [measure, sectionRef, stageRef])

  // The loop: idle Lissajous drift, pointer follow, spring, chromatic headline settle.
  React.useEffect(() => {
    const sec = sectionRef.current
    if (!sec) return
    const s = S.current
    let visible = true
    const frame = (now: number) => {
      const dt = Math.min((now - s.last) / 1000, 1 / 30)
      s.last = now
      s.t += dt
      if (s.mode === "drift") {
        if (s.hover) s.target = roam(s.hover)
        else if (now > s.parkUntil) s.target = roam(lissajous(s.t))
      }
      for (let k = 0; k < 2; k++) {
        s.vel[k] += (STIFFNESS * (s.target[k] - s.pos[k]) - DAMPING * s.vel[k]) * dt
        s.pos[k] += s.vel[k] * dt
      }
      const decay = Math.exp(-dt * 5.5)
      s.ab = [s.ab[0] * decay, s.ab[1] * decay]
      paintRef.current()
      s.raf = requestAnimationFrame(frame)
    }
    const update = () => {
      const run = !reduce && visible && !document.hidden
      if (run && !s.running) {
        s.running = true
        s.last = performance.now()
        s.raf = requestAnimationFrame(frame)
      } else if (!run && s.running) {
        s.running = false
        cancelAnimationFrame(s.raf)
        s.raf = 0
      }
    }
    if (reduce) {
      s.ab = [0, 0]
      s.hover = null
      measure()
      snap()
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      update()
    })
    io.observe(sec)
    document.addEventListener("visibilitychange", update)
    // rAF watchdog: if frames stall, snap the lens to where it is heading and settle the headline.
    const watchdog = window.setInterval(() => {
      if (s.running && performance.now() - s.last > 100) snap()
    }, 500)

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce) return
      const r = sec.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      const st = s.stage
      const inside = x > st.x - 40 && x < st.x + st.w + 40 && y > st.y - 10 && y < st.y + st.h + 30
      s.hover = inside ? [x, y] : null
      s.ab[0] = clamp(s.ab[0] + clamp(e.movementX * 0.12, -1.6, 1.6), -7, 7)
      s.ab[1] = clamp(s.ab[1] + clamp(e.movementY * 0.06, -1, 1), -4, 4)
    }
    const onLeave = () => {
      s.hover = null
    }
    let lastY = window.scrollY
    const onScroll = () => {
      const dy = window.scrollY - lastY
      lastY = window.scrollY
      if (!s.running) return
      s.ab[1] = clamp(s.ab[1] + clamp(dy * 0.05, -2, 2), -6, 6)
    }
    sec.addEventListener("pointermove", onMove)
    sec.addEventListener("pointerleave", onLeave)
    window.addEventListener("scroll", onScroll, { passive: true })
    update()
    return () => {
      s.running = false
      cancelAnimationFrame(s.raf)
      s.raf = 0
      io.disconnect()
      clearInterval(watchdog)
      document.removeEventListener("visibilitychange", update)
      sec.removeEventListener("pointermove", onMove)
      sec.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("scroll", onScroll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, measure, sectionRef])

  const settleIfIdle = () => {
    if (!S.current.running) snap()
  }
  const nearestWord = (x: number, y: number) => {
    let best = 0
    let bd = Infinity
    S.current.words.forEach((p, i) => {
      const dd = Math.hypot(p[0] - x, (p[1] - y) * 1.4)
      if (dd < bd) {
        bd = dd
        best = i
      }
    })
    return best
  }
  const local = (e: React.PointerEvent) => {
    const r = sectionRef.current!.getBoundingClientRect()
    const s = S.current
    return [clampX(e.clientX - r.left), clamp(e.clientY - r.top, s.stage.y + s.D * 0.3, s.stage.y + s.stage.h)]
  }
  const goKey = (n: number) => {
    const s = S.current
    const i = clamp(n, 0, HERO_NOTES.length - 1)
    s.mode = "key"
    s.key = i
    s.target = roam(s.words[i] ?? s.target)
    setIdx(i)
    settleIfIdle()
  }
  const onKey = (e: React.KeyboardEvent) => {
    const s = S.current
    const map: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageDown: 1, PageUp: -1 }
    const from = s.mode === "key" ? s.key : idx
    if (e.key in map) goKey(from + map[e.key])
    else if (e.key === "Home") goKey(0)
    else if (e.key === "End") goKey(HERO_NOTES.length - 1)
    else if (e.key === "Escape" && s.mode === "key") {
      s.mode = "drift"
      s.parkUntil = 0
    } else return
    e.preventDefault()
  }
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = S.current
    if (s.mode !== "drag") return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    s.mode = "drift"
    s.parkUntil = performance.now() + 2600
    setPressed(false)
    const i = nearestWord(s.target[0], s.target[1])
    s.key = i
    setIdx(i)
  }

  const n = HERO_NOTES[idx]
  const ringR = D / 2 + 15
  const ringText = "PRISM LENS ✦ DRAG ME ✦ FIND THE SOURCE ✦ "

  return (
    <>
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <defs>
          {CHANNELS.map((c) => (
            <filter key={c} id={`${uid}-${c}`} x="-0.02" y="-0.05" width="1.04" height="1.2" colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values={CHANNEL_MATRIX[c]} />
            </filter>
          ))}
        </defs>
      </svg>
      {D > 0 && stage && (
        <div
          ref={wrapRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
          style={{
            width: D,
            height: D,
            opacity: ready ? 1 : 0,
            scale: pressed ? "1.12" : "1",
            transition: `${PRESS}, opacity 900ms ease`,
          }}
        >
          {/* Soft spectral bloom behind the glass. */}
          <div
            className="absolute -inset-[22%] rounded-full opacity-70"
            style={{
              background:
                "conic-gradient(from 210deg, rgb(255 77 109/.4), rgb(255 224 102/.25), rgb(93 255 155/.28), rgb(63 213 255/.4), rgb(125 107 255/.45), rgb(255 95 210/.35), rgb(255 77 109/.4))",
              WebkitMask: "radial-gradient(closest-side, #000 52%, rgb(0 0 0/.35) 72%, transparent)",
              mask: "radial-gradient(closest-side, #000 52%, rgb(0 0 0/.35) 72%, transparent)",
            }}
          />
          <div ref={bodyRef} className="relative size-full will-change-transform">
            <div className={`relative size-full rounded-full ${LENS_SHADOW}`}>
              <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
                <canvas ref={canvasRef} className="absolute inset-0 size-full" />
                {CHANNELS.map((c, i) => (
                  <div
                    key={c}
                    ref={(el) => void (layerRefs.current[i] = el)}
                    data-prism-layer=""
                    className="absolute text-center will-change-transform"
                    style={{
                      left: stage.x,
                      top: stage.y,
                      width: stage.w,
                      height: stage.h + 36,
                      filter: `url(#${uid}-${c})`,
                      mixBlendMode: "screen",
                    }}
                  >
                    <HeroCopy lens />
                  </div>
                ))}
                {/* Spectral fringe toward the rim. */}
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    mixBlendMode: "screen",
                    opacity: 0.5,
                    background:
                      "conic-gradient(from 40deg, #ff4d6d, #ffe066, #5dff9b, #3fd5ff, #7d6bff, #ff5fd2, #ff4d6d)",
                    WebkitMask: "radial-gradient(circle, transparent 72%, #000 99%)",
                    mask: "radial-gradient(circle, transparent 72%, #000 99%)",
                  }}
                />
              </div>
              <div className="absolute inset-0 rounded-full" style={HIGHLIGHT} />
            </div>
          </div>
          {/* Thin rotating caustic ring. */}
          <div
            className="lm-anim absolute -inset-[5px] rounded-full"
            style={{
              opacity: 0.7,
              background:
                "conic-gradient(#ff4d6d, #ff9a3c, #ffe066, #5dff9b, #3fd5ff, #7d6bff, #ff5fd2, transparent 80%, transparent 88%, #ff4d6d)",
              WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1.5px), #000 calc(100% - .5px), transparent 100%)",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1.5px), #000 calc(100% - .5px), transparent 100%)",
              animation: "lm-spin 16s linear infinite",
            }}
          />
          <svg
            className="lm-anim absolute overflow-visible"
            style={{ left: D / 2 - ringR, top: D / 2 - ringR, width: ringR * 2, height: ringR * 2, animation: "lm-spin-r 60s linear infinite" }}
            viewBox={`0 0 ${ringR * 2} ${ringR * 2}`}
          >
            <defs>
              <path id={`${uid}-ring`} d={`M ${ringR} ${ringR} m -${ringR - 4} 0 a ${ringR - 4} ${ringR - 4} 0 1 1 ${2 * (ringR - 4)} 0 a ${ringR - 4} ${ringR - 4} 0 1 1 -${2 * (ringR - 4)} 0`} />
            </defs>
            <text
              fill="rgb(236 234 255 / 0.55)"
              style={{ fontFamily: FONT_UI, fontSize: D < 200 ? 7 : 8.5, letterSpacing: "0.3em", fontWeight: 500 }}
            >
              <textPath href={`#${uid}-ring`} textLength={Math.floor(2 * Math.PI * (ringR - 4)) - 6} lengthAdjust="spacing">
                {D < 200 ? ringText : ringText + ringText}
              </textPath>
            </text>
          </svg>
        </div>
      )}
      {D > 0 && stage && (
        <div
          ref={handleRef}
          role="slider"
          tabIndex={0}
          aria-label="Prism lens over the headline — reveals the source behind each word"
          aria-valuemin={1}
          aria-valuemax={HERO_NOTES.length}
          aria-valuenow={idx + 1}
          aria-valuetext={`“${n.word}” — ${n.note.replace("p.", "page ")}, confidence ${n.conf.toFixed(2)}`}
          onKeyDown={onKey}
          onBlur={() => {
            const s = S.current
            if (s.mode === "key") {
              s.mode = "drift"
              s.parkUntil = performance.now() + 1400
            }
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return
            const s = S.current
            e.preventDefault()
            e.currentTarget.setPointerCapture(e.pointerId)
            e.currentTarget.focus({ preventScroll: true })
            s.mode = "drag"
            s.target = local(e)
            setPressed(true)
            settleIfIdle()
          }}
          onPointerMove={(e) => {
            const s = S.current
            if (s.mode !== "drag") return
            s.target = local(e)
            settleIfIdle()
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className={`absolute left-0 top-0 z-30 touch-none rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-[10px] focus-visible:outline-ring ${pressed ? "cursor-grabbing" : "cursor-grab"}`}
          style={{ width: D, height: D }}
        />
      )}
    </>
  )
}

/* ───────────────────────────── Spectral prism ornament ───────────────────────────── */

const SPECTRUM = ["#ff4d6d", "#ff9a3c", "#ffe066", "#5dff9b", "#3fd5ff", "#6f7bff", "#c06bff"]
const SOURCES = ["Nature", "Cell", "Neuron", "PNAS", "Lancet", "arXiv", "bioRxiv"]

/** A white beam enters a glass prism and fans out into a soft spectrum. */
function SpectrumPrism({ className = "", labels = false }: { className?: string; labels?: boolean }) {
  const id = React.useId().replace(/[^\w-]/g, "")
  const ex = 654
  const ey = 168
  const bandY = (i: number) => 84 + i * 36
  return (
    <svg viewBox="0 0 1200 360" className={`lm-anim block h-auto w-full ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-fade`} x1={ex} x2="1200" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="360">
          <rect x="0" y="0" width="1200" height="360" fill={`url(#${id}-fade)`} />
        </mask>
        <linearGradient id={`${id}-beam`} x1="0" x2="546" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#c9c2ff" stopOpacity="0.07" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.12" />
        </linearGradient>
        <filter id={`${id}-blur`} x="-10%" y="-30%" width="120%" height="160%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <filter id={`${id}-soft`} x="-10%" y="-60%" width="120%" height="220%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="600" cy="175" rx="190" ry="120" fill={`url(#${id}-halo)`} />
      {/* spectrum fan: bloom + crisp */}
      <g mask={`url(#${id}-m)`}>
        <g filter={`url(#${id}-blur)`} opacity="0.75">
          {SPECTRUM.map((c, i) => (
            <path key={c} d={`M${ex} ${ey - 3 + i}L1200 ${bandY(i)}L1200 ${bandY(i + 1)}L${ex} ${ey - 2 + i}Z`} fill={c} />
          ))}
        </g>
        {SPECTRUM.map((c, i) => (
          <path
            key={c}
            d={`M${ex} ${ey - 3 + i}L1200 ${bandY(i) + 3}L1200 ${bandY(i + 1) - 3}L${ex} ${ey - 2 + i}Z`}
            fill={c}
            opacity="0.55"
            style={{ animation: `lm-band 5.5s ease-in-out ${i * 0.4}s infinite` }}
          />
        ))}
      </g>
      {/* incoming beam */}
      <path d="M0 214 L546 174" stroke="#fff" strokeWidth="9" strokeOpacity="0.35" filter={`url(#${id}-soft)`} />
      <path d="M0 214 L546 174" stroke={`url(#${id}-beam)`} strokeWidth="2" strokeLinecap="round" />
      <path
        d="M0 214 L546 174"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="70 1200"
        style={{ animation: "lm-beam 3.6s cubic-bezier(.45,0,.2,1) infinite" }}
      />
      {/* path inside the glass */}
      <path d={`M546 174 L${ex} ${ey}`} stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5" filter={`url(#${id}-soft)`} />
      {/* the prism */}
      <path d="M600 70 L700 250 L500 250 Z" fill={`url(#${id}-glass)`} stroke="#fff" strokeOpacity="0.5" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M600 74 L504 247" stroke="#fff" strokeOpacity="0.85" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M603 80 L692 242" stroke="#bfe9ff" strokeOpacity="0.35" strokeWidth="1" />
      <path d="M508 246 L692 246" stroke="#fff" strokeOpacity="0.2" strokeWidth="6" filter={`url(#${id}-soft)`} />
      {labels && (
        <g className="hidden sm:inline" style={{ fontFamily: FONT_UI, fontSize: 11, letterSpacing: "0.2em" }}>
          <text x="24" y="200" fill="rgb(236 234 255 / 0.6)" transform="rotate(-4.2 24 200)">
            YOUR QUESTION
          </text>
          <text x="600" y="282" textAnchor="middle" fill="rgb(236 234 255 / 0.75)">
            LUMEN
          </text>
          {SOURCES.map((src, i) => (
            <text key={src} x="1188" y={bandY(i) + 22} textAnchor="end" fill={SPECTRUM[i]} fillOpacity="0.95">
              {src.toUpperCase()}
            </text>
          ))}
        </g>
      )}
    </svg>
  )
}

/* ───────────────────────────── small UI pieces ───────────────────────────── */

function LogoMark({ className = "size-7" }: { className?: string }) {
  const id = React.useId().replace(/[^\w-]/g, "")
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#b7adff" />
          <stop offset="1" stopColor="#8b7bff" />
        </linearGradient>
      </defs>
      <path d="M0.5 19.2 11.4 16.4" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M20.6 15.6 31.5 9.5" stroke="#ff4d6d" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M20.6 15.9 31.5 13.9" stroke="#ffe066" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M20.6 16.2 31.5 18.3" stroke="#3fd5ff" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M20.6 16.5 31.5 22.7" stroke="#8b7bff" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M16 5.5 25.5 24H6.5z" fill="rgb(183 173 255 / 0.22)" stroke={`url(#${id}-g)`} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M11.4 16.4 20.6 15.9" stroke="#fff" strokeOpacity="0.7" strokeWidth="1" />
    </svg>
  )
}

const Icon = {
  quote: (
    <path d="M8 10h8M8 14h5M5 4h14a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7l-4 3v-3H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
  ),
  graph: (
    <>
      <circle cx="6" cy="6" r="2.2" />
      <circle cx="18" cy="8" r="2.2" />
      <circle cx="9" cy="18" r="2.2" />
      <path d="M8 7l8 1M7 8l1.6 7.8M16.4 9.6 10.6 16.4" />
    </>
  ),
  radar: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 12 18 6" />
    </>
  ),
  loop: <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7" />,
  table: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M4 10h16M10 10v9" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
}

function Glyph({ d }: { d: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  )
}

function Serif({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span style={{ fontFamily: FONT_SERIF }} className={`font-normal italic ${className}`}>
      {children}
    </span>
  )
}

/* ───────────────────────────── sections ───────────────────────────── */

const NAV = [
  ["Features", "#features"],
  ["Lens", "#lens"],
  ["How it works", "#how"],
  ["Pricing", "#pricing"],
  ["FAQ", "#faq"],
] as const

function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-background/55 backdrop-blur-xl">
      <nav aria-label="Primary" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <a href="#top" className={`flex items-center gap-2.5 rounded-lg ${FOCUS}`}>
          <LogoMark />
          <span className="text-[19px] font-semibold tracking-tight">Lumen</span>
        </a>
        <ul className="hidden items-center gap-1 md:flex">
          {NAV.map(([label, href]) => (
            <li key={href}>
              <a href={href} className={`rounded-full px-3.5 py-2 text-[14px] text-muted-foreground transition-colors hover:text-foreground ${FOCUS}`}>
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <a href="#cta" className={`hidden rounded-full px-3.5 py-2 text-[14px] text-muted-foreground hover:text-foreground sm:block ${FOCUS}`}>
            Sign in
          </a>
          <a
            href="#invite"
            className={`rounded-full bg-foreground px-4 py-2 text-[14px] font-medium text-background shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_8px_24px_-8px_rgb(139_123_255/0.7)] transition-transform hover:-translate-y-px ${FOCUS}`}
          >
            Join the beta
          </a>
        </div>
      </nav>
    </header>
  )
}

function ProductPreview() {
  return (
    <div className="relative mx-auto mt-16 max-w-5xl px-5 sm:mt-20 sm:px-8" aria-label="Product preview" role="img">
      <div className={`lm-plate overflow-hidden ${PLATE} bg-card/80 backdrop-blur`}>
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-5 py-3">
          <span className="size-2.5 rounded-full bg-white/10" />
          <span className="size-2.5 rounded-full bg-white/10" />
          <span className="size-2.5 rounded-full bg-white/10" />
          <span className="ml-3 text-[12px] text-muted-foreground">lumen.app / reviews / adolescent-pruning</span>
        </div>
        <div className="grid gap-0 md:grid-cols-[1.5fr_1fr]">
          <div className="border-white/[0.06] p-6 md:border-r">
            <span className={LABEL}>Question</span>
            <p className="mt-2 text-[18px] tracking-tight">Does sleep timing change how the adolescent brain prunes synapses?</p>
            <div className="mt-5 space-y-2.5 text-[14px] leading-relaxed text-muted-foreground">
              <p>
                <span className="text-foreground">Yes — with strong agreement across 14 studies.</span> Pruning follows a circadian rhythm that peaks
                shortly after sleep onset
                <sup className="ml-0.5 rounded bg-primary/20 px-1 text-[10px] text-primary">1</sup>
                <sup className="ml-0.5 rounded bg-primary/20 px-1 text-[10px] text-primary">4</sup> and depends on the core clock gene Bmal1
                <sup className="ml-0.5 rounded bg-accent/20 px-1 text-[10px] text-accent">2</sup>.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-px bg-white/[0.04]">
            {[
              ["Sources", "14"],
              ["Agreement", "0.91"],
              ["Contradictions", "2"],
              ["Read time saved", "6.5h"],
            ].map(([k, v]) => (
              <div key={k} className="bg-card p-5">
                <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{k}</span>
                <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Hero() {
  const sectionRef = React.useRef<HTMLElement>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const auroraRef = React.useRef<HTMLCanvasElement | null>(null)
  return (
    <section ref={sectionRef} id="top" aria-labelledby="hero-title" className="relative isolate overflow-hidden pb-20 pt-14 sm:pt-20">
      <Aurora className="inset-x-0 top-0 -z-10 h-[780px] sm:h-[860px]" exposeRef={auroraRef} preserve scale={0.5} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[560px] -z-10 h-[320px] bg-gradient-to-b from-transparent to-background sm:top-[640px]" />
      <div className="lm-anim mx-auto max-w-6xl px-5 text-center sm:px-8" style={{ animation: "lm-rise 900ms cubic-bezier(.22,1,.36,1) both" }}>
        <div ref={stageRef} className="relative">
          <HeroCopy />
        </div>
        <div className="relative z-30 mt-9">
          <InviteCard />
        </div>
        <div className="mt-5 flex flex-col items-center justify-center gap-3 text-[14px] sm:flex-row sm:gap-6">
          <a href="#cta" className={`group inline-flex items-center gap-1.5 rounded-full font-medium text-foreground ${FOCUS}`}>
            No code? Request access
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
          </a>
          <span className="hidden h-4 w-px bg-white/15 sm:block" aria-hidden="true" />
          <p className="text-muted-foreground">
            Used in <span className="tabular-nums text-foreground/85">1,200+</span> labs · SOC 2 Type II · never trains on your library
          </p>
        </div>
      </div>
      <HeroLens sectionRef={sectionRef} stageRef={stageRef} auroraRef={auroraRef} />
      <ProductPreview />
    </section>
  )
}

function Logos() {
  const logos: [string, string][] = [
    ["Meridian Institute", "font-semibold tracking-tight"],
    ["NORTHWIND BIO", "font-bold tracking-[0.18em] text-[13px]"],
    ["Halcyon Labs", "italic font-medium"],
    ["Arcadia University", "font-normal tracking-wide"],
    ["Fieldstone", "font-semibold tracking-[-0.03em] text-[19px]"],
    ["Kestrel Health", "font-medium"],
  ]
  return (
    <section aria-label="Trusted by research teams" className="border-y border-white/[0.05] py-10">
      <p className="text-center text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Trusted by research teams at</p>
      <ul data-rv="" className="mx-auto mt-6 grid max-w-6xl grid-cols-2 items-center gap-x-6 gap-y-5 px-5 sm:grid-cols-3 sm:px-8 lg:grid-cols-6">
        {logos.map(([name, cls], i) => (
          <li key={name} className={`text-center text-[16px] text-foreground/45 ${cls}`} style={i === 2 || i === 3 ? { fontFamily: FONT_SERIF, fontSize: 20 } : undefined}>
            {name}
          </li>
        ))}
      </ul>
    </section>
  )
}

const FEATURES = [
  { icon: Icon.quote, label: "Cited synthesis", value: "100%", unit: "sentences sourced", body: "Answers are drafted sentence by sentence, and every sentence links to a quotable passage — or it isn’t written." },
  { icon: Icon.graph, label: "Claim graph", value: "214M", unit: "papers indexed", body: "Lumen maps who found what, who replicated it and who couldn’t, across journals, preprints and theses." },
  { icon: Icon.radar, label: "Contradiction radar", value: "2.4×", unit: "more conflicts caught", body: "Surface studies that disagree with your draft before reviewer two does, ranked by sample size and method." },
  { icon: Icon.loop, label: "Living reviews", value: "Daily", unit: "re-reads", body: "Pin a question and Lumen re-runs it as new work lands, flagging exactly which conclusions moved." },
  { icon: Icon.table, label: "Data extraction", value: "0.97", unit: "F1 on tables", body: "Pull effect sizes, cohorts and dosages from PDFs into a clean table with a link back to each cell’s source." },
  { icon: Icon.lock, label: "Private library", value: "0", unit: "bytes used to train", body: "Upload your lab’s PDFs and notes. They stay encrypted in your workspace and never leave it." },
]

function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="relative isolate scroll-mt-20 py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-10%] top-10 -z-10 h-[520px] w-[720px] rounded-full opacity-60 blur-[110px]"
        style={{ background: "radial-gradient(closest-side, rgb(139 123 255/.35), rgb(56 225 198/.12) 60%, transparent)" }}
      />
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div data-rv="" className="max-w-2xl">
          <p className={LABEL}>Features</p>
          <h2 id="features-title" className="mt-4 text-[40px] leading-[1.02] tracking-[-0.03em] sm:text-[54px]">
            A copilot that reads like a <Serif className="text-accent">reviewer.</Serif>
          </h2>
          <p className="mt-5 text-[16px] leading-relaxed text-muted-foreground">
            Not a chatbot with a search box. Lumen reasons over full texts, weighs evidence, and shows its working.
          </p>
        </div>
        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <li
              key={f.label}
              data-rv=""
              style={{ "--d": `${(i % 3) * 90}ms` } as React.CSSProperties}
              className={`lm-plate group relative overflow-hidden p-6 transition-colors hover:border-primary/40 ${PLATE}`}
            >
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-primary/0 blur-3xl transition-colors duration-500 group-hover:bg-primary/20" />
              <div className="flex items-center justify-between">
                <span className={LABEL}>{f.label}</span>
                <span className="grid size-9 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-primary">
                  <Glyph d={f.icon} />
                </span>
              </div>
              <div className="mt-6 flex items-baseline gap-2">
                <span className="text-[40px] font-semibold leading-none tabular-nums tracking-tight">{f.value}</span>
                <span className="text-[13px] text-muted-foreground">{f.unit}</span>
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-foreground/65">{f.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function HowItWorks() {
  const steps = [
    ["Ask", "Pose a question the way you’d ask a colleague — or paste a draft paragraph you want stress-tested."],
    ["Lumen reads", "It searches, reads full texts and figures, and weighs each study by design, power and replication."],
    ["Defend it", "Get a cited synthesis, the strongest counter-evidence, and an export your PI will actually trust."],
  ]
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-20 border-t border-white/[0.05] py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div data-rv="" className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className={LABEL}>How it works</p>
            <h2 id="how-title" className="mt-4 text-[40px] leading-[1.02] tracking-[-0.03em] sm:text-[54px]">
              From question to <Serif className="text-primary">citation</Serif> in minutes.
            </h2>
          </div>
          <p className="max-w-xs text-[15px] text-muted-foreground">Median time to a first defensible answer: <span className="whitespace-nowrap tabular-nums text-foreground">4m 12s</span>.</p>
        </div>
        <div data-rv="" className="relative mt-10 sm:-mx-4 lg:-mx-10" style={{ "--d": "80ms" } as React.CSSProperties}>
          <SpectrumPrism labels />
        </div>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {steps.map(([t, d], i) => (
            <li
              key={t}
              data-rv=""
              style={{ "--d": `${i * 110}ms`, borderTopColor: `${SPECTRUM[i * 3]}55` } as React.CSSProperties}
              className={`lm-plate relative p-7 ${PLATE}`}
            >
              <div className="flex items-baseline justify-between">
                <span className={LABEL}>Step</span>
                <span style={{ fontFamily: FONT_SERIF }} className="text-[56px] italic leading-none text-primary/80 tabular-nums">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-6 text-[22px] font-semibold tracking-tight">{t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-foreground/65">{d}</p>
              {i < 2 && (
                <span aria-hidden="true" className="absolute -right-3 top-1/2 z-10 hidden size-6 -translate-y-1/2 place-items-center rounded-full border border-border bg-background text-[12px] text-muted-foreground md:grid">
                  →
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

const TIERS = [
  {
    name: "Scholar",
    monthly: 0,
    yearly: 0,
    blurb: "For students and curious readers.",
    cta: "Start free",
    features: ["50 cited answers / month", "Prism lens on any PDF", "Personal library up to 500 papers"],
  },
  {
    name: "Researcher",
    monthly: 24,
    yearly: 19,
    blurb: "For working scientists shipping papers.",
    cta: "Join the beta",
    featured: true,
    features: ["Unlimited cited answers", "Contradiction radar", "Living reviews · daily re-reads", "Table extraction to CSV"],
  },
  {
    name: "Lab",
    monthly: 60,
    yearly: 48,
    blurb: "Per seat, for groups and core facilities.",
    cta: "Talk to us",
    features: ["Shared lab library & notes", "SSO, audit log, data residency", "Priority compute & API access"],
  },
]

function Pricing() {
  const [billing, setBilling] = React.useState<Billing>("yearly")
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="relative isolate scroll-mt-20 border-t border-white/[0.05] py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[38%] -z-10 mx-auto h-[420px] max-w-3xl rounded-full opacity-70 blur-[100px]"
        style={{ background: "conic-gradient(from 90deg, rgb(255 77 109/.25), rgb(255 224 102/.15), rgb(93 255 155/.18), rgb(63 213 255/.25), rgb(125 107 255/.35), rgb(255 95 210/.25), rgb(255 77 109/.25))" }}
      />
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div data-rv="" className="mx-auto max-w-2xl text-center">
          <p className={LABEL}>Pricing</p>
          <h2 id="pricing-title" className="mt-4 text-[40px] leading-[1.02] tracking-[-0.03em] sm:text-[54px]">
            Priced for <Serif className="text-accent">grant budgets.</Serif>
          </h2>
          <p className="mt-5 text-[16px] text-muted-foreground">Academic pricing by default. Slide the lens to see what you save.</p>
        </div>
        <div data-rv="" className="mt-10" style={{ "--d": "100ms" } as React.CSSProperties}>
          <BillingToggle value={billing} onChange={setBilling} />
        </div>
        <ul className="mt-12 grid gap-4 lg:grid-cols-3">
          {TIERS.map((t, ti) => {
            const price = billing === "yearly" ? t.yearly : t.monthly
            return (
              <li
                key={t.name}
                data-rv=""
                style={{ "--d": `${ti * 100}ms` } as React.CSSProperties}
                className={`lm-plate relative flex flex-col p-7 ${PLATE} ${t.featured ? "lm-rim " : ""}${t.featured ? "border-primary/50 bg-[linear-gradient(180deg,rgb(139_123_255/0.12),transparent_45%),var(--card)] shadow-[0_30px_80px_-30px_rgb(139_123_255/0.45)]" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <span className={LABEL}>{t.name}</span>
                  {t.featured && <span className="rounded-full bg-primary/20 px-2.5 py-0.5 text-[11px] font-medium text-[#cfc8ff]">Most chosen</span>}
                </div>
                <div className="mt-6 flex items-baseline gap-1.5" aria-live="polite">
                  <span className="text-[22px] font-medium text-muted-foreground">$</span>
                  <span className="lm-anim text-[56px] font-semibold leading-none tabular-nums tracking-tight">
                    <span key={`${t.name}-${price}`} className="inline-block" style={{ animation: "lm-roll 460ms cubic-bezier(.22,1,.36,1) both" }}>
                      {price}
                    </span>
                  </span>
                  <span className="text-[14px] text-muted-foreground">{t.monthly ? (t.name === "Lab" ? "/ seat / mo" : "/ mo") : "forever"}</span>
                </div>
                <p className="mt-2 h-5 text-[13px] tabular-nums text-muted-foreground">
                  {t.monthly ? (billing === "yearly" ? `$${t.yearly * 12} billed yearly · save $${(t.monthly - t.yearly) * 12}` : "Billed monthly") : "No card required"}
                </p>
                <p className="mt-5 text-[15px] text-foreground/75">{t.blurb}</p>
                <ul className="mt-5 flex-1 space-y-2.5 text-[14px] text-foreground/75">
                  {t.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <svg viewBox="0 0 24 24" className={`mt-0.5 size-4 shrink-0 ${t.featured ? "text-primary" : "text-accent"}`} aria-hidden="true">
                        <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <a
                  href={t.featured ? "#invite" : "#cta"}
                  className={`mt-7 rounded-full px-4 py-2.5 text-center text-[14px] font-medium transition-colors ${FOCUS} ${t.featured ? "bg-primary text-primary-foreground hover:bg-[#9d8fff]" : "border border-white/12 text-foreground hover:bg-white/5"}`}
                >
                  {t.cta}
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

function Testimonial() {
  return (
    <section aria-label="Testimonial" className="relative isolate overflow-hidden border-t border-white/[0.05] py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-16 -z-10 h-[360px] w-[900px] -translate-x-1/2 rounded-full opacity-50 blur-[110px]"
        style={{ background: "radial-gradient(closest-side, rgb(56 225 198/.3), rgb(139 123 255/.18) 55%, transparent)" }}
      />
      <figure data-rv="" className="mx-auto max-w-4xl px-5 text-center sm:px-8">
        <svg viewBox="0 0 48 36" className="mx-auto h-8 text-primary/70" aria-hidden="true">
          <path fill="currentColor" d="M0 36V22C0 9.6 6.4 2.3 19.2 0l1.6 4.4C13.6 6.6 10 11 9.6 17.6H18V36H0zm28 0V22C28 9.6 34.4 2.3 47.2 0l.8 4.4c-7.2 2.2-10.8 6.6-11.2 13.2H46V36H28z" />
        </svg>
        <blockquote className="mt-8 text-[28px] leading-[1.25] tracking-[-0.01em] text-foreground sm:text-[40px]" style={{ fontFamily: FONT_SERIF }}>
          “I used to spend the first month of every project just finding out what was already known. Lumen did it over lunch —{" "}
          <span className="italic text-accent">and I could check every single line.</span>”
        </blockquote>
        <figcaption className="mt-10 flex flex-col items-center gap-3">
          <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-[15px] font-semibold text-primary-foreground">
            AO
          </span>
          <span>
            <span className="block font-medium">Dr. Amara Okafor</span>
            <span className="block text-[14px] text-muted-foreground">Computational Neuroscience, Meridian Institute</span>
          </span>
        </figcaption>
        <dl className="mx-auto mt-12 grid max-w-2xl grid-cols-3 gap-3">
          {[
            ["Lit review time", "−71%"],
            ["Sources checked", "3.4×"],
            ["Citation errors", "0"],
          ].map(([k, v]) => (
            <div key={k} className={`lm-plate p-4 sm:p-5 ${PLATE}`}>
              <dt className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:text-[11px]">{k}</dt>
              <dd className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">{v}</dd>
            </div>
          ))}
        </dl>
      </figure>
    </section>
  )
}

const FAQS = [
  ["Where does Lumen get its papers?", "From open-access repositories, publisher agreements and preprint servers — 214M records with full text for 68M. You can also upload your own PDFs, which stay private to your workspace."],
  ["How do I know an answer isn’t hallucinated?", "Lumen only writes sentences it can anchor to a quotable passage. Each claim carries its source, page and a calibrated confidence score — that’s what the Prism lens reveals."],
  ["Does my unpublished work train your models?", "Never. Your library, notes and questions are encrypted, isolated per workspace, and excluded from all training. We’re SOC 2 Type II audited."],
  ["Can my whole lab share a library?", "Yes. The Lab plan adds shared collections, threaded notes on any passage, SSO and an audit log for core facilities."],
  ["What happens after the beta?", "Beta members keep their price for life and get the first look at new models. Scholar stays free."],
]

function FAQ() {
  const [open, setOpen] = React.useState<number | null>(0)
  const uid = React.useId().replace(/[^\w-]/g, "")
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 border-t border-white/[0.05] py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.6fr]">
        <div data-rv="">
          <p className={LABEL}>FAQ</p>
          <h2 id="faq-title" className="mt-4 text-[40px] leading-[1.02] tracking-[-0.03em] sm:text-[54px]">
            Questions, <Serif className="text-primary">answered.</Serif>
          </h2>
          <p className="mt-5 max-w-sm text-[15px] text-muted-foreground">
            Something else? Write to <a href="mailto:hello@lumen.app" className={`rounded text-foreground underline underline-offset-4 ${FOCUS}`}>hello@lumen.app</a> — a researcher on our team replies.
          </p>
        </div>
        <div data-rv="" style={{ "--d": "100ms" } as React.CSSProperties} className={`lm-plate divide-y divide-white/[0.06] px-2 ${PLATE}`}>
          {FAQS.map(([q, a], i) => {
            const isOpen = open === i
            return (
              <div key={q}>
                <h3>
                  <button
                    type="button"
                    id={`${uid}-q${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`${uid}-a${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className={`flex w-full items-center justify-between gap-4 rounded-2xl px-4 py-5 text-left text-[16px] font-medium sm:px-5 ${FOCUS}`}
                  >
                    {q}
                    <span
                      aria-hidden="true"
                      className={`grid size-7 shrink-0 place-items-center rounded-full border border-white/10 text-muted-foreground transition-transform duration-300 ${isOpen ? "rotate-45 border-primary/50 text-primary" : ""}`}
                    >
                      +
                    </span>
                  </button>
                </h3>
                <div
                  id={`${uid}-a${i}`}
                  role="region"
                  aria-labelledby={`${uid}-q${i}`}
                  hidden={!isOpen}
                  className="px-4 pb-5 text-[15px] leading-relaxed text-muted-foreground sm:px-5"
                >
                  {a}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function FinalCTA() {
  return (
    <section id="cta" aria-labelledby="cta-title" className="relative isolate scroll-mt-20 overflow-hidden border-t border-white/[0.05] py-28 sm:py-36">
      <Aurora className="inset-0 -z-10 opacity-80" seed={3} gain={1.1} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-b from-transparent to-background" />
      <div data-rv="" className="mx-auto max-w-3xl px-5 text-center sm:px-8">
        <div className="mx-auto mb-8 w-[220px] sm:w-[300px]">
          <SpectrumPrism />
        </div>
        <h2 id="cta-title" className="text-[44px] font-semibold leading-[1] tracking-[-0.04em] sm:text-[72px]">
          Read less. <Serif className="whitespace-nowrap text-[#d9d3ff]">Know more.</Serif>
        </h2>
        <p className="mx-auto mt-6 max-w-lg text-[17px] text-foreground/70">
          Join 18,000 researchers on the waitlist. Invites go out every Monday, oldest requests first.
        </p>
        <form
          className="mx-auto mt-9 flex max-w-md flex-col gap-2 rounded-full sm:flex-row sm:border sm:border-white/10 sm:bg-card/60 sm:p-1.5 sm:backdrop-blur-xl"
          onSubmit={(e) => {
            e.preventDefault()
            const btn = e.currentTarget.querySelector("button")
            if (btn) btn.textContent = "You’re on the list ✓"
          }}
        >
          <label htmlFor="cta-email" className="sr-only">
            Work or university email
          </label>
          <input
            id="cta-email"
            type="email"
            required
            placeholder="you@university.edu"
            className="h-12 w-full rounded-full sm:w-auto sm:flex-1 border border-white/10 bg-card/60 px-5 text-[15px] text-foreground placeholder:text-muted-foreground/70 outline-none focus-visible:outline-2 focus-visible:outline-ring sm:border-0 sm:bg-transparent"
          />
          <button type="submit" className={`h-12 rounded-full bg-foreground px-6 text-[15px] font-medium text-background ${FOCUS}`}>
            Request an invite
          </button>
        </form>
      </div>
    </section>
  )
}

function Footer() {
  const cols: [string, string[]][] = [
    ["Product", ["Features", "Prism lens", "Pricing", "Changelog"]],
    ["Research", ["Methodology", "Evaluations", "Data sources", "Security"]],
    ["Company", ["About", "Careers", "Press", "Contact"]],
  ]
  return (
    <footer className="border-t border-white/[0.06] py-14">
      <div className="mx-auto grid max-w-6xl gap-x-6 gap-y-10 px-5 grid-cols-3 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="col-span-3 md:col-span-1">
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-[18px] font-semibold tracking-tight">Lumen</span>
          </div>
          <p className="mt-3 max-w-xs text-[14px] text-muted-foreground">The research copilot that shows its sources. Made by scientists in Zürich and Toronto.</p>
        </div>
        {cols.map(([h, links]) => (
          <nav key={h} aria-label={h}>
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{h}</p>
            <ul className="mt-4 space-y-2.5">
              {links.map((l) => (
                <li key={l}>
                  <a href="#top" className={`rounded text-[14px] text-foreground/75 hover:text-foreground ${FOCUS}`}>
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mx-auto mt-12 flex max-w-6xl flex-col justify-between gap-3 px-5 text-[13px] text-muted-foreground sm:flex-row sm:px-8">
        <p>© 2026 Lumen Research, Inc.</p>
        <p className="flex gap-5">
          <a href="#top" className={`rounded hover:text-foreground ${FOCUS}`}>Privacy</a>
          <a href="#top" className={`rounded hover:text-foreground ${FOCUS}`}>Terms</a>
          <a href="#top" className={`rounded hover:text-foreground ${FOCUS}`}>Status</a>
        </p>
      </div>
    </footer>
  )
}

/* ───────────────────────────── page ───────────────────────────── */

export function Lumen() {
  const rootRef = React.useRef<HTMLDivElement>(null)

  // Scroll reveals: sections rise in with a brief chromatic split (skipped for reduced motion).
  React.useEffect(() => {
    const root = rootRef.current
    if (!root || reducedMotion() || typeof IntersectionObserver === "undefined") return
    root.dataset.reveal = "on"
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("lm-in")
            io.unobserve(e.target)
          }
        }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    )
    root.querySelectorAll("[data-rv]").forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      delete root.dataset.reveal
    }
  }, [])

  // Glass plates: feed the pointer position to the specular highlight and spectral rim.
  const onPointerMove = (e: React.PointerEvent) => {
    const el = (e.target as Element).closest?.<HTMLElement>(".lm-plate")
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    el.style.setProperty("--mx", `${x}px`)
    el.style.setProperty("--my", `${y}px`)
    el.style.setProperty("--ma", `${(Math.atan2(y - r.height / 2, x - r.width / 2) * 180) / Math.PI}deg`)
  }

  return (
    <div
      ref={rootRef}
      onPointerMove={onPointerMove}
      className="min-h-screen overflow-x-clip bg-background text-foreground antialiased selection:bg-primary/40"
      style={{ ...PALETTE, fontFamily: FONT_UI }}
    >
      <style>{KEYFRAMES}</style>
      <a
        href="#main"
        className="sr-only z-[100] rounded-full bg-foreground px-4 py-2 text-background focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Logos />
        <Features />
        <LensShowcase />
        <HowItWorks />
        <Pricing />
        <Testimonial />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  )
}

export default Lumen

# Prism house style

Every template in this repo is a full landing page built in the Prism style of
the @moonshot component family (Prism Dial, Prism Range). Reference source:
`/home/murmur/ref/ref-prism-range.tsx` (read it; it is the canonical lens).

## Rules for a template file

- One self-contained file: `templates/<slug>/<Name>.tsx`. Its only import is
  `react`. No shared components, no libraries, no `ogl`/`three`/`motion`.
  Every effect (backgrounds, micro-interactions, lens) is written inline in
  that file. Effects are original implementations *inspired by* React Bits
  (reactbits.dev) — never paste React Bits source.
- Export the page component by name and as default. Doc comment at the top:
  what the template is, which sections it has, which effects it uses.
- Colours: set the template's palette as CSS variables on the root element
  (`--background`, `--foreground`, `--card`, `--primary`, `--primary-foreground`,
  `--accent`, `--muted`, `--muted-foreground`, `--border`, `--ring`) and use the
  semantic Tailwind classes (`bg-card`, `text-muted-foreground`, `bg-primary/20`
  …). In canvas/WebGL read colours from props/constants defined at the top.
  White/black alpha is fine for glass highlights and shadows.
- Fonts: the template's `index.html` already loads its Google fonts; set
  `fontFamily` on the root.

## The Prism signature (must appear in each template, at least twice)

1. **Card plate:** `rounded-3xl border border-border bg-card`
   `shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)]`,
   tiny label `text-[11px] uppercase tracking-[0.2em] text-muted-foreground`,
   big `font-semibold tabular-nums` readout.
2. **Glass lens:** a circle (or capsule) that magnifies the content under it
   (1.3–1.6×). Render the scene three more times inside the lens, each behind
   an SVG `feColorMatrix` channel filter (R, G, B) with
   `mix-blend-mode: screen` over a `bg-black` base with `isolation: isolate`;
   scale each copy around the lens centre at `mag * (1 + (i - 1) * spread)` →
   RGB chromatic dispersion. Copies get an opaque square `bg-card` background.
3. **Hidden detail:** the lens copies render an extra micro-scale (≈5.5px
   labels/ticks) only legible through the lens.
4. **Rim + highlight** (copy exactly):
   - background: `radial-gradient(ellipse 38% 22% at 38% 18%, rgb(255 255 255 / .55), transparent)`,
     `radial-gradient(ellipse 40% 18% at 60% 88%, rgb(255 255 255 / .2), transparent)`,
     `radial-gradient(circle, transparent 60%, rgb(255 255 255 / .1) 76%, rgb(0 0 0 / .16) 100%)`
   - boxShadow: `inset 0 0 0 1px rgb(255 255 255/.45), inset 0 1.5px 1px rgb(255 255 255/.7), inset 0 -6px 12px -4px rgb(0 0 0/.25)`
   - outer: `shadow-[0_10px_24px_-6px_rgb(0_0_0/0.4),0_2px_4px_rgb(0_0_0/0.18)]`
5. **Motion:** spring (stiffness 180, damping 20) on requestAnimationFrame,
   writing styles through refs (no React re-render per frame); speed stretch
   `scale(1+s, 1-0.55s)` with `s = min(speed*0.07, 0.22)`; dispersion spread
   `0.1*dispersion + speed*0.02`; press → `scale: 1.12` with
   `transition: scale 420ms cubic-bezier(.34,1.56,.64,1)`; snapping detents.
6. **rAF watchdog:** if frames stall >100 ms after 500 ms, snap to final state.
   Continuous background loops must also pause when off-screen
   (IntersectionObserver) or the tab is hidden.
7. `prefers-reduced-motion`: springs snap instantly; backgrounds render one
   static frame.
8. Capsule lenses: scale dispersion by height/width ratio.

## Quality bar

- Real landing page: sticky glass nav, hero, logos/social proof, features,
  an interactive showcase, pricing or plans, testimonial, FAQ or CTA, footer.
- Fully responsive (test 1440×900 and 390×844). Canvas/WebGL resize with
  `ResizeObserver` and cap DPR at 2.
- Accessible: semantic landmarks, real ARIA roles on custom controls
  (slider, textbox group, radiogroup…), keyboard support, `focus-visible`
  rings (`outline-none focus-visible:…` on one line), live regions.
- WebGL: fall back to a static CSS gradient if the context fails. Zero
  console errors.

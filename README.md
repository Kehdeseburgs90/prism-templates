# Prism Templates

Five full landing-page templates in the **Prism** style of the @moonshot
component family: card plates, a spring-driven glass lens with RGB chromatic
dispersion, and hidden micro-detail that is only legible through the lens.
Every hero is built around a large draggable Prism lens that magnifies the
living background and headline, with a light-through-a-prism spectrum motif,
spectral glass card rims and chromatic scroll reveals throughout.
Each template pairs that lens with its own living background and
micro-interaction, inspired by [React Bits](https://reactbits.dev) and
implemented from scratch (no component library — every effect lives inline in
the template's single file).

| Template | Concept | Effects | Prism twist |
| --- | --- | --- | --- |
| [Lumen](templates/lumen/Lumen.tsx) | AI research copilot (dark) | Aurora · Code Slots | Reading lens reveals hidden citations; capsule lens billing toggle |
| [Resonance](templates/resonance/Resonance.tsx) | Music studio in the browser (dark, warm) | Strands · Wake Slider | Lens rides the master fader revealing a dB scale; genre preset lens |
| [Quanta](templates/quanta/Quanta.tsx) | Treasury & yield fintech (dark) | Sliced Waves · Wake Slider | Lens over the yield chart reveals daily balances; risk profile lens |
| [Vector](templates/vector/Vector.tsx) | Edge API platform (dark, lime) | Line Waves · Code Slots | Lens over edge regions reveals p50/p99; SDK tabs lens |
| [Halo Studio](templates/halo/Halo.tsx) | Design studio portfolio (light, editorial) | Pattern Waves · Gradient Waves | Cursor lens over the work index reveals credits; engagement lens |

## Live demos

Hosted from the `gh-pages` branch: [gallery](https://kehdeseburgs90.github.io/prism-templates/) ·
[Lumen](https://kehdeseburgs90.github.io/prism-templates/templates/lumen/) ·
[Resonance](https://kehdeseburgs90.github.io/prism-templates/templates/resonance/) ·
[Quanta](https://kehdeseburgs90.github.io/prism-templates/templates/quanta/) ·
[Vector](https://kehdeseburgs90.github.io/prism-templates/templates/vector/) ·
[Halo Studio](https://kehdeseburgs90.github.io/prism-templates/templates/halo/)

Deploy: `npm run build`, then publish `dist/` (plus an empty `.nojekyll`) to the `gh-pages` branch.

## Run

```bash
npm install
npm run dev        # http://localhost:5173 — gallery; each template at /templates/<slug>/
npm run build      # typecheck + static multi-page build into dist/
```

## Layout

- `templates/<slug>/<Name>.tsx` — the whole template in one file (only imports `react`).
- `templates/<slug>/index.html`, `main.tsx` — entry point and fonts.
- `shared/base.css` — Tailwind v4 and the semantic colour tokens; each template sets the token values on its root.
- `gallery.tsx` — the index page.
- `docs/PRISM.md` — the Prism house style every template follows.

Using a template: copy its `<Name>.tsx` into a React + Tailwind v4 project that maps the semantic
tokens (`bg-card`, `text-muted-foreground`, …) as in `shared/base.css`, and load its fonts from `index.html`.

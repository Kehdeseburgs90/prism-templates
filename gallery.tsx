/**
 * Gallery — the suite's index page. Lists the five Prism templates and links
 * to each one; every card previews its template's palette and effects.
 */
import { createRoot } from "react-dom/client"
import "./shared/base.css"

const TEMPLATES = [
  {
    slug: "lumen",
    name: "Lumen",
    kind: "AI research copilot",
    effects: ["Aurora", "Code Slots"],
    swatch: "radial-gradient(120% 90% at 30% 0%, #8b7bff 0%, #38e1c6 38%, #07060f 75%)",
  },
  {
    slug: "resonance",
    name: "Resonance",
    kind: "Music studio in the browser",
    effects: ["Strands", "Wake Slider"],
    swatch: "radial-gradient(120% 90% at 70% 100%, #ffb547 0%, #ff4d6d 35%, #0c0908 78%)",
  },
  {
    slug: "quanta",
    name: "Quanta",
    kind: "Treasury & yield fintech",
    effects: ["Sliced Waves", "Wake Slider"],
    swatch: "linear-gradient(180deg, #050b16 20%, #3ad4ff 70%, #34e5a1 100%)",
  },
  {
    slug: "vector",
    name: "Vector",
    kind: "Edge API platform",
    effects: ["Line Waves", "Code Slots"],
    swatch: "repeating-linear-gradient(170deg, #0a0a0a 0 7px, #c6ff3d55 8px, #0a0a0a 9px)",
  },
  {
    slug: "halo",
    name: "Halo Studio",
    kind: "Design studio portfolio",
    effects: ["Pattern Waves", "Gradient Waves"],
    swatch: "linear-gradient(120deg, #ff4f1f 0%, #ffb58a 40%, #2f4bff 80%, #f4f1ea 100%)",
  },
]

function Gallery() {
  return (
    <main
      className="min-h-dvh bg-background px-6 py-16 text-foreground sm:px-10"
      style={
        {
          "--background": "#0b0b0d",
          "--foreground": "#f4f4f5",
          "--card": "#141417",
          "--muted-foreground": "#9b9ba3",
          "--border": "rgb(255 255 255 / 0.09)",
          "--ring": "#a5a5ff",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        } as React.CSSProperties
      }
    >
      <header className="mx-auto max-w-6xl">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Prism template suite</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Five landing pages, one glass lens.</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Each template pairs the Prism chromatic lens with its own living background and micro-interaction.
        </p>
      </header>
      <ul className="mx-auto mt-12 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((t) => (
          <li key={t.slug}>
            <a
              href={`templates/${t.slug}/index.html`}
              className="group block rounded-3xl border border-border bg-card p-3 shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)] outline-none transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <div className="aspect-[16/10] rounded-2xl" style={{ background: t.swatch }} />
              <div className="px-2 pb-2 pt-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-lg font-semibold">{t.name}</h2>
                  <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Open →</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{t.kind}</p>
                <p className="mt-3 text-xs text-muted-foreground">Prism lens · {t.effects.join(" · ")}</p>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </main>
  )
}

createRoot(document.getElementById("root")!).render(<Gallery />)

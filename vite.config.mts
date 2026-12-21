import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwind from "@tailwindcss/vite"
import { resolve } from "node:path"

export const TEMPLATES = ["lumen", "resonance", "quanta", "vector", "halo"]

export default defineConfig({
  base: "./",
  plugins: [react(), tailwind()],
  build: {
    rollupOptions: {
      input: Object.fromEntries([
        ["index", resolve(import.meta.dirname, "index.html")],
        ...TEMPLATES.map((t) => [t, resolve(import.meta.dirname, `templates/${t}/index.html`)]),
      ]),
    },
  },
  server: { host: true, port: 5173, allowedHosts: true, watch: { usePolling: true, interval: 300 } },
})

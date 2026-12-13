/*
 * The public page. It shows the bank's own screens' parts, so the client's `@/` alias is kept, and React is one copy.
 */
import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": resolve(import.meta.dirname, "../client/src") },
    dedupe: ["react", "react-dom"],
  },
  server: { port: 5177, strictPort: true },
})

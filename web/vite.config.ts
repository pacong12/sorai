import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const API_ORIGIN = "http://localhost:8799";

// The dashboard SPA is served by the Worker under /app; public pages stay server-rendered.
export default defineConfig({
  base: "/app/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@i18n": fileURLToPath(new URL("../src/i18n", import.meta.url)),
      "@domain": fileURLToPath(new URL("../src/domain", import.meta.url)),
      "@client": fileURLToPath(new URL("../src/client", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: { outDir: "../public/app", emptyOutDir: true },
  server: {
    port: 5173,
    proxy: Object.fromEntries(["/api", "/login", "/logout", "/register", "/dashboard", "/u", "/assets", "/media", "/asset", "/music", "/voice", "/album", "/sign", "/photos"].map((path) => [path, API_ORIGIN])),
  },
});

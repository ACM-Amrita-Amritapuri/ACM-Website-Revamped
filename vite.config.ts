import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

// nitro auto-detects Vercel at build time and emits .vercel/output (no vercel.json needed).
export default defineConfig({
  server: { port: 8080, host: true },
  resolve: { dedupe: ["react", "react-dom", "@tanstack/react-router", "@tanstack/react-start"] },
  plugins: [tsconfigPaths(), tanstackStart(), nitro(), viteReact(), tailwindcss()],
});

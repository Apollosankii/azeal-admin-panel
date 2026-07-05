import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import path from "path";

export default defineConfig({
  envDir: path.resolve(__dirname, "../.."),
  plugins: [
    TanStackRouterVite({
      routesDirectory: "./src/routes",
      autoCodeSplitting: true,
    }),
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@ride-hailing/core": path.resolve(
        __dirname,
        "../../packages/core/src/index.ts"
      ),
      "@ride-hailing/hooks": path.resolve(
        __dirname,
        "../../packages/hooks/src/index.ts"
      ),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/recharts") || id.includes("victory-vendor")) {
            return "recharts";
          }
          if (
            id.includes("@react-google-maps") ||
            id.includes("@googlemaps/js-api-loader")
          ) {
            return "google-maps";
          }
          if (id.includes("node_modules/@tanstack/")) {
            return "tanstack";
          }
          if (id.includes("node_modules/@radix-ui/")) {
            return "radix";
          }
        },
      },
    },
  },
});

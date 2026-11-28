import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Share the repo-root .env with the backend (Vite only exposes VITE_* vars to the browser).
  envDir: "..",
});

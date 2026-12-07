import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // 127.0.0.1, not "localhost": on Windows, Node may resolve localhost to IPv6 (::1) and reach a different
    // program on port 8080 than the backend started with mvn.
    proxy: {
      "/api": "http://127.0.0.1:8080",
    },
  },
});

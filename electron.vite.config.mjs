import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';

// electron-vite auto-detects entries by convention:
//   main    -> src/main/index.js
//   preload -> src/preload/index.js
//   renderer-> src/renderer/index.html  (+ its module graph)
export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    plugins: [react()]
  }
});

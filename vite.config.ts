import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
// Two pages: the story (index.html) and the library, the full bookshelf at /library/. Both are
// plain HTML entries, so GitHub Pages serves each as is, with no router.
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        library: resolve(import.meta.dirname, 'library/index.html'),
      },
    },
  },
})

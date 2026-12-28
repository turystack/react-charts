import path from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'

export default defineConfig({
  build: {
    cssCodeSplit: false,
    lib: {
      cssFileName: 'index',
      entry: {
        'web/index': path.resolve(import.meta.dirname, 'src/web/index.ts'),
      },
      formats: ['es'],
    },
    rollupOptions: {
      // Every runtime dependency stays the consumer's: one React, one
      // ECharts (its chart and renderer registry is a module singleton),
      // and one tailwind-merge.
      external: [
        /^react(?:-dom)?(?:\/.*)?$/,
        /^echarts(?:\/.*)?$/,
        /^zrender(?:\/.*)?$/,
        /^tailwind-(?:merge|variants)(?:\/.*)?$/,
      ],
      output: {
        chunkFileNames: 'core/[name].js',
        entryFileNames: '[name].js',
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    dts({
      exclude: ['**/*.test.ts', '**/*.test.tsx', 'tests/**'],
      tsconfigPath: './tsconfig.app.json',
    }),
  ],
})

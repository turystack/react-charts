import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    coverage: {
      exclude: ['**/*.test.*', '**/index.ts'],
      include: ['src/**/*.{ts,tsx}'],
      thresholds: {
        branches: 85,
        functions: 85,
        lines: 85,
        perFile: true,
        statements: 85,
      },
    },
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
})

import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // The flow tests build and start a real Nuxt app.
    hookTimeout: 300_000,
    testTimeout: 30_000,
    coverage: {
      provider: 'v8',
      // Runtime code that runs inside the Nuxt server process is covered by the
      // flow tests but cannot be measured from here.
      include: ['src/runtime/server/lib/**'],
      reporter: ['text', 'lcov'],
      thresholds: { lines: 95, statements: 95, functions: 95, branches: 90 },
    },
  },
})

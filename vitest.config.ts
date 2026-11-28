import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'node', include: ['tests/unit/**/*.test.ts', 'tests/contrat/**/*.test.ts'], environment: 'node' } },
      { test: { name: 'web', include: ['tests/web/**/*.test.tsx'], environment: 'jsdom', setupFiles: ['tests/web/setup.ts'] } },
    ],
  },
})

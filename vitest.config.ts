import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{apps,packages,tools}/**/*.test.{ts,tsx}'],
    exclude: ['**/node_modules/**', '**/.output/**', '**/dist/**', '**/e2e/**'],
    coverage: { provider: 'v8', include: ['{apps,packages}/*/src/**'] },
  },
});

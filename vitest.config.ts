import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['test/**/*.e2e-spec.ts'],
    // Окрема база: тести видаляють її та створюють наново
    env: { POSTGRES_DB: 'cinema_test' },
  },
});

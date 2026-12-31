import { loadEnvFile } from 'node:process';
import { defineConfig } from 'vitest/config';

loadEnvFile();
const uri = new URL(process.env.MONGODB_URI!);
// Окрема база: тести очищають колекції
uri.pathname = '/cinema_test';

export default defineConfig({
  test: {
    globals: true,
    include: ['test/**/*.e2e-spec.ts'],
    env: { MONGODB_URI: uri.href },
  },
});

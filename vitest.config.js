import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    fileParallelism: false,
    projects: [
      {
        test: {
          name: 'server',
          globals: true,
          environment: 'node',
          fileParallelism: false,
          include: ['server/tests/**/*.test.js'],
        },
      },
      {
        extends: true,
        test: {
          name: 'client',
          globals: true,
          environment: 'jsdom',
          include: ['client/tests/**/*.test.{js,jsx}'],
          setupFiles: ['client/tests/setup.js'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['server/src/**/*.js', 'client/src/**/*.{js,jsx}'],
      exclude: ['server/src/server.js', 'client/src/main.jsx'],
    },
  },
});

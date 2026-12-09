import { defineConfig } from 'vite';

export default defineConfig({
  test: {
    include: ['scripts/empty-field.test.ts'],
    setupFiles: ['src/sim/army/index.ts', 'src/sim/kinds2/index.ts'],
    disableConsoleIntercept: true,
  },
});

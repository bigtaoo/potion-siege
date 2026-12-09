import { defineConfig } from 'vite';

export default defineConfig({ test: { include: ['scripts/lazy-curve.test.ts'], setupFiles: ['src/sim/army/index.ts'], disableConsoleIntercept: true } });

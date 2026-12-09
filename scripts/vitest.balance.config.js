import { defineConfig } from 'vite';

export default defineConfig({ test: { include: ['scripts/balance.test.ts'], setupFiles: ['src/sim/army/index.ts'], disableConsoleIntercept: true } });

import { defineConfig } from 'vite';

export default defineConfig({ test: { include: ['scripts/economy.test.ts'], setupFiles: ['src/sim/army/index.ts'], disableConsoleIntercept: true } });

import { defineConfig } from 'vite';

// `npm run check:gdd`: fails when a generated doc block is out of date (scripts/gdd.test.ts)
export default defineConfig({ test: { include: ['scripts/gdd.test.ts'], setupFiles: ['src/sim/army/index.ts', 'src/sim/kinds2/index.ts'] } });

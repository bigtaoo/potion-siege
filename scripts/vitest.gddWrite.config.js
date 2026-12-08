import { defineConfig } from 'vite';

// `npm run gdd`: writes the generated doc blocks (scripts/gdd.test.ts)
export default defineConfig({ test: { include: ['scripts/gdd.test.ts'], env: { GDD_WRITE: '1' } } });

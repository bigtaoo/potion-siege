import { defineConfig } from 'vite';
import { buildDefine } from './buildId.mjs';

// the real Game: it needs the build stamp the app's config defines, and the home screen's chunk
// and the later rig cuts already loaded, as the game has them by then (src/view/testSetup.ts)
export default defineConfig({ define: buildDefine(), test: { include: ['scripts/onboard.test.ts'], setupFiles: ['src/view/testSetup.ts'], disableConsoleIntercept: true } });

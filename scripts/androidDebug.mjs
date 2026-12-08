// `npm run android:debug [-- --install] [-- --skip-web]`: the Android debug APK (docs/android.md).
// Builds dist-android, copies it into the shell (`npx cap sync android`, the platform always named:
// capacitor.config.ts picks the Android origin from it), runs Gradle's assembleDebug and, with
// --install, puts the APK on the one phone adb sees and starts it. JDK 21 and the Android SDK are
// found from JAVA_HOME / ANDROID_HOME, else under ~/Android (where docs/android.md installs them).
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const ANDROID = join(ROOT, 'android');
const APK = join(ANDROID, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const APP_ID = 'com.gamestao.potionsiege';
const WIN = process.platform === 'win32';

/** The first folder that exists: the variable's, else a jdk-21* / sdk folder under ~/Android. */
export function findHome(envValue, base, prefix) {
  if (envValue && existsSync(envValue)) return envValue;
  if (!existsSync(base)) return null;
  const hit = readdirSync(base)
    .filter((n) => n.startsWith(prefix))
    // numeric order, so jdk-21.0.13 comes after jdk-21.0.9
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .pop();
  return hit ? join(base, hit) : null;
}

/** Through cmd.exe (npm, npx and .bat files need it) a path with a space must be quoted. */
export function shellCommand(cmd, shell) {
  return shell && cmd.includes(' ') && !cmd.startsWith('"') ? `"${cmd}"` : cmd;
}

function run(cmd, args, opts = {}) {
  console.log(`> ${cmd} ${args.join(' ')}`);
  const shell = opts.shell ?? WIN;
  const r = spawnSync(shellCommand(cmd, shell), args, { stdio: 'inherit', ...opts, shell });
  if (r.status !== 0) {
    console.error(`${cmd} failed (${r.status ?? r.signal})`);
    process.exit(r.status || 1);
  }
}

function main() {
  const args = process.argv.slice(2);
  const base = join(homedir(), 'Android');
  const java = findHome(process.env.JAVA_HOME, base, 'jdk-21');
  const sdk = findHome(process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT, base, 'sdk');
  if (!java || !sdk) {
    console.error('JDK 21 or the Android SDK not found: set JAVA_HOME and ANDROID_HOME (docs/android.md "Setup")');
    process.exit(1);
  }
  const env = { ...process.env, JAVA_HOME: java, ANDROID_HOME: sdk };
  if (!args.includes('--skip-web')) run('npm', ['run', 'build:android']);
  run('npx', ['cap', 'sync', 'android']);
  run(join(ANDROID, WIN ? 'gradlew.bat' : 'gradlew'), ['assembleDebug', '--console=plain'], { cwd: ANDROID, env });
  console.log(`APK: ${APK}`);
  if (!args.includes('--install')) return;
  const adb = join(sdk, 'platform-tools', WIN ? 'adb.exe' : 'adb');
  run(adb, ['install', '-r', APK], { shell: false });
  run(adb, ['shell', 'monkey', '-p', APP_ID, '-c', 'android.intent.category.LAUNCHER', '1'], { shell: false });
}

if (process.argv[1]?.endsWith('androidDebug.mjs')) main();

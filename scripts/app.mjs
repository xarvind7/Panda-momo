// Usage: node scripts/app.mjs <admin|user> [--apk]
import { spawnSync } from 'node:child_process';

const [app, flag] = process.argv.slice(2);
if (app !== 'admin' && app !== 'user') {
  console.error('Usage: node scripts/app.mjs <admin|user> [--apk]');
  process.exit(1);
}

const windows = process.platform === 'win32';

function run(command, cwd = '.') {
  const result = spawnSync(command, {
    cwd,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, APP: app },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(`npx vite build --mode ${app}`);
run('npx cap sync android');
if (flag === '--apk') {
  run(windows ? 'gradlew.bat assembleDebug' : './gradlew assembleDebug', `android-${app}`);
  console.log(`\nAPK: android-${app}/app/build/outputs/apk/debug/app-debug.apk`);
}

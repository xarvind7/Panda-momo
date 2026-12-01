import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPwaInstallUrl,
  detectInstallPlatform,
  getApkInstallSteps,
} from './pwaInstall';

test('detectInstallPlatform identifies standalone, android, ios, and desktop accurately', () => {
  assert.equal(
    detectInstallPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8)', true),
    'standalone'
  );
  assert.equal(
    detectInstallPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8)', false),
    'android'
  );
  assert.equal(
    detectInstallPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)', false),
    'ios'
  );
  assert.equal(
    detectInstallPlatform('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36', false),
    'desktop'
  );
});

test('buildPwaInstallUrl normalizes origin and pathname cleanly', () => {
  assert.equal(
    buildPwaInstallUrl('https://panda-momo.run.app/', '/'),
    'https://panda-momo.run.app/'
  );
  assert.equal(
    buildPwaInstallUrl('https://panda-momo.run.app', '/subpath/'),
    'https://panda-momo.run.app/subpath/'
  );
  assert.equal(buildPwaInstallUrl('', '/'), '/');
});

test('getApkInstallSteps returns 3 structured steps for each platform', () => {
  const androidSteps = getApkInstallSteps('android');
  assert.equal(androidSteps.length, 3);
  assert.equal(androidSteps[0].num, '01');
  assert.ok(androidSteps[1].title.includes('WebAPK'));

  const iosSteps = getApkInstallSteps('ios');
  assert.equal(iosSteps.length, 3);
  assert.ok(iosSteps[1].title.includes('Add to Home Screen'));

  const desktopSteps = getApkInstallSteps('desktop');
  assert.equal(desktopSteps.length, 3);
  assert.ok(desktopSteps[0].title.includes('QR Scan'));
});

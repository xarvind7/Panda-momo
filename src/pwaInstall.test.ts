import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPwaInstallUrl,
  detectInstallPlatform,
  getApkInstallSteps,
} from './pwaInstall';

describe('APK & PWA Install Pure Helpers', () => {
  it('detectInstallPlatform identifies standalone, android, ios, and desktop user agents', () => {
    assert.equal(detectInstallPlatform('Mozilla/5.0 (Linux; Android 14)', true), 'standalone');
    assert.equal(
      detectInstallPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/124.0', false),
      'android'
    );
    assert.equal(
      detectInstallPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)', false),
      'ios'
    );
    assert.equal(
      detectInstallPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', false),
      'desktop'
    );
  });

  it('buildPwaInstallUrl normalizes origin and trailing slashes cleanly', () => {
    assert.equal(
      buildPwaInstallUrl('https://ais-pre-mx3wpdl5uysyzskef2slxy-429441342401.asia-southeast1.run.app', '/'),
      'https://ais-pre-mx3wpdl5uysyzskef2slxy-429441342401.asia-southeast1.run.app/'
    );
    assert.equal(buildPwaInstallUrl('', '/'), '/');
  });

  it('getApkInstallSteps returns 3 step-by-step installation instructions for Android, iOS, and Desktop', () => {
    const androidSteps = getApkInstallSteps('android');
    const iosSteps = getApkInstallSteps('ios');
    const desktopSteps = getApkInstallSteps('desktop');

    assert.equal(androidSteps.length, 3);
    assert.ok(androidSteps[1].title.includes('WebAPK'));

    assert.equal(iosSteps.length, 3);
    assert.ok(iosSteps[1].title.includes('Add to Home Screen'));

    assert.equal(desktopSteps.length, 3);
    assert.ok(desktopSteps[2].title.includes('.APK'));
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeServerUrl, resolveApiUrl } from './serverConfig';

test('normalizeServerUrl adds the right scheme and trims slashes', () => {
  assert.equal(normalizeServerUrl(' cafe.onrender.com/ '), 'https://cafe.onrender.com');
  assert.equal(normalizeServerUrl('192.168.1.5:3000'), 'http://192.168.1.5:3000');
  assert.equal(normalizeServerUrl('https://x.com/app/'), 'https://x.com/app');
  assert.equal(normalizeServerUrl('ftp://x.com'), '');
  assert.equal(normalizeServerUrl(''), '');
  assert.equal(normalizeServerUrl('not a server'), '');
});

test('resolveApiUrl: website stays same-origin, APK needs a server', () => {
  assert.equal(resolveApiUrl('/api/state', '', 'web'), '/api/state');
  assert.equal(resolveApiUrl('/api/state', '', 'user'), null);
  assert.equal(resolveApiUrl('/api/state', 'https://x.com', 'admin'), 'https://x.com/api/state');
});

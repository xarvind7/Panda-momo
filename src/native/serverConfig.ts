import { APP_VARIANT, IS_NATIVE_APP, type AppVariant } from './appConfig';

const SERVER_KEY = 'cp-server-url';
const WEBSITE_KEY = 'cp-website-url';

const env =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env) ||
  {};

/** Cleans a typed server address. Returns '' if it is not a usable http(s) URL. */
export function normalizeServerUrl(raw: string): string {
  const text = (raw || '').trim();
  if (!text || /\s/.test(text)) return '';
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text)
    ? text
    : `${isLocalHost(text.split(/[/:]/)[0]) ? 'http' : 'https'}://${text}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return `${url.origin}${url.pathname}`.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

/** True for addresses on the same Wi-Fi / this machine. */
export function isLocalHost(host: string): boolean {
  return (
    host === 'localhost' ||
    host.endsWith('.local') ||
    /^(127|10)\.\d+\.\d+\.\d+$/.test(host) ||
    /^192\.168\.\d+\.\d+$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host)
  );
}

function readSaved(key: string): string {
  try {
    return (typeof window !== 'undefined' && window.localStorage.getItem(key)) || '';
  } catch {
    return '';
  }
}

function writeSaved(key: string, value: string): void {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export const BUILT_IN_SERVER_URL = normalizeServerUrl(env.VITE_API_URL || '');
const BUILT_IN_WEBSITE_URL = normalizeServerUrl(env.VITE_PUBLIC_URL || '');

export function getServerUrl(): string {
  return normalizeServerUrl(readSaved(SERVER_KEY)) || BUILT_IN_SERVER_URL;
}

export function getSavedWebsiteUrl(): string {
  return normalizeServerUrl(readSaved(WEBSITE_KEY)) || BUILT_IN_WEBSITE_URL;
}

export function saveServerSettings(serverUrl: string, websiteUrl: string): void {
  writeSaved(SERVER_KEY, normalizeServerUrl(serverUrl));
  writeSaved(WEBSITE_KEY, normalizeServerUrl(websiteUrl));
}

/**
 * Full URL for a backend path. The website keeps same-origin paths; an APK has
 * no backend of its own, so it returns null until a server address is set.
 */
export function resolveApiUrl(path: string, base: string, variant: AppVariant): string | null {
  if (base) return `${base}${path}`;
  return variant === 'web' ? path : null;
}

export function apiUrl(path: string): string | null {
  return resolveApiUrl(path, getServerUrl(), APP_VARIANT);
}

export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const url = apiUrl(path);
  if (url === null) return Promise.reject(new Error('Server URL set nahi hai'));
  return fetch(url, init);
}

/**
 * Base address used inside QR codes and shared links. Inside an APK
 * window.location is https://localhost, which no customer phone can open.
 */
export function publicLocation(): { origin: string; pathname: string } {
  if (typeof window === 'undefined') return { origin: '', pathname: '/' };
  if (IS_NATIVE_APP) {
    const base = getSavedWebsiteUrl() || getServerUrl();
    if (base) {
      const url = new URL(base);
      return { origin: url.origin, pathname: url.pathname };
    }
  }
  return { origin: window.location.origin, pathname: window.location.pathname };
}

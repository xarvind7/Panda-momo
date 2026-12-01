import { useState } from 'react';
import { Server, X } from 'lucide-react';
import { useSyncMeta } from '../store';
import { APP_VARIANT, IS_NATIVE_APP } from './appConfig';
import { AppBridge } from './bridge';
import {
  BUILT_IN_SERVER_URL,
  getSavedWebsiteUrl,
  getServerUrl,
  isLocalHost,
  normalizeServerUrl,
  saveServerSettings,
} from './serverConfig';

type Check = { tone: 'idle' | 'ok' | 'bad'; text: string };

/** APK-only: choose which backend this phone talks to. */
export default function ServerSettings() {
  const sync = useSyncMeta();
  const [open, setOpen] = useState(false);
  const [server, setServer] = useState(getServerUrl);
  const [website, setWebsite] = useState(getSavedWebsiteUrl);
  const [check, setCheck] = useState<Check>({ tone: 'idle', text: '' });

  // Customers never see this once the server address is baked into the APK.
  if (!IS_NATIVE_APP || (APP_VARIANT === 'user' && BUILT_IN_SERVER_URL)) return null;

  const live = sync.connected || Boolean(sync.supabase?.connected);

  async function testServer(): Promise<boolean> {
    const base = normalizeServerUrl(server);
    if (!base) {
      setCheck({ tone: 'bad', text: 'Sahi server URL daalo.' });
      return false;
    }
    setCheck({ tone: 'idle', text: 'Check ho raha hai...' });
    try {
      if (isLocalHost(new URL(base).hostname)) await AppBridge.ensureLocalNetwork().catch(() => {});
      const res = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(8000) });
      const data = (await res.json()) as { ok?: boolean };
      if (!data.ok) throw new Error('bad response');
      setCheck({ tone: 'ok', text: 'Server mil gaya.' });
      return true;
    } catch {
      setCheck({ tone: 'bad', text: 'Server nahi mila. URL aur internet / Wi-Fi check karo.' });
      return false;
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (server.trim() && !(await testServer())) return;
    saveServerSettings(server, website);
    window.location.reload();
  }

  return (
    <>
      <button
        type="button"
        className={`server-fab noprint ${live ? 'is-live' : ''}`}
        onClick={() => setOpen(true)}
        aria-label="Server settings"
      >
        <Server size={15} strokeWidth={2.3} aria-hidden="true" />
        <span className="server-fab-dot" aria-hidden="true" />
        {!getServerUrl() && <span>Server set karo</span>}
      </button>

      {open && (
        <div className="server-backdrop" onClick={() => setOpen(false)}>
          <form
            className="server-card"
            role="dialog"
            aria-modal="true"
            aria-label="Server settings"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
          >
            <div className="server-card-head">
              <strong>Server settings</strong>
              <button type="button" onClick={() => setOpen(false)} aria-label="Band karo">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <label>
              <span>Server URL</span>
              <input
                value={server}
                onChange={(e) => setServer(e.target.value)}
                placeholder="https://aapka-server.onrender.com"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
              />
            </label>
            {APP_VARIANT === 'admin' && (
              <label>
                <span>Customer website URL (QR code ke liye, khaali = server URL)</span>
                <input
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://aapki-site.com"
                  inputMode="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                />
              </label>
            )}
            {check.text && (
              <p role="status" className={`server-check ${check.tone}`}>
                {check.text}
              </p>
            )}
            <div className="server-actions">
              <button type="button" onClick={() => void testServer()}>
                Test karo
              </button>
              <button type="submit" className="primary">
                Save karo
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

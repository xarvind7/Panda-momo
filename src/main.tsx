import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { APP_VARIANT, IS_NATIVE_APP } from './native/appConfig';
import { AppBridge } from './native/bridge';
import { getServerUrl, isLocalHost } from './native/serverConfig';
import './index.css';

if (IS_NATIVE_APP) {
  document.documentElement.dataset.app = APP_VARIANT;
  // Android WebView has no window.print(); route it to the system print dialog.
  window.print = () => void AppBridge.print();
  // Android 17+ asks before an app may reach a server on the local Wi-Fi.
  const server = getServerUrl();
  if (server && isLocalHost(new URL(server).hostname)) {
    void AppBridge.ensureLocalNetwork().catch(() => {});
  }
} else if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(<App />);

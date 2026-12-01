import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const registerLater = () => {
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
    if (idle) {
      idle(() => registerSW({ immediate: false }));
    } else {
      window.setTimeout(() => registerSW({ immediate: false }), 1200);
    }
  };
  if (document.readyState === 'complete') {
    registerLater();
  } else {
    window.addEventListener('load', registerLater, { once: true });
  }
}

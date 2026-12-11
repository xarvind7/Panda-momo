// Hindi Voice Prompts & Live Admin CRM Voice Alerts (Web & Mobile PWA)

export const GUEST_CHECKIN_HINDI_PROMPT =
  'Kripya yahan apna naam likhen. Aur yahan pe mobile number likhen';

const ADMIN_VOICE_STORAGE_KEY = 'panda-momo-admin-voice-alerts-v1';

export function isAdminVoiceEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(ADMIN_VOICE_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function setAdminVoiceEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADMIN_VOICE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors in private browsing
  }
}

export function formatOrderVoiceAlert(table: number, approved = false): string {
  const safeTable = Number.isFinite(table) && table > 0 ? Math.floor(table) : 0;
  if (safeTable > 0) {
    if (approved) {
      return `Table number ${safeTable} ka order approve ho gaya hai. Table number ${safeTable} pe order aa gaya.`;
    }
    return `Table number ${safeTable} pe order aa gaya. Table number ${safeTable} se order aaya hai.`;
  }
  return approved
    ? 'Counter order approve ho gaya hai. Order aa gaya.'
    : 'Naya order aa gaya hai.';
}

export function formatCallVoiceAlert(table: number, kind: string): string {
  const safeTable = Number.isFinite(table) && table > 0 ? Math.floor(table) : 0;
  const k = (kind || '').trim().toLowerCase();
  const prefix = safeTable > 0 ? `Table number ${safeTable}` : 'Guest';

  if (k.includes('water') || k.includes('paani') || k.includes('pani')) {
    return `${prefix} ne paani ke liye waiter ko bulaya hai`;
  }
  if (k.includes('bill') || k.includes('check')) {
    return `${prefix} ne bill ke liye waiter ko bulaya hai`;
  }
  if (k.includes('clean') || k.includes('safai')) {
    return `${prefix} ne table safai ke liye waiter ko bulaya hai`;
  }
  if (k.includes('tissue') || k.includes('napkin')) {
    return `${prefix} ne tissue ke liye waiter ko bulaya hai`;
  }
  if (k.includes('chutney') || k.includes('sauce') || k.includes('spoon') || k.includes('cutlery')) {
    return `${prefix} ne ${kind.trim()} ke liye waiter ko bulaya hai`;
  }
  if (!k || k === 'waiter' || k === 'call waiter' || k === 'help') {
    return `${prefix} ne waiter ko bulaya hai`;
  }
  return `${prefix} ne ${kind.trim()} ke liye waiter ko bulaya hai`;
}

export function formatPaymentRequestVoiceAlert(table: number, method?: string): string {
  const safeTable = Number.isFinite(table) && table > 0 ? Math.floor(table) : 0;
  const prefix = safeTable > 0 ? `Table number ${safeTable}` : 'Counter';
  const mode = method ? ` ${method}` : '';
  return `${prefix} ne${mode} payment bheja hai. Kripya order aur payment approve karen.`;
}

function pickHindiVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  try {
    const voices = synth.getVoices();
    if (!voices || !voices.length) return null;
    const exactHi = voices.find((v) => /^hi[-_]?IN$/i.test(v.lang));
    if (exactHi) return exactHi;
    const anyHi = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
    if (anyHi) return anyHi;
    const enIn = voices.find((v) => /^en[-_]?IN$/i.test(v.lang));
    if (enIn) return enIn;
    return voices[0] || null;
  } catch {
    return null;
  }
}

export function speakHindi(
  text: string,
  options?: { interrupt?: boolean; rate?: number; pitch?: number }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const clean = (text || '').trim();
  if (!clean) return false;

  try {
    const synth = window.speechSynthesis;
    if (options?.interrupt !== false) {
      synth.cancel();
    }
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'hi-IN';
    utter.rate = options?.rate ?? 0.96;
    utter.pitch = options?.pitch ?? 1.02;
    utter.volume = 1;

    const voice = pickHindiVoice(synth);
    if (voice) utter.voice = voice;

    synth.speak(utter);
    return true;
  } catch {
    return false;
  }
}

/**
 * Attempts to speak immediately on screen entry and attaches a one-time
 * pointer/key gesture fallback in case browser autoplay policy blocks TTS
 * before the first user interaction.
 */
export function scheduleAutoHindiPrompt(text: string): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return () => {};
  }

  let spoken = false;
  let cancelled = false;

  const trySpeak = () => {
    if (spoken || cancelled) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'hi-IN';
      utter.rate = 0.95;
      utter.pitch = 1.02;
      utter.volume = 1;
      const voice = pickHindiVoice(synth);
      if (voice) utter.voice = voice;
      utter.onstart = () => {
        spoken = true;
        cleanupListeners();
      };
      synth.speak(utter);
    } catch {
      // fallback to gesture listener
    }
  };

  const onFirstGesture = () => {
    if (!spoken && !cancelled) {
      trySpeak();
    }
  };

  const cleanupListeners = () => {
    window.removeEventListener('pointerdown', onFirstGesture, true);
    window.removeEventListener('touchstart', onFirstGesture, true);
    window.removeEventListener('keydown', onFirstGesture, true);
    window.removeEventListener('focusin', onFirstGesture, true);
  };

  const timer = window.setTimeout(() => {
    trySpeak();
  }, 240);

  window.addEventListener('pointerdown', onFirstGesture, true);
  window.addEventListener('touchstart', onFirstGesture, true);
  window.addEventListener('keydown', onFirstGesture, true);
  window.addEventListener('focusin', onFirstGesture, true);

  return () => {
    cancelled = true;
    window.clearTimeout(timer);
    cleanupListeners();
  };
}

export function dispatchAdminSystemNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return;
  try {
    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        silent: false,
      });
    }
  } catch {
    // ignore notification errors in unsupported webviews
  }
}

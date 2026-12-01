import { IS_NATIVE_APP } from './native/appConfig';
import { useCallback, useEffect, useState } from 'react';

export type InstallPlatform = 'standalone' | 'android' | 'ios' | 'desktop';

export interface ApkInstallStep {
  num: string;
  title: string;
  detail: string;
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

/**
 * Pure helper that detects the current device/install platform from userAgent
 * and standalone display-mode flag.
 */
export function detectInstallPlatform(
  userAgent: string,
  isStandalone: boolean
): InstallPlatform {
  if (isStandalone) return 'standalone';
  const ua = (userAgent || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

/**
 * Pure helper that builds a clean root URL for QR scanning & mobile APK installation.
 */
export function buildPwaInstallUrl(origin: string, pathname = '/'): string {
  const cleanOrigin = (origin || '').replace(/\/+$/, '');
  const cleanPath = (pathname || '/').replace(/\/+$/, '');
  if (!cleanOrigin) return '/';
  return cleanPath && cleanPath !== '/' ? `${cleanOrigin}${cleanPath}/` : `${cleanOrigin}/`;
}

/**
 * Pure helper returning clear Hinglish step-by-step instructions for installing
 * Panda Momo as a native Android WebAPK / iOS Home Screen App / Desktop App.
 */
export function getApkInstallSteps(platform: InstallPlatform): ApkInstallStep[] {
  if (platform === 'ios') {
    return [
      {
        num: '01',
        title: 'Safari Mein Share Button Tap Karo',
        detail: 'iPhone Safari browser ke bottom bar mein Share icon (square with arrow) tap karein.',
      },
      {
        num: '02',
        title: '"Add to Home Screen" Chuno',
        detail: 'Menu scroll karke "Add to Home Screen" par tap karein aur top-right "Add" dabayein.',
      },
      {
        num: '03',
        title: 'Full-Screen App Launch Karo',
        detail: 'Panda Momo aapke home screen par native iOS app ki tarah bina browser bar ke khulega.',
      },
    ];
  }

  if (platform === 'android') {
    return [
      {
        num: '01',
        title: '1-Tap Install Ya Chrome Menu (⋮) Kholo',
        detail: 'Niche "1-Tap Install APK" dabayein ya Chrome ke top-right (⋮) menu mein "Install App" chunein.',
      },
      {
        num: '02',
        title: 'Android WebAPK Install Confirm Karo',
        detail: 'Popup mein "Install" tap karein — Android automatically signed Panda Momo APK package install karega.',
      },
      {
        num: '03',
        title: 'App Drawer & Home Screen Se Kholo',
        detail: 'Ab Panda Momo APK aapke phone ke App Drawer mein full-screen native app ki tarah chalega.',
      },
    ];
  }

  return [
    {
      num: '01',
      title: 'Phone Camera Se QR Scan Karo',
      detail: 'Apne Android ya iPhone se bagal wala App QR scan karke phone browser mein Panda Momo kholein.',
    },
    {
      num: '02',
      title: 'Android Par "Install App" (WebAPK) Tap Karo',
      detail: 'Android Chrome automatically native WebAPK compile karke aapke phone mein install kar deta hai.',
    },
    {
      num: '03',
      title: 'Desktop App Ya Direct .APK Package',
      detail: 'Desktop Chrome address bar ke install icon se PC app lagayein, ya PWABuilder se standalone .apk file download karein.',
    },
  ];
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>('desktop');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkStandalone = () => {
      const standalone =
        IS_NATIVE_APP ||
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      setIsInstalled(standalone);
      setPlatform(detectInstallPlatform(window.navigator.userAgent, standalone));
    };

    checkStandalone();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setPlatform('standalone');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const triggerNativeInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
        setPlatform('standalone');
        return true;
      }
    } catch {
      // Ignore prompt rejection
    }
    return false;
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    platform,
    isIOS: platform === 'ios',
    isAndroid: platform === 'android',
    triggerNativeInstall,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

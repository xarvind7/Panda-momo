import { registerPlugin } from '@capacitor/core';

/** Small Java plugin shipped inside both Android projects (AppBridgePlugin.java). */
export const AppBridge = registerPlugin<{
  print(): Promise<void>;
  ensureLocalNetwork(): Promise<{ granted: boolean }>;
}>('AppBridge');

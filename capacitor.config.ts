import type { CapacitorConfig } from '@capacitor/cli';

// One codebase, two apps: APP=admin or APP=user picks which one is being built.
const isAdmin = process.env.APP === 'admin';

const config: CapacitorConfig = {
  appId: isAdmin ? 'com.pandamomo.admin' : 'com.pandamomo.user',
  appName: isAdmin ? 'Panda Momo Admin' : 'Panda Momo',
  webDir: isAdmin ? 'dist-admin' : 'dist-user',
  backgroundColor: '#0B0E1A',
  android: {
    path: isAdmin ? 'android-admin' : 'android-user',
    // Lets the apps reach a test server on the same Wi-Fi over plain http.
    allowMixedContent: true,
  },
};

export default config;

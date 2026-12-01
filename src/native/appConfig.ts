export type AppVariant = 'web' | 'admin' | 'user';

declare const __APP_VARIANT__: AppVariant | undefined;

/** Build-time target: normal website, Admin APK or User (customer) APK. */
export const APP_VARIANT: AppVariant =
  typeof __APP_VARIANT__ === 'string' ? __APP_VARIANT__ : 'web';

export const IS_NATIVE_APP = APP_VARIANT !== 'web';

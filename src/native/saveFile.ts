import { IS_NATIVE_APP } from './appConfig';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Saves a CSV / PNG. Browsers download it; Android WebView ignores download
 * links, so the APK writes the file to cache and opens the share sheet.
 * Resolves false if the user closed the share sheet.
 */
export async function saveFile(filename: string, data: Blob | string): Promise<boolean> {
  if (!IS_NATIVE_APP) {
    const url = typeof data === 'string' ? data : URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (typeof data !== 'string') URL.revokeObjectURL(url);
    return true;
  }
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);
  const dataUrl = typeof data === 'string' ? data : await blobToDataUrl(data);
  const { uri } = await Filesystem.writeFile({
    path: filename,
    data: dataUrl.slice(dataUrl.indexOf(',') + 1),
    directory: Directory.Cache,
  });
  try {
    await Share.share({ title: filename, files: [uri] });
    return true;
  } catch (err) {
    if (/cancel/i.test(err instanceof Error ? err.message : String(err))) return false;
    throw err;
  }
}

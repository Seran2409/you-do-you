/*
 * Web only: notices when GitHub Pages serves a newer build than the one running.
 * The exported index.html names its JS bundles by content hash, so a different set of
 * bundle paths means a new version. Native apps update through the stores instead.
 */
import { Platform } from 'react-native';
import { bundleFingerprint } from './buildId';

/** Page the running document was loaded from. Its HTML lists exactly the bundles now running
 * (route chunks differ per page), so that page is the one to compare against later. */
const LOADED_PATH = typeof location !== 'undefined' ? location.pathname : '';

/** Fingerprint of the running page, plus the URL to fetch its latest HTML from. */
export function runningBuild(): { fingerprint: string; url: string } | null {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || !LOADED_PATH) return null;
  const srcs = Array.from(document.querySelectorAll('script[src]'), (s) => `"${new URL((s as HTMLScriptElement).src).pathname}"`);
  const fingerprint = bundleFingerprint(srcs.join(' '));
  // The dev server serves bundles differently: nothing to compare there.
  if (!fingerprint) return null;
  return { fingerprint, url: LOADED_PATH };
}

/** True when the server now has another build. Network errors count as "no update". */
export async function hasNewerBuild(running: { fingerprint: string; url: string }): Promise<boolean> {
  try {
    const res = await fetch(running.url, { cache: 'no-store' });
    if (!res.ok) return false;
    const latest = bundleFingerprint(await res.text());
    return !!latest && latest !== running.fingerprint;
  } catch {
    return false;
  }
}

/** Ask the browser not to evict our IndexedDB under storage pressure (Safari, Chrome). */
export async function requestPersistentStorage(): Promise<void> {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !navigator.storage?.persist) return;
  try {
    if (!(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    // Not granted or not supported: the backup reminder still covers it.
  }
}

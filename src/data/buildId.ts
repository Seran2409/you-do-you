/* Pure helper for the web update check (no React Native imports, so unit tests can load it). */
const BUNDLE = /\/_expo\/static\/js\/web\/[^"'\s>]+\.js/g;

/** Stable fingerprint of the JS bundles an HTML page loads ("" if none). */
export function bundleFingerprint(html: string): string {
  return [...new Set(html.match(BUNDLE) ?? [])].sort().join('|');
}

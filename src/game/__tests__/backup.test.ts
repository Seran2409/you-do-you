import { describe, expect, it } from 'vitest';
import { backupDue } from '../../data/backup';
import { bundleFingerprint } from '../../data/buildId';
import { emptyAppData } from '../../data/schema';
import type { AppData } from '../types';

const TODAY = '2026-12-04';

function data(patch: Partial<AppData['settings']> = {}, days = 10): AppData {
  const d = emptyAppData();
  d.settings = { ...d.settings, onboarded: true, ...patch };
  d.todos = { a: { id: 'a' } as AppData['todos'][string] };
  for (let i = 0; i < days; i++) d.days[`2026-11-${String(i + 1).padStart(2, '0')}`] = {} as AppData['days'][string];
  return d;
}

describe('backup reminder', () => {
  it('stays quiet without data or before onboarding', () => {
    const empty = emptyAppData();
    empty.settings.onboarded = true;
    expect(backupDue(empty, TODAY)).toBe(false);
    expect(backupDue(data({ onboarded: false }), TODAY)).toBe(false);
  });
  it('asks for a first backup once a week of entries exists', () => {
    expect(backupDue(data({}, 3), TODAY)).toBe(false);
    expect(backupDue(data({}, 7), TODAY)).toBe(true);
  });
  it('asks again 30 days after the last export', () => {
    expect(backupDue(data({ lastBackup: '2026-11-10' }), TODAY)).toBe(false);
    expect(backupDue(data({ lastBackup: '2026-11-04' }), TODAY)).toBe(true);
  });
  it('"Later" hides it until the snooze day', () => {
    expect(backupDue(data({ backupSnoozedUntil: '2026-12-05' }), TODAY)).toBe(false);
    expect(backupDue(data({ backupSnoozedUntil: TODAY }), TODAY)).toBe(true);
  });
});

describe('update check', () => {
  const page = (h: string) => `<script src="/app/_expo/static/js/web/entry-${h}.js" defer></script>`;
  it('fingerprints the bundles of a page', () => {
    expect(bundleFingerprint(page('abc'))).toBe('/_expo/static/js/web/entry-abc.js');
    expect(bundleFingerprint('<html></html>')).toBe('');
  });
  it('sees a new build when a bundle hash changes', () => {
    expect(bundleFingerprint(page('abc'))).not.toBe(bundleFingerprint(page('def')));
    expect(bundleFingerprint(page('abc') + page('abc'))).toBe(bundleFingerprint(page('abc')));
  });
});

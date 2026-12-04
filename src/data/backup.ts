/* When to remind about exporting a backup. All data lives only on the device. */
import { daysBetween } from '../game/dates';
import type { AppData, DayKey } from '../game/types';

/** Remind again this many days after the last export. */
export const BACKUP_EVERY_DAYS = 30;
/** "Later" hides the reminder for this many days. */
export const BACKUP_SNOOZE_DAYS = 7;
/** Without any export yet, remind once this many days have entries. */
export const FIRST_BACKUP_AFTER_DAYS = 7;

export function backupDue(data: AppData, today: DayKey): boolean {
  const s = data.settings;
  if (!s.onboarded) return false;
  if (Object.keys(data.todos).length + Object.keys(data.routines).length === 0) return false;
  if (s.backupSnoozedUntil && s.backupSnoozedUntil > today) return false;
  if (!s.lastBackup) return Object.keys(data.days).length >= FIRST_BACKUP_AFTER_DAYS;
  return daysBetween(s.lastBackup, today) >= BACKUP_EVERY_DAYS;
}

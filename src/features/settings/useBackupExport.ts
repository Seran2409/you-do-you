import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../../data/AppStore';
import { exportFileName, saveJson } from '../../data/files';
import { useToast } from '../../ui/overlays';

/** Exports the JSON backup and remembers the day, so the backup reminder knows when to ask again. */
export function useBackupExport() {
  const { t } = useTranslation();
  const { today, actions } = useStore();
  const toast = useToast();
  return useCallback(async () => {
    try {
      await saveJson(exportFileName(today), JSON.stringify(actions.exportData(), null, 2));
      actions.saveSettings({ lastBackup: today, backupSnoozedUntil: undefined });
      toast(t('toast.exported'));
    } catch {
      toast(t('toast.saveError'), 'warn');
    }
  }, [today, actions, toast, t]);
}

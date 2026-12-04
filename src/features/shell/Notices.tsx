/*
 * One quiet card under the top bar, at most one at a time:
 * 1. Web: a newer version is online -> "Reload".
 * 2. A backup is due -> "Export" or "Later".
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';
import Animated, { FadeInUp, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BACKUP_SNOOZE_DAYS, backupDue } from '../../data/backup';
import { useStore } from '../../data/AppStore';
import { hasNewerBuild, requestPersistentStorage, runningBuild } from '../../data/update';
import { addDays } from '../../game/dates';
import { useTheme } from '../../theme/ThemeProvider';
import { GUTTER, MAX_WIDTH } from '../../theme/tokens';
import { Icon, type IconName } from '../../ui/Icon';
import { Button, IconButton } from '../../ui/primitives';
import { T } from '../../ui/Text';
import { useBackupExport } from '../settings/useBackupExport';
import { TOPBAR_H } from './Shell';

const CHECK_EVERY_MS = 30 * 60 * 1000;

/** Polls for a newer web build: shortly after start, when the app comes back to the foreground, and every 30 minutes. */
function useUpdateAvailable(): boolean {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const running = runningBuild();
    if (!running) return;
    let alive = true;
    let busy = false;
    const check = async () => {
      if (busy || !alive) return;
      busy = true;
      const newer = await hasNewerBuild(running);
      busy = false;
      if (alive && newer) setAvailable(true);
    };
    const first = setTimeout(check, 4000);
    const timer = setInterval(check, CHECK_EVERY_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      alive = false;
      clearTimeout(first);
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return available;
}

export function Notices() {
  const { t } = useTranslation();
  const { data, today, actions } = useStore();
  const exportBackup = useBackupExport();
  const update = useUpdateAvailable();
  const [hideUpdate, setHideUpdate] = useState(false);

  useEffect(() => {
    requestPersistentStorage();
  }, []);

  if (update && !hideUpdate) {
    return (
      <NoticeCard
        icon="download"
        title={t('notice.updateTitle')}
        text={t('notice.updateText')}
        action={{ label: t('notice.reload'), onPress: () => window.location.reload() }}
        onClose={() => setHideUpdate(true)}
      />
    );
  }
  if (backupDue(data, today)) {
    return (
      <NoticeCard
        icon="download"
        title={t('notice.backupTitle')}
        text={data.settings.lastBackup ? t('notice.backupText') : t('notice.backupFirst')}
        action={{ label: t('settings.export'), onPress: exportBackup }}
        onClose={() => actions.saveSettings({ backupSnoozedUntil: addDays(today, BACKUP_SNOOZE_DAYS) })}
        closeLabel={t('notice.later')}
      />
    );
  }
  return null;
}

function NoticeCard({
  icon,
  title,
  text,
  action,
  onClose,
  closeLabel,
}: {
  icon: IconName;
  title: string;
  text: string;
  action: { label: string; onPress: () => void };
  onClose: () => void;
  closeLabel?: string;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + TOPBAR_H, zIndex: 22 }}>
      <Animated.View
        entering={FadeInUp.duration(260)}
        exiting={FadeOut.duration(160)}
        accessibilityRole="alert"
        style={{ width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            padding: 12,
            paddingLeft: 14,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            backgroundColor: c.surface,
            boxShadow: c.glassShadow,
          }}
        >
          <Icon name={icon} size={22} color={c.accent} />
          <View style={{ flex: 1, gap: 2 }}>
            <T v="smallBold">{title}</T>
            <T v="tiny" muted>
              {text}
            </T>
          </View>
          <Button small label={action.label} onPress={action.onPress} />
          <IconButton icon="x" label={closeLabel ?? t('common.close')} onPress={onClose} />
        </View>
      </Animated.View>
    </View>
  );
}

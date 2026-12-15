import { useCallback, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/ui/Modal';
import { AppleLogoIcon } from '@/components/ui/icons/AppleLogoIcon';
import { GoogleLogoIcon } from '@/components/ui/icons/GoogleLogoIcon';
import { WazeLogoIcon } from '@/components/ui/icons/WazeLogoIcon';
import {
  mapAppsForPlatform,
  openMapApp,
  type MapAppId,
  type MapDestination,
  type OpenMapAppMessages,
} from '@/utils/mapDirections';

interface MapAppPickerProps {
  visible: boolean;
  onClose: () => void;
  destination: MapDestination | null;
}

export function mapAppLabel(t: TFunction, app: MapAppId): string {
  switch (app) {
    case 'google':
      return t('maps.google');
    case 'apple':
      return t('maps.apple');
    case 'waze':
      return t('maps.waze');
  }
}

export function mapAppOpenMessages(t: TFunction, app: MapAppId): OpenMapAppMessages {
  const appName = mapAppLabel(t, app);
  return {
    appName,
    unavailable: t('maps.unavailable', { appName }),
    failed: t('maps.openFailed', { appName }),
    failedHint: t('maps.openFailedHint', { appName }),
    errorTitle: t('alerts.error'),
  };
}

export function MapAppIcon({ app }: { app: MapAppId }) {
  switch (app) {
    case 'google':
      return <GoogleLogoIcon />;
    case 'apple':
      return <AppleLogoIcon />;
    case 'waze':
      return <WazeLogoIcon />;
  }
}

export function useMapAppPicker() {
  const [destination, setDestination] = useState<MapDestination | null>(null);

  const openPicker = useCallback((next: MapDestination) => {
    setDestination(next);
  }, []);

  const closePicker = useCallback(() => {
    setDestination(null);
  }, []);

  return {
    destination,
    pickerVisible: destination != null,
    openPicker,
    closePicker,
  };
}

export function MapAppPicker({ visible, onClose, destination }: MapAppPickerProps) {
  const { t } = useTranslation();
  const apps = mapAppsForPlatform(Platform.OS);

  const handleSelect = (app: MapAppId) => {
    if (!destination) return;
    const target = destination;
    onClose();
    void openMapApp(app, target, mapAppOpenMessages(t, app));
  };

  return (
    <Modal visible={visible} onClose={onClose} position="bottom" title={t('maps.chooseApp')}>
      <View>
        {apps.map((app, index) => (
          <Pressable
            key={app}
            onPress={() => handleSelect(app)}
            accessibilityRole="button"
            accessibilityLabel={mapAppLabel(t, app)}
            className={`flex-row items-center gap-3 py-3.5 ${
              index < apps.length - 1 ? 'border-b border-gray-100 dark:border-dk-line' : ''
            } active:opacity-70`}
          >
            <MapAppIcon app={app} />
            <Text className="flex-1 font-geist text-[15px] text-ink dark:text-dk-text">
              {mapAppLabel(t, app)}
            </Text>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

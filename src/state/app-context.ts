import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';

import type { RidePlan } from '@/domain/ride-engine';
import type { AppData } from '@/state/use-app-data';
import type { Screen } from '@/state/use-router';
import type { DeviceKind, DeviceManager } from '@/trainers/device-manager';
import { useDialog } from '@/ui/Dialog';

type AppContextValue = {
  data: AppData;
  devices: DeviceManager;
  navigate: (screen: Screen, id?: string) => void;
  back: (fallback: Screen) => void;
  startRide: (plan: RidePlan, manualWatts?: number) => void;
  openDevices: () => void;
};

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error('AppContext fehlt.');
  return value;
}

/** Live device state. Only components that call this render again with every sensor value. */
export function useDevices() {
  const { devices } = useApp();
  return useSyncExternalStore(devices.subscribe, devices.getSnapshot, devices.getSnapshot);
}

/** Connects a device and explains failures. Closing the browser's device picker is not a failure. */
export function useConnect() {
  const { devices } = useApp();
  const showDialog = useDialog();
  return useCallback(async (kind: DeviceKind) => {
    try {
      await devices.connect(kind);
    } catch (error) {
      if (error instanceof Error && error.name === 'NotFoundError' && /cancel/i.test(error.message)) return;
      console.warn('Verbindung fehlgeschlagen', error);
      const isKnown = error instanceof Error && error.name === 'Error';
      showDialog({
        title: 'Verbindung fehlgeschlagen',
        message: isKnown ? error.message : kind === 'trainer'
          ? 'Der Trainer antwortet nicht. Tritt kurz in die Pedale, damit er aufwacht, und schließe andere Apps, die mit ihm verbunden sind.'
          : 'Der Pulsgurt antwortet nicht. Leg ihn an, befeuchte die Kontakte und trenne ihn von anderen Apps.',
        actions: [{ label: 'Verstanden' }],
      });
    }
  }, [devices, showDialog]);
}

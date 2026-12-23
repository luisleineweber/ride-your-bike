import { Platform, Share } from 'react-native';

import type { Ride } from '@/domain/history';
import { rideToTcx } from '@/domain/tcx';

const isWeb = Platform.OS === 'web';

export const canPickFiles = isWeb;

/** Downloads a text file on the web and opens the share sheet on native targets. */
export async function saveTextFile(name: string, type: string, content: string) {
  if (!isWeb) {
    await Share.share({ title: name, message: content });
    return;
  }
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // The browser reads the blob after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function saveRideAsTcx(ride: Ride) {
  const tcx = rideToTcx(ride);
  if (!tcx) throw new Error('Ohne Kurven gibt es keine TCX-Datei.');
  await saveTextFile(`fahrt-${ride.startedAt.slice(0, 16).replace(':', '-')}.tcx`, 'application/vnd.garmin.tcx+xml', tcx);
}

/** Opens the file picker. Resolves to an empty list when the user cancels. */
export function pickTextFiles(accept: string): Promise<Array<{ name: string; text: string }>> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = true;
    input.addEventListener('cancel', () => resolve([]));
    input.addEventListener('change', () => {
      Promise.all(Array.from(input.files ?? []).map(async (file) => ({ name: file.name, text: await file.text() }))).then(resolve, reject);
    });
    input.click();
  });
}

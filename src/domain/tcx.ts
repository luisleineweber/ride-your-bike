import type { Ride } from '@/domain/history';

const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Training Center XML, the common upload format of Strava, Garmin Connect and intervals.icu. */
export function rideToTcx(ride: Ride): string | null {
  const { samples } = ride;
  if (!samples) return null;
  const start = new Date(ride.startedAt).getTime();
  const rawKm = samples.speed.reduce((sum, speed) => sum + (speed * samples.interval) / 3600, 0);
  const scale = rawKm > 0 ? ride.distanceKm / rawKm : 0;
  const time = (seconds: number) => `<Time>${new Date(start + seconds * 1000).toISOString()}</Time>`;
  let meters = 0;
  const points = samples.power.map((power, index) => {
    const metersPerSecond = samples.speed[index] / 3.6;
    meters += metersPerSecond * samples.interval * scale;
    const heartRate = samples.heartRate[index];
    return [
      // A sample describes the seconds before its timestamp.
      `<Trackpoint>${time(Math.min(ride.seconds, (index + 1) * samples.interval))}`,
      `<DistanceMeters>${meters.toFixed(1)}</DistanceMeters>`,
      heartRate > 0 ? `<HeartRateBpm><Value>${heartRate}</Value></HeartRateBpm>` : '',
      `<Cadence>${Math.min(254, Math.round(samples.cadence[index]))}</Cadence>`,
      `<Extensions><TPX xmlns="http://www.garmin.com/xmlschemas/ActivityExtension/v2"><Speed>${metersPerSecond.toFixed(2)}</Speed><Watts>${Math.round(power)}</Watts></TPX></Extensions></Trackpoint>`,
    ].join('');
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="Biking"><Id>${ride.startedAt}</Id><Lap StartTime="${ride.startedAt}"><TotalTimeSeconds>${ride.seconds}</TotalTimeSeconds><DistanceMeters>${(ride.distanceKm * 1000).toFixed(1)}</DistanceMeters><Calories>${ride.kilojoules}</Calories><Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod><Track>
<Trackpoint>${time(0)}<DistanceMeters>0.0</DistanceMeters></Trackpoint>
${points.join('\n')}
</Track></Lap><Notes>${escapeXml(ride.title)}</Notes></Activity></Activities></TrainingCenterDatabase>
`;
}

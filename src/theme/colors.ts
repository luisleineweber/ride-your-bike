export const colors = {
  background: '#f6f8f7',
  card: '#ffffff',
  sunken: '#edf1f0',
  ink: '#152235',
  muted: '#5b6777',
  border: '#e0e6e6',
  accent: '#b7f500',
  accentDark: '#4b6b00',
  accentSoft: '#efffc7',
  blue: '#1f5fe8',
  blueSoft: '#eaf0ff',
  green: '#00806a',
  red: '#d3263e',
  redSoft: '#ffe9ed',
  warning: '#8a5200',
  warningSoft: '#fff3df',
};

/** One colour per power zone (Z1 to Z7), identical in every chart. */
export const zoneColors = ['#a3adb8', '#4a86f7', '#12b99a', '#a5dc00', '#ff9430', '#f33d55', '#a01530'];
export const heartRateZoneColors = zoneColors.slice(0, 2).concat(zoneColors[2], zoneColors[4], zoneColors[5]);

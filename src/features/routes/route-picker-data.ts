export type RouteSurface = 'asphalt' | 'gravel' | 'cobble';
export type RouteFinish = 'flat' | 'summit' | 'wall' | 'sprint_flat';
export type RouteRegion = 'virtual' | 'real_world';

export type RouteTemplate = {
  id: string;
  name: string;
  region: string;
  regionType: RouteRegion;
  distanceKm: number;
  climbMeters: number;
  maxGrade: number;
  finish: RouteFinish;
  loop: boolean;
  surface: RouteSurface;
  difficulty: number;
  estimatedMinutes: number;
  estimatedTss: number;
  profile: Array<[number, number]>;
};

export type RouteSuggestion = RouteTemplate & { matchScore: number };

export type RouteFilters = {
  distanceMin: number;
  distanceMax: number;
  climbMin: number;
  climbMax: number;
  surfaces: RouteSurface[];
  finishes: RouteFinish[];
  region: 'all' | RouteRegion;
  loopOnly: boolean;
};

export const routeTemplates: RouteTemplate[] = [
  {
    id: 'blue-ridge-morning-ascent',
    name: 'Morning Ascent 7',
    region: 'Blue Ridge',
    regionType: 'virtual',
    distanceKm: 33.25,
    climbMeters: 100,
    maxGrade: 4.8,
    finish: 'flat',
    loop: true,
    surface: 'asphalt',
    difficulty: 2.5,
    estimatedMinutes: 80,
    estimatedTss: 69,
    profile: [[0, 0], [4, 10], [8, 28], [12, 40], [16, 34], [20, 38], [24, 16], [28, 22], [33.25, 15]],
  },
  {
    id: 'blue-ridge-pioneer-road',
    name: 'Pioneer Road 4',
    region: 'Blue Ridge',
    regionType: 'virtual',
    distanceKm: 28.1,
    climbMeters: 457,
    maxGrade: 10,
    finish: 'summit',
    loop: true,
    surface: 'asphalt',
    difficulty: 4.1,
    estimatedMinutes: 85,
    estimatedTss: 91,
    profile: [[0, 0], [6, 28], [12, 53], [18, 58], [22, 57], [24.5, 160], [26.5, 303], [28.1, 435]],
  },
  {
    id: 'blue-ridge-heritage-tour',
    name: 'Heritage Tour 11',
    region: 'Blue Ridge',
    regionType: 'virtual',
    distanceKm: 17.15,
    climbMeters: 111,
    maxGrade: 5.6,
    finish: 'flat',
    loop: true,
    surface: 'gravel',
    difficulty: 2.5,
    estimatedMinutes: 60,
    estimatedTss: 41,
    profile: [[0, 0], [3, 6], [6, 19], [9, -2], [12, -10], [15, -17], [17.15, -11]],
  },
  {
    id: 'blue-ridge-golden-road',
    name: 'Golden Road 9 × 2',
    region: 'Blue Ridge',
    regionType: 'virtual',
    distanceKm: 23.7,
    climbMeters: 349,
    maxGrade: 6.8,
    finish: 'summit',
    loop: true,
    surface: 'cobble',
    difficulty: 3.5,
    estimatedMinutes: 62,
    estimatedTss: 72,
    profile: [[0, 0], [5, 12], [9, 19], [11.8, 173], [16, 182], [20.7, 192], [23.7, 345]],
  },
  {
    id: 'blue-ridge-sunset-basin',
    name: 'Sunset Basin 16',
    region: 'Blue Ridge',
    regionType: 'virtual',
    distanceKm: 59.2,
    climbMeters: 201,
    maxGrade: 8.6,
    finish: 'flat',
    loop: true,
    surface: 'gravel',
    difficulty: 3.9,
    estimatedMinutes: 183,
    estimatedTss: 132,
    profile: [[0, 0], [12, 28], [24, 58], [36, 63], [48, 86], [54, 120], [59.2, 113]],
  },
  {
    id: 'iron-pass-forest-ascent',
    name: 'Forest Ascent 25',
    region: 'Iron Pass',
    regionType: 'virtual',
    distanceKm: 26.25,
    climbMeters: 571,
    maxGrade: 8.3,
    finish: 'summit',
    loop: true,
    surface: 'asphalt',
    difficulty: 4.1,
    estimatedMinutes: 79,
    estimatedTss: 81,
    profile: [[0, 0], [5, 18], [10, 31], [15, 105], [20, 190], [23, 343], [26.25, 558]],
  },
  {
    id: 'iron-pass-gentle-glen',
    name: 'Gentle Glen 15 × 2',
    region: 'Iron Pass',
    regionType: 'virtual',
    distanceKm: 26.3,
    climbMeters: 1902,
    maxGrade: 10.8,
    finish: 'summit',
    loop: true,
    surface: 'asphalt',
    difficulty: 6.7,
    estimatedMinutes: 69,
    estimatedTss: 175,
    profile: [[0, 0], [3.3, 98], [6.6, 430], [10, 710], [14.8, 989], [19.8, 1381], [26.3, 1902]],
  },
  {
    id: 'iron-pass-highland-crest',
    name: 'Highland Crest 26 × 2',
    region: 'Iron Pass',
    regionType: 'virtual',
    distanceKm: 21.9,
    climbMeters: 1378,
    maxGrade: 12,
    finish: 'wall',
    loop: true,
    surface: 'asphalt',
    difficulty: 6.5,
    estimatedMinutes: 57,
    estimatedTss: 133,
    profile: [[0, 0], [4, 224], [8, 465], [12, 732], [16, 987], [19, 1153], [21.9, 1378]],
  },
  {
    id: 'desert-loop-pine-ridgeline',
    name: 'Pine Ridgeline 73',
    region: 'Desert Loop',
    regionType: 'virtual',
    distanceKm: 42.15,
    climbMeters: 27,
    maxGrade: 0.6,
    finish: 'flat',
    loop: true,
    surface: 'gravel',
    difficulty: 2.2,
    estimatedMinutes: 125,
    estimatedTss: 85,
    profile: [[0, 0], [6, 7], [12, 5], [18, 9], [24, 8], [30, 7], [36, 6], [42.15, 6]],
  },
  {
    id: 'richmond-james-river',
    name: 'James River Drive TT × 2',
    region: 'Richmond',
    regionType: 'real_world',
    distanceKm: 24,
    climbMeters: 53,
    maxGrade: 1.4,
    finish: 'sprint_flat',
    loop: true,
    surface: 'asphalt',
    difficulty: 1.7,
    estimatedMinutes: 63,
    estimatedTss: 49,
    profile: [[0, 0], [5, -3], [10, 1], [15, 2], [20, 4], [24, 4]],
  },
  {
    id: 'richmond-capital-trail',
    name: 'Richmond Capital Trail',
    region: 'Richmond',
    regionType: 'real_world',
    distanceKm: 20,
    climbMeters: 67,
    maxGrade: 0.8,
    finish: 'flat',
    loop: false,
    surface: 'asphalt',
    difficulty: 1.6,
    estimatedMinutes: 48,
    estimatedTss: 45,
    profile: [[0, 0], [4, 11], [8, 27], [12, 40], [16, 53], [20, 66]],
  },
  {
    id: 'austria-innsbruck-worlds',
    name: 'Innsbruck Worlds 2018 Course',
    region: 'Innsbruck',
    regionType: 'real_world',
    distanceKm: 23.8,
    climbMeters: 559,
    maxGrade: 8.25,
    finish: 'sprint_flat',
    loop: false,
    surface: 'asphalt',
    difficulty: 4,
    estimatedMinutes: 72,
    estimatedTss: 81,
    profile: [[0, 0], [5, 32], [8, 177], [12, 358], [16, 375], [20, 262], [23.8, 285]],
  },
  {
    id: 'austria-kuhtai',
    name: 'Kühtai from Haiming',
    region: 'Innsbruck',
    regionType: 'real_world',
    distanceKm: 26,
    climbMeters: 1485,
    maxGrade: 11.13,
    finish: 'summit',
    loop: false,
    surface: 'asphalt',
    difficulty: 6.7,
    estimatedMinutes: 133,
    estimatedTss: 149,
    profile: [[0, 0], [4, 344], [8, 583], [12, 684], [16, 1004], [21, 1314], [26, 1485]],
  },
  {
    id: 'germany-gravel-morning',
    name: 'Morning Gravel Loop',
    region: 'Germany Gravel',
    regionType: 'real_world',
    distanceKm: 38.6,
    climbMeters: 318,
    maxGrade: 6.4,
    finish: 'flat',
    loop: true,
    surface: 'gravel',
    difficulty: 3.2,
    estimatedMinutes: 105,
    estimatedTss: 96,
    profile: [[0, 0], [6, 35], [12, 88], [18, 126], [24, 158], [30, 246], [38.6, 318]],
  },
];

export function getRouteTemplate(routeId: string) {
  return routeTemplates.find((route) => route.id === routeId);
}

export function createRouteSegments(route: RouteTemplate, ftp: number) {
  const profileStart = route.profile[0]?.[0] ?? 0;
  const profileEnd = route.profile[route.profile.length - 1]?.[0] ?? route.distanceKm;
  const totalDistance = Math.max(1, profileEnd - profileStart);
  const elevations = route.profile.map((point) => point[1]);
  const minElevation = Math.min(...elevations);
  const elevationRange = Math.max(1, Math.max(...elevations) - minElevation);
  let previousWatts = Math.round((ftp * 0.65) / 5) * 5;

  return route.profile.slice(1).map(([distance, elevation], index) => {
    const previousDistance = route.profile[index]?.[0] ?? profileStart;
    const seconds = Math.max(15, Math.round((route.estimatedMinutes * 60 * Math.max(0, distance - previousDistance) / totalDistance) / 15) * 15);
    const elevationRatio = (elevation - minElevation) / elevationRange;
    const targetWatts = Math.round((ftp * (0.65 + elevationRatio * 0.35)) / 5) * 5;
    const segment = {
      id: `${route.id}-segment-${index}`,
      type: targetWatts > previousWatts + 15 ? 'Ramp-up' as const : targetWatts < previousWatts - 15 ? 'Ramp-down' as const : 'Steady' as const,
      seconds,
      targetWatts,
      startWatts: previousWatts,
      endWatts: targetWatts,
    };
    previousWatts = targetWatts;
    return segment;
  });
}

export function suggestRoutes(filters: RouteFilters, count = 5): RouteSuggestion[] {
  const distanceMin = Math.min(filters.distanceMin, filters.distanceMax);
  const distanceMax = Math.max(filters.distanceMin, filters.distanceMax);
  const climbMin = Math.min(filters.climbMin, filters.climbMax);
  const climbMax = Math.max(filters.climbMin, filters.climbMax);
  const distanceMiddle = (distanceMin + distanceMax) / 2;
  const climbMiddle = (climbMin + climbMax) / 2;

  return routeTemplates
    .filter((route) => {
      if (route.distanceKm < distanceMin || route.distanceKm > distanceMax) return false;
      if (route.climbMeters < climbMin || route.climbMeters > climbMax) return false;
      if (filters.surfaces.length > 0 && !filters.surfaces.includes(route.surface)) return false;
      if (filters.finishes.length > 0 && !filters.finishes.includes(route.finish)) return false;
      if (filters.region !== 'all' && route.regionType !== filters.region) return false;
      return !filters.loopOnly || route.loop;
    })
    .map((route) => {
      const distanceFit = 1 - Math.min(1, Math.abs(route.distanceKm - distanceMiddle) / Math.max(distanceMiddle, 1));
      const climbFit = 1 - Math.min(1, Math.abs(route.climbMeters - climbMiddle) / Math.max(climbMiddle, 250));
      const matchScore = Math.round((distanceFit * 0.58 + climbFit * 0.42) * 100);
      return { ...route, matchScore };
    })
    .sort((left, right) => right.matchScore - left.matchScore)
    .slice(0, count);
}

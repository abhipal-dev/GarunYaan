import type { TelemetryPoint } from '@shared/types';

function distance(a: TelemetryPoint, b: TelemetryPoint) {
  const radians = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * radians) / 2) ** 2 +
    Math.cos(a.lat * radians) *
      Math.cos(b.lat * radians) *
      Math.sin(((b.lng - a.lng) * radians) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function routeKilometers(points: TelemetryPoint[]) {
  return points.reduce((total, p, i) => (i ? total + distance(points[i - 1], p) : 0), 0);
}

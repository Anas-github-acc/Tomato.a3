import type { LngLat } from "@/lib/types/order";

const OSRM = "https://router.project-osrm.org/route/v1/driving";
const cache = new Map<string, Promise<LngLat[]>>();

/** Street-following route through the waypoints via the public OSRM demo
 *  server. Resolves to the waypoints themselves (straight lines) on any error. */
export function routeViaStreets(waypoints: LngLat[]): Promise<LngLat[]> {
  if (process.env.NEXT_PUBLIC_ROUTING_DISABLED) return Promise.resolve(waypoints);

  const key = waypoints.map(([lng, lat]) => `${lng},${lat}`).join(";");
  let hit = cache.get(key);
  if (!hit) {
    hit = fetch(`${OSRM}/${key}?overview=full&geometries=geojson`, {
      signal: AbortSignal.timeout(8000),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`OSRM ${res.status}`);
        const data = await res.json();
        return data.routes[0].geometry.coordinates as LngLat[];
      })
      .catch(() => {
        cache.delete(key);
        return waypoints;
      });
    cache.set(key, hit);
  }
  return hit;
}

// Equirectangular approximation, accurate enough at city scale.
function segmentMeters(a: LngLat, b: LngLat): number {
  const rad = Math.PI / 180;
  const x = (b[0] - a[0]) * rad * Math.cos(((a[1] + b[1]) / 2) * rad);
  const y = (b[1] - a[1]) * rad;
  return Math.hypot(x, y) * 6_371_000;
}

export function lineLength(line: LngLat[]): number {
  let total = 0;
  for (let i = 1; i < line.length; i++) total += segmentMeters(line[i - 1], line[i]);
  return total;
}

/** The part of the line from its start up to `meters` along it. */
export function sliceLine(line: LngLat[], meters: number): LngLat[] {
  const out: LngLat[] = [line[0]];
  let left = Math.max(0, meters);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const len = segmentMeters(a, b);
    if (len >= left) {
      const f = len ? left / len : 0;
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      return out;
    }
    out.push(b);
    left -= len;
  }
  return out;
}

export function pointAtDistance(line: LngLat[], meters: number): LngLat {
  const part = sliceLine(line, meters);
  return part[part.length - 1];
}

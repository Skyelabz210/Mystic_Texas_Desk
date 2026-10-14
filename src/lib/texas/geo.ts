type Position = [number, number];

function ringContains(ring: Position[], lon: number, lat: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const crosses = yi > lat !== yj > lat;
    if (crosses && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function polygonContains(polygon: Position[][], lon: number, lat: number): boolean {
  if (!polygon.length || !ringContains(polygon[0], lon, lat)) return false;
  for (let h = 1; h < polygon.length; h++) {
    if (ringContains(polygon[h], lon, lat)) return false;
  }
  return true;
}

export function featureContains(geometry: unknown, lon: number, lat: number): boolean {
  if (!geometry || typeof geometry !== "object") return false;
  const geo = geometry as { type?: string; coordinates?: unknown };
  if (geo.type === "Polygon" && Array.isArray(geo.coordinates)) {
    return polygonContains(geo.coordinates as Position[][], lon, lat);
  }
  if (geo.type === "MultiPolygon" && Array.isArray(geo.coordinates)) {
    return (geo.coordinates as Position[][][]).some((polygon) => polygonContains(polygon, lon, lat));
  }
  return false;
}

export type SpcFeature = {
  properties?: { DN?: number; LABEL?: string };
  geometry?: unknown;
};

/** Highest categorical risk whose polygon contains the point. */
export function spcAtPoint(features: SpcFeature[], lon: number, lat: number): string | null {
  let bestDn = -1;
  let label: string | null = null;
  for (const feature of features) {
    const dn = feature.properties?.DN ?? -1;
    if (dn > bestDn && featureContains(feature.geometry, lon, lat)) {
      bestDn = dn;
      label = feature.properties?.LABEL ?? null;
    }
  }
  return label;
}

export function percentile(values: number[], p: number): number | null {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const index = (sorted.length - 1) * p;
  const lo = Math.floor(index);
  const hi = Math.ceil(index);
  if (lo === hi) return sorted[lo];
  return sorted[lo] * (hi - index) + sorted[hi] * (index - lo);
}

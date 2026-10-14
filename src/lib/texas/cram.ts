import { lcm, multiplicativeOrder, PRIMORIAL_6 } from "./register";

/** 2° global lattice. Exact integer state, milli-°F and deci-hPa. */
export const NLAT = 90;
export const NLON = 180;
export const CELLS = NLAT * NLON;
export const BASIS = [2, 3, 5, 7, 11, 13, 17, 19] as const;
export const MODULUS = BASIS.reduce((product, prime) => product * prime, 1);
const HOURS = 72;
const TAU = 36;
const DENOM_LATENT = 6;

const LAT: number[] = [];
const LON: number[] = [];
const SIN: number[] = [];
const CELL_MI: number[] = [];
const CLIMATE_T: number[] = [];
const CLIMATE_DEW_GAP: number[] = [];
const CLIMATE_P: number[] = [];

for (let j = 0; j < NLAT; j += 1) LAT.push(-89 + j * 2);
for (let i = 0; i < NLON; i += 1) LON.push(-179 + i * 2);
for (let j = 0; j < NLAT; j += 1) {
  const radians = (LAT[j] * Math.PI) / 180;
  const s = Math.sin(radians);
  const c = Math.cos(radians);
  SIN.push(Math.round(s * 1000));
  CELL_MI.push(Math.max(80, Math.round(138 * c)));
}

const DIURNAL = Array.from({ length: 24 }, (_, hour) => Math.round(8000 * Math.cos((hour * Math.PI) / 12)));

const ORDER_30 = lcm(lcm(multiplicativeOrder(4, 7), multiplicativeOrder(4, 11)), multiplicativeOrder(4, 13));

function at(j: number, i: number): number {
  return j * NLON + ((i % NLON) + NLON) % NLON;
}

function bakeClimate(): void {
  for (let j = 0; j < NLAT; j += 1) {
    const lat = LAT[j];
    const sinAbs = Math.abs(SIN[j]);
    const mean = 86000 - sinAbs * 70;
    for (let i = 0; i < NLON; i += 1) {
      const lon = LON[i];
      const n = at(j, i);
      const landCool =
        lon > -125 && lon < -70 && lat > 25 && lat < 50 ? 0 : lon > -20 && lon < 50 && lat > 5 && lat < 32 ? 4000 : 0;
      CLIMATE_T[n] = mean - landCool;
      let gap = 14000 - Math.round((8000 * (1000 - sinAbs)) / 1000);
      if (lon < -104 && lat > 28 && lat < 38) gap += 16000;
      if (lon > -100 && lon < -82 && lat > 24 && lat < 32) gap -= 8000;
      if (Math.abs(lat) < 12) gap -= 4000;
      CLIMATE_DEW_GAP[n] = Math.max(2500, gap);
      let pressure = 10130 - Math.round((sinAbs * sinAbs) / 1000) * 2;
      const dj = j - Math.round((32 + 89) / 2);
      let di = i - Math.round((-40 + 179) / 2);
      if (di > NLON / 2) di -= NLON;
      if (di < -NLON / 2) di += NLON;
      const bermuda = dj * dj + di * di;
      if (bermuda < 36) pressure += Math.round((18 * (36 - bermuda)) / 36);
      CLIMATE_P[n] = pressure;
    }
  }
}

bakeClimate();

export function locate(lat: number, lon: number): number {
  const j = Math.min(NLAT - 1, Math.max(0, Math.round((lat + 89) / 2)));
  let wrapped = lon;
  while (wrapped < -180) wrapped += 360;
  while (wrapped >= 180) wrapped -= 360;
  const i = Math.min(NLON - 1, Math.max(0, Math.round((wrapped + 179) / 2)));
  return at(j, i);
}

export function residues(value: number): number[] {
  const digits: number[] = [];
  let current = Math.trunc(value);
  for (const prime of BASIS) {
    digits.push(((current % prime) + prime) % prime);
  }
  return digits;
}

/** K ≡ (r_witness − r_lane) · lane⁻¹ (mod witness). Residue of the winding, not the reconstructed integer. */
export function kElim(value: number, lane: number, witness: number): number {
  const rLane = euclid(value, lane);
  const rWitness = euclid(value, witness);
  const inv = modInverse(euclid(lane, witness), witness);
  return euclid((rWitness - rLane) * inv, witness);
}

function euclid(value: number, modulus: number): number {
  const remainder = value % modulus;
  return remainder < 0 ? remainder + modulus : remainder;
}

function modInverse(value: number, modulus: number): number {
  let t = 0;
  let nextT = 1;
  let r = modulus;
  let nextR = value % modulus;
  while (nextR !== 0) {
    const q = Math.trunc(r / nextR);
    [t, nextT] = [nextT, t - q * nextT];
    [r, nextR] = [nextR, r - q * nextR];
  }
  if (r !== 1) return 0;
  return euclid(t, modulus);
}

export type Analysis = {
  lat: number;
  lon: number;
  tempF: number | null;
  dewF: number | null;
  windMph: number | null;
  pressureHpa: number | null;
  utcHour: number;
};

export type CramHour = {
  hour: number;
  label: string;
  tempF: number;
  dewF: number;
  windMph: number;
  pressureHpa: number;
  rainIn: number;
};

export type CityCall = { name: string; tempF: number; rainIn: number };

export type CramRun = {
  hours: CramHour[];
  map: number[];
  texas: number[];
  texasLat0: number;
  texasLon0: number;
  texasH: number;
  texasW: number;
  cities: CityCall[];
  massResidual: number;
  fiber: 1;
  anchor: number;
  cycle: number;
  order: number;
  modulus: number;
  primorial6: number;
  lanes: number[];
  windingMod37: number;
  maxVorticity: number;
  rain24In: number;
  temp24F: number;
  temp72F: number;
};

const CITIES: [string, number, number][] = [
  ["Anchorage", 61.2, -149.9],
  ["London", 51.5, -0.12],
  ["Cairo", 30.04, 31.24],
  ["Lagos", 6.45, 3.4],
  ["Delhi", 28.61, 77.21],
  ["Tokyo", 35.68, 139.69],
  ["Sydney", -33.87, 151.21],
  ["São Paulo", -23.55, -46.63],
];

function sum(values: Int32Array): number {
  let total = 0;
  for (let i = 0; i < values.length; i += 1) total += values[i];
  return total;
}

function localPhase(utcHour: number, lon: number): number {
  return euclid(Math.round(utcHour + lon / 15) - 15, 24);
}

function diurnalDelta(utcHour: number, lon: number, latScale: number): number {
  const now = localPhase(utcHour, lon);
  const next = localPhase(utcHour + 1, lon);
  let delta = DIURNAL[next] - DIURNAL[now];
  if (next === 0 && now === 23) delta = DIURNAL[0] - DIURNAL[23];
  return Math.trunc((delta * latScale) / 1000);
}

export function integrateAtmosphere(input: Analysis): CramRun {
  const mt = Int32Array.from(CLIMATE_T);
  const dew = new Int32Array(CELLS);
  const pressure = Int32Array.from(CLIMATE_P);
  const relaxT = new Int32Array(CELLS);
  const relaxD = new Int32Array(CELLS);
  for (let n = 0; n < CELLS; n += 1) dew[n] = CLIMATE_T[n] - CLIMATE_DEW_GAP[n];

  const here = locate(input.lat, input.lon);
  if (input.tempF != null) paint(mt, here, Math.round(input.tempF * 1000));
  if (input.dewF != null) paint(dew, here, Math.round(input.dewF * 1000));
  if (input.pressureHpa != null) paint(pressure, here, Math.round(input.pressureHpa * 10));
  const windHold = input.windMph == null ? 8 : Math.max(-40, Math.min(40, Math.round(input.windMph)));

  const hours: CramHour[] = [];
  let rainAtPlace = 0;
  let massResidual = 0;
  let maxVorticity = 0;
  const rainCities = new Array(CITIES.length).fill(0);

  for (let hour = 0; hour <= HOURS; hour += 1) {
    if (hour % 3 === 0 || hour === HOURS) {
      const sample = readCell(mt, dew, pressure, here, windHold);
      hours.push({
        hour,
        label: hour === 0 ? "Now" : `+${hour}h`,
        tempF: sample.tempF,
        dewF: sample.dewF,
        windMph: sample.windMph,
        pressureHpa: sample.pressureHpa,
        rainIn: rainAtPlace / 1000,
      });
    }
    if (hour === HOURS) break;

    const before = sum(mt);
    maxVorticity = Math.max(maxVorticity, advect(mt, dew, pressure, windHold));
    massResidual += sum(mt) - before;

    const utc = input.utcHour + hour;
    let placeRain = 0;
    for (let n = 0; n < CELLS; n += 1) {
      const j = Math.trunc(n / NLON);
      const latScale = 1000 - Math.abs(SIN[j]) / 2;
      mt[n] += diurnalDelta(utc, LON[n % NLON], latScale);

      relaxT[n] += CLIMATE_T[n] - mt[n];
      const dT = Math.trunc(relaxT[n] / TAU);
      relaxT[n] -= dT * TAU;
      mt[n] += dT;

      relaxD[n] += mt[n] - CLIMATE_DEW_GAP[n] - dew[n];
      const dD = Math.trunc(relaxD[n] / TAU);
      relaxD[n] -= dD * TAU;
      dew[n] += dD;

      if (dew[n] > mt[n]) {
        const extra = dew[n] - mt[n];
        mt[n] += Math.trunc(extra / DENOM_LATENT);
        dew[n] = mt[n];
        const rain = Math.trunc(extra / 5000);
        if (n === here) placeRain += rain;
        for (let c = 0; c < CITIES.length; c += 1) {
          if (n === locate(CITIES[c][1], CITIES[c][2])) rainCities[c] += rain;
        }
      }

      const cycle = hour % ORDER_30;
      const viscosity = 1 + (cycle % 3);
      const left = at(j, (n % NLON) - 1);
      const right = at(j, (n % NLON) + 1);
      relaxT[n] += viscosity * (mt[left] + mt[right] - 2 * mt[n]);
    }
    rainAtPlace += placeRain;

    for (let n = 0; n < CELLS; n += 1) {
      const nudge = Math.trunc((10130 - Math.trunc((mt[n] - CLIMATE_T[n]) / 400) - pressure[n]) / 12);
      pressure[n] += nudge;
    }
  }

  const day = hours.find((row) => row.hour === 24) ?? hours[hours.length - 1];
  const end = hours[hours.length - 1];
  const map = downsample(mt, 5);
  const texas = texasWindow(mt, 25, 37, -107, -93);

  return {
    hours,
    map: map.values,
    texas: texas.values,
    texasLat0: texas.lat0,
    texasLon0: texas.lon0,
    texasH: texas.h,
    texasW: texas.w,
    cities: CITIES.map(([name, lat, lon], index) => ({
      name,
      tempF: readCell(mt, dew, pressure, locate(lat, lon), 8).tempF,
      rainIn: rainCities[index] / 1000,
    })),
    massResidual,
    fiber: 1,
    anchor: euclid(36 - (HOURS % 37), 37),
    cycle: HOURS % ORDER_30,
    order: ORDER_30,
    modulus: MODULUS,
    primorial6: PRIMORIAL_6,
    lanes: residues(mt[here]),
    windingMod37: kElim(mt[here], 13, 37),
    maxVorticity,
    rain24In: day.rainIn,
    temp24F: day.tempF,
    temp72F: end.tempF,
  };
}

function paint(field: Int32Array, center: number, value: number): void {
  const j0 = Math.trunc(center / NLON);
  const i0 = center % NLON;
  for (let dj = -1; dj <= 1; dj += 1) {
    const j = j0 + dj;
    if (j < 0 || j >= NLAT) continue;
    for (let di = -1; di <= 1; di += 1) {
      const n = at(j, i0 + di);
      const weight = dj === 0 && di === 0 ? 4 : 1;
      field[n] = Math.trunc((field[n] * (4 - weight) + value * weight) / 4);
    }
  }
}

function readCell(
  mt: Int32Array,
  dew: Int32Array,
  pressure: Int32Array,
  n: number,
  windHold: number,
): { tempF: number; dewF: number; windMph: number; pressureHpa: number } {
  const j = Math.trunc(n / NLON);
  const jet = Math.trunc((SIN[j] * (1000 - Math.abs(SIN[j]))) / 28000);
  return {
    tempF: Math.round(mt[n] / 100) / 10,
    dewF: Math.round(dew[n] / 100) / 10,
    windMph: Math.abs(jet) + Math.min(25, Math.abs(windHold)),
    pressureHpa: Math.round(pressure[n]) / 10,
  };
}

function advect(mt: Int32Array, dew: Int32Array, pressure: Int32Array, windHold: number): number {
  const eastT = new Int32Array(CELLS);
  const northT = new Int32Array(CELLS);
  const eastD = new Int32Array(CELLS);
  const northD = new Int32Array(CELLS);
  let maxZeta = 0;
  for (let j = 0; j < NLAT; j += 1) {
    const cell = CELL_MI[j];
    for (let i = 0; i < NLON; i += 1) {
      const n = at(j, i);
      const east = at(j, i + 1);
      const dp = pressure[n] - pressure[east];
      const jet = Math.trunc((SIN[j] * (1000 - Math.abs(SIN[j]))) / 3500);
      const u = Math.max(-50, Math.min(50, jet + Math.max(-20, Math.min(20, dp)) + Math.trunc(windHold / 8)));
      eastT[n] = Math.trunc((u * (mt[n] + mt[east])) / (2 * cell));
      eastD[n] = Math.trunc((u * (dew[n] + dew[east])) / (2 * cell));
      if (j < NLAT - 1) {
        const north = at(j + 1, i);
        const dpv = pressure[n] - pressure[north];
        const v = Math.max(-30, Math.min(30, Math.trunc(dpv / 2)));
        const height = 138;
        northT[n] = Math.trunc((v * (mt[n] + mt[north])) / (2 * height));
        northD[n] = Math.trunc((v * (dew[n] + dew[north])) / (2 * height));
        if (Math.abs(v - u) > maxZeta) maxZeta = Math.abs(v - u);
      }
    }
  }
  for (let j = 0; j < NLAT; j += 1) {
    for (let i = 0; i < NLON; i += 1) {
      const n = at(j, i);
      const west = at(j, i - 1);
      mt[n] += eastT[west] - eastT[n];
      dew[n] += eastD[west] - eastD[n];
      if (j > 0) {
        const south = at(j - 1, i);
        mt[n] += northT[south] - northT[n];
        dew[n] += northD[south] - northD[n];
      } else {
        mt[n] -= northT[n];
        dew[n] -= northD[n];
      }
    }
  }
  return maxZeta;
}

function downsample(mt: Int32Array, step: number): { values: number[] } {
  const values: number[] = [];
  for (let j = 0; j < NLAT; j += step) {
    for (let i = 0; i < NLON; i += step) {
      let total = 0;
      let count = 0;
      for (let dj = 0; dj < step && j + dj < NLAT; dj += 1) {
        for (let di = 0; di < step && i + di < NLON; di += 1) {
          total += mt[at(j + dj, i + di)];
          count += 1;
        }
      }
      values.push(Math.round(total / count / 1000));
    }
  }
  return { values };
}

function texasWindow(
  mt: Int32Array,
  lat0: number,
  lat1: number,
  lon0: number,
  lon1: number,
): { values: number[]; lat0: number; lon0: number; h: number; w: number } {
  const j0 = Math.min(NLAT - 1, Math.max(0, Math.round((lat0 + 89) / 2)));
  const j1 = Math.min(NLAT - 1, Math.max(0, Math.round((lat1 + 89) / 2)));
  const i0 = Math.min(NLON - 1, Math.max(0, Math.round((lon0 + 179) / 2)));
  const i1 = Math.min(NLON - 1, Math.max(0, Math.round((lon1 + 179) / 2)));
  const values: number[] = [];
  for (let j = j1; j >= j0; j -= 1) {
    for (let i = i0; i <= i1; i += 1) values.push(Math.round(mt[at(j, i)] / 1000));
  }
  return { values, lat0, lon0, h: j1 - j0 + 1, w: i1 - i0 + 1 };
}

export { ORDER_30 };

import type { Climate } from "./places";

export type Severity = "none" | "watch" | "advisory" | "warning" | "emergency";

export type Hazard = {
  id: "flood" | "severe" | "heat" | "fire" | "freeze" | "wind";
  title: string;
  severity: Severity;
  confidence: number;
  summary: string;
  drivers: string[];
};

const RANK: Record<Severity, number> = {
  none: 0,
  watch: 1,
  advisory: 2,
  warning: 3,
  emergency: 4,
};

export function maxSeverity(a: Severity, b: Severity): Severity {
  return RANK[a] >= RANK[b] ? a : b;
}

export function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Rothfusz heat index. Returns null below 80°F, where the formula is not used. */
export function heatIndexF(tempF: number, rh: number): number | null {
  if (tempF < 80 || rh < 0) return null;
  const t = tempF;
  const r = rh;
  let hi =
    -42.379 +
    2.04901523 * t +
    10.14333127 * r -
    0.22475541 * t * r -
    0.00683783 * t * t -
    0.05481717 * r * r +
    0.00122874 * t * t * r +
    0.00085282 * t * r * r -
    0.00000199 * t * t * r * r;
  if (r < 13 && t >= 80 && t <= 112) {
    hi -= ((13 - r) / 4) * Math.sqrt((17 - Math.abs(t - 95)) / 17);
  } else if (r > 85 && t >= 80 && t <= 87) {
    hi += ((r - 85) / 10) * ((87 - t) / 5);
  }
  return hi;
}

export function windChillF(tempF: number, windMph: number): number | null {
  if (tempF > 50 || windMph < 3) return null;
  return (
    35.74 +
    0.6215 * tempF -
    35.75 * Math.pow(windMph, 0.16) +
    0.4275 * tempF * Math.pow(windMph, 0.16)
  );
}

/**
 * Live MYSTIC stored pressure as hPa×10, then SPANKY did `series//100 - 950`.
 * Real Texas pressure (~1018 hPa) collapses to bin 0. ×100 does not.
 */
export function legacyPressureBin(hpa: number, scale: number): number {
  const scaled = Math.round(hpa * scale);
  const shifted = Math.trunc(scaled / 100) - 950;
  const bin = Math.trunc((shifted * 63) / 80);
  return Math.min(63, Math.max(0, bin));
}

/**
 * Live humidity was stored as a raw percent. SPANKY then did
 * `((value // 100) * 63) // 100`, which is 0 for every realistic humidity.
 */
export function legacyHumidityBin(seriesValue: number): number {
  return Math.trunc((Math.trunc(seriesValue / 100) * 63) / 100);
}

/** 1 = saturated, 0 = very dry. Large dewpoint depression is NOT instability. */
export function moistureIndex(tempF: number, dewF: number): number {
  const depression = tempF - dewF;
  return round2(clamp(1 - depression / 40, 0, 1));
}

/** Old weather.rs term: temp - dewpoint, so drier air scores as more unstable. */
export function legacyInstabilityTerm(tempF: number, dewF: number): number {
  return round2(tempF - dewF);
}

export function guidanceConfidence(
  leadHours: number,
  completeness: number,
  kind: "temperature" | "convective" | "hydro",
): number {
  const tau = kind === "temperature" ? 220 : kind === "hydro" ? 90 : 64;
  const cap = kind === "temperature" ? 0.9 : 0.82;
  const skill = cap * Math.exp(-Math.max(0, leadHours) / tau);
  return round2(clamp(skill * clamp(completeness, 0, 1), 0.1, cap));
}

type RainCuts = { h1: number; h3: number; h6: number };

const RAIN_CUTS: Record<Climate, RainCuts> = {
  hill: { h1: 1, h3: 1.75, h6: 2.5 },
  central: { h1: 1.25, h3: 2.25, h6: 3.25 },
  gulf: { h1: 1.5, h3: 2.75, h6: 4 },
  north: { h1: 1.5, h3: 2.5, h6: 3.5 },
  highplains: { h1: 1.25, h3: 2, h6: 2.75 },
  west: { h1: 0.75, h3: 1.25, h6: 1.75 },
  desert: { h1: 0.5, h3: 1, h6: 1.5 },
  east: { h1: 1.75, h3: 3, h6: 4.5 },
  valley: { h1: 1.5, h3: 2.5, h6: 4 },
};

const SPC_SEVERITY: Record<string, Severity> = {
  HIGH: "emergency",
  MDT: "warning",
  ENH: "advisory",
  SLGT: "watch",
  MRGL: "watch",
  TSTM: "none",
};

export type HazardInput = {
  climate: Climate;
  coastal: boolean;
  leadHours: number;
  tempF: number | null;
  dewF: number | null;
  rh: number | null;
  windMph: number | null;
  gustMph: number | null;
  pressureHpa: number | null;
  cape: number | null;
  rain1h: number | null;
  rain3h: number | null;
  rain6h: number | null;
  rain24h: number | null;
  rainNext6h: number | null;
  pop: number | null;
  spc: string | null;
  riverCfs: number | null;
  riverRatio6h: number | null;
};

function has(value: number | null): value is number {
  return value != null && Number.isFinite(value);
}

export function buildHazards(input: HazardInput): Hazard[] {
  const cuts = RAIN_CUTS[input.climate];
  const rainPresent = [input.rain1h, input.rain3h, input.rain6h, input.rainNext6h, input.pop].filter(has).length;
  const hydroConf = guidanceConfidence(
    input.leadHours,
    clamp(rainPresent / 3, rainPresent ? 0.4 : 0, 1),
    "hydro",
  );
  let flood: Severity = "none";
  const floodDrivers: string[] = [];
  const rainNow = input.rain1h;
  const rain3 = input.rain3h;
  const rain6 = input.rain6h;
  const rainAhead = input.rainNext6h;
  if (has(rainNow) && rainNow >= cuts.h1) {
    flood = maxSeverity(flood, "warning");
    floodDrivers.push(`${rainNow.toFixed(2)} in over the last hour (local cut ${cuts.h1} in)`);
  } else if (has(rainNow) && rainNow >= cuts.h1 * 0.55) {
    flood = maxSeverity(flood, "advisory");
    floodDrivers.push(`${rainNow.toFixed(2)} in in the last hour`);
  }
  if (has(rain3) && rain3 >= cuts.h3) {
    flood = maxSeverity(flood, "warning");
    floodDrivers.push(`${rain3.toFixed(2)} in in 3 hours`);
  }
  if (has(rain6) && rain6 >= cuts.h6) {
    flood = maxSeverity(flood, "warning");
    floodDrivers.push(`${rain6.toFixed(2)} in in 6 hours`);
  }
  if (has(rainAhead) && rainAhead >= cuts.h6) {
    flood = maxSeverity(flood, "warning");
    floodDrivers.push(`${rainAhead.toFixed(2)} in forecast in the next 6 hours`);
  } else if (has(rainAhead) && rainAhead >= cuts.h3 * 0.65 && (input.pop ?? 0) >= 50) {
    flood = maxSeverity(flood, "advisory");
    floodDrivers.push(`${rainAhead.toFixed(2)} in possible in 6 hours, ${Math.round(input.pop ?? 0)}% chance`);
  }
  if (has(input.riverCfs) && has(input.riverRatio6h) && input.riverRatio6h >= 2.5) {
    const earlier = input.riverCfs / input.riverRatio6h;
    const jump = input.riverCfs - earlier;
    const hillJump = input.climate === "hill" && jump >= 400;
    if (jump >= 2000 || (hillJump && input.riverRatio6h >= 4)) {
      flood = maxSeverity(flood, "warning");
      floodDrivers.push(`Gauge up ${Math.round(jump)} cfs in about 6 hours`);
    } else if (jump >= 200) {
      flood = maxSeverity(flood, "watch");
      floodDrivers.push(`Gauge rising ${Math.round(jump)} cfs in about 6 hours`);
    }
  }
  if (floodDrivers.length === 0) {
    floodDrivers.push("No short-fuse rain or gauge jump above the Texas cuts");
  }

  const stormConf = guidanceConfidence(
    input.leadHours,
    (has(input.cape) ? 0.45 : 0) + (has(input.dewF) && has(input.tempF) ? 0.25 : 0) + (input.spc ? 0.3 : 0),
    "convective",
  );
  let severe: Severity = "none";
  const severeDrivers: string[] = [];
  if (input.spc && input.spc in SPC_SEVERITY) {
    severe = SPC_SEVERITY[input.spc];
    severeDrivers.push(`SPC categorical ${input.spc}`);
  } else {
    severeDrivers.push("Outside the posted SPC risk areas, or outlook unavailable");
  }
  const moist =
    has(input.tempF) && has(input.dewF) ? moistureIndex(input.tempF, input.dewF) : null;
  const capeN = has(input.cape) ? clamp(input.cape / 2500, 0, 1) : null;
  if (moist != null && capeN != null && moist >= 0.55 && capeN >= 0.6) {
    severe = maxSeverity(severe, capeN >= 0.85 && moist >= 0.7 ? "warning" : "advisory");
    severeDrivers.push(
      `CAPE ${Math.round(input.cape ?? 0)} J/kg with dewpoint depression ${has(input.tempF) && has(input.dewF) ? Math.round(input.tempF - input.dewF) : "—"}°F`,
    );
  } else if (moist != null && moist < 0.3) {
    severeDrivers.push("Dry air (large dewpoint depression) is not treated as instability");
  }

  const heatConf = guidanceConfidence(
    input.leadHours,
    has(input.tempF) && has(input.rh) ? 1 : has(input.tempF) ? 0.6 : 0,
    "temperature",
  );
  let heat: Severity = "none";
  const heatDrivers: string[] = [];
  if (has(input.tempF) && has(input.rh)) {
    const hi = heatIndexF(input.tempF, input.rh);
    if (hi != null) {
      heatDrivers.push(`Heat index ${Math.round(hi)}°F`);
      if (hi >= 125) heat = "emergency";
      else if (hi >= 103) heat = "warning";
      else if (hi >= 90) heat = "advisory";
      else if (hi >= 80) heat = "watch";
    }
  }
  if (has(input.tempF) && input.tempF >= 105) {
    heat = maxSeverity(heat, input.tempF >= 112 ? "warning" : "advisory");
    heatDrivers.push(`Air temperature ${Math.round(input.tempF)}°F`);
  }
  if (heatDrivers.length === 0) heatDrivers.push("Below heat-index guidance");

  const fireConf = guidanceConfidence(
    input.leadHours,
    has(input.rh) && has(input.windMph) ? 0.9 : 0.3,
    "convective",
  );
  let fire: Severity = "none";
  const fireDrivers: string[] = [];
  const dryHours = !has(input.rain24h) || input.rain24h < 0.05;
  if (has(input.rh) && has(input.windMph) && has(input.tempF) && dryHours) {
    fireDrivers.push(`${Math.round(input.rh)}% humidity, wind ${Math.round(input.windMph)} mph`);
    if (input.rh <= 15 && input.windMph >= 25 && input.tempF >= 85) fire = "emergency";
    else if (input.rh <= 20 && input.windMph >= 20 && input.tempF >= 80) fire = "warning";
    else if (input.rh <= 30 && input.windMph >= 15 && input.tempF >= 75) fire = "advisory";
    else fireDrivers[0] = "Humidity and wind are below fire-weather cuts";
  } else if (!dryHours) {
    fireDrivers.push("Recent rain lowers fire-weather concern");
  } else {
    fireDrivers.push("Need humidity and wind to score fire weather");
  }

  const freezeConf = guidanceConfidence(input.leadHours, has(input.tempF) ? 1 : 0, "temperature");
  let freeze: Severity = "none";
  const freezeDrivers: string[] = [];
  if (has(input.tempF)) {
    const chill =
      has(input.windMph) ? windChillF(input.tempF, input.windMph) : null;
    if (input.tempF <= 20) freeze = "emergency";
    else if (input.tempF <= 28) freeze = "warning";
    else if (input.tempF <= 32) freeze = "watch";
    if (chill != null && chill <= 0) freeze = maxSeverity(freeze, "warning");
    else if (chill != null && chill <= 15) freeze = maxSeverity(freeze, "watch");
    freezeDrivers.push(
      chill != null
        ? `${Math.round(input.tempF)}°F, wind chill ${Math.round(chill)}°F`
        : `${Math.round(input.tempF)}°F`,
    );
  } else freezeDrivers.push("No temperature");

  const windConf = guidanceConfidence(input.leadHours, has(input.gustMph) || has(input.windMph) ? 1 : 0, "convective");
  let wind: Severity = "none";
  const windDrivers: string[] = [];
  const gust = input.gustMph ?? input.windMph;
  if (has(gust)) {
    if (gust >= 58) wind = "warning";
    else if (gust >= 40) wind = "advisory";
    else if (gust >= 30) wind = "watch";
    windDrivers.push(`Gust ${Math.round(gust)} mph`);
    if (input.coastal && has(input.pressureHpa) && input.pressureHpa < 1000 && gust >= 35) {
      wind = maxSeverity(wind, "warning");
      windDrivers.push(`Coastal pressure ${input.pressureHpa.toFixed(0)} hPa`);
    }
  } else windDrivers.push("No wind");

  return [
    {
      id: "flood",
      title: "Flash flood",
      severity: flood,
      confidence: hydroConf,
      summary: flood === "none" ? "No short-fuse flood signal" : "Rain or a rising gauge crossed a Texas cut",
      drivers: floodDrivers,
    },
    {
      id: "severe",
      title: "Severe storms",
      severity: severe,
      confidence: stormConf,
      summary: severe === "none" ? "No severe signal" : "SPC outlook or moist, unstable air",
      drivers: severeDrivers,
    },
    {
      id: "heat",
      title: "Heat",
      severity: heat,
      confidence: heatConf,
      summary: heat === "none" ? "No heat headline" : "Heat index or air temperature is elevated",
      drivers: heatDrivers,
    },
    {
      id: "fire",
      title: "Fire weather",
      severity: fire,
      confidence: fireConf,
      summary: fire === "none" ? "No fire-weather headline" : "Hot, dry, and windy",
      drivers: fireDrivers,
    },
    {
      id: "freeze",
      title: "Freeze",
      severity: freeze,
      confidence: freezeConf,
      summary: freeze === "none" ? "Above freezing" : "At or below freezing, or a hard wind chill",
      drivers: freezeDrivers,
    },
    {
      id: "wind",
      title: "Wind",
      severity: wind,
      confidence: windConf,
      summary: wind === "none" ? "Winds below advisory" : "Gusts high enough to matter",
      drivers: windDrivers,
    },
  ];
}

export function topSeverity(hazards: Hazard[]): Severity {
  return hazards.reduce<Severity>((best, hazard) => maxSeverity(best, hazard.severity), "none");
}

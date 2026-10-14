import { percentile, spcAtPoint, type SpcFeature } from "./geo";
import {
  ALL_GAUGE_IDS,
  GAUGE_NAMES,
  placeById,
  type Place,
} from "./places";
import {
  buildHazards,
  legacyInstabilityTerm,
  legacyPressureBin,
  moistureIndex,
  guidanceConfidence,
  topSeverity,
  type HazardInput,
} from "./physics";
import type { AlertItem, Desk, GaugeReading, ModelDay, OfficialPeriod, Snapshot } from "./types";
import { architectureRegister } from "./register";

const UA = "MYSTIC Texas Desk (founder@hackfate.us)";
const NWS_HEADERS = {
  Accept: "application/geo+json, application/ld+json;q=0.9",
  "User-Agent": UA,
};

type Grab<T> = { ok: true; value: T } | { ok: false; error: string };

async function getJson<T>(url: string, headers: Record<string, string>): Promise<T> {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`${response.status} ${new URL(url).host}`);
  return (await response.json()) as T;
}

async function grab<T>(url: string, headers: Record<string, string>): Promise<Grab<T>> {
  try {
    return { ok: true, value: await getJson<T>(url, headers) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "unavailable" };
  }
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function cToF(c: number): number {
  return (c * 9) / 5 + 32;
}

function msToMph(ms: number): number {
  return ms * 2.23694;
}

function qty(node: unknown, convert?: (value: number) => number): number | null {
  if (!node || typeof node !== "object") return null;
  const value = num((node as { value?: unknown }).value);
  if (value == null) return null;
  return convert ? convert(value) : value;
}

function emptySnap(): Snapshot {
  return {
    tempF: null,
    dewF: null,
    rh: null,
    feelsF: null,
    windMph: null,
    gustMph: null,
    windDir: null,
    pressureHpa: null,
    cape: null,
    cloud: null,
    code: null,
    text: null,
    rainIn: null,
  };
}

function sumWindow(times: number[], values: Array<number | null>, start: number, end: number): number {
  let total = 0;
  for (let i = 0; i < times.length; i++) {
    const value = values[i];
    if (times[i] >= start && times[i] < end && value != null) total += value;
  }
  return total;
}

function maxWindow(times: number[], values: Array<number | null>, start: number, end: number): number | null {
  let best: number | null = null;
  for (let i = 0; i < times.length; i++) {
    const value = values[i];
    if (times[i] >= start && times[i] < end && value != null) best = best == null ? value : Math.max(best, value);
  }
  return best;
}

function hourLabel(unix: number): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    timeZone: "America/Chicago",
  }).format(new Date(unix * 1000));
}

function dayLabel(unix: number): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "America/Chicago",
  }).format(new Date(unix * 1000));
}

type OmPayload = {
  current?: Record<string, number | string | null>;
  hourly?: Record<string, Array<number | null>>;
  daily?: Record<string, Array<number | string | null>>;
};

type EnsemblePayload = {
  daily?: Record<string, Array<number | null>>;
};

type UsgsPayload = {
  value?: {
    timeSeries?: Array<{
      sourceInfo?: { siteName?: string; siteCode?: Array<{ value?: string }> };
      variable?: { variableCode?: Array<{ value?: string }> };
      values?: Array<{ value?: Array<{ dateTime?: string; value?: string }> }>;
    }>;
  };
};

function readAlerts(payload: unknown, limit: number): AlertItem[] {
  const features = (payload as { features?: Array<{ properties?: Record<string, string | null> }> })?.features ?? [];
  const rank: Record<string, number> = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1 };
  return features
    .map((feature) => feature.properties ?? {})
    .filter((props) => props.event && props.event !== "Test")
    .sort((a, b) => (rank[b.severity ?? ""] ?? 0) - (rank[a.severity ?? ""] ?? 0))
    .slice(0, limit)
    .map((props) => ({
      event: props.event ?? "Alert",
      severity: props.severity ?? "Unknown",
      headline: props.headline ?? props.event ?? "",
      area: props.areaDesc ?? "",
      ends: props.ends ?? null,
    }));
}

function gaugeSeries(payload: UsgsPayload): GaugeReading[] {
  const bySite = new Map<string, GaugeReading & { cfsSamples: Array<{ t: number; v: number }> }>();
  for (const id of ALL_GAUGE_IDS) {
    bySite.set(id, {
      id,
      name: GAUGE_NAMES[id] ?? id,
      cfs: null,
      stageFt: null,
      time: null,
      ratio6h: null,
      jumpCfs: null,
      primary: false,
      cfsSamples: [],
    });
  }
  for (const series of payload.value?.timeSeries ?? []) {
    const id = series.sourceInfo?.siteCode?.[0]?.value ?? "";
    const row = bySite.get(id);
    if (!row) continue;
    if (series.sourceInfo?.siteName) row.name = series.sourceInfo.siteName;
    const code = series.variable?.variableCode?.[0]?.value;
    const samples = series.values?.[0]?.value ?? [];
    if (code === "00065") {
      const last = samples[samples.length - 1];
      row.stageFt = last ? num(Number(last.value)) : null;
    }
    if (code === "00060") {
      row.cfsSamples = samples
        .map((sample) => ({
          t: Date.parse(sample.dateTime ?? "") / 1000,
          v: Number(sample.value),
        }))
        .filter((sample) => Number.isFinite(sample.t) && Number.isFinite(sample.v));
      const last = row.cfsSamples[row.cfsSamples.length - 1];
      if (last) {
        row.cfs = last.v;
        row.time = new Date(last.t * 1000).toISOString();
        const target = last.t - 6 * 3600;
        let earlier = row.cfsSamples[0];
        let best = Infinity;
        for (const sample of row.cfsSamples) {
          const dist = Math.abs(sample.t - target);
          if (dist < best) {
            best = dist;
            earlier = sample;
          }
        }
        if (earlier && best < 3 * 3600 && earlier.v > 1) {
          row.ratio6h = last.v / earlier.v;
          row.jumpCfs = last.v - earlier.v;
        }
      }
    }
  }
  return [...bySite.values()].map(({ cfsSamples: _samples, ...gauge }) => gauge);
}

function memberBand(daily: Record<string, Array<number | null>> | undefined, prefix: string, index: number, p: number) {
  if (!daily) return null;
  const values: number[] = [];
  for (const [key, series] of Object.entries(daily)) {
    if (!key.startsWith(prefix)) continue;
    const value = series[index];
    if (typeof value === "number") values.push(value);
  }
  return percentile(values, p);
}

export async function loadDesk(placeId: string): Promise<Desk> {
  const place = placeById(placeId);
  if (!place) throw new Error("Unknown Texas place");
  const now = Math.floor(Date.now() / 1000);
  const omUrl = new URL("https://api.open-meteo.com/v1/forecast");
  omUrl.search = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "precipitation",
      "weather_code",
      "pressure_msl",
      "wind_speed_10m",
      "wind_gusts_10m",
      "wind_direction_10m",
      "cloud_cover",
      "dew_point_2m",
      "cape",
    ].join(","),
    hourly: [
      "temperature_2m",
      "precipitation_probability",
      "precipitation",
      "wind_speed_10m",
      "wind_gusts_10m",
      "relative_humidity_2m",
      "dew_point_2m",
      "cape",
      "weather_code",
    ].join(","),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_sum",
      "precipitation_probability_max",
      "wind_gusts_10m_max",
    ].join(","),
    past_days: "1",
    forecast_days: "10",
    temperature_unit: "fahrenheit",
    wind_speed_unit: "mph",
    precipitation_unit: "inch",
    timezone: "America/Chicago",
    timeformat: "unixtime",
  }).toString();

  const ensembleUrl = new URL("https://ensemble-api.open-meteo.com/v1/ensemble");
  ensembleUrl.search = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    daily: "temperature_2m_max,precipitation_sum",
    models: "gfs_seamless",
    forecast_days: "7",
    temperature_unit: "fahrenheit",
    precipitation_unit: "inch",
    timezone: "America/Chicago",
    timeformat: "unixtime",
  }).toString();

  const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${place.lat}&longitude=${place.lon}&daily=river_discharge&forecast_days=7&past_days=1`;
  const usgsUrl =
    "https://waterservices.usgs.gov/nwis/iv/?format=json&parameterCd=00060,00065&period=P1D&sites=" +
    ALL_GAUGE_IDS.join(",");

  const [point, om, ensemble, flood, usgs, spc1, spc2, spc3, alertsHere, alertsTx] = await Promise.all([
    grab<{ properties?: Record<string, unknown> }>(
      `https://api.weather.gov/points/${place.lat.toFixed(4)},${place.lon.toFixed(4)}`,
      NWS_HEADERS,
    ),
    grab<OmPayload>(omUrl.toString(), { "User-Agent": UA }),
    grab<EnsemblePayload>(ensembleUrl.toString(), { "User-Agent": UA }),
    grab<{ daily?: { time?: string[]; river_discharge?: Array<number | null> } }>(floodUrl, { "User-Agent": UA }),
    grab<UsgsPayload>(usgsUrl, { "User-Agent": UA, Accept: "application/json" }),
    grab<{ features?: SpcFeature[] }>("https://www.spc.noaa.gov/products/outlook/day1otlk_cat.nolyr.geojson", { "User-Agent": UA }),
    grab<{ features?: SpcFeature[] }>("https://www.spc.noaa.gov/products/outlook/day2otlk_cat.nolyr.geojson", { "User-Agent": UA }),
    grab<{ features?: SpcFeature[] }>("https://www.spc.noaa.gov/products/outlook/day3otlk_cat.nolyr.geojson", { "User-Agent": UA }),
    grab<unknown>(`https://api.weather.gov/alerts/active?point=${place.lat},${place.lon}`, NWS_HEADERS),
    grab<unknown>("https://api.weather.gov/alerts/active?area=TX", NWS_HEADERS),
  ]);

  const sources = [
    note("NWS point", point),
    note("Open-Meteo", om),
    note("GFS ensemble", ensemble),
    note("River model", flood),
    note("USGS gauges", usgs),
    note("SPC day 1", spc1),
    note("NWS alerts", alertsHere),
  ];

  let office: string | null = null;
  let forecastUrl: string | null = null;
  let obsUrl: string | null = null;
  let stationListUrl: string | null = null;
  if (point.ok) {
    const props = point.value.properties ?? {};
    office = typeof props.cwa === "string" ? props.cwa : null;
    forecastUrl = typeof props.forecast === "string" ? props.forecast : null;
    const stations = props.observationStations;
    if (typeof stations === "string") stationListUrl = stations;
    else if (Array.isArray(stations) && typeof stations[0] === "string") obsUrl = `${stations[0]}/observations/latest`;
  }

  const forecastPromise = forecastUrl
    ? grab<{ properties?: { periods?: Array<Record<string, unknown>> } }>(forecastUrl, NWS_HEADERS)
    : Promise.resolve({ ok: false as const, error: "no grid" });

  const observationPromise = (async () => {
    let latest = obsUrl;
    if (!latest && stationListUrl) {
      const list = await grab<{ features?: Array<{ id?: string }> }>(stationListUrl, NWS_HEADERS);
      const id = list.ok ? list.value.features?.[0]?.id : null;
      if (!list.ok) return { ok: false as const, error: list.error };
      if (!id) return { ok: false as const, error: "no station" };
      latest = `${id}/observations/latest`;
    }
    if (!latest) return { ok: false as const, error: "no station" };
    return grab<{ properties?: Record<string, unknown> }>(latest, NWS_HEADERS);
  })();

  const [forecast, observation] = await Promise.all([forecastPromise, observationPromise]);
  sources.push(note("NWS forecast", forecast), note("NWS observation", observation));

  const periods: OfficialPeriod[] = forecast.ok
    ? (forecast.value.properties?.periods ?? []).slice(0, 14).map((period) => ({
        name: String(period.name ?? ""),
        tempF: num(period.temperature),
        wind: String(period.windSpeed ?? ""),
        forecast: String(period.shortForecast ?? ""),
        pop: qty(period.probabilityOfPrecipitation),
        day: Boolean(period.isDaytime),
      }))
    : [];

  let observed: Snapshot | null = null;
  let station: string | null = null;
  if (observation.ok) {
    const props = observation.value.properties ?? {};
    const stationUrl = typeof props.station === "string" ? props.station : "";
    station = stationUrl.split("/").filter(Boolean).pop() ?? null;
    observed = {
      ...emptySnap(),
      tempF: qty(props.temperature, cToF),
      dewF: qty(props.dewpoint, cToF),
      rh: qty(props.relativeHumidity),
      feelsF: qty(props.heatIndex, cToF),
      windMph: qty(props.windSpeed, msToMph),
      gustMph: qty(props.windGust, msToMph),
      windDir: qty(props.windDirection),
      pressureHpa: qty(props.barometricPressure, (pa) => pa / 100),
      text: typeof props.textDescription === "string" ? props.textDescription : null,
    };
  }

  const model = emptySnap();
  const hours: Desk["hours"] = [];
  const days: ModelDay[] = [];
  let rain1h: number | null = null;
  let rain3h: number | null = null;
  let rain6h: number | null = null;
  let rain24h: number | null = null;
  let rainNext6h: number | null = null;
  let pop24: number | null = null;
  let maxCape = model.cape;
  let maxGust = model.gustMph;
  let maxTemp = model.tempF;
  let minTemp = model.tempF;
  let maxRh: number | null = null;

  if (om.ok) {
    const current = om.value.current ?? {};
    model.tempF = num(current.temperature_2m);
    model.dewF = num(current.dew_point_2m);
    model.rh = num(current.relative_humidity_2m);
    model.feelsF = num(current.apparent_temperature);
    model.windMph = num(current.wind_speed_10m);
    model.gustMph = num(current.wind_gusts_10m);
    model.windDir = num(current.wind_direction_10m);
    model.pressureHpa = num(current.pressure_msl);
    model.cape = num(current.cape);
    model.cloud = num(current.cloud_cover);
    model.code = num(current.weather_code);
    model.rainIn = num(current.precipitation);
    maxCape = model.cape;
    maxGust = model.gustMph;
    maxTemp = model.tempF;
    minTemp = model.tempF;

    const hourly = om.value.hourly ?? {};
    const times = (hourly.time ?? []).map((value) => num(value) ?? 0);
    const temps = (hourly.temperature_2m ?? []).map(num);
    const pops = (hourly.precipitation_probability ?? []).map(num);
    const rains = (hourly.precipitation ?? []).map(num);
    const gusts = (hourly.wind_gusts_10m ?? []).map(num);
    const capes = (hourly.cape ?? []).map(num);
    const rhs = (hourly.relative_humidity_2m ?? []).map(num);
    rain1h = sumWindow(times, rains, now - 3600, now + 1800);
    rain3h = sumWindow(times, rains, now - 3 * 3600, now + 1800);
    rain6h = sumWindow(times, rains, now - 6 * 3600, now + 1800);
    rain24h = sumWindow(times, rains, now - 24 * 3600, now + 1800);
    rainNext6h = sumWindow(times, rains, now, now + 6 * 3600);
    pop24 = maxWindow(times, pops, now, now + 24 * 3600);
    maxCape = maxWindow(times, capes, now, now + 24 * 3600) ?? maxCape;
    maxGust = maxWindow(times, gusts, now, now + 24 * 3600) ?? maxGust;
    maxTemp = maxWindow(times, temps, now, now + 24 * 3600) ?? maxTemp;
    const minAhead = times.reduce<number | null>((best, time, index) => {
      const value = temps[index];
      if (time < now || time > now + 24 * 3600 || value == null) return best;
      return best == null ? value : Math.min(best, value);
    }, null);
    minTemp = minAhead ?? minTemp;
    maxRh = maxWindow(times, rhs, now, now + 24 * 3600);

    for (let i = 0; i < times.length; i++) {
      if (times[i] < now - 1800 || hours.length >= 36) continue;
      hours.push({
        label: hourLabel(times[i]),
        tempF: temps[i],
        pop: pops[i],
        rainIn: rains[i],
      });
    }

    const daily = om.value.daily ?? {};
    const dayTimes = (daily.time ?? []).map((value) => num(value) ?? 0);
    const ensembleDaily = ensemble.ok ? ensemble.value.daily : undefined;
    const ensembleTimes = (ensembleDaily?.time ?? []).map((value) => num(value) ?? 0);
    dayTimes.forEach((time, index) => {
      if (time < now - 20 * 3600) return;
      const leadH = Math.max(0, (time - now) / 3600);
      const ensembleIndex = ensembleTimes.findIndex((stamp) => Math.abs(stamp - time) < 18 * 3600);
      const bandIndex = ensembleIndex >= 0 ? ensembleIndex : -1;
      days.push({
        label: dayLabel(time),
        highF: num(daily.temperature_2m_max?.[index]),
        lowF: num(daily.temperature_2m_min?.[index]),
        rainIn: num(daily.precipitation_sum?.[index]),
        pop: num(daily.precipitation_probability_max?.[index]),
        gustMph: num(daily.wind_gusts_10m_max?.[index]),
        highLow: bandIndex >= 0 ? memberBand(ensembleDaily, "temperature_2m_max_member", bandIndex, 0.1) : null,
        highHigh: bandIndex >= 0 ? memberBand(ensembleDaily, "temperature_2m_max_member", bandIndex, 0.9) : null,
        rainHigh: bandIndex >= 0 ? memberBand(ensembleDaily, "precipitation_sum_member", bandIndex, 0.9) : null,
        tempConfidence: guidanceConfidence(leadH, 0.85, "temperature"),
        stormConfidence: guidanceConfidence(leadH, ensemble.ok ? 0.7 : 0.45, "convective"),
      });
    });
  }

  const gauges = usgs.ok
    ? gaugeSeries(usgs.value).map((gauge) => ({ ...gauge, primary: place.gauges.includes(gauge.id) }))
    : [];
  const primary = gauges.filter((gauge) => gauge.primary && gauge.cfs != null);
  const hottestRiver = primary.sort((a, b) => (b.ratio6h ?? 1) - (a.ratio6h ?? 1))[0];

  const spc = {
    day1: spc1.ok ? spcAtPoint(spc1.value.features ?? [], place.lon, place.lat) : null,
    day2: spc2.ok ? spcAtPoint(spc2.value.features ?? [], place.lon, place.lat) : null,
    day3: spc3.ok ? spcAtPoint(spc3.value.features ?? [], place.lon, place.lat) : null,
  };

  const shared = {
    climate: place.climate,
    coastal: place.coastal,
    riverCfs: hottestRiver?.cfs ?? null,
    riverRatio6h: hottestRiver?.ratio6h ?? null,
  };
  const nowInput: HazardInput = {
    ...shared,
    leadHours: 0,
    tempF: observed?.tempF ?? model.tempF,
    dewF: observed?.dewF ?? model.dewF,
    rh: observed?.rh ?? model.rh,
    windMph: observed?.windMph ?? model.windMph,
    gustMph: observed?.gustMph ?? model.gustMph,
    pressureHpa: observed?.pressureHpa ?? model.pressureHpa,
    cape: model.cape,
    rain1h,
    rain3h,
    rain6h,
    rain24h,
    rainNext6h,
    pop: pop24,
    spc: spc.day1,
  };
  const nextInput: HazardInput = {
    ...shared,
    leadHours: 18,
    tempF: maxTemp,
    dewF: model.dewF,
    rh: maxRh ?? model.rh,
    windMph: model.windMph,
    gustMph: maxGust,
    pressureHpa: model.pressureHpa,
    cape: maxCape,
    rain1h: null,
    rain3h: null,
    rain6h: null,
    rain24h,
    rainNext6h,
    pop: pop24,
    spc: spc.day1,
  };
  const hazardsNow = buildHazards(nowInput);
  const hazardsNext = buildHazards(nextInput);

  const discharge = (flood.ok ? flood.value.daily?.time ?? [] : []).map((time, index) => ({
    label: time.slice(5),
    cfs: (() => {
      const cms = flood.ok ? flood.value.daily?.river_discharge?.[index] : null;
      return typeof cms === "number" ? cms * 35.3147 : null;
    })(),
  }));

  const pressure = observed?.pressureHpa ?? model.pressureHpa;
  const tempF = observed?.tempF ?? model.tempF;
  const dewF = observed?.dewF ?? model.dewF;

  return {
    place: {
      id: place.id,
      name: place.name,
      region: place.region,
      note: place.note,
      lat: place.lat,
      lon: place.lon,
      climate: place.climate,
      coastal: place.coastal,
    },
    generatedAt: new Date().toISOString(),
    office,
    station,
    observed,
    model,
    periods,
    days: days.slice(0, 8),
    hours,
    gauges: gauges
      .filter((gauge) => gauge.primary || gauge.cfs != null)
      .sort((a, b) => Number(b.primary) - Number(a.primary) || a.name.localeCompare(b.name)),
    alertsHere: alertsHere.ok ? readAlerts(alertsHere.value, 6) : [],
    alertsTexas: alertsTx.ok ? readAlerts(alertsTx.value, 8) : [],
    spc,
    discharge,
    hazardsNow,
    hazardsNext,
    banner: topSeverity([...hazardsNow, ...hazardsNext]),
    sources,
    scaleDemo: {
      pressureHpa: pressure,
      legacyBin: pressure == null ? null : legacyPressureBin(pressure, 10),
      fixedBin: pressure == null ? null : legacyPressureBin(pressure, 100),
      depressionF: tempF != null && dewF != null ? tempF - dewF : null,
      moisture: tempF != null && dewF != null ? moistureIndex(tempF, dewF) : null,
      legacyDry: legacyInstabilityTerm(98, 40),
      legacyHere: tempF != null && dewF != null ? legacyInstabilityTerm(tempF, dewF) : null,
    },
    register: architectureRegister({
      tempObs: observed?.tempF ?? null,
      tempModel: model.tempF,
      pressureObs: observed?.pressureHpa ?? null,
      pressureModel: model.pressureHpa,
    }),
  };
}

function note(id: string, result: Grab<unknown>): { id: string; ok: boolean; detail: string } {
  return result.ok ? { id, ok: true, detail: "Live" } : { id, ok: false, detail: result.error };
}

export type { Place };

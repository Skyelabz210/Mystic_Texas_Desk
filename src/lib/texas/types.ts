import type { Hazard, Severity } from "./physics";
import type { Climate } from "./places";
import type { RegisterRow } from "./register";

export type SourceNote = { id: string; ok: boolean; detail: string };

export type Snapshot = {
  tempF: number | null;
  dewF: number | null;
  rh: number | null;
  feelsF: number | null;
  windMph: number | null;
  gustMph: number | null;
  windDir: number | null;
  pressureHpa: number | null;
  cape: number | null;
  cloud: number | null;
  code: number | null;
  text: string | null;
  rainIn: number | null;
};

export type OfficialPeriod = {
  name: string;
  tempF: number | null;
  wind: string;
  forecast: string;
  pop: number | null;
  day: boolean;
};

export type ModelDay = {
  label: string;
  highF: number | null;
  lowF: number | null;
  rainIn: number | null;
  pop: number | null;
  gustMph: number | null;
  highLow: number | null;
  highHigh: number | null;
  rainHigh: number | null;
  tempConfidence: number;
  stormConfidence: number;
};

export type HourPoint = {
  label: string;
  tempF: number | null;
  pop: number | null;
  rainIn: number | null;
};

export type GaugeReading = {
  id: string;
  name: string;
  cfs: number | null;
  stageFt: number | null;
  time: string | null;
  ratio6h: number | null;
  jumpCfs: number | null;
  primary: boolean;
};

export type AlertItem = {
  event: string;
  severity: string;
  headline: string;
  area: string;
  ends: string | null;
};

export type Desk = {
  place: {
    id: string;
    name: string;
    region: string;
    note: string;
    lat: number;
    lon: number;
    climate: Climate;
    coastal: boolean;
  };
  generatedAt: string;
  office: string | null;
  station: string | null;
  observed: Snapshot | null;
  model: Snapshot;
  periods: OfficialPeriod[];
  days: ModelDay[];
  hours: HourPoint[];
  gauges: GaugeReading[];
  alertsHere: AlertItem[];
  alertsTexas: AlertItem[];
  spc: { day1: string | null; day2: string | null; day3: string | null };
  discharge: { label: string; cfs: number | null }[];
  hazardsNow: Hazard[];
  hazardsNext: Hazard[];
  banner: Severity;
  sources: SourceNote[];
  scaleDemo: {
    pressureHpa: number | null;
    legacyBin: number | null;
    fixedBin: number | null;
    depressionF: number | null;
    moisture: number | null;
    legacyDry: number;
    legacyHere: number | null;
  };
  register: RegisterRow[];
};

export type { Hazard, Severity };

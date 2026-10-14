export type Climate =
  | "hill"
  | "central"
  | "gulf"
  | "north"
  | "highplains"
  | "west"
  | "desert"
  | "east"
  | "valley";

export type Place = {
  id: string;
  name: string;
  region: string;
  note: string;
  lat: number;
  lon: number;
  climate: Climate;
  coastal: boolean;
  gauges: string[];
};

export const PLACES: Place[] = [
  {
    id: "hunt",
    name: "Hunt",
    region: "Hill Country",
    note: "North Fork Guadalupe, upstream of Kerrville",
    lat: 30.071,
    lon: -99.335,
    climate: "hill",
    coastal: false,
    gauges: ["08165300", "08166200", "08167000"],
  },
  {
    id: "kerrville",
    name: "Kerrville",
    region: "Hill Country",
    note: "Guadalupe River basin",
    lat: 30.047,
    lon: -99.14,
    climate: "hill",
    coastal: false,
    gauges: ["08166200", "08167000", "08167500"],
  },
  {
    id: "wimberley",
    name: "Wimberley",
    region: "Hill Country",
    note: "Blanco River",
    lat: 29.997,
    lon: -98.099,
    climate: "hill",
    coastal: false,
    gauges: ["08171000", "08153500"],
  },
  {
    id: "austin",
    name: "Austin",
    region: "Central Texas",
    note: "Colorado River and the Balcones Escarpment",
    lat: 30.267,
    lon: -97.743,
    climate: "central",
    coastal: false,
    gauges: ["08158000", "08153500", "08151500"],
  },
  {
    id: "san-antonio",
    name: "San Antonio",
    region: "South Central",
    note: "San Antonio River",
    lat: 29.424,
    lon: -98.494,
    climate: "central",
    coastal: false,
    gauges: ["08178050", "08171000"],
  },
  {
    id: "dallas",
    name: "Dallas",
    region: "North Texas",
    note: "Trinity River",
    lat: 32.777,
    lon: -96.797,
    climate: "north",
    coastal: false,
    gauges: ["08057000"],
  },
  {
    id: "tyler",
    name: "Tyler",
    region: "East Texas",
    note: "Piney Woods",
    lat: 32.351,
    lon: -95.301,
    climate: "east",
    coastal: false,
    gauges: [],
  },
  {
    id: "houston",
    name: "Houston",
    region: "Upper Texas Coast",
    note: "Buffalo Bayou and the ship channel",
    lat: 29.76,
    lon: -95.37,
    climate: "gulf",
    coastal: true,
    gauges: ["08074000"],
  },
  {
    id: "corpus",
    name: "Corpus Christi",
    region: "Coastal Bend",
    note: "Nueces basin and the open Gulf",
    lat: 27.801,
    lon: -97.396,
    climate: "gulf",
    coastal: true,
    gauges: ["08211200"],
  },
  {
    id: "brownsville",
    name: "Brownsville",
    region: "Rio Grande Valley",
    note: "Lower Valley and the floodway",
    lat: 25.901,
    lon: -97.497,
    climate: "valley",
    coastal: true,
    gauges: ["08470200"],
  },
  {
    id: "amarillo",
    name: "Amarillo",
    region: "Panhandle",
    note: "Canadian River and high plains",
    lat: 35.222,
    lon: -101.831,
    climate: "highplains",
    coastal: false,
    gauges: ["07227500"],
  },
  {
    id: "lubbock",
    name: "Lubbock",
    region: "South Plains",
    note: "Caprock and dryline country",
    lat: 33.578,
    lon: -101.855,
    climate: "highplains",
    coastal: false,
    gauges: [],
  },
  {
    id: "midland",
    name: "Midland",
    region: "Permian Basin",
    note: "West Texas desert margin",
    lat: 31.997,
    lon: -102.078,
    climate: "west",
    coastal: false,
    gauges: [],
  },
  {
    id: "el-paso",
    name: "El Paso",
    region: "Far West",
    note: "Rio Grande at the Franklin Mountains",
    lat: 31.761,
    lon: -106.485,
    climate: "desert",
    coastal: false,
    gauges: [],
  },
];

export const GAUGE_NAMES: Record<string, string> = {
  "08165300": "North Fork Guadalupe near Hunt",
  "08166200": "Guadalupe at Kerrville",
  "08167000": "Guadalupe at Comfort",
  "08167500": "Guadalupe near Spring Branch",
  "08171000": "Blanco at Wimberley",
  "08153500": "Pedernales near Johnson City",
  "08151500": "Llano at Llano",
  "08158000": "Colorado at Austin",
  "08178050": "San Antonio River at Mitchell St",
  "08057000": "Trinity at Dallas",
  "08074000": "Buffalo Bayou at Houston",
  "08211200": "Nueces at Bluntzer",
  "08470200": "North Floodway near Sebastian",
  "07227500": "Canadian near Amarillo",
};

export const ALL_GAUGE_IDS = Object.keys(GAUGE_NAMES);

export function placeById(id: string): Place | undefined {
  return PLACES.find((place) => place.id === id);
}

export const DEFAULT_PLACE_ID = "kerrville";

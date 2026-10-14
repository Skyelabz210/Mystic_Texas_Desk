import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { a as placeById, r as GAUGE_NAMES, t as ALL_GAUGE_IDS } from "./places-C3aUdc8E.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/desk.functions-3a_S2Yjo.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
function ringContains(ring, lon, lat) {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const xi = ring[i][0];
		const yi = ring[i][1];
		const xj = ring[j][0];
		const yj = ring[j][1];
		if (yi > lat !== yj > lat && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
	}
	return inside;
}
function polygonContains(polygon, lon, lat) {
	if (!polygon.length || !ringContains(polygon[0], lon, lat)) return false;
	for (let h = 1; h < polygon.length; h++) if (ringContains(polygon[h], lon, lat)) return false;
	return true;
}
function featureContains(geometry, lon, lat) {
	if (!geometry || typeof geometry !== "object") return false;
	const geo = geometry;
	if (geo.type === "Polygon" && Array.isArray(geo.coordinates)) return polygonContains(geo.coordinates, lon, lat);
	if (geo.type === "MultiPolygon" && Array.isArray(geo.coordinates)) return geo.coordinates.some((polygon) => polygonContains(polygon, lon, lat));
	return false;
}
/** Highest categorical risk whose polygon contains the point. */
function spcAtPoint(features, lon, lat) {
	let bestDn = -1;
	let label = null;
	for (const feature of features) {
		const dn = feature.properties?.DN ?? -1;
		if (dn > bestDn && featureContains(feature.geometry, lon, lat)) {
			bestDn = dn;
			label = feature.properties?.LABEL ?? null;
		}
	}
	return label;
}
function percentile(values, p) {
	const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
	if (!sorted.length) return null;
	const index = (sorted.length - 1) * p;
	const lo = Math.floor(index);
	const hi = Math.ceil(index);
	if (lo === hi) return sorted[lo];
	return sorted[lo] * (hi - index) + sorted[hi] * (index - lo);
}
var RANK = {
	none: 0,
	watch: 1,
	advisory: 2,
	warning: 3,
	emergency: 4
};
function maxSeverity(a, b) {
	return RANK[a] >= RANK[b] ? a : b;
}
function clamp(value, lo, hi) {
	return Math.min(hi, Math.max(lo, value));
}
function round2(value) {
	return Math.round(value * 100) / 100;
}
/** Rothfusz heat index. Returns null below 80°F, where the formula is not used. */
function heatIndexF(tempF, rh) {
	if (tempF < 80 || rh < 0) return null;
	const t = tempF;
	const r = rh;
	let hi = -42.379 + 2.04901523 * t + 10.14333127 * r - .22475541 * t * r - .00683783 * t * t - .05481717 * r * r + .00122874 * t * t * r + 85282e-8 * t * r * r - 199e-8 * t * t * r * r;
	if (r < 13 && t >= 80 && t <= 112) hi -= (13 - r) / 4 * Math.sqrt((17 - Math.abs(t - 95)) / 17);
	else if (r > 85 && t >= 80 && t <= 87) hi += (r - 85) / 10 * ((87 - t) / 5);
	return hi;
}
function windChillF(tempF, windMph) {
	if (tempF > 50 || windMph < 3) return null;
	return 35.74 + .6215 * tempF - 35.75 * Math.pow(windMph, .16) + .4275 * tempF * Math.pow(windMph, .16);
}
/**
* Live MYSTIC stored pressure as hPa×10, then SPANKY did `series//100 - 950`.
* Real Texas pressure (~1018 hPa) collapses to bin 0. ×100 does not.
*/
function legacyPressureBin(hpa, scale) {
	const scaled = Math.round(hpa * scale);
	const shifted = Math.trunc(scaled / 100) - 950;
	const bin = Math.trunc(shifted * 63 / 80);
	return Math.min(63, Math.max(0, bin));
}
/** 1 = saturated, 0 = very dry. Large dewpoint depression is NOT instability. */
function moistureIndex(tempF, dewF) {
	return round2(clamp(1 - (tempF - dewF) / 40, 0, 1));
}
/** Old weather.rs term: temp - dewpoint, so drier air scores as more unstable. */
function legacyInstabilityTerm(tempF, dewF) {
	return round2(tempF - dewF);
}
function guidanceConfidence(leadHours, completeness, kind) {
	const tau = kind === "temperature" ? 220 : kind === "hydro" ? 90 : 64;
	const cap = kind === "temperature" ? .9 : .82;
	return round2(clamp(cap * Math.exp(-Math.max(0, leadHours) / tau) * clamp(completeness, 0, 1), .1, cap));
}
var RAIN_CUTS = {
	hill: {
		h1: 1,
		h3: 1.75,
		h6: 2.5
	},
	central: {
		h1: 1.25,
		h3: 2.25,
		h6: 3.25
	},
	gulf: {
		h1: 1.5,
		h3: 2.75,
		h6: 4
	},
	north: {
		h1: 1.5,
		h3: 2.5,
		h6: 3.5
	},
	highplains: {
		h1: 1.25,
		h3: 2,
		h6: 2.75
	},
	west: {
		h1: .75,
		h3: 1.25,
		h6: 1.75
	},
	desert: {
		h1: .5,
		h3: 1,
		h6: 1.5
	},
	east: {
		h1: 1.75,
		h3: 3,
		h6: 4.5
	},
	valley: {
		h1: 1.5,
		h3: 2.5,
		h6: 4
	}
};
var SPC_SEVERITY = {
	HIGH: "emergency",
	MDT: "warning",
	ENH: "advisory",
	SLGT: "watch",
	MRGL: "watch",
	TSTM: "none"
};
function has(value) {
	return value != null && Number.isFinite(value);
}
function buildHazards(input) {
	const cuts = RAIN_CUTS[input.climate];
	const rainPresent = [
		input.rain1h,
		input.rain3h,
		input.rain6h,
		input.rainNext6h,
		input.pop
	].filter(has).length;
	const hydroConf = guidanceConfidence(input.leadHours, clamp(rainPresent / 3, rainPresent ? .4 : 0, 1), "hydro");
	let flood = "none";
	const floodDrivers = [];
	const rainNow = input.rain1h;
	const rain3 = input.rain3h;
	const rain6 = input.rain6h;
	const rainAhead = input.rainNext6h;
	if (has(rainNow) && rainNow >= cuts.h1) {
		flood = maxSeverity(flood, "warning");
		floodDrivers.push(`${rainNow.toFixed(2)} in over the last hour (local cut ${cuts.h1} in)`);
	} else if (has(rainNow) && rainNow >= cuts.h1 * .55) {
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
	} else if (has(rainAhead) && rainAhead >= cuts.h3 * .65 && (input.pop ?? 0) >= 50) {
		flood = maxSeverity(flood, "advisory");
		floodDrivers.push(`${rainAhead.toFixed(2)} in possible in 6 hours, ${Math.round(input.pop ?? 0)}% chance`);
	}
	if (has(input.riverCfs) && has(input.riverRatio6h) && input.riverRatio6h >= 2.5) {
		const earlier = input.riverCfs / input.riverRatio6h;
		const jump = input.riverCfs - earlier;
		const hillJump = input.climate === "hill" && jump >= 400;
		if (jump >= 2e3 || hillJump && input.riverRatio6h >= 4) {
			flood = maxSeverity(flood, "warning");
			floodDrivers.push(`Gauge up ${Math.round(jump)} cfs in about 6 hours`);
		} else if (jump >= 200) {
			flood = maxSeverity(flood, "watch");
			floodDrivers.push(`Gauge rising ${Math.round(jump)} cfs in about 6 hours`);
		}
	}
	if (floodDrivers.length === 0) floodDrivers.push("No short-fuse rain or gauge jump above the Texas cuts");
	const stormConf = guidanceConfidence(input.leadHours, (has(input.cape) ? .45 : 0) + (has(input.dewF) && has(input.tempF) ? .25 : 0) + (input.spc ? .3 : 0), "convective");
	let severe = "none";
	const severeDrivers = [];
	if (input.spc && input.spc in SPC_SEVERITY) {
		severe = SPC_SEVERITY[input.spc];
		severeDrivers.push(`SPC categorical ${input.spc}`);
	} else severeDrivers.push("Outside the posted SPC risk areas, or outlook unavailable");
	const moist = has(input.tempF) && has(input.dewF) ? moistureIndex(input.tempF, input.dewF) : null;
	const capeN = has(input.cape) ? clamp(input.cape / 2500, 0, 1) : null;
	if (moist != null && capeN != null && moist >= .55 && capeN >= .6) {
		severe = maxSeverity(severe, capeN >= .85 && moist >= .7 ? "warning" : "advisory");
		severeDrivers.push(`CAPE ${Math.round(input.cape ?? 0)} J/kg with dewpoint depression ${has(input.tempF) && has(input.dewF) ? Math.round(input.tempF - input.dewF) : "—"}°F`);
	} else if (moist != null && moist < .3) severeDrivers.push("Dry air (large dewpoint depression) is not treated as instability");
	const heatConf = guidanceConfidence(input.leadHours, has(input.tempF) && has(input.rh) ? 1 : has(input.tempF) ? .6 : 0, "temperature");
	let heat = "none";
	const heatDrivers = [];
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
	const fireConf = guidanceConfidence(input.leadHours, has(input.rh) && has(input.windMph) ? .9 : .3, "convective");
	let fire = "none";
	const fireDrivers = [];
	const dryHours = !has(input.rain24h) || input.rain24h < .05;
	if (has(input.rh) && has(input.windMph) && has(input.tempF) && dryHours) {
		fireDrivers.push(`${Math.round(input.rh)}% humidity, wind ${Math.round(input.windMph)} mph`);
		if (input.rh <= 15 && input.windMph >= 25 && input.tempF >= 85) fire = "emergency";
		else if (input.rh <= 20 && input.windMph >= 20 && input.tempF >= 80) fire = "warning";
		else if (input.rh <= 30 && input.windMph >= 15 && input.tempF >= 75) fire = "advisory";
		else fireDrivers[0] = "Humidity and wind are below fire-weather cuts";
	} else if (!dryHours) fireDrivers.push("Recent rain lowers fire-weather concern");
	else fireDrivers.push("Need humidity and wind to score fire weather");
	const freezeConf = guidanceConfidence(input.leadHours, has(input.tempF) ? 1 : 0, "temperature");
	let freeze = "none";
	const freezeDrivers = [];
	if (has(input.tempF)) {
		const chill = has(input.windMph) ? windChillF(input.tempF, input.windMph) : null;
		if (input.tempF <= 20) freeze = "emergency";
		else if (input.tempF <= 28) freeze = "warning";
		else if (input.tempF <= 32) freeze = "watch";
		if (chill != null && chill <= 0) freeze = maxSeverity(freeze, "warning");
		else if (chill != null && chill <= 15) freeze = maxSeverity(freeze, "watch");
		freezeDrivers.push(chill != null ? `${Math.round(input.tempF)}°F, wind chill ${Math.round(chill)}°F` : `${Math.round(input.tempF)}°F`);
	} else freezeDrivers.push("No temperature");
	const windConf = guidanceConfidence(input.leadHours, has(input.gustMph) || has(input.windMph) ? 1 : 0, "convective");
	let wind = "none";
	const windDrivers = [];
	const gust = input.gustMph ?? input.windMph;
	if (has(gust)) {
		if (gust >= 58) wind = "warning";
		else if (gust >= 40) wind = "advisory";
		else if (gust >= 30) wind = "watch";
		windDrivers.push(`Gust ${Math.round(gust)} mph`);
		if (input.coastal && has(input.pressureHpa) && input.pressureHpa < 1e3 && gust >= 35) {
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
			drivers: floodDrivers
		},
		{
			id: "severe",
			title: "Severe storms",
			severity: severe,
			confidence: stormConf,
			summary: severe === "none" ? "No severe signal" : "SPC outlook or moist, unstable air",
			drivers: severeDrivers
		},
		{
			id: "heat",
			title: "Heat",
			severity: heat,
			confidence: heatConf,
			summary: heat === "none" ? "No heat headline" : "Heat index or air temperature is elevated",
			drivers: heatDrivers
		},
		{
			id: "fire",
			title: "Fire weather",
			severity: fire,
			confidence: fireConf,
			summary: fire === "none" ? "No fire-weather headline" : "Hot, dry, and windy",
			drivers: fireDrivers
		},
		{
			id: "freeze",
			title: "Freeze",
			severity: freeze,
			confidence: freezeConf,
			summary: freeze === "none" ? "Above freezing" : "At or below freezing, or a hard wind chill",
			drivers: freezeDrivers
		},
		{
			id: "wind",
			title: "Wind",
			severity: wind,
			confidence: windConf,
			summary: wind === "none" ? "Winds below advisory" : "Gusts high enough to matter",
			drivers: windDrivers
		}
	];
}
function topSeverity(hazards) {
	return hazards.reduce((best, hazard) => maxSeverity(best, hazard.severity), "none");
}
function gcd(a, b) {
	let x = Math.abs(a);
	let y = Math.abs(b);
	while (y !== 0) {
		const next = x % y;
		x = y;
		y = next;
	}
	return x;
}
function totient(n) {
	let result = n;
	let x = n;
	for (let p = 2; p * p <= x; p += 1) {
		if (x % p !== 0) continue;
		while (x % p === 0) x = Math.trunc(x / p);
		result -= Math.trunc(result / p);
	}
	if (x > 1) result -= Math.trunc(result / x);
	return result;
}
function multiplicativeOrder(base, modulus) {
	if (gcd(base, modulus) !== 1) return -1;
	let acc = base % modulus;
	let order = 1;
	while (acc !== 1) {
		acc = acc * base % modulus;
		order += 1;
		if (order > modulus) return -1;
	}
	return order;
}
function lcm(a, b) {
	return Math.trunc(a / gcd(a, b) * b);
}
var PRIMES_6 = [
	2,
	3,
	5,
	7,
	11,
	13
];
var PRIMORIAL_6 = PRIMES_6.reduce((product, prime) => product * prime, 1);
function unitsModulo(modulus) {
	const units = [];
	for (let residue = 0; residue < modulus; residue += 1) if (gcd(residue, modulus) === 1) units.push(residue);
	return units;
}
/** Coprime r mod 210 whose partner r+2 shares a factor with 210, so no large twin can sit there. */
function blockedTwinChannels(modulus = 210) {
	return unitsModulo(modulus).filter((residue) => gcd(residue + 2, modulus) !== 1);
}
function percentTenths(numerator, denominator) {
	const tenths = Math.round(numerator * 1e3 / denominator);
	return `${Math.trunc(tenths / 10)}.${tenths % 10}%`;
}
function signed(value, digits = 0) {
	const factor = 10 ** digits;
	const rounded = Math.round(value * factor) / factor;
	const text = digits === 0 ? String(Math.trunc(rounded)) : rounded.toFixed(digits);
	return rounded > 0 ? `+${text}` : text;
}
function architectureRegister(input) {
	const channels210 = totient(210);
	const channels30030 = totient(PRIMORIAL_6);
	const blocked = blockedTwinChannels();
	const named = [
		19,
		43,
		163,
		187,
		199
	];
	const namedBlocked = named.filter((residue) => blocked.includes(residue));
	const order7 = multiplicativeOrder(4, 7);
	const order11 = multiplicativeOrder(4, 11);
	const order13 = multiplicativeOrder(4, 13);
	const cycle = lcm(lcm(order7, order11), order13);
	const parking = [
		210,
		330,
		462,
		770,
		1155,
		2310
	].map(totient);
	let residual = "Temperature was missing on one side, so this hour’s residual is not scored.";
	if (input.tempObs != null && input.tempModel != null) {
		const tempGap = input.tempObs - input.tempModel;
		const pressure = input.pressureObs != null && input.pressureModel != null ? ` Pressure residual ${signed(input.pressureObs - input.pressureModel, 1)} hPa.` : "";
		residual = `Observation minus model is ${signed(tempGap, 0)}°F.${pressure} Both numbers can be stored as integers. The gap stays. That gap is model error, not a winding register.`;
	}
	return [
		{
			id: "residual",
			verdict: "fails",
			title: "An exact integer is not the observation",
			detail: residual
		},
		{
			id: "primorial",
			verdict: "unused",
			title: "30,030 is the smallest six-prime product",
			detail: `${PRIMES_6.join("×")} = ${PRIMORIAL_6.toLocaleString("en-US")}. Swapping 13 for any larger prime increases it. That minimizer is real. It is not a weather constant, so the forecast is not binned on it.`
		},
		{
			id: "density",
			verdict: "fails",
			title: "Coprime density does not rise when 11 and 13 are added",
			detail: `φ(210) = ${channels210}, so ${channels210}/210 = ${percentTenths(channels210, 210)}, not 45.7%. The 45.7% figure drops the factor from the prime 2. φ(30,030) = ${channels30030.toLocaleString("en-US")}, which is ${percentTenths(channels30030, PRIMORIAL_6)}. More channels, lower density.`
		},
		{
			id: "parking",
			verdict: "unused",
			title: "The parking-family totients match the table",
			detail: `Moduli 210, 330, 462, 770, 1155, and 2310 have ${parking.join(", ")} units. Those counts hold. The twin-pair counts beside them were not re-derived and are not used.`
		},
		{
			id: "twins",
			verdict: "fails",
			title: "There are not exactly five empty twin channels",
			detail: `Of ${channels210} units mod 210, ${blocked.length} have a partner sharing a factor with 210, so no large twin sits there. The named residues ${named.join(", ")} are ${namedBlocked.length} of that set, not the whole set.`
		},
		{
			id: "grid",
			verdict: "unused",
			title: "The 11×13 grid arithmetic is ordinary",
			detail: "143 cells, 23 on an axis, 120 interior. The only primes on an axis are 11 and 13, because any larger multiple of either is composite. That is the definition of a prime, not a new sieve."
		},
		{
			id: "clocks",
			verdict: "unused",
			title: "Three clocks stay three clocks",
			detail: `ord₇(4) = ${order7}, ord₁₁(4) = ${order11}, ord₁₃(4) = ${order13}, and their least common multiple is ${cycle}. That is the order of multiplication by 4. It is not the Saros. 223 and 242 = 2×11² are coprime, and their product is ${53966 .toLocaleString("en-US")}. The 36/37 anchor is one subtraction because 36 ≡ −1 (mod 37). None of these is a forecast period.`
		},
		{
			id: "subcritical",
			verdict: "fails",
			title: "Degree 2 < 3 does not stabilize Navier–Stokes",
			detail: "A degree-2 polynomial on a finite field has at most two fixed points, unless it is already the identity shift. That says nothing about 3D vorticity. The papers leave the continuum limit open and then call the equations stabilized. This desk does not."
		},
		{
			id: "liouville",
			verdict: "fails",
			title: "A reversible step is not a skill score",
			detail: "A residue update with one preimage has shadow entropy 0. Nearby exact states can still diverge. The atmosphere is heated, cooled, and rained on; Liouville’s theorem for a closed Hamiltonian fluid does not apply, and it does not cancel the residual above."
		},
		{
			id: "tautology",
			verdict: "fails",
			title: "A 100% modular check is not a forecast",
			detail: "Exhaustive tests of inverses and lane updates score 100% because they are identities on a finite ring. They are kept out of the hazard score."
		}
	];
}
var UA = "MYSTIC Texas Desk (founder@hackfate.us)";
var NWS_HEADERS = {
	Accept: "application/geo+json, application/ld+json;q=0.9",
	"User-Agent": UA
};
async function getJson(url, headers) {
	const response = await fetch(url, {
		headers,
		signal: AbortSignal.timeout(12e3)
	});
	if (!response.ok) throw new Error(`${response.status} ${new URL(url).host}`);
	return await response.json();
}
async function grab(url, headers) {
	try {
		return {
			ok: true,
			value: await getJson(url, headers)
		};
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : "unavailable"
		};
	}
}
function num(value) {
	return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function cToF(c) {
	return c * 9 / 5 + 32;
}
function msToMph(ms) {
	return ms * 2.23694;
}
function qty(node, convert) {
	if (!node || typeof node !== "object") return null;
	const value = num(node.value);
	if (value == null) return null;
	return convert ? convert(value) : value;
}
function emptySnap() {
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
		rainIn: null
	};
}
function sumWindow(times, values, start, end) {
	let total = 0;
	for (let i = 0; i < times.length; i++) {
		const value = values[i];
		if (times[i] >= start && times[i] < end && value != null) total += value;
	}
	return total;
}
function maxWindow(times, values, start, end) {
	let best = null;
	for (let i = 0; i < times.length; i++) {
		const value = values[i];
		if (times[i] >= start && times[i] < end && value != null) best = best == null ? value : Math.max(best, value);
	}
	return best;
}
function hourLabel(unix) {
	return new Intl.DateTimeFormat("en-US", {
		hour: "numeric",
		timeZone: "America/Chicago"
	}).format(/* @__PURE__ */ new Date(unix * 1e3));
}
function dayLabel(unix) {
	return new Intl.DateTimeFormat("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
		timeZone: "America/Chicago"
	}).format(/* @__PURE__ */ new Date(unix * 1e3));
}
function readAlerts(payload, limit) {
	const features = payload?.features ?? [];
	const rank = {
		Extreme: 4,
		Severe: 3,
		Moderate: 2,
		Minor: 1
	};
	return features.map((feature) => feature.properties ?? {}).filter((props) => props.event && props.event !== "Test").sort((a, b) => (rank[b.severity ?? ""] ?? 0) - (rank[a.severity ?? ""] ?? 0)).slice(0, limit).map((props) => ({
		event: props.event ?? "Alert",
		severity: props.severity ?? "Unknown",
		headline: props.headline ?? props.event ?? "",
		area: props.areaDesc ?? "",
		ends: props.ends ?? null
	}));
}
function gaugeSeries(payload) {
	const bySite = /* @__PURE__ */ new Map();
	for (const id of ALL_GAUGE_IDS) bySite.set(id, {
		id,
		name: GAUGE_NAMES[id] ?? id,
		cfs: null,
		stageFt: null,
		time: null,
		ratio6h: null,
		jumpCfs: null,
		primary: false,
		cfsSamples: []
	});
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
			row.cfsSamples = samples.map((sample) => ({
				t: Date.parse(sample.dateTime ?? "") / 1e3,
				v: Number(sample.value)
			})).filter((sample) => Number.isFinite(sample.t) && Number.isFinite(sample.v));
			const last = row.cfsSamples[row.cfsSamples.length - 1];
			if (last) {
				row.cfs = last.v;
				row.time = (/* @__PURE__ */ new Date(last.t * 1e3)).toISOString();
				const target = last.t - 21600;
				let earlier = row.cfsSamples[0];
				let best = Infinity;
				for (const sample of row.cfsSamples) {
					const dist = Math.abs(sample.t - target);
					if (dist < best) {
						best = dist;
						earlier = sample;
					}
				}
				if (earlier && best < 10800 && earlier.v > 1) {
					row.ratio6h = last.v / earlier.v;
					row.jumpCfs = last.v - earlier.v;
				}
			}
		}
	}
	return [...bySite.values()].map(({ cfsSamples: _samples, ...gauge }) => gauge);
}
function memberBand(daily, prefix, index, p) {
	if (!daily) return null;
	const values = [];
	for (const [key, series] of Object.entries(daily)) {
		if (!key.startsWith(prefix)) continue;
		const value = series[index];
		if (typeof value === "number") values.push(value);
	}
	return percentile(values, p);
}
async function loadDesk(placeId) {
	const place = placeById(placeId);
	if (!place) throw new Error("Unknown Texas place");
	const now = Math.floor(Date.now() / 1e3);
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
			"cape"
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
			"weather_code"
		].join(","),
		daily: [
			"weather_code",
			"temperature_2m_max",
			"temperature_2m_min",
			"precipitation_sum",
			"precipitation_probability_max",
			"wind_gusts_10m_max"
		].join(","),
		past_days: "1",
		forecast_days: "10",
		temperature_unit: "fahrenheit",
		wind_speed_unit: "mph",
		precipitation_unit: "inch",
		timezone: "America/Chicago",
		timeformat: "unixtime"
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
		timeformat: "unixtime"
	}).toString();
	const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${place.lat}&longitude=${place.lon}&daily=river_discharge&forecast_days=7&past_days=1`;
	const usgsUrl = "https://waterservices.usgs.gov/nwis/iv/?format=json&parameterCd=00060,00065&period=P1D&sites=" + ALL_GAUGE_IDS.join(",");
	const [point, om, ensemble, flood, usgs, spc1, spc2, spc3, alertsHere, alertsTx] = await Promise.all([
		grab(`https://api.weather.gov/points/${place.lat.toFixed(4)},${place.lon.toFixed(4)}`, NWS_HEADERS),
		grab(omUrl.toString(), { "User-Agent": UA }),
		grab(ensembleUrl.toString(), { "User-Agent": UA }),
		grab(floodUrl, { "User-Agent": UA }),
		grab(usgsUrl, {
			"User-Agent": UA,
			Accept: "application/json"
		}),
		grab("https://www.spc.noaa.gov/products/outlook/day1otlk_cat.nolyr.geojson", { "User-Agent": UA }),
		grab("https://www.spc.noaa.gov/products/outlook/day2otlk_cat.nolyr.geojson", { "User-Agent": UA }),
		grab("https://www.spc.noaa.gov/products/outlook/day3otlk_cat.nolyr.geojson", { "User-Agent": UA }),
		grab(`https://api.weather.gov/alerts/active?point=${place.lat},${place.lon}`, NWS_HEADERS),
		grab("https://api.weather.gov/alerts/active?area=TX", NWS_HEADERS)
	]);
	const sources = [
		note("NWS point", point),
		note("Open-Meteo", om),
		note("GFS ensemble", ensemble),
		note("River model", flood),
		note("USGS gauges", usgs),
		note("SPC day 1", spc1),
		note("NWS alerts", alertsHere)
	];
	let office = null;
	let forecastUrl = null;
	let obsUrl = null;
	let stationListUrl = null;
	if (point.ok) {
		const props = point.value.properties ?? {};
		office = typeof props.cwa === "string" ? props.cwa : null;
		forecastUrl = typeof props.forecast === "string" ? props.forecast : null;
		const stations = props.observationStations;
		if (typeof stations === "string") stationListUrl = stations;
		else if (Array.isArray(stations) && typeof stations[0] === "string") obsUrl = `${stations[0]}/observations/latest`;
	}
	const forecastPromise = forecastUrl ? grab(forecastUrl, NWS_HEADERS) : Promise.resolve({
		ok: false,
		error: "no grid"
	});
	const observationPromise = (async () => {
		let latest = obsUrl;
		if (!latest && stationListUrl) {
			const list = await grab(stationListUrl, NWS_HEADERS);
			const id = list.ok ? list.value.features?.[0]?.id : null;
			if (!list.ok) return {
				ok: false,
				error: list.error
			};
			if (!id) return {
				ok: false,
				error: "no station"
			};
			latest = `${id}/observations/latest`;
		}
		if (!latest) return {
			ok: false,
			error: "no station"
		};
		return grab(latest, NWS_HEADERS);
	})();
	const [forecast, observation] = await Promise.all([forecastPromise, observationPromise]);
	sources.push(note("NWS forecast", forecast), note("NWS observation", observation));
	const periods = forecast.ok ? (forecast.value.properties?.periods ?? []).slice(0, 14).map((period) => ({
		name: String(period.name ?? ""),
		tempF: num(period.temperature),
		wind: String(period.windSpeed ?? ""),
		forecast: String(period.shortForecast ?? ""),
		pop: qty(period.probabilityOfPrecipitation),
		day: Boolean(period.isDaytime)
	})) : [];
	let observed = null;
	let station = null;
	if (observation.ok) {
		const props = observation.value.properties ?? {};
		station = (typeof props.station === "string" ? props.station : "").split("/").filter(Boolean).pop() ?? null;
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
			text: typeof props.textDescription === "string" ? props.textDescription : null
		};
	}
	const model = emptySnap();
	const hours = [];
	const days = [];
	let rain1h = null;
	let rain3h = null;
	let rain6h = null;
	let rain24h = null;
	let rainNext6h = null;
	let pop24 = null;
	let maxCape = model.cape;
	let maxGust = model.gustMph;
	let maxTemp = model.tempF;
	let minTemp = model.tempF;
	let maxRh = null;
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
		rain3h = sumWindow(times, rains, now - 10800, now + 1800);
		rain6h = sumWindow(times, rains, now - 21600, now + 1800);
		rain24h = sumWindow(times, rains, now - 86400, now + 1800);
		rainNext6h = sumWindow(times, rains, now, now + 21600);
		pop24 = maxWindow(times, pops, now, now + 86400);
		maxCape = maxWindow(times, capes, now, now + 86400) ?? maxCape;
		maxGust = maxWindow(times, gusts, now, now + 86400) ?? maxGust;
		maxTemp = maxWindow(times, temps, now, now + 86400) ?? maxTemp;
		minTemp = times.reduce((best, time, index) => {
			const value = temps[index];
			if (time < now || time > now + 86400 || value == null) return best;
			return best == null ? value : Math.min(best, value);
		}, null) ?? minTemp;
		maxRh = maxWindow(times, rhs, now, now + 86400);
		for (let i = 0; i < times.length; i++) {
			if (times[i] < now - 1800 || hours.length >= 36) continue;
			hours.push({
				label: hourLabel(times[i]),
				tempF: temps[i],
				pop: pops[i],
				rainIn: rains[i]
			});
		}
		const daily = om.value.daily ?? {};
		const dayTimes = (daily.time ?? []).map((value) => num(value) ?? 0);
		const ensembleDaily = ensemble.ok ? ensemble.value.daily : void 0;
		const ensembleTimes = (ensembleDaily?.time ?? []).map((value) => num(value) ?? 0);
		dayTimes.forEach((time, index) => {
			if (time < now - 72e3) return;
			const leadH = Math.max(0, (time - now) / 3600);
			const ensembleIndex = ensembleTimes.findIndex((stamp) => Math.abs(stamp - time) < 64800);
			const bandIndex = ensembleIndex >= 0 ? ensembleIndex : -1;
			days.push({
				label: dayLabel(time),
				highF: num(daily.temperature_2m_max?.[index]),
				lowF: num(daily.temperature_2m_min?.[index]),
				rainIn: num(daily.precipitation_sum?.[index]),
				pop: num(daily.precipitation_probability_max?.[index]),
				gustMph: num(daily.wind_gusts_10m_max?.[index]),
				highLow: bandIndex >= 0 ? memberBand(ensembleDaily, "temperature_2m_max_member", bandIndex, .1) : null,
				highHigh: bandIndex >= 0 ? memberBand(ensembleDaily, "temperature_2m_max_member", bandIndex, .9) : null,
				rainHigh: bandIndex >= 0 ? memberBand(ensembleDaily, "precipitation_sum_member", bandIndex, .9) : null,
				tempConfidence: guidanceConfidence(leadH, .85, "temperature"),
				stormConfidence: guidanceConfidence(leadH, ensemble.ok ? .7 : .45, "convective")
			});
		});
	}
	const gauges = usgs.ok ? gaugeSeries(usgs.value).map((gauge) => ({
		...gauge,
		primary: place.gauges.includes(gauge.id)
	})) : [];
	const hottestRiver = gauges.filter((gauge) => gauge.primary && gauge.cfs != null).sort((a, b) => (b.ratio6h ?? 1) - (a.ratio6h ?? 1))[0];
	const spc = {
		day1: spc1.ok ? spcAtPoint(spc1.value.features ?? [], place.lon, place.lat) : null,
		day2: spc2.ok ? spcAtPoint(spc2.value.features ?? [], place.lon, place.lat) : null,
		day3: spc3.ok ? spcAtPoint(spc3.value.features ?? [], place.lon, place.lat) : null
	};
	const shared = {
		climate: place.climate,
		coastal: place.coastal,
		riverCfs: hottestRiver?.cfs ?? null,
		riverRatio6h: hottestRiver?.ratio6h ?? null
	};
	const nowInput = {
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
		spc: spc.day1
	};
	const nextInput = {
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
		spc: spc.day1
	};
	const hazardsNow = buildHazards(nowInput);
	const hazardsNext = buildHazards(nextInput);
	const discharge = (flood.ok ? flood.value.daily?.time ?? [] : []).map((time, index) => ({
		label: time.slice(5),
		cfs: (() => {
			const cms = flood.ok ? flood.value.daily?.river_discharge?.[index] : null;
			return typeof cms === "number" ? cms * 35.3147 : null;
		})()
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
			coastal: place.coastal
		},
		generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
		office,
		station,
		observed,
		model,
		periods,
		days: days.slice(0, 8),
		hours,
		gauges: gauges.filter((gauge) => gauge.primary || gauge.cfs != null).sort((a, b) => Number(b.primary) - Number(a.primary) || a.name.localeCompare(b.name)),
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
			legacyHere: tempF != null && dewF != null ? legacyInstabilityTerm(tempF, dewF) : null
		},
		register: architectureRegister({
			tempObs: observed?.tempF ?? null,
			tempModel: model.tempF,
			pressureObs: observed?.pressureHpa ?? null,
			pressureModel: model.pressureHpa
		})
	};
}
function note(id, result) {
	return result.ok ? {
		id,
		ok: true,
		detail: "Live"
	} : {
		id,
		ok: false,
		detail: result.error
	};
}
var getTexasDesk_createServerFn_handler = createServerRpc({
	id: "ef148ef30bd3f0e4a1cdf76d7f70873ee076a361d6d2525e93980d06bc42b98e",
	name: "getTexasDesk",
	filename: "src/lib/texas/desk.functions.ts"
}, (opts) => getTexasDesk.__executeServer(opts));
var getTexasDesk = createServerFn({ method: "GET" }).validator((input) => {
	if (!input || typeof input.placeId !== "string" || !input.placeId) throw new Error("Choose a Texas place.");
	return { placeId: input.placeId };
}).handler(getTexasDesk_createServerFn_handler, async ({ data }) => loadDesk(data.placeId));
//#endregion
export { getTexasDesk_createServerFn_handler };

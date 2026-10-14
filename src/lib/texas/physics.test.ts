import assert from "node:assert/strict";
import {
  buildHazards,
  guidanceConfidence,
  heatIndexF,
  legacyHumidityBin,
  legacyInstabilityTerm,
  legacyPressureBin,
  moistureIndex,
} from "./physics.ts";

const base = {
  climate: "hill" as const,
  coastal: false,
  leadHours: 0,
  tempF: 78,
  dewF: 70,
  rh: 76,
  windMph: 8,
  gustMph: 12,
  pressureHpa: 1016,
  cape: 200,
  rain1h: 0,
  rain3h: 0,
  rain6h: 0,
  rain24h: 0.1,
  rainNext6h: 0,
  pop: 10,
  spc: null,
  riverCfs: 80,
  riverRatio6h: 1,
};

assert.equal(legacyPressureBin(1018.3, 10), 0);
assert.ok(legacyPressureBin(1018.3, 100) > 40);

assert.equal(legacyHumidityBin(65), 0);
assert.equal(legacyHumidityBin(100), 0);
assert.ok(legacyHumidityBin(6500) > 30);

const moist = moistureIndex(90, 76);
const dry = moistureIndex(98, 40);
assert.ok(moist > 0.6);
assert.ok(dry < 0.2);
assert.ok(legacyInstabilityTerm(98, 40) > legacyInstabilityTerm(90, 76));

const now = guidanceConfidence(0, 1, "temperature");
const week = guidanceConfidence(168, 1, "temperature");
assert.ok(now > week);
assert.ok(now <= 0.9);
assert.ok(guidanceConfidence(0, 1, "convective") <= 0.82);

const flood = buildHazards({ ...base, rain1h: 1.2 });
assert.equal(flood.find((h) => h.id === "flood")?.severity, "warning");

const quiet = buildHazards(base);
assert.equal(quiet.find((h) => h.id === "flood")?.severity, "none");

const dryStorm = buildHazards({
  ...base,
  climate: "west",
  tempF: 98,
  dewF: 40,
  rh: 14,
  cape: 0,
  spc: null,
});
assert.equal(dryStorm.find((h) => h.id === "severe")?.severity, "none");

const gulfStorm = buildHazards({
  ...base,
  climate: "gulf",
  tempF: 90,
  dewF: 76,
  rh: 68,
  cape: 2200,
});
const gulfSev = gulfStorm.find((h) => h.id === "severe")?.severity;
assert.ok(gulfSev === "advisory" || gulfSev === "warning");

const ahead = buildHazards({ ...base, rain1h: 0, rainNext6h: 2.6, pop: 70 });
assert.notEqual(ahead.find((h) => h.id === "flood")?.severity, "none");
assert.notEqual(
  ahead.find((h) => h.id === "flood")?.severity,
  quiet.find((h) => h.id === "flood")?.severity,
);

const plainsFire = buildHazards({
  ...base,
  climate: "highplains",
  tempF: 96,
  dewF: 35,
  rh: 12,
  windMph: 28,
  gustMph: 36,
  rain24h: 0,
  cape: 0,
});
assert.equal(plainsFire.find((h) => h.id === "fire")?.severity, "emergency");

assert.equal(buildHazards({ ...base, tempF: 27, rh: 70 }).find((h) => h.id === "freeze")?.severity, "warning");

const hi = heatIndexF(94, 60);
assert.ok(hi != null && hi > 100);

console.log("texas physics ok");

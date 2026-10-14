import assert from "node:assert/strict";
import { integrateAtmosphere, kElim, MODULUS, ORDER_30, residues } from "./cram.ts";

assert.equal(ORDER_30, 30);
assert.equal(MODULUS, 9699690);
assert.equal(kElim(13 * 40 + 5, 13, 37), 40 % 37);
assert.deepEqual(residues(13 * 4 + 5)[5], 5);

const started = Date.now();
const run = integrateAtmosphere({
  lat: 30.05,
  lon: -99.14,
  tempF: 76,
  dewF: 71,
  windMph: 12,
  pressureHpa: 1016,
  utcHour: 21,
});
const elapsed = Date.now() - started;

assert.equal(run.massResidual, 0);
assert.equal(run.fiber, 1);
assert.equal(run.order, 30);
assert.equal(run.hours[0]?.tempF, 76);
assert.equal(run.hours[0]?.label, "Now");
assert.ok(run.temp24F > 20 && run.temp24F < 120);
assert.ok(run.temp72F > 10 && run.temp72F < 120);
assert.ok(run.rain24In >= 0 && run.rain24In < 8);
assert.equal(run.cities.length, 8);
assert.ok(run.map.length > 100);
assert.ok(run.texas.length > 20);
assert.ok(elapsed < 1500, `integration took ${elapsed}ms`);
assert.ok(run.hours.every((row) => Number.isFinite(row.tempF) && Number.isFinite(row.dewF)));
console.log(
  JSON.stringify({
    elapsed,
    now: run.hours[0],
    h24: run.hours.find((row) => row.hour === 24),
    h72: run.hours[run.hours.length - 1],
    mass: run.massResidual,
    cities: run.cities,
    rain24: run.rain24In,
    vorticity: run.maxVorticity,
  }),
);

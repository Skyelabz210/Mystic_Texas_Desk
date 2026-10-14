import assert from "node:assert/strict";
import {
  architectureRegister,
  blockedTwinChannels,
  lcm,
  multiplicativeOrder,
  PRIMORIAL_6,
  SAROS_DRACONIC,
  SAROS_SYNODIC,
  totient,
} from "./register.ts";

assert.equal(PRIMORIAL_6, 30030);
assert.equal(2 * 3 * 5 * 7 * 11 * 13 * 17 * 19, 9699690);
assert.equal(totient(210), 48);
assert.equal(totient(30030), 5760);
assert.equal(totient(330), 80);
assert.equal(totient(462), 120);
assert.equal(totient(770), 240);
assert.equal(totient(1155), 480);
assert.equal(totient(2310), 480);

const blocked = blockedTwinChannels();
assert.ok(blocked.length > 5);
assert.ok([19, 43, 163, 187, 199].every((residue) => blocked.includes(residue)));

assert.equal(multiplicativeOrder(4, 7), 3);
assert.equal(multiplicativeOrder(4, 11), 5);
assert.equal(multiplicativeOrder(4, 13), 6);
assert.equal(lcm(lcm(3, 5), 6), 30);
assert.equal(169 % 11, 4);
assert.equal((36 * 36) % 37, 1);
assert.equal(SAROS_DRACONIC, 2 * 11 * 11);
assert.equal(gcdSafe(SAROS_SYNODIC, SAROS_DRACONIC), 1);
assert.equal(SAROS_SYNODIC * SAROS_DRACONIC, 53966);

const rows = architectureRegister({
  tempObs: 76,
  tempModel: 74,
  pressureObs: 1016.4,
  pressureModel: 1015.1,
});
assert.equal(rows.length, 10);
assert.ok(rows.every((row) => row.verdict !== "holds"));
assert.match(rows[0]?.detail ?? "", /2°F/);
assert.match(rows.find((row) => row.id === "density")?.detail ?? "", /22\.9%/);
assert.match(rows.find((row) => row.id === "density")?.detail ?? "", /19\.2%/);
assert.doesNotMatch(rows.map((row) => row.detail).join(" "), /100% skill|chaos is removed|drift-free/);

function gcdSafe(a: number, b: number): number {
  return b === 0 ? a : gcdSafe(b, a % b);
}

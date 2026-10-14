export type RegisterVerdict = "holds" | "unused" | "fails";

export type RegisterRow = {
  id: string;
  verdict: RegisterVerdict;
  title: string;
  detail: string;
};

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x;
}

export function totient(n: number): number {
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

export function multiplicativeOrder(base: number, modulus: number): number {
  if (gcd(base, modulus) !== 1) return -1;
  let acc = base % modulus;
  let order = 1;
  while (acc !== 1) {
    acc = (acc * base) % modulus;
    order += 1;
    if (order > modulus) return -1;
  }
  return order;
}

export function lcm(a: number, b: number): number {
  return Math.trunc((a / gcd(a, b)) * b);
}

export const PRIMES_6 = [2, 3, 5, 7, 11, 13] as const;
export const PRIMORIAL_6 = PRIMES_6.reduce((product, prime) => product * prime, 1);
export const MODULUS_210 = 2 * 3 * 5 * 7;
export const SAROS_SYNODIC = 223;
export const SAROS_DRACONIC = 242;

export function unitsModulo(modulus: number): number[] {
  const units: number[] = [];
  for (let residue = 0; residue < modulus; residue += 1) {
    if (gcd(residue, modulus) === 1) units.push(residue);
  }
  return units;
}

/** Coprime r mod 210 whose partner r+2 shares a factor with 210, so no large twin can sit there. */
export function blockedTwinChannels(modulus = MODULUS_210): number[] {
  return unitsModulo(modulus).filter((residue) => gcd(residue + 2, modulus) !== 1);
}

function percentTenths(numerator: number, denominator: number): string {
  const tenths = Math.round((numerator * 1000) / denominator);
  return `${Math.trunc(tenths / 10)}.${tenths % 10}%`;
}

function signed(value: number, digits = 0): string {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  const text = digits === 0 ? String(Math.trunc(rounded)) : rounded.toFixed(digits);
  return rounded > 0 ? `+${text}` : text;
}

export function architectureRegister(input: {
  tempObs: number | null;
  tempModel: number | null;
  pressureObs: number | null;
  pressureModel: number | null;
}): RegisterRow[] {
  const channels210 = totient(MODULUS_210);
  const channels30030 = totient(PRIMORIAL_6);
  const blocked = blockedTwinChannels();
  const named = [19, 43, 163, 187, 199];
  const namedBlocked = named.filter((residue) => blocked.includes(residue));
  const order7 = multiplicativeOrder(4, 7);
  const order11 = multiplicativeOrder(4, 11);
  const order13 = multiplicativeOrder(4, 13);
  const cycle = lcm(lcm(order7, order11), order13);
  const parking = [210, 330, 462, 770, 1155, 2310].map(totient);

  let residual = "Temperature was missing on one side, so this hour’s residual is not scored.";
  if (input.tempObs != null && input.tempModel != null) {
    const tempGap = input.tempObs - input.tempModel;
    const pressure =
      input.pressureObs != null && input.pressureModel != null
        ? ` Pressure residual ${signed(input.pressureObs - input.pressureModel, 1)} hPa.`
        : "";
    residual = `Observation minus model is ${signed(tempGap, 0)}°F.${pressure} Both numbers can be stored as integers. The gap stays. That gap is model error, not a winding register.`;
  }

  return [
    {
      id: "residual",
      verdict: "fails",
      title: "An exact integer is not the observation",
      detail: residual,
    },
    {
      id: "primorial",
      verdict: "unused",
      title: "30,030 is the smallest six-prime product",
      detail: `${PRIMES_6.join("×")} = ${PRIMORIAL_6.toLocaleString("en-US")}. Swapping 13 for any larger prime increases it. That minimizer is real. It is not a weather constant, so the forecast is not binned on it.`,
    },
    {
      id: "density",
      verdict: "fails",
      title: "Coprime density does not rise when 11 and 13 are added",
      detail: `φ(210) = ${channels210}, so ${channels210}/210 = ${percentTenths(channels210, 210)}, not 45.7%. The 45.7% figure drops the factor from the prime 2. φ(30,030) = ${channels30030.toLocaleString("en-US")}, which is ${percentTenths(channels30030, PRIMORIAL_6)}. More channels, lower density.`,
    },
    {
      id: "parking",
      verdict: "unused",
      title: "The parking-family totients match the table",
      detail: `Moduli 210, 330, 462, 770, 1155, and 2310 have ${parking.join(", ")} units. Those counts hold. The twin-pair counts beside them were not re-derived and are not used.`,
    },
    {
      id: "twins",
      verdict: "fails",
      title: "There are not exactly five empty twin channels",
      detail: `Of ${channels210} units mod 210, ${blocked.length} have a partner sharing a factor with 210, so no large twin sits there. The named residues ${named.join(", ")} are ${namedBlocked.length} of that set, not the whole set.`,
    },
    {
      id: "grid",
      verdict: "unused",
      title: "The 11×13 grid arithmetic is ordinary",
      detail:
        "143 cells, 23 on an axis, 120 interior. The only primes on an axis are 11 and 13, because any larger multiple of either is composite. That is the definition of a prime, not a new sieve.",
    },
    {
      id: "clocks",
      verdict: "unused",
      title: "Three clocks stay three clocks",
      detail: `ord₇(4) = ${order7}, ord₁₁(4) = ${order11}, ord₁₃(4) = ${order13}, and their least common multiple is ${cycle}. That is the order of multiplication by 4. It is not the Saros. ${SAROS_SYNODIC} and ${SAROS_DRACONIC} = 2×11² are coprime, and their product is ${(SAROS_SYNODIC * SAROS_DRACONIC).toLocaleString("en-US")}. The 36/37 anchor is one subtraction because 36 ≡ −1 (mod 37). None of these is a forecast period.`,
    },
    {
      id: "subcritical",
      verdict: "fails",
      title: "Degree 2 < 3 does not stabilize Navier–Stokes",
      detail:
        "A degree-2 polynomial on a finite field has at most two fixed points, unless it is already the identity shift. That says nothing about 3D vorticity. The papers leave the continuum limit open and then call the equations stabilized. This desk does not.",
    },
    {
      id: "liouville",
      verdict: "fails",
      title: "A reversible step is not a skill score",
      detail:
        "A residue update with one preimage has shadow entropy 0. Nearby exact states can still diverge. The atmosphere is heated, cooled, and rained on; Liouville’s theorem for a closed Hamiltonian fluid does not apply, and it does not cancel the residual above.",
    },
    {
      id: "tautology",
      verdict: "fails",
      title: "A 100% modular check is not a forecast",
      detail:
        "Exhaustive tests of inverses and lane updates score 100% because they are identities on a finite ring. They are kept out of the hazard score.",
    },
  ];
}

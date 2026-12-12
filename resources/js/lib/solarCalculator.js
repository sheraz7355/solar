/**
 * Solar savings estimator — the maths behind <SolarCalculator />.
 *
 * Every figure is a planning estimate, not a quote. The assumptions live in
 * this one block so they can be re-tuned when tariffs or equipment prices move.
 */
export const ASSUMPTIONS = {
  peakSunHours: 4.8, // average daily peak sun hours in Pakistan
  performanceRatio: 0.75, // inverter, wiring, soiling and temperature losses
  billOffset: 0.9, // share of the bill removed with net metering
  lifetimeYears: 25, // panel performance-warranty horizon
};

export const BILL_MIN = 5000;
export const BILL_MAX = 200000; // slider ceiling; the input accepts more
export const BILL_LIMIT = 50000000;

/**
 * Effective all-in tariff (Rs per kWh, taxes and surcharges included) by
 * monthly consumption, approximating Pakistan's 2025 residential slabs.
 * [monthly units, Rs/kWh] — interpolated linearly between points.
 */
const TARIFF_CURVE = [
  [0, 24],
  [100, 28],
  [200, 33],
  [300, 36],
  [400, 38],
  [500, 39.5],
  [600, 40],
  [700, 41],
  [1000, 44],
  [2000, 48],
  [5000, 50],
];

/** Installed cost (Rs per kW) by system size — larger systems cost less per kW. */
const COST_CURVE = [
  [3, 180000],
  [6, 167000],
  [10, 155000],
  [25, 140000],
  [100, 120000],
  [500, 105000],
];

const SIZE_LABELS = [
  [3, "Small Home"],
  [7, "Mid-Size Home"],
  [12, "Large Home"],
  [30, "Villa / Small Business"],
  [150, "Commercial"],
  [Infinity, "Industrial"],
];

function interpolate(curve, x) {
  if (x <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [x1, y1] = curve[i];
    if (x <= x1) {
      const [x0, y0] = curve[i - 1];
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return curve[curve.length - 1][1];
}

const billForUnits = (units) => units * interpolate(TARIFF_CURVE, units);

/** Monthly units (kWh) that produce the given bill — bisection on the tariff curve. */
export function unitsFromBill(bill) {
  if (!(bill > 0)) return 0;
  let lo = 0;
  let hi = 1;
  while (billForUnits(hi) < bill) hi *= 2;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (billForUnits(mid) < bill) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Round up to a size installers actually quote. */
function roundSystemSize(kw) {
  if (kw <= 20) return Math.max(1, Math.ceil(kw));
  if (kw <= 100) return Math.ceil(kw / 5) * 5;
  return Math.ceil(kw / 10) * 10;
}

export function estimate(monthlyBill) {
  const bill = Math.min(Math.max(Number(monthlyBill) || 0, 0), BILL_LIMIT);
  if (bill < 1000) return null;

  const { peakSunHours, performanceRatio, billOffset, lifetimeYears } = ASSUMPTIONS;
  const units = unitsFromBill(bill);
  const monthlyYieldPerKw = peakSunHours * 30 * performanceRatio;
  const systemKw = roundSystemSize(units / monthlyYieldPerKw);
  const systemCost = systemKw * interpolate(COST_CURVE, systemKw);
  const monthlySavings = bill * billOffset;

  return {
    units: Math.round(units),
    systemKw,
    label: SIZE_LABELS.find(([max]) => systemKw <= max)[1],
    monthlySavings,
    systemCost,
    paybackYears: systemCost / (monthlySavings * 12),
    lifetimeSavings: monthlySavings * 12 * lifetimeYears,
  };
}

const trim = (n, digits) => Number(n.toFixed(digits)).toString();

/** Rs. 22,500 · Rs. 10 Lac · Rs. 1.25 Crore */
export function formatRupees(amount) {
  if (amount >= 1e7) return `Rs. ${trim(amount / 1e7, 2)} Crore`;
  if (amount >= 1e5) return `Rs. ${trim(amount / 1e5, 1)} Lac`;
  return `Rs. ${Math.round(amount).toLocaleString("en-US")}`;
}

export const formatSystemSize = (kw) => (kw >= 1000 ? `${trim(kw / 1000, 2)}MW` : `${kw}kW`);

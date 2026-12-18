/**
 * Solar savings estimator: the maths behind <SolarCalculator />.
 *
 * Every figure is a planning estimate, not a quote. The assumptions (tariffs,
 * costs, sun hours…) come from the "calculator" section of
 * resources/content/site.json and are editable in Admin > Website Content.
 */
import defaults from "../../content/site.json";

export const BILL_MIN = 5000;
export const BILL_MAX = 200000; // slider ceiling; the input accepts more
export const BILL_LIMIT = 50000000;

/** Table rows → [x, y] points in order; null when no row is usable. */
function curve(rows, xKey, yKey) {
  const points = rows
    .map((row) => [Number(row[xKey]), Number(row[yKey])])
    .filter(([x, y]) => x >= 0 && y > 0)
    .sort((a, b) => a[0] - b[0]);
  return points.length ? points : null;
}

const positive = (value, fallback) => (Number(value) > 0 ? Number(value) : fallback);

/**
 * Calculator copy → numbers the estimator can trust. A blank or zero figure
 * falls back to the built-in one, so a slip in the admin can't break the page.
 */
export function assumptionsFrom(copy) {
  const base = defaults.calculator;
  const sizes = copy.sizes
    .filter((s) => s.maxKw > 0 && s.label)
    .sort((a, b) => a.maxKw - b.maxKw);

  return {
    peakSunHours: positive(copy.peakSunHours, base.peakSunHours),
    performance: Math.min(positive(copy.performancePercent, base.performancePercent), 100) / 100,
    offsetPercent: Math.min(positive(copy.offsetPercent, base.offsetPercent), 100),
    lifetimeYears: positive(copy.lifetimeYears, base.lifetimeYears),
    tariffs: curve(copy.tariffs, "units", "rate") ?? curve(base.tariffs, "units", "rate"),
    costs: curve(copy.costs, "kw", "cost") ?? curve(base.costs, "kw", "cost"),
    sizes: sizes.length ? sizes : base.sizes,
  };
}

/** Linear between points, flat beyond the ends. */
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

const billForUnits = (units, tariffs) => units * interpolate(tariffs, units);

/** Monthly units (kWh) that produce the given bill — bisection on the tariff curve. */
export function unitsFromBill(bill, tariffs) {
  if (!(bill > 0)) return 0;
  let lo = 0;
  let hi = 1;
  while (billForUnits(hi, tariffs) < bill) hi *= 2;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (billForUnits(mid, tariffs) < bill) lo = mid;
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

export function estimate(monthlyBill, assumptions) {
  const bill = Math.min(Math.max(Number(monthlyBill) || 0, 0), BILL_LIMIT);
  if (bill < 1000) return null;

  const { peakSunHours, performance, offsetPercent, lifetimeYears, tariffs, costs, sizes } = assumptions;
  const units = unitsFromBill(bill, tariffs);
  const monthlyYieldPerKw = peakSunHours * 30 * performance;
  const systemKw = roundSystemSize(units / monthlyYieldPerKw);
  const systemCost = systemKw * interpolate(costs, systemKw);
  const monthlySavings = bill * (offsetPercent / 100);

  return {
    units: Math.round(units),
    systemKw,
    label: (sizes.find((s) => systemKw <= s.maxKw) ?? sizes[sizes.length - 1]).label,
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

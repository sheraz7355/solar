import { useId, useState } from "react";
import { MessageCircle } from "lucide-react";
import {
  BILL_MAX,
  BILL_MIN,
  BILL_LIMIT,
  assumptionsFrom,
  estimate,
  formatRupees,
  formatSystemSize,
} from "../../lib/solarCalculator";
import useContent, { whatsappDigits } from "../../lib/useContent";

const TICKS = ["5K", "50K", "100K", "150K", "200K+"];

/**
 * Solar savings calculator: monthly bill in, recommended system and savings out.
 * Copy and figures are editable in Admin > Website Pages.
 *
 * brand          company name used in the WhatsApp message
 * whatsappNumber receives the quote requests, unless the calculator has its own number
 * onHome         use the home page headline
 */
export default function SolarCalculator({ brand, whatsappNumber, onHome = false }) {
  const copy = useContent("calculator");
  const assumptions = assumptionsFrom(copy);
  const presets = copy.presets.filter((p) => p > 0).slice(0, 4);
  const [bill, setBill] = useState(() => Math.min(Math.max(copy.defaultBill, 0), BILL_LIMIT));
  const inputId = useId();
  const result = estimate(bill, assumptions);

  const sliderValue = Math.min(Math.max(bill, BILL_MIN), BILL_MAX);
  const fill = ((sliderValue - BILL_MIN) / (BILL_MAX - BILL_MIN)) * 100;

  const onType = (e) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
    setBill(digits === "" ? 0 : Math.min(Number(digits), BILL_LIMIT));
  };

  const message = result
    ? `Hi ${brand}, my average monthly electricity bill is Rs. ${bill.toLocaleString("en-US")}. Your solar calculator recommends a ${formatSystemSize(result.systemKw)} system. Please share a quote.`
    : `Hi ${brand}, I'd like a quote for a solar system.`;
  const whatsappUrl = `https://wa.me/${whatsappDigits(copy.whatsapp || whatsappNumber)}?text=${encodeURIComponent(message)}`;

  return (
    <section id="calculator" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
        <span className="inline-block rounded-full border border-dark-bg px-5 py-1.5 text-sm font-medium tracking-wide text-dark-bg">
          {copy.badge}
        </span>
        <h2 className="mt-6 text-3xl font-bold leading-[1.1] tracking-tight text-dark-bg sm:text-4xl md:text-5xl">
          {onHome ? copy.homeTitle : copy.title}
        </h2>
        <p className="mt-4 text-base leading-relaxed text-gray-600">{copy.intro}</p>
      </div>

      <div className="grid overflow-hidden rounded-[2rem] border border-gray-200 bg-white shadow-xl lg:grid-cols-[1.45fr_1fr] lg:rounded-[2.5rem]">
        {/* ── Inputs ── */}
        <div className="p-6 sm:p-10">
          <label
            htmlFor={inputId}
            className="mb-4 block text-sm font-semibold uppercase tracking-wide text-gray-600"
          >
            Your average monthly bill
          </label>

          <div className="flex items-center gap-3 rounded-[1.75rem] border-2 border-dark-bg bg-primary/10 px-5 py-4 shadow-[0_18px_40px_-18px_var(--color-primary)] transition-shadow focus-within:shadow-[0_18px_44px_-12px_var(--color-primary)] sm:px-7 sm:py-5">
            <span className="text-2xl font-bold text-gray-500 sm:text-3xl">Rs.</span>
            <input
              id={inputId}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={bill === 0 ? "" : String(bill)}
              onChange={onType}
              placeholder="0"
              className="w-full min-w-0 bg-transparent font-display text-4xl font-black tracking-tight text-dark-bg outline-none placeholder:text-gray-300 sm:text-5xl"
            />
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-gray-500 sm:text-sm">
              / month
            </span>
          </div>

          <input
            type="range"
            min={BILL_MIN}
            max={BILL_MAX}
            step={1000}
            value={sliderValue}
            onChange={(e) => setBill(Number(e.target.value))}
            aria-label="Average monthly bill"
            aria-valuetext={`Rs. ${sliderValue.toLocaleString("en-US")} per month`}
            className="calc-range mt-8 w-full"
            style={{ "--fill": `${fill}%` }}
          />
          <div className="mt-3 flex justify-between text-xs font-semibold text-gray-500">
            {TICKS.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {presets.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={bill === p}
                onClick={() => setBill(p)}
                className={`rounded-full border-2 px-3 py-2.5 text-sm font-bold transition-colors ${
                  bill === p
                    ? "border-dark-bg bg-dark-bg text-white"
                    : "border-gray-200 text-gray-700 hover:border-dark-bg hover:text-dark-bg"
                }`}
              >
                Rs. {p >= 1000 ? `${p / 1000}k` : p}
              </button>
            ))}
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-4 rounded-3xl bg-light-bg p-5 sm:p-6">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 sm:text-sm">
                Estimated units
              </dt>
              <dd className="mt-1 font-display text-2xl font-bold text-dark-bg sm:text-3xl">
                {result ? `${result.units.toLocaleString("en-US")} kWh` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 sm:text-sm">
                Payback period
              </dt>
              <dd className="mt-1 font-display text-2xl font-bold text-dark-bg sm:text-3xl">
                {result ? `${result.paybackYears.toFixed(1)} yrs` : "—"}
              </dd>
            </div>
          </dl>

          <p className="mt-6 text-sm leading-relaxed text-gray-500">
            * Estimates based on {copy.tariffNote},{" "}
            {assumptions.peakSunHours} avg peak sun hours, and{" "}
            {assumptions.offsetPercent}% net-metering offset. Final quote
            after site survey.
          </p>
        </div>

        {/* ── Result ── */}
        <div
          aria-live="polite"
          className="relative flex flex-col overflow-hidden bg-dark-bg p-6 text-white sm:p-10"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-primary)_28%,transparent),transparent)]"
          />
          <div className="relative z-10 flex h-full flex-col">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">
              Recommended system
            </p>
            <p className="mt-3 font-display text-6xl font-black leading-none tracking-tight sm:text-7xl">
              {result ? formatSystemSize(result.systemKw) : "—"}
            </p>
            <p className="mt-3 text-lg text-white/60">
              {result ? result.label : "Enter your monthly bill"}
            </p>

            <dl className="mt-8 space-y-6">
              <div>
                <dt className="text-base text-white/70">Monthly Savings</dt>
                <dd className="font-display text-3xl font-bold text-primary sm:text-4xl">
                  {result ? formatRupees(result.monthlySavings) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-base text-white/70">Est. System Cost</dt>
                <dd className="font-display text-3xl font-bold sm:text-4xl">
                  {result ? formatRupees(result.systemCost) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-base text-white/70">{assumptions.lifetimeYears}-Year Savings</dt>
                <dd className="font-display text-2xl font-bold sm:text-3xl">
                  {result ? formatRupees(result.lifetimeSavings) : "—"}
                </dd>
              </div>
            </dl>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-10 inline-flex items-center justify-center gap-2.5 rounded-full bg-primary px-6 py-4 text-base font-bold text-dark-bg transition-colors hover:bg-white lg:mt-auto"
            >
              <MessageCircle className="h-5 w-5" /> Get Quote on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

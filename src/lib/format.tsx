/**
 * Number formatting for the Indonesian locale (decimal comma, dot for
 * thousands). Formatters are cached because sliders re-render often.
 */

const LOCALE = "id-ID";
const cache = new Map<string, Intl.NumberFormat>();

function formatter(options: Intl.NumberFormatOptions) {
  const key = JSON.stringify(options);
  let instance = cache.get(key);
  if (!instance) {
    instance = new Intl.NumberFormat(LOCALE, options);
    cache.set(key, instance);
  }
  return instance;
}

/** Formats with at most `digits` decimals: formatNumber(1234.5, 1) → "1.234,5". */
export const formatNumber = (value: number, digits: number) =>
  formatter({ maximumFractionDigits: digits }).format(value);

/** Formats with `digits` significant digits: formatSignificant(3518.4, 3) → "3.520". */
export const formatSignificant = (value: number, digits = 3) =>
  formatter({ maximumSignificantDigits: digits }).format(value);

/** Picks the largest unit whose scale fits the value; units ordered largest first. */
function withUnit(value: number, units: [number, string][], digits: (scaled: number) => number) {
  const size = Math.abs(value);
  const [scale, unit] = units.find(([s]) => size >= s) ?? units[units.length - 1];
  const scaled = value / scale;
  return `${formatNumber(scaled, digits(scaled))} ${unit}`;
}

/** Formats a current in amperes with a sensible prefix: 2.3e-6 → "2,3 µA". */
export function formatCurrent(amps: number) {
  if (Math.abs(amps) < 1e-16) return "0 A";
  return withUnit(
    amps,
    [
      [1, "A"],
      [1e-3, "mA"],
      [1e-6, "µA"],
      [1e-9, "nA"],
      [1e-12, "pA"],
      [1e-15, "fA"],
    ],
    (scaled) => (Math.abs(scaled) < 10 ? 2 : 1),
  );
}

/** Renders a number as a × 10ᵇ, or 10ᵇ when the mantissa is 1. */
export function Scientific({ value, digits = 1 }: { value: number; digits?: number }) {
  if (!Number.isFinite(value) || value <= 0) return <>0</>;
  let exponent = Math.floor(Math.log10(value));
  let mantissa = value / 10 ** exponent;
  if (Number(mantissa.toFixed(digits)) >= 10) {
    mantissa /= 10;
    exponent += 1;
  }
  const text = mantissa.toFixed(digits).replace(".", ",");
  const isOne = Number(mantissa.toFixed(digits)) === 1;
  return (
    <span className="whitespace-nowrap">
      {isOne ? "" : `${text} × `}10<sup>{exponent}</sup>
    </span>
  );
}

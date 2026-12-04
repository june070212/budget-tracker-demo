export interface CurrencyDefinition {
  code: string;
  name: string;
  symbol: string;
  fractionDigits: number;
}

export const CURRENCIES: readonly CurrencyDefinition[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', fractionDigits: 2 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', fractionDigits: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', fractionDigits: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', fractionDigits: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', fractionDigits: 0 },
  { code: 'CNY', name: 'Chinese Yuan', symbol: 'CN¥', fractionDigits: 2 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', fractionDigits: 2 },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', fractionDigits: 2 },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', fractionDigits: 2 },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', fractionDigits: 2 },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', fractionDigits: 2 },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$', fractionDigits: 2 },
  { code: 'KWD', name: 'Kuwaiti Dinar', symbol: 'KD', fractionDigits: 3 },
  { code: 'BHD', name: 'Bahraini Dinar', symbol: 'BD', fractionDigits: 3 },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩', fractionDigits: 0 },
];

export function currencyDefinition(code: string): CurrencyDefinition {
  const currency = CURRENCIES.find((item) => item.code === code);
  if (!currency) throw new RangeError(`Unsupported currency: ${code}`);
  return currency;
}

function scaleFor(digits: number): bigint {
  const powers = ['1', '10', '100', '1000'];
  const value = powers[digits];
  if (!value) throw new RangeError(`Unsupported currency precision: ${digits}`);
  return BigInt(value);
}

export function parseMoney(input: string, currency: string): bigint {
  const digits = currencyDefinition(currency).fractionDigits;
  const normalized = input.trim();
  const pattern =
    digits === 0 ? /^(0|[1-9]\d*)$/ : new RegExp(`^(0|[1-9]\\d*)(?:\\.(\\d{1,${digits}}))?$`);
  const match = pattern.exec(normalized);
  if (!match) throw new Error(`Enter an amount with no more than ${digits} decimal places.`);
  const whole = BigInt(match[1]);
  const fractional = (match[2] ?? '').padEnd(digits, '0');
  const fraction = fractional ? BigInt(fractional) : BigInt('0');
  return whole * scaleFor(digits) + fraction;
}

export function formatMoney(amountMinor: bigint, currency: string, locale = 'en-US'): string {
  if (typeof amountMinor !== 'bigint')
    throw new TypeError('Money amounts must be bigint minor units.');
  const { fractionDigits } = currencyDefinition(currency);
  const scale = scaleFor(fractionDigits);
  const negative = amountMinor < BigInt('0');
  const absolute = negative ? -amountMinor : amountMinor;
  const whole = absolute / scale;
  const remainder = absolute % scale;
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  if (fractionDigits === 0) return formatter.format(negative ? -whole : whole);
  const signedWhole = negative ? -(whole === BigInt('0') ? BigInt('1') : whole) : whole;
  const parts = formatter.formatToParts(signedWhole);
  const integerParts = new Intl.NumberFormat(locale, { useGrouping: true })
    .formatToParts(whole)
    .filter((part) => part.type === 'integer' || part.type === 'group');
  let integerIndex = 0;
  const fraction = remainder.toString().padStart(fractionDigits, '0');
  const digitFormatter = new Intl.NumberFormat(locale, { useGrouping: false });
  const localizedFraction = Array.from(fraction, (digit) =>
    digitFormatter.format(BigInt(digit)),
  ).join('');
  return parts
    .map((part) => {
      if (part.type === 'fraction') return localizedFraction;
      if (part.type === 'integer' || part.type === 'group')
        return integerParts[integerIndex++]?.value ?? '';
      return part.value;
    })
    .join('');
}

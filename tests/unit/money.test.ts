import { describe, expect, it } from 'vitest';
import { formatMoney, parseMoney } from '../../src/domain/money';

describe('exact money handling', () => {
  it('adds decimal inputs exactly as minor units', () => {
    const total = parseMoney('0.10', 'USD') + parseMoney('0.20', 'USD');
    expect(total).toBe(BigInt('30'));
  });

  it('rejects excess currency precision without rounding', () => {
    expect(() => parseMoney('1.001', 'USD')).toThrow(/decimal places/);
    expect(() => parseMoney('1.1', 'JPY')).toThrow(/decimal places/);
    expect(parseMoney('1.001', 'KWD')).toBe(BigInt('1001'));
  });

  it('formats USD, JPY and KWD using exact bigint minor units', () => {
    expect(formatMoney(BigInt('123456'), 'USD', 'en-US')).toBe('$1,234.56');
    expect(formatMoney(BigInt('1'), 'USD', 'en-US')).toBe('$0.01');
    expect(formatMoney(BigInt('1234'), 'JPY', 'en-US')).toBe('¥1,234');
    expect(formatMoney(BigInt('1234567'), 'KWD', 'en-US')).toBe('KWD\u00a01,234.567');
    expect(formatMoney(BigInt('-30'), 'USD', 'en-US')).toBe('-$0.30');
  });

  it('refuses Number values instead of accepting inexact amounts', () => {
    expect(() => formatMoney(0.3 as unknown as bigint, 'USD')).toThrow(/bigint/);
  });

  it('rejects unsupported currencies and malformed decimal text', () => {
    expect(() => parseMoney('1', 'XYZ')).toThrow(/Unsupported currency/);
    expect(() => parseMoney('1e2', 'USD')).toThrow(/decimal places/);
    expect(() => parseMoney('-1', 'USD')).toThrow(/decimal places/);
    expect(() => parseMoney('1.0', 'JPY')).toThrow(/decimal places/);
  });
});

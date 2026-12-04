import { describe, expect, it } from 'vitest';
import {
  currentMonth,
  isValidDate,
  isValidMonth,
  monthBounds,
  monthForDate,
  shiftMonth,
} from '../../src/domain/dates';

describe('calendar helpers', () => {
  it('validates local calendar dates including leap days', () => {
    expect(isValidDate('2024-02-29')).toBe(true);
    expect(isValidDate('2023-02-29')).toBe(false);
    expect(isValidDate('2026-13-01')).toBe(false);
    expect(monthForDate('2024-02-29')).toBe('2024-02');
  });

  it('calculates month boundaries and shifts across years', () => {
    expect(monthBounds('2024-02')).toEqual({ start: '2024-02-01', endExclusive: '2024-03-01' });
    expect(monthBounds('2025-12')).toEqual({ start: '2025-12-01', endExclusive: '2026-01-01' });
    expect(shiftMonth('2025-01', -1)).toBe('2024-12');
    expect(shiftMonth('2025-12', 1)).toBe('2026-01');
    expect(isValidMonth('2025-00')).toBe(false);
  });

  it('uses the supplied local date fields for the current month', () => {
    expect(currentMonth(new Date(2026, 0, 1))).toBe('2026-01');
  });

  it('rejects malformed dates and invalid month arithmetic inputs', () => {
    expect(isValidDate('2026-2-01')).toBe(false);
    expect(() => monthForDate('2026-02-30')).toThrow(/YYYY-MM-DD/);
    expect(() => monthBounds('2026-00')).toThrow(/YYYY-MM/);
    expect(() => shiftMonth('2026-01', 1.5)).toThrow(/integer offset/);
  });
});

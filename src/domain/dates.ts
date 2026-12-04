const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_PATTERN = /^(\d{4})-(\d{2})$/;

export function isValidDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function isValidMonth(value: string): boolean {
  const match = MONTH_PATTERN.exec(value);
  return Boolean(match && Number(match[2]) >= 1 && Number(match[2]) <= 12);
}

export function currentMonth(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function monthForDate(date: string): string {
  if (!isValidDate(date)) throw new Error('Date must be a valid YYYY-MM-DD calendar date.');
  return date.slice(0, 7);
}

export function monthBounds(month: string): { start: string; endExclusive: string } {
  if (!isValidMonth(month)) throw new Error('Month must be a valid YYYY-MM value.');
  const [yearText, monthText] = month.split('-');
  const year = Number(yearText);
  const monthNumber = Number(monthText);
  const next =
    monthNumber === 12
      ? `${String(year + 1).padStart(4, '0')}-01`
      : `${yearText}-${String(monthNumber + 1).padStart(2, '0')}`;
  return { start: `${month}-01`, endExclusive: `${next}-01` };
}

export function shiftMonth(month: string, offset: number): string {
  if (!isValidMonth(month) || !Number.isInteger(offset))
    throw new Error('A valid month and integer offset are required.');
  const [year, value] = month.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, value - 1 + offset, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}`;
}

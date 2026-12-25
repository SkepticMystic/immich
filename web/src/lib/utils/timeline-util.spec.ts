import { localeSetting } from '#lib/stores/preferences.store.ts';
import { parseUtcDate } from '#lib/utils/date-time.ts';
import {
  formatGroupTitle,
  fromISODateTimeUTC,
  getTimes,
  toBrowserTime,
  toISOYearMonthUTC,
} from '#lib/utils/timeline-util.ts';
import { DateTime } from 'luxon';

describe('formatGroupTitle', () => {
  beforeAll(() => {
    vi.useFakeTimers();
  });

  beforeEach(() => {
    vi.setSystemTime(new Date('2024-07-27T12:00:00Z'));
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it('formats today', () => {
    const date = parseUtcDate('2024-07-27T01:00:00Z');
    localeSetting.set('en');
    expect(formatGroupTitle(date)).toBe('today');
    localeSetting.set('es');
    expect(formatGroupTitle(date)).toBe('hoy');
  });

  it('formats yesterday', () => {
    const date = parseUtcDate('2024-07-26T23:59:59Z');
    localeSetting.set('en');
    expect(formatGroupTitle(date)).toBe('yesterday');
    localeSetting.set('fr');
    expect(formatGroupTitle(date)).toBe('hier');
  });

  it('formats yesterday across month boundaries', () => {
    vi.setSystemTime(new Date('2024-05-01T12:00:00Z'));
    const date = parseUtcDate('2024-04-30T23:59:59Z');
    localeSetting.set('en');
    expect(formatGroupTitle(date)).toBe('yesterday');
  });

  it('formats last week', () => {
    const date = parseUtcDate('2024-07-21T00:00:00Z');
    localeSetting.set('en');
    expect(formatGroupTitle(date)).toBe('Sunday');
    localeSetting.set('ar-SA');
    expect(formatGroupTitle(date)).toBe('الأحد');
  });

  it('formats date 7 days ago', () => {
    const date = parseUtcDate('2024-07-20T00:00:00Z');
    localeSetting.set('en');
    expect(formatGroupTitle(date)).toBe('Sat, Jul 20');
    localeSetting.set('de');
    expect(formatGroupTitle(date)).toBe('Sa., 20. Juli');
  });

  it('formats date this year', () => {
    const date = parseUtcDate('2020-01-01T00:00:00Z');
    localeSetting.set('en');
    expect(formatGroupTitle(date)).toBe('Wed, Jan 1, 2020');
    localeSetting.set('ja');
    expect(formatGroupTitle(date)).toBe('2020年1月1日(水)');
  });

  it('formats future date', () => {
    const tomorrow = parseUtcDate('2024-07-28T00:00:00Z');
    localeSetting.set('en');
    expect(formatGroupTitle(tomorrow)).toBe('Sun, Jul 28');

    const nextMonth = parseUtcDate('2024-08-28T00:00:00Z');
    localeSetting.set('en');
    expect(formatGroupTitle(nextMonth)).toBe('Wed, Aug 28');

    const nextYear = parseUtcDate('2025-01-10T12:00:00Z');
    localeSetting.set('en');
    expect(formatGroupTitle(nextYear)).toBe('Fri, Jan 10, 2025');
  });

  it('returns "Invalid DateTime" when date is invalid', () => {
    const date = DateTime.invalid('test');
    localeSetting.set('en');
    expect(formatGroupTitle(date)).toBe('Invalid DateTime');
    localeSetting.set('es');
    expect(formatGroupTitle(date)).toBe('Invalid DateTime');
  });
});

describe('toISOYearMonthUTC', () => {
  it('should prefix year with 0s', () => {
    expect(toISOYearMonthUTC({ year: 28, month: 1 })).toBe('0028-01-01T00:00:00.000Z');
  });

  it('should prefix month with 0s', () => {
    expect(toISOYearMonthUTC({ year: 2025, month: 1 })).toBe('2025-01-01T00:00:00.000Z');
  });
});

describe('bucket dates', () => {
  const dates = [
    '2026-12-01T08:09:41.244975',
    '2023-12-31T23:30:00',
    '2024-03-01T00:15:00.5',
    '1969-12-31T23:59:59.999999',
    '0099-06-15T12:00:00.12',
    '2024-07-01T12:34:56.789Z',
    '2024-02-29T12:00:00.000+02:00',
    '10000-01-01T04:59:59',
    '0001-01-01T00:00:00 BC',
    undefined as unknown as string,
  ];

  it.each(dates)('reads %s as luxon does', (date) => {
    const utc = fromISODateTimeUTC(date);

    for (const hours of [0, 5.75, -9.5, 14, -12]) {
      expect(getTimes(date, hours)).toEqual({
        fileCreatedAt: utc.toObject(),
        localDateTime: utc.plus({ hours }).toObject(),
      });
    }
    expect(toBrowserTime(date)).toEqual(utc.toLocal().toObject());
  });
});

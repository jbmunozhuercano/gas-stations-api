import { describe, it, expect } from 'vitest';
import { getMadridDayAndMinutes, isStationOpen } from '../stationHours';

describe('getMadridDayAndMinutes', () => {
  it('uses Madrid winter time (UTC+1)', () => {
    const result = getMadridDayAndMinutes(
      new Date('2026-01-15T12:00:00Z'),
    );
    expect(result).toEqual({ day: 4, minutes: 13 * 60 });
  });

  it('uses Madrid summer time (UTC+2)', () => {
    const result = getMadridDayAndMinutes(
      new Date('2026-07-15T12:00:00Z'),
    );
    expect(result).toEqual({ day: 3, minutes: 14 * 60 });
  });
});

describe('isStationOpen', () => {
  it('returns null for empty or invalid schedules', () => {
    expect(isStationOpen('')).toBeNull();
    expect(isStationOpen(undefined)).toBeNull();
    expect(isStationOpen('horario inválido')).toBeNull();
  });

  it('supports 24h schedules', () => {
    expect(
      isStationOpen('24h', new Date('2026-01-15T23:30:00Z')),
    ).toBe(true);
    expect(
      isStationOpen('24 H', new Date('2026-07-15T03:00:00Z')),
    ).toBe(true);
  });

  it('respects winter and summer local time', () => {
    const schedule = 'L-V: 08:00-18:00';
    expect(
      isStationOpen(schedule, new Date('2026-01-15T16:30:00Z')),
    ).toBe(true);
    expect(
      isStationOpen(schedule, new Date('2026-01-15T17:00:00Z')),
    ).toBe(false);
    expect(
      isStationOpen(schedule, new Date('2026-07-15T15:30:00Z')),
    ).toBe(true);
    expect(
      isStationOpen(schedule, new Date('2026-07-15T16:00:00Z')),
    ).toBe(false);
  });

  it('supports L-D schedules and closing time exclusivity', () => {
    const schedule = 'L-D: 06:00-22:00';
    expect(
      isStationOpen(schedule, new Date('2026-01-18T10:00:00Z')),
    ).toBe(true);
    expect(
      isStationOpen(schedule, new Date('2026-01-15T21:00:00Z')),
    ).toBe(false);
  });

  it('supports midnight-crossing schedules', () => {
    const schedule = 'L-D: 22:00-02:00';
    expect(
      isStationOpen(schedule, new Date('2026-01-15T21:30:00Z')),
    ).toBe(true);
    expect(
      isStationOpen(schedule, new Date('2026-01-15T23:30:00Z')),
    ).toBe(true);
    expect(
      isStationOpen(schedule, new Date('2026-01-15T12:00:00Z')),
    ).toBe(false);
  });

  it('returns false for days without configured hours', () => {
    const schedule = 'L-V: 08:00-18:00';
    expect(
      isStationOpen(schedule, new Date('2026-01-18T10:00:00Z')),
    ).toBe(false);
  });
});

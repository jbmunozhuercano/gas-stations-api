import { describe, it, expect } from 'vitest';
import { splitSchedule } from '../formatSchedule';

describe('splitSchedule', () => {
  it('splits semicolon-separated schedules and trims entries', () => {
    expect(splitSchedule('L-V: 07:00-21:00; S: 09:00-14:00')).toEqual([
      'L-V: 07:00-21:00',
      'S: 09:00-14:00',
    ]);
  });

  it('returns an empty array for empty or nullish input', () => {
    expect(splitSchedule('')).toEqual([]);
    expect(splitSchedule(null)).toEqual([]);
    expect(splitSchedule(undefined)).toEqual([]);
  });

  it('ignores trailing or repeated separators', () => {
    expect(splitSchedule('L-D: 24h; ;')).toEqual(['L-D: 24h']);
  });
});

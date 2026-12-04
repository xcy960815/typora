import { describe, it, expect } from 'vitest';
import { matchDailySyncSlot } from '../useWebdavScheduler';

describe('matchDailySyncSlot', () => {
  it('returns null when targetTime is empty', () => {
    expect(matchDailySyncSlot(new Date(2025, 11, 4, 22, 0), '', null)).toBeNull();
  });

  it('returns null when local time does not match target', () => {
    expect(matchDailySyncSlot(new Date(2025, 11, 4, 21, 59), '22:00', null)).toBeNull();
  });

  it('returns slot with zero-padded date and time when matching', () => {
    expect(matchDailySyncSlot(new Date(2025, 0, 5, 9, 5), '09:05', null)).toBe('2025-01-05 09:05');
  });

  it('returns null when the same minute slot was already triggered', () => {
    const now = new Date(2025, 11, 4, 22, 0);
    const slot = '2025-12-04 22:00';
    expect(matchDailySyncSlot(now, '22:00', slot)).toBeNull();
  });

  it('returns a new slot on the next day at the same time', () => {
    const day1 = new Date(2025, 11, 4, 22, 0);
    const slot1 = matchDailySyncSlot(day1, '22:00', null);
    expect(slot1).toBe('2025-12-04 22:00');
    const day2 = new Date(2025, 11, 5, 22, 0);
    expect(matchDailySyncSlot(day2, '22:00', slot1)).toBe('2025-12-05 22:00');
  });
});

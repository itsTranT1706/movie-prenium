import { addDays, daysBetween, vietnamTime } from './vietnam-time';

describe('days in Vietnam', () => {
  it('starts a day seven hours before UTC does', () => {
    expect(vietnamTime(Date.parse('2026-12-31T16:59:00Z'))).toEqual({ day: '2026-12-31', time: '23:59' });
    expect(vietnamTime(Date.parse('2026-12-31T17:00:00Z'))).toEqual({ day: '2027-01-01', time: '00:00' });
  });

  it('counts across months', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect(daysBetween('x', '2027-01-02')).toBeNaN();
  });
});

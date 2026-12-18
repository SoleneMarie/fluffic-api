beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-18T12:00:00'));
});

afterEach(() => {
  jest.useRealTimers();
});

import { calculateAnimalAge } from './calculate-animal-age';

describe('calculateAnimalAge', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-18T12:00:00'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should return less than a month for an animal younger than one month', () => {
    expect(calculateAnimalAge(new Date('2026-12-03'))).toBe("Moins d'un mois");
  });

  it('should return the number of months for an animal younger than one year', () => {
    expect(calculateAnimalAge(new Date('2026-07-18'))).toBe('5 mois');
  });

  it('should return the number of years for an animal with an exact age in years', () => {
    expect(calculateAnimalAge(new Date('2023-12-18'))).toBe('3 ans');
  });

  it('should return years and months for an animal older than one year', () => {
    expect(calculateAnimalAge(new Date('2024-08-18'))).toBe('2 ans et 4 mois');
  });

  it('should handle singular year correctly', () => {
    expect(calculateAnimalAge(new Date('2025-12-18'))).toBe('1 an');
  });

  it('should handle plural years correctly', () => {
    expect(calculateAnimalAge(new Date('2022-12-18'))).toBe('4 ans');
  });

  it('should not count a month if the birth day has not yet been reached', () => {
    expect(calculateAnimalAge(new Date('2026-11-20'))).toBe("Moins d'un mois");
  });

  it('should correctly calculate age across a year boundary', () => {
    expect(calculateAnimalAge(new Date('2025-11-18'))).toBe('1 an et 1 mois');
  });

  it('should return less than a month when the birth date is in the current month', () => {
    expect(calculateAnimalAge(new Date('2026-12-10'))).toBe("Moins d'un mois");
  });

  it('should handle a birth date at the end of a month', () => {
    expect(calculateAnimalAge(new Date('2026-11-30'))).toBe("Moins d'un mois");
  });

  it('should handle February correctly in a non-leap year', () => {
    expect(calculateAnimalAge(new Date('2025-02-28'))).toBe('1 an et 9 mois');
  });

  it('should handle a leap year birth date', () => {
    expect(calculateAnimalAge(new Date('2024-02-29'))).toBe('2 ans et 9 mois');
  });

  it('should return the correct age when the birth date is on the current day', () => {
    expect(calculateAnimalAge(new Date('2026-12-18'))).toBe("Moins d'un mois");
  });
});

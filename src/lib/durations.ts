// What: how long a minute, an hour and a day last in milliseconds, and how many minutes a day has.
// Why: dates are counted with them all over the dashboard; written once, every count uses the same units.
// Use: Date.now() - 7 * MILLISECONDS_PER_DAY; minutes % MINUTES_PER_DAY.

export const MILLISECONDS_PER_MINUTE = 60 * 1000;

export const MILLISECONDS_PER_HOUR = 60 * MILLISECONDS_PER_MINUTE;

export const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR;

export const MINUTES_PER_DAY = 24 * 60;

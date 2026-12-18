// What: writes a number the Dutch way: "4.512", "1,5".
// Why: counts stand in tiles, tabs, pills and sentences all over the dashboard, and must read the same.
// Use: `${formatCount(count)} antwoorden`; a number that stands by itself is drawn by CountUp, which writes it this way.

const COUNT = new Intl.NumberFormat('nl-NL');

export const formatCount = (count: number): string => COUNT.format(count);

// What: a number of roster blocks in words ("1 blok", "4 blokken").
// Why: a con's roster and Start's con day say it the same way.
// Use: formatBlockCount(blocks.length)

export const formatBlockCount = (count: number): string => (count === 1 ? '1 blok' : `${count} blokken`);

// What: a count as a share of a total, in whole percents: as a number, and as it is written ("38%"); 0 when the total is
// 0.
// Why: the bars of a question, the tiles of a survey's results and a con's survey all show the share of an answer the
// same way.
// Use: formatShare(bar.count, answered); or for a tile, value={calculatePercent(complete, responses)}
// format={formatPercent}

export const calculatePercent = (count: number, total: number): number => (total === 0 ? 0 : Math.round((count / total) * 100));

export const formatPercent = (percent: number): string => `${percent}%`;

export const formatShare = (count: number, total: number): string => formatPercent(calculatePercent(count, total));

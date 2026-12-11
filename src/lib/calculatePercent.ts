// What: a count as a share of a total, as a rounded percentage: "38%"; "0%" when the total is 0.
// Why: the bars of a question, the tiles of a survey's results and a con's survey all show the share of an answer the
// same way.
// Use: calculatePercent(bar.count, answered)

export const calculatePercent = (count: number, total: number): string => `${total === 0 ? 0 : Math.round((count / total) * 100)}%`;

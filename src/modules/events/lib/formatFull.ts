// What: a full event in a few words: "Vol · 3 op de wachtlijst", or "Vol" when nobody waits.
// Why: the event lists in the dashboard and the sign-up say it the same way.
// Use: formatFull(loaded.waiting)

export const formatFull = (waiting: number): string => (waiting > 0 ? `Vol · ${waiting} op de wachtlijst` : 'Vol');

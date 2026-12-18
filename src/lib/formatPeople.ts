// What: a number of people in words: "1 persoon", "1.204 mensen".
// Why: a survey, a team, a roster and who has access all count people, and must read the same.
// Use: `${formatPeople(holders.length)} met deze rol`

import { formatCount } from '@/lib/formatCount';

export const formatPeople = (count: number): string => (count === 1 ? '1 persoon' : `${formatCount(count)} mensen`);

// What: whether a declaration was paid out in the last two weeks.
// Why: "Start" shows a paid declaration for two weeks, in "Te doen" for a member and in "Van jou" for the yakuza and the
// Oyabun, and both must count those two weeks the same way.
// Use: const shown = claims.filter((claim) => isPaidLately(claim, Date.now()));

import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import type { Tables } from '@/types/database.types';

// How long a paid declaration still shows on "Start".
const PAID_CLAIM_DAYS = 14;

// `now` is in milliseconds, so a list is measured against one moment.
export const isPaidLately = (claim: Tables<'expense_claims'>, now: number): boolean => claim.paid_at !== null && new Date(claim.paid_at).getTime() >= now - PAID_CLAIM_DAYS * MILLISECONDS_PER_DAY;

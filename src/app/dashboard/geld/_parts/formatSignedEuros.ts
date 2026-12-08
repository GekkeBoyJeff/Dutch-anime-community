// What: an amount with the way it went in front: "+ € 1.424,35" or "− € 312,00".
// Why: a result on "Kosten" ("Dit jaar") and on "Jaaroverzicht" says whether more came in than went out, and both
// write it the same way.
// Use: formatSignedEuros(receivedCents - paidCents);

import { EUROS } from '@/lib/loadMoney';

export const formatSignedEuros = (cents: number): string => `${cents >= 0 ? '+' : '−'} ${EUROS.format(Math.abs(cents) / 100)}`;

// What: the addresses of "Geld": "Kosten", "Inkomsten", "Declaraties" and "Jaaroverzicht", the costs of one event, and
// one claim.
// Why: the menu, its counts, Start and Geld's own pages link to the same places, and "Kosten", the costs of one event
// and "Declaraties" all open a claim from their lists, so each address is built once. The database writes a claim's
// address into the notification of a new claim as well (private.notify_new_expense_claim()), in the same shape.
// Use: buildClaimUrl(claim.id), buildEventMoneyUrl(event.id), <Button url={CLAIMS_URL} />

// "Geld › Kosten": where the money went in a year. Geld opens on it.
export const COSTS_URL = '/dashboard/geld/';

// "Geld › Inkomsten": what came in in a year.
export const INCOMES_URL = '/dashboard/geld/inkomsten/';

// "Geld › Declaraties": the claims of every member.
export const CLAIMS_URL = '/dashboard/geld/declaraties/';

// "Geld › Jaaroverzicht": a year on one A4.
export const YEAR_OVERVIEW_URL = '/dashboard/geld/jaaroverzicht/';

// The address of one claim's page, and of every cost of one event, opened from its bar on "Kosten". Each is one static
// page that reads ?id=, because the site is a static export and the claims and events are made after it is built.
export const CLAIM_URL = '/dashboard/geld/declaraties/declaratie/';
export const buildClaimUrl = (claimId: number): string => `${CLAIM_URL}?id=${claimId}`;
export const EVENT_MONEY_URL = '/dashboard/geld/evenement/';
export const buildEventMoneyUrl = (eventId: number): string => `${EVENT_MONEY_URL}?id=${eventId}`;

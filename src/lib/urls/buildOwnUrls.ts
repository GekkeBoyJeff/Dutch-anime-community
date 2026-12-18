// What: the addresses of "Jij", the signed-in member's own pages: their card, their badges, their claims with the form
// for a new one, one claim and the form filled in from a rejected claim, their details, which notifications come as a
// push, and their supporter tier.
// Why: the menu, Start, the bell's panel and Jij's own pages link to the same places, so each address is built once. The
// database writes some of them into notifications as well, in the same shape: the card when a warn is given
// (give_warn()), and one claim when it is rejected or paid (reject_expense_claim(), mark_expense_claims_paid()).
// Use: buildOwnClaimUrl(claim.id), buildClaimAgainUrl(claim.id), <Button url={NEW_CLAIM_URL} />

// "Jij › Overzicht": the member's own card. Jij opens on it.
export const OWN_CARD_URL = '/dashboard/jij/';

// "Jij › Declaraties": the member's own claims.
export const OWN_CLAIMS_URL = '/dashboard/jij/declaraties/';

// "Nieuwe declaratie": the form for a new claim.
export const NEW_CLAIM_URL = '/dashboard/jij/declaraties/nieuw/';

// "Jij › Badges": a badge for every con where the member's card was scanned, by year, and the next chance. It is a
// detail of "Overzicht", so it is not in the menu.
export const OWN_BADGES_URL = '/dashboard/jij/badges/';

// "Jij › Gegevens": what the member can change about themselves.
export const OWN_DETAILS_URL = '/dashboard/jij/gegevens/';

// "Jij › Meldingen": which kinds of notification come as a push.
export const NOTIFICATION_SETTINGS_URL = '/dashboard/jij/meldingen/';

// "Jij › Supporter": the member's supporter tier and what each tier gets, or "Steun DAC" without one. It is a detail of
// "Overzicht", so it is not in the menu.
export const OWN_SUPPORT_URL = '/dashboard/jij/supporter/';

// The address of one of the member's own claims. It is one static page that reads ?id=, because the site is a static
// export and the claims are made after it is built.
export const buildOwnClaimUrl = (claimId: number): string => `${OWN_CLAIMS_URL}declaratie/?id=${claimId}`;

// "Nieuwe foto en opnieuw indienen": the form for a new claim, filled in from a rejected one (?opnieuw=).
export const buildClaimAgainUrl = (claimId: number): string => `${NEW_CLAIM_URL}?opnieuw=${claimId}`;

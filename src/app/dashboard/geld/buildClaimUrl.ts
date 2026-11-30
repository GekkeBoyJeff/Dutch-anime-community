// What: the address of one claim's page in "Geld › Declaraties".
// Why: "Geld", the costs of one event and "Declaraties" all open a claim from their lists, and must lead to the same
// page. The site is a static export, so that page is one built page that reads ?id= from the address.
// Use: router.push(buildClaimUrl(claim.id));

export const buildClaimUrl = (claimId: number): string => `/dashboard/geld/declaraties/declaratie/?id=${claimId}`;

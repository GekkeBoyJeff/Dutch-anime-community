// What: an account number with only its country and last four digits showing ("NL·· ·· 4821").
// Why: enough of it to recognise whose account a claim is paid to, without showing all of it on a screen someone looks
// over your shoulder at.
// Use: maskIban(claim.iban)

export const maskIban = (iban: string): string => `${iban.slice(0, 2)}·· ·· ${iban.slice(-4)}`;

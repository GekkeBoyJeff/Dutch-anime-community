// What: writes an amount of whole cents in euros, the Dutch way: 132000 → "€ 1.320,00", or with the way it went in
// front: "+ € 1.424,35", "− € 312,00".
// Why: the database stores every amount in cents, and Geld, Jij, Start, Evenementen, Beheer and MoneyList all show
// them; written once, every amount reads the same. A result on "Kosten" ("Dit jaar") and on "Jaaroverzicht" says
// whether more came in than went out.
// Use: formatEuros(claim.amount_cents); formatSignedEuros(receivedCents - paidCents);

const EUROS = new Intl.NumberFormat('nl-NL', {
	style: 'currency',
	currency: 'EUR',
});

export const formatEuros = (cents: number): string => EUROS.format(cents / 100);

// An amount with the way it went in front, for a result over a year.
export const formatSignedEuros = (cents: number): string => `${cents >= 0 ? '+' : '−'} ${formatEuros(Math.abs(cents))}`;

// What: writes an amount of whole cents in euros, the Dutch way: 132000 → "€ 1.320,00".
// Why: the database stores every amount in cents, and Geld, Jij, Start, Evenementen, Beheer and MoneyList all show
// them; written once, every amount reads the same.
// Use: formatEuros(claim.amount_cents)

const EUROS = new Intl.NumberFormat('nl-NL', {
	style: 'currency',
	currency: 'EUR',
});

export const formatEuros = (cents: number): string => EUROS.format(cents / 100);

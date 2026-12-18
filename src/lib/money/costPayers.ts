// What: who paid a cost, for the choice "Alles · DAC-rekening · Declaraties" above the costs on "Geld › Kosten" and
// above one event's costs in Geld: DAC itself, from its account or in cash, or a member through a claim, which DAC paid
// back or still has to.
// Why: both lists split their rows the same way, and a claim still on its way counts as a claim, as a paid one does.
// Use: costs.filter((cost) => isPaidBy(cost.expense_claim_id !== null, payer))

// The choice: every row, what DAC paid itself, or the claims.
export type CostPayerFilter = 'all' | 'dac' | 'claims';

// The choices in the order they stand, with their words on the screen.
export const COST_PAYER_FILTERS: { value: CostPayerFilter; label: string }[] = [
	{
		value: 'all',
		label: 'Alles',
	},
	{
		value: 'dac',
		label: 'DAC-rekening',
	},
	{
		value: 'claims',
		label: 'Declaraties',
	},
];

// Whether a row is in the choice: a claim (a paid one among the costs, or one still on its way) under "Declaraties",
// a cost DAC paid itself under "DAC-rekening", and both under "Alles".
export const isPaidBy = (isClaim: boolean, payer: CostPayerFilter): boolean => payer === 'all' || isClaim === (payer === 'claims');

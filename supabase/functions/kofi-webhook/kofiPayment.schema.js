export const kofiPaymentSchema = {
	description: 'A payment as Ko-fi sends it in the form field data: an object with the names below, among the many it sends that are not stored (the e-mail address, the message, and the like), and verification_token, which index.ts checks before this schema. It refuses only a form that index.ts cannot read, which would end with nothing stored without it as well: a payment it refuses is a donation that is not noted. Whether a name is there and not empty, and whether the amount is a number above 0, index.ts checks itself.',
	type: 'object',
	additionalProperties: true,
	properties: {
		kofi_transaction_id: {
			description: 'Ko-fi\'s id of the payment, a text, unique in public.incomes. Any other value is stored as its text, so any passes.',
			kind: 'any',
		},
		from_name: {
			description: 'The name of the donor, a text, cut at 100 characters. A list is cut the same way and stored as its JSON text, so it passes too; index.ts cannot cut any other value.',
			anyOf: [
				{ type: 'string' },
				{
					type: 'array',
					items: { kind: 'any' },
				},
			],
		},
		amount: {
			description: 'The amount, a text with a point ("7.50"). index.ts reads it with Number(), which also reads a number, true and a list of one, so any value passes and index.ts refuses one that is not above 0.',
			kind: 'any',
		},
		timestamp: {
			description: 'When it was paid, a text such as "2026-12-24T10:15:00Z", which new Date() reads. new Date() also reads a number, true and a list of one, so those pass; an object never gives a day.',
			anyOf: [
				{ type: 'string' },
				{ type: 'number' },
				{ type: 'boolean' },
				{
					type: 'array',
					items: { kind: 'any' },
				},
			],
		},
		type: {
			description: '"Donation", or the kind of a shop order or a membership, a text that is stored as the income\'s description; a plain donation, null or none stores no description. A list is cut and stored as its JSON text, so it passes too; any other value would stop the function.',
			anyOf: [
				{ type: 'string' },
				{ type: 'null' },
				{
					type: 'array',
					items: { kind: 'any' },
				},
			],
		},
	},
};

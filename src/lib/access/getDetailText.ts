// What: one field of an audit log step's details as text: a string as it is, a number as its digits, anything else
// undefined.
// Why: the database keeps the details of each step as JSON, and "Leden › Logboek" and "Beheer › Logboek" both turn
// them into sentences.
// Use: const ticket = getDetailText(step.details, 'ticket');

export const getDetailText = (details: unknown, key: string): string | undefined => {
	if (typeof details !== 'object' || details === null) {
		return undefined;
	}

	const value = (details as Record<string, unknown>)[key];

	return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;
};

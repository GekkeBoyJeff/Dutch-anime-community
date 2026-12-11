// What: one field of an audit log step's details as text: a string as it is, a number as its digits, anything else
// undefined.
// Why: the database keeps the details of each step as JSON. The log's one loader (loadLogSteps) turns them into
// sentences, and loadLogPeople finds the other member of a link in them.
// Use: const colour = getDetailText(step.details, 'colour');

export const getDetailText = (details: unknown, key: string): string | undefined => {
	if (typeof details !== 'object' || details === null) {
		return undefined;
	}

	const value = (details as Record<string, unknown>)[key];

	return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;
};

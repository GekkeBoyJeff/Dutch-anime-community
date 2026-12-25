// A value in its column of a table or, when there is none, "—" in the quiet colour.
export const buildValueCell = (value: string | undefined) => {
	if (!value) {
		return {
			kind: 'text' as const,
			value: '—',
			tone: 'quiet' as const,
		};
	}

	return {
		kind: 'text' as const,
		value,
	};
};

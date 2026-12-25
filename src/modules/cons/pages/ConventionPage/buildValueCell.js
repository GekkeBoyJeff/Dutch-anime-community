// A value in its column of a table or, when there is none, "—" in the quiet colour.
export const buildValueCell = (value) => {
	if (!value) {
		return {
			kind: 'text',
			value: '—',
			tone: 'quiet',
		};
	}

	return {
		kind: 'text',
		value,
	};
};

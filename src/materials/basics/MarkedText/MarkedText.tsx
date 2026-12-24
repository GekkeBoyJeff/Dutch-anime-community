import type { ReactNode } from 'react';

export type MarkedTextProps = {
	// The text.
	text: string;
	// What was typed; empty marks nothing.
	query: string;
};

/**
 * MarkedText is a text with every place a typed word stands in marked, case ignored: how a list that finds as you type
 * shows why a row was found.
 */
const MarkedText = ({
	text,
	query,
}: MarkedTextProps) => {
	const word = query.trim().toLowerCase();
	const parts: ReactNode[] = [];
	let start = 0;
	let found = word ? text.toLowerCase().indexOf(word) : -1;

	while (found !== -1) {
		parts.push(text.slice(start, found));
		parts.push(
			<mark
				key={found}
				className="marked-text-mark"
			>
				{text.slice(found, found + word.length)}
			</mark>,
		);
		start = found + word.length;
		found = text.toLowerCase().indexOf(word, start);
	}

	parts.push(text.slice(start));

	return <span className="marked-text">{parts}</span>;
};

export default MarkedText;

// FactList is a list of short facts, each a label with what it says: the programme of an event (a time and what
// happens), what is good to know before you go, who Amelia is, the sums of a year on "Geld", or a member's own details
// on "Jij". The labels line up in one column, as wide as the longest label, or stand above their values in two columns.

import { classNames } from '@/lib/classNames';

// One row: a short label and what it says.
export type Fact = {
	// The short label in front: 'Leeftijd', '13:00', 'Gebouwd door'.
	label: string;
	// What it says: 'Iedereen, onder de 16 met toestemming van je ouders.'.
	value: string;
	// Marks the row as a total in the 'end-value' list: the label medium and as dark as the value. Defaults to false.
	isTotal?: boolean;
	// Colours the value in the 'end-value' list: green for a gain ('positive'), red for a loss ('negative'). Defaults to
	// none.
	tone?: 'positive' | 'negative';
};

export type FactListProps = {
	// The rows, in the order they are read. Defaults to none.
	items?: Fact[];
	// How the rows look: 'standard', a medium label beside a softer value, with a line above and below every row;
	// 'strong-value', a small grey label beside a medium value, with more room per row, no line above the first row or
	// below the last, and on a phone the label above its value; 'end-value', small type with a grey label and its
	// medium value at the end of the line, and a line only between the rows; or 'grid', the facts two by two without
	// lines, each a small grey label above its medium value. Defaults to 'standard'.
	variant?: 'standard' | 'strong-value' | 'end-value' | 'grid';
};

const FactList = ({
	items = [],
	variant = 'standard',
}: FactListProps) => {
	return (
		<dl className={classNames('fact-list', variant !== 'standard' && `is-${variant}`)}>
			{items.map((fact) => (
				<div
					key={fact.label}
					className={classNames('fact-list-row', fact.isTotal && 'is-total')}
				>
					<dt className="fact-list-label">{fact.label}</dt>
					<dd className={classNames('fact-list-value', fact.tone && `is-${fact.tone}`)}>{fact.value}</dd>
				</div>
			))}
		</dl>
	);
};

export default FactList;

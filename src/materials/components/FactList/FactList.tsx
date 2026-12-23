// FactList is a list of short facts, each a label with what it says: the programme of an event (a time and what
// happens), what is good to know before you go, who Amelia is, the sums of a year on "Geld", or a member's own details
// on "Jij", what to know about a con, or the questions of a form with their answers. The labels line up in one column,
// as wide as the longest label or of one fixed width, or stand above their values in two columns or in one.

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Link from '@/materials/basics/Link/Link';

// One row: a short label and what it says.
export type Fact = {
	// The short label in front: 'Leeftijd', '13:00', 'Gebouwd door'. In the 'two-column' list it may be empty: the value
	// then stands across both columns as plain text.
	label: string;
	// What it says: 'Iedereen, onder de 16 met toestemming van je ouders.'.
	value: string;
	// Where the value leads, such as the site of a con. Defaults to none.
	url?: string;
	// Marks the row as a total in the 'end-value' list: the label medium and as dark as the value. Defaults to false.
	isTotal?: boolean;
	// Colours the value in the 'end-value' list: green for a gain ('positive'), red for a loss ('negative'). Defaults to
	// none.
	tone?: 'positive' | 'negative';
	// A button at the end of the row in the 'stacked' list, such as one that copies a phone number. Defaults to none.
	action?: ButtonProps;
};

export type FactListProps = {
	// The rows, in the order they are read. Defaults to none.
	items?: Fact[];
	// How the rows look: 'standard', a medium label beside a softer value, with a line above and below every row;
	// 'strong-value', a small grey label beside a medium value, with more room per row, no line above the first row or
	// below the last, and on a phone the label above its value; 'end-value', small type with a grey label and its
	// medium value at the end of the line, and a line only between the rows; or 'grid', the facts two by two without
	// lines, each a small grey label above its medium value; or 'label-column', small type with a grey label in a column of
	// one fixed width beside its dark value and a line above every row, and on a phone the label above its medium value
	// with a line under every row; or 'stacked', one column of rows, each a small grey label above its value, with a line
	// between the rows; or 'two-column', the facts two by two from the tablet up and under each other on a phone, each a
	// small grey label above its value in plain text, and a fact without a label across both columns. Defaults to
	// 'standard'.
	variant?: 'standard' | 'strong-value' | 'end-value' | 'grid' | 'label-column' | 'stacked' | 'two-column';
};

const FactList = ({
	items = [],
	variant = 'standard',
}: FactListProps) => {
	return (
		<dl className={classNames('fact-list', variant !== 'standard' && `is-${variant}`)}>
			{items.map((fact, index) => (
				<div
					// Two facts can share a label, or have none, and the list never changes order while it shows.
					key={`${fact.label}-${index}`}
					className={classNames('fact-list-row', fact.isTotal && 'is-total', fact.action && 'has-action', !fact.label && 'is-unlabelled')}
				>
					{fact.label && <dt className="fact-list-label">{fact.label}</dt>}
					<dd className={classNames('fact-list-value', fact.tone && `is-${fact.tone}`)}>
						{fact.url && (
							<Link
								value={fact.value}
								url={fact.url}
							/>
						)}
						{!fact.url && fact.value}
					</dd>
					{fact.action && (
						<dd className="fact-list-action">
							<Button
								size="small"
								{...fact.action}
							/>
						</dd>
					)}
				</div>
			))}
		</dl>
	);
};

export default FactList;

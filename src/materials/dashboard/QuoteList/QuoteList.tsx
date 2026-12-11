// QuoteList is quotes one under the other, kept apart by a line, the first flush with what is above it.

import Quote from '@/materials/dashboard/Quote/Quote';

export type QuoteListProps = {
	// What people wrote, in order, without the quotation marks.
	items: string[];
};

const QuoteList = ({ items }: QuoteListProps) => (
	<div className="quote-list">
		{items.map((text, place) => (
			<Quote
				key={place}
				text={text}
			/>
		))}
	</div>
);

export default QuoteList;

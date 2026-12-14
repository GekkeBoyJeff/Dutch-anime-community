// QuoteList is quotes together: one under the other, kept apart by a line, the first flush with what is above it; or
// as a grid of small cards, three in a row on a desktop.

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Quote from '@/materials/dashboard/Quote/Quote';
import type { QuoteProps } from '@/materials/dashboard/Quote/Quote';

export type QuoteListProps = {
	// The quotes, in order.
	items: QuoteProps[];
	// 'grid' for small cards side by side. Defaults to 'list'.
	variant?: 'list' | 'grid';
};

const QuoteList = ({
	items,
	variant = 'list',
}: QuoteListProps) => {
	if (variant === 'grid') {
		return (
			<Columns className="quote-list is-grid">
				{items.map((quote, place) => (
					<Column
						key={place}
						span={{
							default: 12,
							tablet: 6,
							desktop: 4,
						}}
					>
						<Quote
							text={quote.text}
							caption={quote.caption}
						/>
					</Column>
				))}
			</Columns>
		);
	}

	return (
		<div className="quote-list is-list">
			{items.map((quote, place) => (
				<Quote
					key={place}
					text={quote.text}
					caption={quote.caption}
				/>
			))}
		</div>
	);
};

export default QuoteList;

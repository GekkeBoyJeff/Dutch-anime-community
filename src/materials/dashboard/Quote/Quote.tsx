// Quote is someone's own words in the dashboard, such as an answer to a survey or what a staff member wrote with their
// blocks. Quotes in a row are kept apart by a line.

import { classNames } from '@/lib/classNames';

export type QuoteProps = {
	// What someone wrote, without the quotation marks ("Mijn trein naar huis gaat om 15:30.").
	text: string;
	// Extra classes on the root element.
	className?: string;
};

const Quote = ({
	text,
	className,
}: QuoteProps) => {
	return (
		<blockquote className={classNames('quote', className)}>
			“{text}”
		</blockquote>
	);
};

export default Quote;

export type QuoteProps = {
	// What someone wrote, without the quotation marks ("Mijn trein naar huis gaat om 15:30.").
	text: string;
};

/**
 * Quote is someone's own words in the dashboard, between quotation marks, such as why a staff member asks to be taken
 * out of the roster.
 */
const Quote = ({ text }: QuoteProps) => {
	return (
		<figure className="quote">
			<blockquote className="quote-text">
				“{text}”
			</blockquote>
		</figure>
	);
};

export default Quote;

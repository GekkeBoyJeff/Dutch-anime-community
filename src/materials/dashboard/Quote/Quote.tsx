// Quote is someone's own words in the dashboard, such as an answer to a survey or what a staff member wrote with their
// blocks. Quotes in a row are kept apart by a line.

export type QuoteProps = {
	// What someone wrote, without the quotation marks ("Mijn trein naar huis gaat om 15:30.").
	text: string;
};

const Quote = ({ text }: QuoteProps) => {
	return (
		<blockquote className="quote">
			“{text}”
		</blockquote>
	);
};

export default Quote;

// Quote is someone's own words in the dashboard, such as an answer to a survey or what a staff member wrote with their
// blocks, with who wrote them or more about them under it when that is known. Quotes in a row are kept apart by a line.

export type QuoteProps = {
	// What someone wrote, without the quotation marks ("Mijn trein naar huis gaat om 15:30.").
	text: string;
	// A line under the words, such as who wrote them ("Gaf een 2 · Anoniem"). Defaults to none.
	caption?: string;
};

const Quote = ({
	text,
	caption,
}: QuoteProps) => {
	return (
		<figure className="quote">
			<blockquote className="quote-text">
				“{text}”
			</blockquote>
			{caption && (
				<figcaption className="quote-caption">{caption}</figcaption>
			)}
		</figure>
	);
};

export default Quote;

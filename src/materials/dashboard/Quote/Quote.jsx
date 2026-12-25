/**
 * Quote is someone's own words in the dashboard, between quotation marks, such as why a staff member asks to be taken
 * out of the roster.
 */
const Quote = ({ text }) => {
	return (
		<figure className="quote">
			<blockquote className="quote-text">
				“{text}”
			</blockquote>
		</figure>
	);
};

export default Quote;

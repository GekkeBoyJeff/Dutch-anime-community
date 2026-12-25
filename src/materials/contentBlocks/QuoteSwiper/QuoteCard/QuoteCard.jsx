import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';

/**
 * QuoteCard is a member in their own words: a large quote with a quotation mark above it, and below it who said it and
 * how long they are a member. The round beside the name shows the letters of the name, never a photo: members do not
 * want their face on the site.
 */
const QuoteCard = ({
	quote,
	member,
	className,
}) => {
	return (
		<figure className={classNames('quote-card', className)}>
			<blockquote className="quote-card-quote">{quote}</blockquote>

			<figcaption className="quote-card-member">
				<Avatar name={member.name} />
				<span>
					<span className="quote-card-name">{member.name}</span>
					{member.detail && (
						<span className="body is-caption quote-card-detail">{member.detail}</span>
					)}
				</span>
			</figcaption>
		</figure>
	);
};

export default QuoteCard;

// QuoteCard is a member in their own words, in the block "In hun eigen woorden": the quote, and below it who said it,
// how long they are a member and how often they visited the stand.

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';

// The member who said it. Only members, never staff: the block is about what it is like to be part of DAC.
export type QuoteCardMember = {
	// Their name, e.g. "Name Surname".
	name: string;
	// Their Discord photo. Defaults to none: the first letters of the name show.
	avatarUrl?: string;
	// How long they are a member and how often they came by the stand, e.g. "Lid sinds 2019 · 12 keer bij de stand".
	// Defaults to none.
	detail?: string;
};

export type QuoteCardProps = {
	// What the member said.
	quote: string;
	// Who said it.
	member: QuoteCardMember;
	// Larger, with a quotation mark above it, for the one quote that opens the block. Defaults to false.
	isLarge?: boolean;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const QuoteCard = ({
	quote,
	member,
	isLarge = false,
	className,
}: QuoteCardProps) => {
	return (
		<figure className={classNames('quote-card', isLarge && 'is-large', className)}>
			<blockquote className="quote-card-quote">{quote}</blockquote>

			<figcaption className="quote-card-member">
				<Avatar
					src={member.avatarUrl}
				/>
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

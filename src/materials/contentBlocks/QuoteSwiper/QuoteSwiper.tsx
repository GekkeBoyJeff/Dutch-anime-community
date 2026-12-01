// QuoteSwiper is the "Citaten" block: quotes in large cards that you swipe through one at a time, the next one peeking
// in, and a note under them that asks for your own story. Members on their first meetup, for example, so a newcomer
// hears it from members rather than from DAC.

import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Note from '@/materials/components/Note/Note';
import type { NoteProps } from '@/materials/components/Note/Note';
import QuoteCard from '@/materials/components/QuoteCard/QuoteCard';
import type { QuoteCardMember } from '@/materials/components/QuoteCard/QuoteCard';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';
import Swiper from '@/materials/components/Swiper/Swiper';

// One quote as the page editor stores it.
type QuoteSwiperItem = {
	// What the member said. Defaults to none.
	quote?: string;
	// Who said it. Defaults to none.
	member?: QuoteCardMember;
};

export type QuoteSwiperProps = {
	// The section head: the label, the title and the intro.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The quotes, one card each, in the order you swipe through them. Defaults to none.
	items?: QuoteSwiperItem[];
	// The note under the quotes, such as "Ook een verhaal?" with a link to Discord. Without a title there is no note.
	// Defaults to none.
	note?: NoteProps;
	// The section's colour. Defaults to Paper ('light').
	colorset?: Colorset;
};

const QuoteSwiper = ({
	heading,
	level = 2,
	items = [],
	note,
	colorset = 'light',
}: QuoteSwiperProps) => {
	// A quote still being filled in, in the page editor, waits until it has words and a name.
	const quotes = items.filter((item) => item.quote && item.member?.name);

	return (
		<Section
			colorset={colorset}
			className="quote-swiper"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
						className="quote-swiper-head"
					/>
				)}

				<Swiper
					ariaLabel={heading?.title || 'Citaten'}
					className="quote-swiper-slides"
				>
					{quotes.map((item, index) => (
						<QuoteCard
							// The quotes have no id of their own and keep their order.
							key={index}
							quote={item.quote ?? ''}
							member={{
								name: item.member?.name ?? '',
								detail: item.member?.detail,
							}}
						/>
					))}
				</Swiper>

				{/* The note is passed by name: it comes from the page editor, and a spread would hand any key it holds to the
				HTML element. */}
				{note?.title && (
					<Note
						title={note.title}
						text={note.text}
						action={note.action && {
							value: note.action.value,
							url: note.action.url,
							target: note.action.target,
						}}
						actionStyle="link"
						className="quote-swiper-note"
					/>
				)}
			</Container>
		</Section>
	);
};

export default QuoteSwiper;

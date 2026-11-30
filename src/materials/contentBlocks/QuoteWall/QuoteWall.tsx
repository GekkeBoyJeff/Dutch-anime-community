// QuoteWall is the "Muur met citaten" block: a wall of quote cards and photos with an invite to add your own, such as
// members on their first meetup, so a newcomer hears it from members rather than from DAC. Each screen width gets its
// own wall, because what fits three columns does not read the same in one.

import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import type { ColumnSpan } from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import type { LinkProps } from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Note from '@/materials/components/Note/Note';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import QuoteCard from '@/materials/components/QuoteCard/QuoteCard';
import type { QuoteCardMember } from '@/materials/components/QuoteCard/QuoteCard';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// The screens that each get a wall of their own.
type Screen = 'phone' | 'tablet' | 'desktop';

// Where a part stands per screen: the number of its column on that screen's wall, counted from the left, or 'none' to
// leave it out there. A phone has one column, a tablet two and a desktop three. Stored as text, the way the page editor
// stores a choice.
type QuoteWallPlace = {
	// On a phone: in its one column, or not.
	phone?: '1' | 'none';
	// On a tablet: the left or the right column, or not.
	tablet?: '1' | '2' | 'none';
	// On a desktop: the left, the middle or the right column, or not.
	desktop?: '1' | '2' | '3' | 'none';
};

// One part of the wall as the page editor stores it, and where it stands on the phone, the tablet and the desktop.
// Within a column the parts keep the order of the list. A part without a place for a screen is not on that screen's
// wall.
type QuoteWallItem = {
	// What the part is: a member's quote, the large quote that opens the wall, a photo of where it happened, or the
	// invite to share your own story. Defaults to 'quote'.
	variant?: 'quote' | 'large' | 'photo' | 'invite';
	// What the member said (quote and large). Defaults to none.
	quote?: string;
	// Who said it (quote and large). Defaults to none.
	member?: QuoteCardMember;
	// The photo (photo). Defaults to none: the grey frame shows.
	media?: MediaProps;
	// The first line: where the photo was taken (photo), or the question of the invite, e.g. "Ook een verhaal?".
	// Defaults to none.
	title?: string;
	// The second line: the event the photo is from (photo), or what the invite asks you to do (invite). Defaults to
	// none.
	text?: string;
	// The link at the bottom of the invite, e.g. "Word lid". Defaults to none.
	action?: LinkProps;
	// The column per screen, e.g. { phone: '1', tablet: '2', desktop: '3' }. Without it the part is on no wall.
	place?: QuoteWallPlace;
};

export type QuoteWallProps = {
	// The section head: the label, the title and the intro.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The parts of the wall: quotes, one large quote, photos and the invite to share your own story, each with its
	// column per screen (see QuoteWallItem). A wall shows only the parts placed on it. Defaults to none.
	items?: QuoteWallItem[];
	// The section's colour: White ('white') where the section above is Paper. Defaults to Paper ('light').
	colorset?: Colorset;
};

// How the wall is laid out per screen: how many columns, and how wide each is on the 12-column grid.
type QuoteWallLayout = {
	screen: Screen;
	columns: number;
	span: ColumnSpan;
};

const WALLS: QuoteWallLayout[] = [
	{
		screen: 'phone',
		columns: 1,
		span: 12,
	},
	{
		screen: 'tablet',
		columns: 2,
		span: 6,
	},
	{
		screen: 'desktop',
		columns: 3,
		span: 4,
	},
];

// The columns of one wall, from the left: in each the parts placed in it on that screen, in the order of the list.
const groupIntoStacks = (items: QuoteWallItem[], wall: QuoteWallLayout): QuoteWallItem[][] => {
	const stacks: QuoteWallItem[][] = [];

	for (let column = 1; column <= wall.columns; column += 1) {
		stacks.push(items.filter((item) => item.place?.[wall.screen] === String(column)));
	}

	return stacks;
};

// Which part of a column grows to the bottom of the wall, so the columns end level: a photo at the top of the first
// column, which opens the wall and runs its full height, or else the last part of the column.
const findGrowingIndex = (stack: QuoteWallItem[], column: number): number => {
	if (column === 0 && stack[0]?.variant === 'photo') {
		return 0;
	}

	return stack.length - 1;
};

type QuoteWallPartProps = {
	// The part as the page editor stores it.
	item: QuoteWallItem;
	// Extra classes: is-growing on the part that grows to the bottom of its column. Defaults to none.
	className?: string;
};

// The largest a photo is drawn, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 704,
	tablet: 576,
	desktop: 400,
};

// One part of the wall: a member's quote, a photo with the place and the event under it, or the invite to share your
// own story.
const QuoteWallPart = ({
	item,
	className,
}: QuoteWallPartProps) => {
	if (item.variant === 'photo') {
		return (
			<figure className={classNames('quote-wall-photo', className)}>
				{item.media?.src ? (
					<Media
						src={item.media.src}
						alt={item.media.alt}
						crop={item.media.crop}
						size={IMAGE_SIZE}
						ratio="4by3"
						className="quote-wall-photo-media"
					/>
				) : (
					<PhotoPlaceholder
						size={IMAGE_SIZE}
						ratio="4by3"
						className="quote-wall-photo-media"
					/>
				)}
				{(item.title || item.text) && (
					<figcaption className="body is-small quote-wall-photo-caption">
						{item.title && (
							<span className="quote-wall-photo-title">{item.title}</span>
						)}
						{item.text && (
							<span className="quote-wall-photo-text">{item.text}</span>
						)}
					</figcaption>
				)}
			</figure>
		);
	}

	// The link is passed by name: it comes from the page editor, and a spread would hand any key it holds to the HTML
	// element.
	if (item.variant === 'invite') {
		return (
			<Note
				title={item.title ?? ''}
				text={item.text}
				action={item.action && {
					value: item.action.value,
					url: item.action.url,
					target: item.action.target,
				}}
				actionStyle="link"
				className={classNames('quote-wall-invite', className)}
			/>
		);
	}

	// A quote still being filled in, in the page editor, waits until it has words and a member.
	if (!item.quote || !item.member) {
		return null;
	}

	return (
		<QuoteCard
			quote={item.quote}
			member={item.member}
			isLarge={item.variant === 'large'}
			className={className}
		/>
	);
};

const QuoteWall = ({
	heading,
	level = 2,
	items = [],
	colorset = 'light',
}: QuoteWallProps) => {
	return (
		<Section
			colorset={colorset}
			className="quote-wall"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
						className="quote-wall-head"
					/>
				)}

				{/* All three walls are in the page; QuoteWall.scss shows only the one for the screen's width. */}
				{WALLS.map((wall) => (
					<Columns
						key={wall.screen}
						className={classNames('quote-wall-wall', `is-${wall.screen}`)}
					>
						{groupIntoStacks(items, wall).map((stack, column) => (
							<Column
								// A column has no id of its own; the walls never change order.
								key={column}
								span={wall.span}
								className="quote-wall-stack"
							>
								{stack.map((item, index) => (
									<QuoteWallPart
										// The parts have no id of their own and keep their order.
										key={index}
										item={item}
										className={classNames(index === findGrowingIndex(stack, column) && 'is-growing')}
									/>
								))}
							</Column>
						))}
					</Columns>
				))}
			</Container>
		</Section>
	);
};

export default QuoteWall;

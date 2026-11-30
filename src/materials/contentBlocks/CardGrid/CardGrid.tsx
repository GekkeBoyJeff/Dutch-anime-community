// CardGrid is the "Kaarten" block: a head above cards in rows of two, three or four, each with a title, a sentence or
// two and, when it has one, a mark above the title (its number, an icon or a short code) and a button. Such as what DAC
// stands for (Over DAC), how to report something (Regels en veiligheid) or the commands of Amelia.

import type { Action } from '@/materials/basics/Actions/Actions';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import type { ResponsiveSpan } from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// One card.
export type CardGridItem = {
	// An icon above the title, in a small rounded square: 'heart-filled'. Defaults to none.
	icon?: IconName;
	// A short code above the title, in a dark chip, such as a command you type to Amelia: '/kaart'. Defaults to none.
	code?: string;
	// What the card is about, in a few words: 'Gratis'.
	title: string;
	// One or two sentences under the title. Defaults to none.
	text?: string;
	// A button at the bottom of the card: 'Naar #melden'. Without a variant it is 'primary'. Defaults to none.
	action?: Action;
};

// How many cards stand side by side on a desktop.
export type CardGridColumns = 2 | 3 | 4;

export type CardGridProps = {
	// The section's colour, one of the five colorsets. Defaults to Paper ('light'), so the white cards stand out.
	colorset?: Colorset;
	// The head above the cards (see SectionHeadProps): a word above the title, one sentence with a full stop and an
	// intro. Defaults to none.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// How many cards stand side by side on a desktop (see COLUMN_SPANS for the smaller screens). Defaults to 3.
	columns?: CardGridColumns;
	// Puts the card's place in the list above its title (01, 02, …), for steps that happen in this order. Defaults to
	// false.
	isNumbered?: boolean;
	// The cards, in their order. Defaults to none.
	items?: CardGridItem[];
	// An id, so a link can jump to the cards: 'commands' for 'Alle commands' on the Amelia page. Defaults to none.
	id?: string;
};

// The width of a card per number of columns. Two and four go two to a row on a tablet; three stack until the desktop,
// where a third of the row is wide enough for a card with a button. On a phone the cards always stack.
const COLUMN_SPANS: Record<CardGridColumns, ResponsiveSpan> = {
	2: {
		default: 12,
		tablet: 6,
	},
	3: {
		default: 12,
		desktop: 4,
	},
	4: {
		default: 12,
		tablet: 6,
		desktop: 3,
	},
};

// The two-digit number of a card: the first is '01'.
const formatCardNumber = (index: number): string => {
	return String(index + 1).padStart(2, '0');
};

const CardGrid = ({
	colorset = 'light',
	heading,
	level = 2,
	columns = 3,
	isNumbered = false,
	items = [],
	id,
}: CardGridProps) => {
	return (
		<Section
			colorset={colorset}
			id={id}
			className="card-grid"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
						className="card-grid-head"
					/>
				)}

				<Columns>
					{items.map((item, index) => (
						<Column
							key={item.title}
							span={COLUMN_SPANS[columns]}
							className="card-grid-card"
						>
							{(isNumbered || item.icon || item.code) && (
								<div className="card-grid-marks">
									{isNumbered && (
										<span className="card-grid-number">{formatCardNumber(index)}</span>
									)}
									{item.icon && (
										<span
											className="card-grid-icon"
											data-colorset="primary"
										>
											<Icon name={item.icon} />
										</span>
									)}
									{item.code && (
										<code
											className="card-grid-code"
											data-colorset="dark"
										>
											{item.code}
										</code>
									)}
								</div>
							)}
							<Title
								value={item.title}
								size={3}
								element="h3"
							/>
							{item.text && (
								<Content
									value={item.text}
									size="standard"
									className="card-grid-text"
								/>
							)}
							{item.action && (
								<Button
									variant={item.action.variant}
									url={item.action.url}
									target={item.action.target}
									icon={item.action.icon}
									value={item.action.value}
									className="card-grid-action"
								/>
							)}
						</Column>
					))}
				</Columns>
			</Container>
		</Section>
	);
};

export default CardGrid;

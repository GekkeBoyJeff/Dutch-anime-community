// GroupedCards is the "Kaarten per groep" block: cards under a head per group, such as every con DAC goes to, grouped
// by what DAC does there (a stand, events in the hall, a meetup), each with the next date when it is in the agenda.

import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import type { ColumnSpan } from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// The colour behind Amelia on a poster: Plum ('dark'), Butter ('primary') or one of the soft tints.
export type GroupedCardsTint = 'dark' | 'primary' | 'green' | 'orange' | 'blue';

// What a con without a photo shows instead: Amelia, the DAC mascot, on a colour, with a tag about what we do there.
export type GroupedCardsPoster = {
	// The colour behind Amelia (see GroupedCardsTint).
	tint: GroupedCardsTint;
	// The picture of Amelia: '/media/amelia-zwaait.webp'.
	pictureUrl: string;
	// A tag in the corner: 'AMQ · Trivia', 'Meetup'.
	tag?: string;
};

// One con.
export type GroupedCardsCard = {
	// The name of the con: 'Dutch Comic Con'.
	name: string;
	// What DAC does there, in a line: 'Zomer en winter · stand en DAC Meet'.
	line?: string;
	// The next date, written out, when the con is in the agenda: 'Volgende: 21 en 22 november'. Leave it out when no
	// date is known yet; the card then says the block's `noDateLabel`.
	nextDate?: string;
	// A photo of DAC at the con. Defaults to none.
	media?: MediaProps;
	// What the card shows without a photo. Defaults to none.
	poster?: GroupedCardsPoster;
};

// The cons of one kind: with a stand, with events in the hall, or with a meetup.
export type GroupedCardsGroup = {
	// The kind of con: 'Met een stand'.
	title: string;
	// What DAC does at this kind of con, in a sentence or two.
	intro?: string;
	// The cons of this kind. Two or three side by side; a phone scrolls through them sideways. Defaults to none.
	cons?: GroupedCardsCard[];
};

export type GroupedCardsProps = {
	// The section's colour, one of the five colorsets. Defaults to Paper ('light').
	colorset?: Colorset;
	// The section head: label, title and intro.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The kinds of con, each with its cons. Defaults to none.
	items?: GroupedCardsGroup[];
	// What a con without a date in the agenda says: 'Datum volgt in de agenda'.
	noDateLabel: string;
};

// How many columns one con takes: two side by side, or three when there are more.
const getConSpan = (count: number): ColumnSpan => (count > 2 ? 4 : 6);

// The largest a con's photo and its poster picture are drawn, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 584,
	tablet: 576,
	desktop: 400,
};
const POSTER_SIZE: MediaSize = {
	default: 376,
	tablet: 376,
	desktop: 264,
};

const GroupedCards = ({
	colorset = 'light',
	heading,
	level = 2,
	items = [],
	noDateLabel,
}: GroupedCardsProps) => {
	return (
		<Section
			colorset={colorset}
			className="grouped-cards"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
						className="grouped-cards-head"
					/>
				)}

				{items.map((group) => {
					const cons = group.cons ?? [];

					return (
						<Columns
							key={group.title}
							className="grouped-cards-group"
						>
							<Column
								span={{
									default: 12,
									desktop: 4,
								}}
							>
								<h3 className="title is-h3">{group.title}</h3>
								{group.intro && (
									<p className="body grouped-cards-group-intro">{group.intro}</p>
								)}
								<p className="body is-small grouped-cards-group-count">
									{cons.length === 1 ? '1 con' : `${cons.length} cons`}
								</p>
							</Column>

							<Column
								span={{
									default: 12,
									desktop: 8,
								}}
							>
								<Columns
									scroll={{
										default: 83,
									}}
								>
									{cons.map((con) => (
										<Column
											key={con.name}
											span={{
												default: 12,
												tablet: getConSpan(cons.length),
											}}
										>
											{con.media?.src && (
												<Media
													{...con.media}
													size={IMAGE_SIZE}
													ratio="4by3"
												/>
											)}
											{!con.media?.src && con.poster && (
												<div
													className={classNames('grouped-cards-poster', `is-${con.poster.tint}`)}
													// Plum and Butter are colorsets, so the tag on them takes their tag colour.
													data-colorset={con.poster.tint === 'dark' || con.poster.tint === 'primary' ? con.poster.tint : undefined}
												>
													{con.poster.tag && (
														<Tag
															value={con.poster.tag}
															className="grouped-cards-poster-tag"
														/>
													)}
													<Media
														variant="plain"
														src={con.poster.pictureUrl}
														alt=""
														size={POSTER_SIZE}
														ratio="1by1"
														className="grouped-cards-poster-picture"
													/>
												</div>
											)}

											<h4 className="title is-h4 grouped-cards-con-name">{con.name}</h4>
											{con.line && (
												<p className="body is-small grouped-cards-con-line">{con.line}</p>
											)}
											{con.nextDate && (
												<p className="body is-caption grouped-cards-date is-set">
													<Icon name="calendar" />
													{con.nextDate}
												</p>
											)}
											{!con.nextDate && (
												<p className="body is-caption grouped-cards-date">{noDateLabel}</p>
											)}
										</Column>
									))}
								</Columns>
							</Column>
						</Columns>
					);
				})}
			</Container>
		</Section>
	);
};

export default GroupedCards;

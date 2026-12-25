import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';

// How many columns one con takes: two side by side, or three when there are more.
const getConSpan = (count) => (count > 2 ? 4 : 6);

// The largest a con's photo and its poster picture are drawn, measured on the site.
const IMAGE_SIZE = {
	default: 584,
	tablet: 576,
	desktop: 400,
};
const POSTER_SIZE = {
	default: 376,
	tablet: 371,
	desktop: 258,
};

/**
 * GroupedCards is the "Kaarten per groep" block: cards under a head per group, such as every con DAC goes to, grouped
 * by what DAC does there (a stand, events in the hall, a meetup), each with the next date when it is in the agenda.
 */
const GroupedCards = ({
	// The section's colour, one of the colorsets. Defaults to Paper ('light').
	colorset = 'light',
	// The section head: label, title and intro.
	heading,
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level = 2,
	// The kinds of con, each with its cons: with a stand, with events in the hall, or with a meetup.
	// title: The kind of con: 'Met een stand'.
	// intro: What DAC does at this kind of con, in a sentence or two.
	// cons: The cons of this kind. Two or three side by side; a phone scrolls through them sideways.
	//   name: The name of the con: 'Dutch Comic Con'.
	//   line: What DAC does there, in a line: 'Zomer en winter · stand en DAC Meet'.
	//   nextDate: The next date, written out, when the con is in the agenda: 'Volgende: 21 en 22 november'. Leave it out
	//     when no date is known yet; the card then says the block's `noDateLabel`.
	//   media: A photo of DAC at the con.
	//   poster: What the card shows without a photo: Amelia, the DAC mascot, on a colour, with a tag about what we do
	//     there.
	//     tint: The colour behind Amelia on a poster: Plum ('dark'), Butter ('primary') or one of the soft tints, a
	//       choice of "Kleur zonder foto" in GroupedCards.editor.js.
	//     pictureUrl: The picture of Amelia: '/media/amelia-zwaait.webp'.
	//     tag: A tag in the corner: 'AMQ · Trivia', 'Meetup'.
	items = [],
	// What a con without a date in the agenda says: 'Datum volgt in de agenda'.
	noDateLabel,
}) => {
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
					/>
				)}

				{items.map((group) => {
					const cons = group.cons ?? [];

					return (
						<Columns key={group.title}>
							<Column span={{ desktop: 4 }}>
								<Title value={group.title} size={3} />
								{group.intro && (
									<p className="body grouped-cards-group-intro">{group.intro}</p>
								)}
								<p className="body is-small grouped-cards-group-count">
									{cons.length === 1 ? '1 con' : `${cons.length} cons`}
								</p>
							</Column>

							<Column span={{ desktop: 8 }}>
								<Columns
									scroll={{
										default: 83,
									}}
								>
									{cons.map((con) => (
										<Column
											key={con.name}
											span={{ tablet: getConSpan(cons.length) }}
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
														<Tag value={con.poster.tag} />
													)}
													<Media
														variant="plain"
														src={con.poster.pictureUrl}
														alt=""
														size={POSTER_SIZE}
														ratio="1by1"
													/>
												</div>
											)}

											<Title value={con.name} size={4} />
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

// EventHighlights is the "Uitgelichte evenementen" block: the next three events, as the rows of the agenda beside the
// head on a desktop and under it on a tablet and a phone. When nothing is planned, one card asks members to propose
// something themselves.

import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import EventRows from '@/materials/components/EventRows/EventRows';
import type { EventRowsItem } from '@/materials/components/EventRows/EventRows';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

export type EventHighlightsProps = {
	// The section head: the label, the title, the intro and the link under it to the whole agenda ("Hele agenda").
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The next events, in date order. loadEventHighlights fills in the next three from Evenementen. Defaults to none.
	items?: EventRowsItem[];
	// The channel on Discord where members propose an event, opened by "Zelf iets voorstellen" when nothing is planned.
	// Without it that button is left out.
	ideasUrl?: string;
	// The section's colour: White ('white') where the section above is Paper. Defaults to Paper ('light').
	colorset?: Colorset;
};

// The past events are on the agenda page, so "Ook eerder geweest" leads there.
const PAST_URL = '/agenda';

// The drawing of Amelia in the card for an empty agenda, at its largest.
const IMAGE_SIZE = 176;

const EventHighlights = ({
	heading,
	level = 2,
	items = [],
	ideasUrl,
	colorset = 'light',
}: EventHighlightsProps) => {
	// The empty card's title is one level under the block's title, like the months above the events.
	const EmptyTitle = level === 1 ? 'h2' : 'h3';

	return (
		<Section
			colorset={colorset}
			size="s"
			className="event-highlights"
		>
			<Container>
				<Columns className="event-highlights-columns">
					{heading && (
						<Column
							span={{
								default: 12,
								desktop: 4,
							}}
						>
							<SectionHead
								{...heading}
								level={level}
								layout="beside"
							/>
						</Column>
					)}

					<Column
						span={{
							default: 12,
							desktop: 8,
						}}
					>
						{items.length > 0 && (
							<EventRows
								items={items}
								level={level === 1 ? 2 : 3}
								className="event-highlights-rows"
							/>
						)}

						{items.length === 0 && (
							<article className="event-highlights-empty">
								<span
									className="event-highlights-empty-lines"
									aria-hidden="true"
								/>
								<div className="event-highlights-empty-text">
									<EmptyTitle className="event-highlights-empty-title">Voorlopig niets vast gepland.</EmptyTitle>
									<p className="body event-highlights-empty-note">
										Zodra er iets vaststaat, zie je het hier. Heb je zelf een idee voor een meetup of avond? Stel het voor op Discord.
									</p>
									<div className="event-highlights-empty-actions">
										{ideasUrl && (
											<Button
												value="Zelf iets voorstellen"
												url={ideasUrl}
												icon="arrow-up-right"
											/>
										)}
										<Link
											value="Ook eerder geweest"
											url={PAST_URL}
											icon="arrow-right"
										/>
									</div>
								</div>
								<span className="event-highlights-empty-print">
									<PhotoPlaceholder
										name="sage"
										size={IMAGE_SIZE}
										ratio="16by10"
									/>
								</span>
							</article>
						)}
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default EventHighlights;

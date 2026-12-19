// EventListBlock is the "Lijst van evenementen" block: the next three events, as the rows of the agenda beside the
// head on a desktop and under it on a tablet and a phone, with the link to the whole agenda under the intro or under the
// rows. When nothing is planned, one card asks members to propose something themselves.

import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import GoldLines from '@/materials/basics/GoldLines/GoldLines';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';
import type { EventRowsItem } from '@/modules/events/components/EventRows/EventRows';
import EventRows from '@/modules/events/components/EventRows/EventRows';

export type EventListBlockProps = {
	// The section head: the label, the title, the intro and the link to the whole agenda ("Hele agenda"). The link stands
	// under the intro on a desktop and under the events on a tablet and a phone.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The next events, in date order. loadEventList fills in the next three from Evenementen. Defaults to none.
	items?: EventRowsItem[];
	// The channel on Discord where members propose an event, opened by "Zelf iets voorstellen" when nothing is planned.
	// Without it that button is left out.
	ideasUrl?: string;
	// The section's colour: White ('white') where the section above is Paper. Defaults to Paper ('light').
	colorset?: Colorset;
};

// The past events stand lower on the agenda page, in the section with the anchor "geweest".
const PAST_URL = '/agenda#geweest';

// The drawing of Amelia in the card for an empty agenda, at its largest.
const IMAGE_SIZE = 176;

const EventListBlock = ({
	heading,
	level = 2,
	items = [],
	ideasUrl,
	colorset = 'light',
}: EventListBlockProps) => {
	// The empty card's title is one level under the block's title, like the months above the events.
	const EmptyTitle = level === 1 ? 'h2' : 'h3';

	return (
		<Section
			colorset={colorset}
			size="s"
			className="event-list-block"
		>
			<Container>
				<Columns>
					{heading && (
						<Column
							span={{
								default: 12,
								desktop: 4,
							}}
						>
							<SectionHead
								label={heading.label}
								title={heading.title}
								intro={heading.intro}
								level={level}
							/>
						</Column>
					)}

					<Column
						span={{
							default: 12,
							desktop: 8,
						}}
						className="event-list-block-events"
					>
						{items.length > 0 && (
							<EventRows
								items={items}
								level={level === 1 ? 2 : 3}
							/>
						)}

						{items.length === 0 && (
							<article className="event-list-block-empty">
								<span className="event-list-block-empty-lines">
									<GoldLines variant="print" />
								</span>
								<div className="event-list-block-empty-text">
									<EmptyTitle className="event-list-block-empty-title">Voorlopig niets vast gepland.</EmptyTitle>
									<p className="body event-list-block-empty-note">
										Zodra er iets vaststaat, zie je het hier. Heb je zelf een idee voor een meetup of avond? Stel het voor op Discord.
									</p>
									<div className="event-list-block-empty-actions">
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
								<span className="event-list-block-empty-print">
									<PhotoPlaceholder
										name="sage"
										size={IMAGE_SIZE}
										ratio="16by10"
									/>
								</span>
							</article>
						)}
					</Column>

					{heading?.link && (
						<Column
							span={{
								default: 12,
								desktop: 4,
							}}
							className="event-list-block-link"
						>
							<Link
								value={heading.link.value}
								url={heading.link.url}
								icon="arrow-right"
							/>
						</Column>
					)}
				</Columns>
			</Container>
		</Section>
	);
};

export default EventListBlock;

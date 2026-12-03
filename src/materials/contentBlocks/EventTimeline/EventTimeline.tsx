'use client';

// EventTimeline is the "Evenementen op een tijdlijn" block: the coming events, so a visitor picks something and signs
// up. Per month the days stand on a dotted line, each with a card that says what, when, where, who goes and what it
// costs; filters show one kind at a time. It also runs in the browser ('use client'), so the filters change which
// events show without loading a page.

import { useState } from 'react';

import { useWhoGoes } from '@/hooks/useWhoGoes';
import type { WhoGoes } from '@/lib/loadWhoGoes';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Pill from '@/materials/basics/Pill/Pill';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import EventRows from '@/materials/components/EventRows/EventRows';
import type { EventRowsItem, EventRowsKind } from '@/materials/components/EventRows/EventRows';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

export type EventTimelineProps = {
	// The head: the label, the title and the intro. As the first block of the agenda page it is the head of the page,
	// so give it level 1 there.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The coming events, in date order. loadEventTimeline fills them from Evenementen. Defaults to none.
	items?: EventRowsItem[];
	// The section's colour: light (Paper) where the section above is white. Defaults to white.
	colorset?: Colorset;
};

const KINDS: EventRowsKind[] = ['online', 'meetup', 'con', 'creative'];

const DAY_MS = 24 * 60 * 60 * 1000;

// The slug of an event from its address: '/events/spelletjesmiddag/' gives 'spelletjesmiddag'.
const getSlugFromUrl = (url?: string): string => url?.split('/').filter(Boolean).at(-1) ?? '';

// How long until a day, in whole days of the visitor's calendar: 'vandaag', 'morgen', 'over 7 dagen'. Counted in the
// browser, so it is right on any day, not only on the day the site was built.
const formatCountdown = (startsAt: Date, now: Date): string | undefined => {
	const startDay = new Date(startsAt.getFullYear(), startsAt.getMonth(), startsAt.getDate());
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	const days = Math.round((startDay.getTime() - today.getTime()) / DAY_MS);

	if (days < 0) {
		return undefined;
	}

	if (days === 0) {
		return 'vandaag';
	}

	if (days === 1) {
		return 'morgen';
	}

	return `over ${days} dagen`;
};

// An event with what has loaded live put over it: how many go and the first faces, the places left and the countdown.
const addWhoGoes = (event: EventRowsItem, live?: WhoGoes): EventRowsItem => {
	if (!live) {
		return event;
	}

	return {
		...event,
		// Nobody yet is left out: "0 gaan" says nothing a newcomer needs.
		going: live.going > 0 ? live.going : undefined,
		faces: live.faces,
		placesLeft: live.placesLeft,
		countdown: formatCountdown(live.startsAt, new Date()),
	};
};

// The word for a kind on its filter.
const FILTER_LABELS: Record<EventRowsKind, string> = {
	online: 'Online',
	meetup: 'Meetups',
	con: 'Cons',
	creative: 'Creatief',
};

// The past events stand lower on the agenda page, in the section with the anchor "geweest".
const PAST_URL = '/agenda#geweest';

const EventTimeline = ({
	heading,
	level = 2,
	items: builtEvents = [],
	colorset = 'white',
}: EventTimelineProps) => {
	const [activeKind, setActiveKind] = useState<EventRowsKind | null>(null);
	// The site is built ahead of time, so "who goes" and "places left" would be stale. The browser loads them and lays
	// them over the events the page was built with. Until they are in, and in Storybook, the events show as given.
	const whoGoes = useWhoGoes(builtEvents.map((event) => getSlugFromUrl(event.url)).filter(Boolean));
	const events = builtEvents.map((event) => addWhoGoes(event, whoGoes.get(getSlugFromUrl(event.url))));
	const visibleEvents = activeKind ? events.filter((event) => event.kind === activeKind) : events;

	// The first visible event is the next one, shown larger.
	const [nextEvent, ...laterEvents] = visibleEvents;
	const markedEvents = nextEvent ? [{ ...nextEvent, isNext: true }, ...laterEvents] : [];

	// The visible events per month, in order: a new month starts where the month or the year changes.
	const months: EventRowsItem[][] = [];
	for (const event of markedEvents) {
		const lastMonth = months[months.length - 1];
		const lastEvent = lastMonth?.[0];
		if (lastMonth && lastEvent && lastEvent.month === event.month && lastEvent.year === event.year) {
			lastMonth.push(event);
			continue;
		}
		months.push([event]);
	}

	// As the head of the page (level 1), the months are h2 and the events h3; lower on a page one level deeper.
	const isPageHead = level === 1;

	const handleChoose = (kind: EventRowsKind | null) => () => {
		setActiveKind(kind);
	};

	return (
		<Section
			colorset={colorset}
			size={isPageHead ? 's' : 'm'}
			className="event-timeline"
		>
			<Container>
				<Columns>
					<Column
						span={12}
						className="event-timeline-body"
					>
						{heading && (
							<SectionHead
								{...heading}
								level={level}
							/>
						)}

						{/* One filter per kind, also for a kind with nothing planned yet. */}
						<div className="event-timeline-bar">
							<div
								className="event-timeline-filters"
								role="group"
								aria-label="Soort evenement"
							>
								<Pill
									value="Alles"
									isActive={activeKind === null}
									onClick={handleChoose(null)}
								/>
								{KINDS.map((kind) => (
									<Pill
										key={kind}
										value={FILTER_LABELS[kind]}
										isActive={activeKind === kind}
										onClick={handleChoose(kind)}
									/>
								))}
							</div>
						</div>

						{months.length === 0 && activeKind && (
							<p className="body event-timeline-empty">{`Nog niets gepland bij ${FILTER_LABELS[activeKind]}.`}</p>
						)}
						{months.length === 0 && !activeKind && (
							<p className="body event-timeline-empty">Nog niets gepland. Kijk in #aankondigingen op Discord wat eraan komt.</p>
						)}

						{months.map((monthEvents) => (
							<EventRows
								key={`${monthEvents[0]?.month}-${monthEvents[0]?.year}`}
								items={monthEvents}
								level={isPageHead ? 2 : 3}
							/>
						))}

						<div className="event-timeline-more">
							<Button
								variant="outline"
								value="Ook eerder geweest"
								url={PAST_URL}
							/>
						</div>
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default EventTimeline;

'use client';

// EventTimeline is the "Evenementen op een tijdlijn" block: the coming events, so a visitor picks something and signs
// up. Per month the days stand on a dotted line, each with a card that says what, when, where, who goes and what it
// costs; filters show one kind at a time. It also runs in the browser ('use client'), so the filters change which
// events show without loading a page.

import { useState } from 'react';

import { useWhoGoes } from '@/hooks/useWhoGoes';
import { classNames } from '@/lib/classNames';
import type { WhoGoes } from '@/lib/loadWhoGoes';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import Pill from '@/materials/basics/Pill/Pill';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// The kinds of event, in the order of the filters.
export type EventTimelineKind = 'online' | 'meetup' | 'con' | 'creative';

// One event on the line.
export type EventTimelineItem = {
	// What kind of event it is. The filters and the choice of kinds in the editor go by it.
	kind: EventTimelineKind;
	// The day of the month, written big on the left: '6'.
	day: string;
	// The day of the week, short, under the day: 'Za', or 'Vr–zo' for an event of more days.
	weekday: string;
	// The month and the year it falls in: 'December' and '2026'. Events in the same month stand under one heading.
	month: string;
	year: string;
	// When it starts: '19:30', or 'hele dag'.
	time: string;
	// The name of the event: 'Samen naar de bios'.
	title: string;
	// Where it is: 'Kinepolis Leiden', or the channel on Discord: 'Discord, #cinema'.
	place: string;
	// How many have signed up, written as '14 gaan'. Leave it out to show no count.
	going?: number;
	// The first few faces of who goes: only members who show their card. Four fit on a desktop, three on a phone.
	faces?: AvatarProps[];
	// What it costs: 'Gratis', 'Eigen kaartje'.
	cost?: string;
	// How many places are left, when the host set a limit. Written after the cost in gold: 'Gratis · nog 4 plekken', or
	// 'vol' when none are.
	placesLeft?: number;
	// How long until it starts, for the next event: 'over 7 dagen'.
	countdown?: string;
	// The photo, shown slightly tilted in the card (the "print"). Defaults to none.
	media?: MediaProps;
	// What the print shows when there is no photo (see PhotoPlaceholder): Amelia on a soft colour, or a TV for something
	// online. Without a photo and without this there is no print.
	placeholder?: PhotoPlaceholderName;
	// The event's own page. The whole card is the link.
	url?: string;
};

export type EventTimelineProps = {
	// The head: the label, the title and the intro. As the first block of the agenda page it is the head of the page,
	// so give it level 1 there.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The coming events, in date order. loadEventTimeline fills them from Evenementen. Defaults to none.
	items?: EventTimelineItem[];
	// The section's colour: light (Paper) where the section above is white. Defaults to white.
	colorset?: Colorset;
};

// The events of one month, under its name.
type EventTimelineMonth = {
	month: string;
	year: string;
	events: EventTimelineItem[];
};

type EventTimelineRowProps = {
	event: EventTimelineItem;
	// The next event, shown larger with "Eerstvolgende".
	isNext: boolean;
	// The heading element of the event's title, one level under the month.
	titleElement: 'h3' | 'h4';
};

const KINDS: EventTimelineKind[] = ['online', 'meetup', 'con', 'creative'];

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
const addWhoGoes = (event: EventTimelineItem, live?: WhoGoes): EventTimelineItem => {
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

// The word for a kind on its filter, and in the line above an event's title.
const FILTER_LABELS: Record<EventTimelineKind, string> = {
	online: 'Online',
	meetup: 'Meetups',
	con: 'Cons',
	creative: 'Creatief',
};
const KIND_LABELS: Record<EventTimelineKind, string> = {
	online: 'Online',
	meetup: 'Meetup',
	con: 'Con',
	creative: 'Creatief',
};

// The past meetups are written up as posts, so "Ook eerder geweest" leads to the news.
const PAST_URL = '/nieuws';

// The most faces beside the count; a phone and a tablet show one fewer (EventTimeline.scss).
const MAX_FACES = 4;

// The largest the photo of an event is drawn, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 224,
	desktop: 304,
};

// One day on the line: the day of the month, a dot on the line, and the event as a card. The photo lies in the card
// as a slightly tilted print with soft gold lines behind it, like the news card. The title is the link, stretched
// over the whole card.
const EventTimelineRow = ({
	event,
	isNext,
	titleElement: TitleElement,
}: EventTimelineRowProps) => {
	const costParts: string[] = [];
	if (event.cost) {
		costParts.push(event.cost);
	}
	if (event.placesLeft === 0) {
		costParts.push('vol');
	} else if (event.placesLeft === 1) {
		costParts.push('nog 1 plek');
	} else if (typeof event.placesLeft === 'number') {
		costParts.push(`nog ${event.placesLeft} plekken`);
	}

	return (
		<li className={classNames('event-timeline-day', isNext && 'is-next')}>
			<p className="event-timeline-date">
				<span className="event-timeline-date-number">{event.day}</span>
				<span className="event-timeline-date-weekday">{event.weekday}</span>
			</p>
			<span
				className="event-timeline-dot"
				aria-hidden="true"
			/>

			<article className="event-timeline-card">
				<span
					className="event-timeline-lines"
					aria-hidden="true"
				/>
				<div className="event-timeline-text">
					{isNext && (
						<p className="body is-caption event-timeline-next">
							{event.countdown ? `Eerstvolgende · ${event.countdown}` : 'Eerstvolgende'}
						</p>
					)}
					<p className="body is-small event-timeline-kind">{`${KIND_LABELS[event.kind]} · ${event.time}`}</p>
					<TitleElement className="title is-h3 event-timeline-title">
						{event.url ? (
							<Interactive
								url={event.url}
								value={event.title}
								className="event-timeline-link"
							/>
						) : (
							event.title
						)}
					</TitleElement>
					<p className="body is-small event-timeline-place">
						<Icon name="map-pin" />
						{event.place}
					</p>
					{(typeof event.going === 'number' || costParts.length > 0) && (
						<div className="event-timeline-facts">
							{typeof event.going === 'number' && (
								<AvatarStack
									items={event.faces?.slice(0, MAX_FACES)}
									value={`${event.going} gaan`}
									className="event-timeline-going"
								/>
							)}
							{costParts.length > 0 && (
								<p className={classNames('body is-small event-timeline-cost', typeof event.placesLeft === 'number' && 'is-few')}>
									{costParts.join(' · ')}
								</p>
							)}
						</div>
					)}
				</div>

				{(event.media || event.placeholder) && (
					<span className="event-timeline-print">
						{event.media?.src ? (
							<Media
								{...event.media}
								size={IMAGE_SIZE}
								ratio="16by10"
							/>
						) : (
							<PhotoPlaceholder
								name={event.placeholder}
								size={IMAGE_SIZE}
								ratio="16by10"
							/>
						)}
					</span>
				)}
			</article>
		</li>
	);
};

const EventTimeline = ({
	heading,
	level = 2,
	items: builtEvents = [],
	colorset = 'white',
}: EventTimelineProps) => {
	const [activeKind, setActiveKind] = useState<EventTimelineKind | null>(null);
	// The site is built ahead of time, so "who goes" and "places left" would be stale. The browser loads them and lays
	// them over the events the page was built with. Until they are in, and in Storybook, the events show as given.
	const whoGoes = useWhoGoes(builtEvents.map((event) => getSlugFromUrl(event.url)).filter(Boolean));
	const events = builtEvents.map((event) => addWhoGoes(event, whoGoes.get(getSlugFromUrl(event.url))));
	const visibleEvents = activeKind ? events.filter((event) => event.kind === activeKind) : events;

	// The visible events per month, in order: a new month starts where the month or the year changes.
	const months: EventTimelineMonth[] = [];
	for (const event of visibleEvents) {
		const lastMonth = months[months.length - 1];
		if (lastMonth && lastMonth.month === event.month && lastMonth.year === event.year) {
			lastMonth.events.push(event);
			continue;
		}
		months.push({
			month: event.month,
			year: event.year,
			events: [event],
		});
	}

	// As the head of the page (level 1), the months are h2 and the events h3; lower on a page one level deeper.
	const isPageHead = level === 1;
	const MonthTitle = isPageHead ? 'h2' : 'h3';

	const handleChoose = (kind: EventTimelineKind | null) => () => {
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

						{months.map((month, monthIndex) => (
							<div
								key={`${month.month}-${month.year}`}
								className="event-timeline-month"
							>
								<MonthTitle className="event-timeline-month-title">
									<span className="title is-h2">{month.month}</span>
									{' '}
									<span className="body is-small event-timeline-month-year">{month.year}</span>
								</MonthTitle>
								<ol className="event-timeline-days">
									{month.events.map((event, eventIndex) => (
										<EventTimelineRow
											key={`${event.day}-${event.title}`}
											event={event}
											isNext={monthIndex === 0 && eventIndex === 0}
											titleElement={isPageHead ? 'h3' : 'h4'}
										/>
									))}
								</ol>
							</div>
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

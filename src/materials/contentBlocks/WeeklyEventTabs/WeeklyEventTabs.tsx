'use client';

import { Tabs } from '@base-ui/react/tabs';
import { useState, useSyncExternalStore } from 'react';

import { MINUTES_PER_DAY, MILLISECONDS_PER_MINUTE } from '@/lib/durations';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import GoldLines from '@/materials/basics/GoldLines/GoldLines';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// One evening that comes back every week. They come from the events marked "elke week" in Evenementen.
export type WeeklyEvening = {
	// The day of the week, from 1 (Monday) to 7 (Sunday).
	weekday: number;
	// When it starts, in hours and minutes: '20:30'.
	time: string;
	// The name: 'Gamenight'.
	title: string;
	// Where on Discord: 'Voicechat · gamenight', '#cinema'.
	place: string;
	// What you do there, in a sentence or two.
	text?: string;
};

export type WeeklyEventTabsProps = {
	// The section's colour, one of the colorsets. Defaults to Paper ('light').
	colorset?: Colorset;
	// The head: the label, the title and the intro.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The evenings, in the order of the week. loadWeeklyEventTabs fills them from Evenementen.
	items?: WeeklyEvening[];
	// One sentence for someone who comes for the first time, at most 120 characters, under the open evening. Leave it
	// out for none.
	newcomerNote?: string;
	// The invite to the Discord server, behind the button. Without it there is no button.
	discordUrl?: string;
};

type WeeklyEventTabListProps = {
	// The evenings, in the order of the week.
	items: WeeklyEvening[];
	// The minute the page opened in the browser, or null before the browser has read its clock.
	now: Date | null;
	// The sentence for a newcomer, under the open evening.
	newcomerNote?: string;
	// The invite to the Discord server, behind the button.
	discordUrl?: string;
	// The evening that is open before the visitor picks one.
	startIndex: number;
};

// getDay() counts the days from Sunday (0); the evenings count from Monday (1), so Monday is WEEKDAYS[0].
const WEEKDAYS = ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'];
// From this hour an evening that is today is "Vanavond"; before it "Vandaag".
const EVENING_HOUR = 18;
// The site is built into plain files ahead of time, when no visitor's clock exists. useSyncExternalStore reads the
// clock in the browser only: null while the files are built and in the first render, the current minute right after.
// Nothing tells React that the clock changed, so the minute is read once, when the page opens.
const subscribeToClock = () => () => {};
const readMinute = () => Math.floor(Date.now() / MILLISECONDS_PER_MINUTE);
const readNoMinute = () => null;

// How many minutes from now until the evening starts next; one that already started today counts from next week.
const countMinutesUntil = (evening: WeeklyEvening, now: Date) => {
	const [hours = 0, minutes = 0] = evening.time.split(':').map(Number);
	const today = now.getDay() === 0 ? 7 : now.getDay();
	const nowInMinutes = now.getHours() * 60 + now.getMinutes();
	const until = (evening.weekday - today) * MINUTES_PER_DAY + hours * 60 + minutes - nowInMinutes;

	return until > 0 ? until : until + 7 * MINUTES_PER_DAY;
};

// "Vanavond" (or "Vandaag" before six) for an evening that is still to come today, with how long until it starts.
// Null for an evening on another day.
const describeToday = (evening: WeeklyEvening, now: Date | null) => {
	if (!now) {
		return null;
	}

	const until = countMinutesUntil(evening, now);
	const minutesLeftToday = MINUTES_PER_DAY - (now.getHours() * 60 + now.getMinutes());
	if (until >= minutesLeftToday) {
		return null;
	}

	const word = Number(evening.time.split(':')[0]) < EVENING_HOUR ? 'Vandaag' : 'Vanavond';

	return until < 60 ? `${word} · binnen een uur` : `${word} · over ${Math.round(until / 60)} uur`;
};

// One evening at a time: the days as buttons (a tab list, so the arrow keys move between them), and under them the
// open evening as a card with a slightly tilted picture of Amelia.
const WeeklyEventTabList = ({
	items,
	now,
	newcomerNote,
	discordUrl,
	startIndex,
}: WeeklyEventTabListProps) => {
	const [chosenIndex, setChosenIndex] = useState<number | null>(null);

	const handleChoose = (index: number) => {
		setChosenIndex(index);
	};

	return (
		<Tabs.Root
			value={chosenIndex ?? startIndex}
			onValueChange={handleChoose}
		>
			<Tabs.List
				className="weekly-event-tabs-days"
				aria-label="Avonden"
			>
				{items.map((evening, index) => (
					<Tabs.Tab
						key={`${evening.weekday}-${evening.time}`}
						value={index}
						className="weekly-event-tabs-day"
					>
						<span className="weekly-event-tabs-day-name">
							{WEEKDAYS[evening.weekday - 1]?.slice(0, 2)}
							<span className="weekly-event-tabs-day-rest">{WEEKDAYS[evening.weekday - 1]?.slice(2)}</span>
						</span>
						<span className="weekly-event-tabs-day-time">{evening.time}</span>
					</Tabs.Tab>
				))}
			</Tabs.List>

			{items.map((evening, index) => (
				<Tabs.Panel
					key={`${evening.weekday}-${evening.time}`}
					value={index}
					className="weekly-event-tabs-card"
				>
					<span className="weekly-event-tabs-lines">
						<GoldLines variant="print" />
					</span>
					<div className="weekly-event-tabs-text">
						{describeToday(evening, now) && (
							<p className="body is-caption weekly-event-tabs-soon">{describeToday(evening, now)}</p>
						)}
						<p className="body is-small weekly-event-tabs-meta">
							{[WEEKDAYS[evening.weekday - 1], evening.time, evening.place].join(' · ')}
						</p>
						<Title
							value={`${evening.title}.`}
							size={1}
							element="h3"
						/>
						{(evening.text || newcomerNote) && (
							<p className="body weekly-event-tabs-intro">{[evening.text, newcomerNote].filter(Boolean).join(' ')}</p>
						)}
						<div className="weekly-event-tabs-foot">
							{discordUrl && (
								<Button
									value="Naar Discord"
									url={discordUrl}
									target="_blank"
									icon="arrow-up-right"
								/>
							)}
						</div>
					</div>
					<span className="weekly-event-tabs-print">
						<PhotoPlaceholder
							name="sage"
							size={{
								default: 208,
								desktop: 336,
							}}
							ratio="16by10"
						/>
					</span>
				</Tabs.Panel>
			))}
		</Tabs.Root>
	);
};

/**
 * WeeklyEventTabs is the "Wekelijkse evenementen" block: the evenings that come back every week on the DAC Discord
 * server, such as gamenight and the watchparty, one tab per evening. Anyone can join without signing up, so it says
 * when, where and what you do, with the next evening open. An evening still to come today says "Vanavond" ("Vandaag"
 * before six).
 */
const WeeklyEventTabs = ({
	colorset = 'light',
	heading,
	level = 2,
	items = [],
	newcomerNote,
	discordUrl,
}: WeeklyEventTabsProps) => {
	const minute = useSyncExternalStore(subscribeToClock, readMinute, readNoMinute);
	const now = minute === null ? null : new Date(minute * MILLISECONDS_PER_MINUTE);

	// The evening that is open at the start: the first, and once the clock is read, the one that comes first from now.
	let startIndex = 0;
	if (now) {
		let soonest = Infinity;
		for (const [index, evening] of items.entries()) {
			const until = countMinutesUntil(evening, now);
			if (until < soonest) {
				soonest = until;
				startIndex = index;
			}
		}
	}

	return (
		<Section
			colorset={colorset}
			className="weekly-event-tabs"
		>
			<Container>
				<Columns>
					<Column span={12}>
						{heading && (
							<SectionHead
								{...heading}
								level={level}
							/>
						)}

						{items.length === 0 && (
							<p className="body weekly-event-tabs-empty">Er staan nog geen vaste avonden.</p>
						)}

						{items.length > 0 && (
							<WeeklyEventTabList
								items={items}
								now={now}
								newcomerNote={newcomerNote}
								discordUrl={discordUrl}
								startIndex={startIndex}
							/>
						)}
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default WeeklyEventTabs;

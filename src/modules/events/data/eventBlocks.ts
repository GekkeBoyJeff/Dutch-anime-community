// The events the site's content blocks show, each in the shape of its block. A block's loader runs once per page:
// with the signed-out client in the build, so it reads only what is published, and with the signed-in client in the
// page editor's preview. contentBlocks.ts gives each block its loader.

import { buildEventSitePath } from '@/lib/urls/buildEventUrls';
import type { WeeklyEvening } from '@/materials/contentBlocks/WeeklyEventTabs/WeeklyEventTabs';
import type { BlockLoader } from '@/modules/content/lib/pageVersion';
import type { EventRowsItem } from '@/modules/events/components/EventRows/EventRows';
import { loadSiteEvents } from '@/modules/events/data/siteEvents';
import { loadWhoGoes } from '@/modules/events/data/whoGoes';

// EventDetail: the one published event its stored slug names.
export const loadEvent: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);

	return (props) => {
		const event = events.find((published) => published.slug === props.slug);

		// No published event with this slug: the site leaves the block out, and the preview shows it as stored.
		if (!event) {
			return undefined;
		}

		// "Ik ga" leads to signing in, and back to the event's own page.
		return {
			...event.page,
			signUpUrl: `/login/?terug=${encodeURIComponent(buildEventSitePath(event.slug))}`,
		};
	};
};

// How many coming events EventGrid shows.
const CARD_COUNT = 3;

// EventGrid ("Ook in de agenda"): the next coming events, each as a card.
export const loadEventGrid: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);
	const comingEvents = events.filter((event) => event.isComing);
	const cards = comingEvents.slice(0, CARD_COUNT).map((event) => event.card);

	return () => ({ items: cards });
};

// How many coming events EventListBlock shows.
const EVENT_COUNT = 3;

// EventListBlock (the agenda of Home): the next three events, each as a row without who goes and what it costs.
export const loadEventList: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);
	const comingEvents = events.filter((event) => event.isComing);
	const nextEvents = comingEvents.slice(0, EVENT_COUNT);

	const items: EventRowsItem[] = nextEvents.map((event) => ({
		...event.agendaItem,
		cost: undefined,
	}));

	return () => ({ items });
};

// EventTimeline: the coming events as days on the agenda's line, with the places left as they are at the build (the
// block brings them up to date in the browser).
export const loadEventTimeline: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);
	const comingEvents = events.filter((event) => event.isComing);
	const whoGoes = await loadWhoGoes(supabase, comingEvents.map((event) => event.slug));

	const agendaEvents = comingEvents.map((event) => {
		const live = whoGoes.get(event.slug);

		if (!live) {
			return event.agendaItem;
		}

		// The countdown ("over 7 dagen") is left to the browser: written at the build it would be out of date tomorrow.
		return {
			...event.agendaItem,
			placesLeft: live.placesLeft,
		};
	});

	return () => ({ items: agendaEvents });
};

// WeeklyEventTabs ("Elke week"): the evenings that come back every week, in the order of the week.
export const loadWeeklyEventTabs: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);
	const evenings: WeeklyEvening[] = [];

	for (const event of events) {
		if (event.evening) {
			evenings.push(event.evening);
		}
	}

	const eveningsInWeekOrder = evenings.toSorted((first, second) => first.weekday - second.weekday);

	return () => ({ items: eveningsInWeekOrder });
};

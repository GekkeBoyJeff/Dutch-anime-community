import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { buildShareMetadata } from '@/lib/buildShareMetadata';
import { buildBreadcrumbs, buildGraph } from '@/lib/buildStructuredData';
import { buildEventSitePath } from '@/lib/urls/buildEventUrls';
import JsonLd from '@/materials/basics/JsonLd/JsonLd';
import EventDetail from '@/materials/contentBlocks/EventDetail/EventDetail';
import EventGrid from '@/materials/contentBlocks/EventGrid/EventGrid';
import FaqList from '@/materials/contentBlocks/FaqList/FaqList';
import SiteFrame from '@/materials/structures/SiteFrame/SiteFrame';
import { loadPageFrame } from '@/modules/content/data/livePage';
import { findEventReport, loadPublishedPosts } from '@/modules/content/data/sitePosts';
import ConnectedEvent from '@/modules/events/components/ConnectedEvent/ConnectedEvent';
import { loadPublishedEvents, loadPublishedWhoGoes } from '@/modules/events/data/siteEvents';
import { buildPastEventPage } from '@/modules/events/lib/buildPastEventPage';

// One event, at /events/<slug>: everything you need to decide whether to go, and one button to sign up, or for an event
// that took place a link to its report. Then the questions of someone who comes for the first time, and three other
// events from the agenda. The site is a static export, so the build makes one page per published event
// (src/modules/events/data/siteEvents.ts); publishing an event starts a new build.

type EventPageProps = {
	// The [slug] part of the address. Next.js hands a page its address parts as a promise.
	params: Promise<{ slug: string }>;
};

// The link back above the event: "← Agenda".
const AGENDA_LINK = {
	value: 'Agenda',
	url: '/agenda/',
};

// How many coming events "Ook in de agenda" shows.
const MORE_EVENTS_COUNT = 3;

// A static export stops with an error when a [slug] page has no page to build at all. Without a published event the
// build makes this one address, which is a 404 like every address that is not an event: a slug never has an underscore.
const NO_EVENTS_SLUG = '_';

// Only the published events exist; any other address is a 404.
export const dynamicParams = false;

// generateStaticParams tells Next.js which addresses of this [slug] page to build: one per published event.
export const generateStaticParams = async () => {
	const events = await loadPublishedEvents();

	if (events.length === 0) {
		return [{ slug: NO_EVENTS_SLUG }];
	}

	return events.map((event) => ({
		slug: event.slug,
	}));
};

// The <title> and the description for Google: the event's own; its canonical address and link preview: its share card.
export const generateMetadata = async ({ params }: EventPageProps): Promise<Metadata> => {
	const { slug } = await params;
	const event = (await loadPublishedEvents()).find((published) => published.slug === slug);

	if (!event) {
		return {};
	}

	const path = buildEventSitePath(slug);

	return {
		title: event.page.title,
		description: event.description,
		...buildShareMetadata({
			path,
			title: event.page.title,
			description: event.description,
		}),
	};
};

const EventPage = async ({ params }: EventPageProps) => {
	const { slug } = await params;
	const [events, posts, frame] = await Promise.all([
		loadPublishedEvents(),
		loadPublishedPosts(),
		// No page of the editor is at this address, so it gets the menu bar and footer of the page above it (buildPageFrame).
		loadPageFrame(buildEventSitePath(slug)),
	]);
	const event = events.find((published) => published.slug === slug);

	if (!event) {
		notFound();
	}

	const otherEvents = events.filter((published) => published.isComing && published.slug !== slug).slice(0, MORE_EVENTS_COUNT);
	// The event for search engines, with the way back its page shows: Agenda › the event.
	const structuredData = buildGraph([
		event.structuredData,
		buildBreadcrumbs([
			AGENDA_LINK,
			{ value: event.page.title },
		]),
	]);
	// An event that took place shows who was there, as the build counts it.
	const whoWent = event.isPast ? (await loadPublishedWhoGoes([slug])).get(slug) : undefined;

	return (
		<SiteFrame
			navigation={frame.navigation}
			footer={frame.footer}
		>
			<JsonLd data={structuredData} />
			{event.isPast ? (
				<EventDetail
					{...buildPastEventPage(event.page, findEventReport(posts, slug), whoWent)}
					back={AGENDA_LINK}
				/>
			) : (
				<ConnectedEvent
					event={{
						...event.page,
						back: AGENDA_LINK,
					}}
					signUp={event.signUp}
					calendar={event.calendar}
					calendarProgramme={event.calendarProgramme}
				/>
			)}

			<FaqList
				heading={{
					label: 'Vragen',
					title: 'Voor het eerst?',
					intro: 'Staat je vraag er niet bij? Maak een ticket in #contact-staff op Discord, dan antwoordt iemand van het team.',
					link: {
						value: 'Naar #contact-staff op Discord',
						url: 'https://discord.gg/dutchanimecommunity',
					},
				}}
				items={[
					{
						id: 'iemand-kennen',
						title: 'Moet ik iemand kennen?',
						text: 'Nee. De host vangt je op, en de meeste mensen komen voor het eerst alleen.',
					},
					{
						id: 'kosten',
						title: 'Kost het iets?',
						text: 'Meestal niets. Kost iets geld, zoals een kaartje of je eigen drinken, dan staat dat bovenaan bij het evenement.',
					},
					{
						id: 'meenemen',
						title: 'Kan ik iemand meenemen?',
						text: 'Ja, graag. Laat die zich ook aanmelden, dan weet de host hoeveel mensen er komen.',
					},
					{
						id: 'afmelden',
						title: 'Wat als ik toch niet kan?',
						text: 'Meld je even af, dan gaat je plek naar wie op de wachtlijst staat.',
					},
				]}
			/>

			{otherEvents.length > 0 && (
				<EventGrid
					heading={{
						label: 'Agenda',
						title: 'Ook in de agenda.',
						intro: 'Meer meetups, online avonden en cons.',
						link: {
							value: 'Hele agenda',
							url: '/agenda',
						},
					}}
					items={otherEvents.map((other) => other.card)}
				/>
			)}
		</SiteFrame>
	);
};

export default EventPage;

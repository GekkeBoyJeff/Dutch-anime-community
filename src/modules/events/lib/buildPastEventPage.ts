// What: the page of an event that took place: no sign-up, no address to sign up for and no bar with a button, but
// "Dit event is geweest" with a link to its report when there is one. Without a photo of its own, the event shows the
// main photo of its report.
// Why: an event that is over cannot be gone to; its page then leads to how it was.
// Use: <EventDetail {...buildPastEventPage(event.page, report)} />

import type { MediaProps } from '@/materials/basics/Media/Media';
import type { EventDetailProps } from '@/materials/contentBlocks/EventDetail/EventDetail';

// The report of an event: a thank-you post on the news pages that names the event.
export type EventReport = {
	// The address of the report.
	url: string;
	// Its main photo. Defaults to none.
	media?: MediaProps;
};

export const buildPastEventPage = (page: EventDetailProps, report?: EventReport): EventDetailProps => ({
	...page,
	media: page.media ?? report?.media,
	placeNote: undefined,
	phoneBar: undefined,
	ticket: report
		? {
			title: 'Dit event is geweest',
			note: 'Lees hoe het was in het verslag.',
			action: {
				value: 'Lees het verslag',
				url: report.url,
			},
		}
		: {
			title: 'Dit event is geweest',
			note: 'Er is nog geen verslag van.',
		},
});

// What: the page of an event that took place: no sign-up and no address to sign up for, but "Geweest" with how many
// were there and a link to its thank-you post when there is one. Without a photo of its own, the event shows the main
// photo of that post.
// Why: an event that is over cannot be gone to; its page then leads to how it was.
// Use: <EventDetail {...buildPastEventPage(event.page, report, whoWent)} />

import { formatPeople } from '@/lib/formatPeople';
import type { MediaProps } from '@/materials/basics/Media/Media';
import type { EventDetailProps } from '@/materials/contentBlocks/EventDetail/EventDetail';
import type { WhoGoes } from '@/modules/events/data/whoGoes';
import { formatGoingSentence } from '@/modules/events/lib/formatGoingSentence';

// The thank-you post of an event: a post on the news pages that names the event.
export type EventReport = {
	// The address of the post.
	url: string;
	// Its main photo. Defaults to none.
	media?: MediaProps;
};

export const buildPastEventPage = (page: EventDetailProps, report?: EventReport, whoWent?: WhoGoes): EventDetailProps => {
	const went = whoWent?.going ?? 0;
	const day = page.dateLabel.charAt(0).toLowerCase() + page.dateLabel.slice(1);

	return {
		...page,
		media: page.media ?? report?.media,
		placeNote: undefined,
		going: whoWent && went > 0
			? {
				items: whoWent.faces,
				value: formatGoingSentence(whoWent, {
					one: 'was er',
					many: 'waren er',
				}),
			}
			: undefined,
		ticket: {
			title: `Geweest · ${day}`,
			note: [
				went > 0 && `${formatPeople(went)} ${went === 1 ? 'was' : 'waren'} erbij.`,
				!report && 'Er is nog geen bedankpost.',
			].filter(Boolean).join(' ') || undefined,
			action: report
				? {
					value: 'Lees de bedankpost',
					url: report.url,
					variant: 'outline',
					icon: 'arrow-right',
				}
				: undefined,
			line: { value: went > 0 ? `Geweest · ${went} ${went === 1 ? 'was' : 'waren'} erbij` : 'Geweest' },
		},
	};
};

// What: the page of an event that took place: no sign-up and no address to sign up for, but "Geweest" with how many
// were there and a link to its thank-you post when there is one. Without a photo of its own, the event shows the main
// photo of that post. No faces: the page is built signed out, and who_goes() shows them only to a signed-in member in
// the Discord server.
// Why: an event that is over cannot be gone to; its page then leads to how it was.
// Use: <EventDetail {...buildPastEventPage(event.page, report, whoWent)} />

import { formatPeople } from '@/lib/formatPeople';

export const buildPastEventPage = (page, report, whoWent) => {
	const went = whoWent?.going ?? 0;
	const day = page.dateLabel.charAt(0).toLowerCase() + page.dateLabel.slice(1);

	return {
		...page,
		media: page.media ?? report?.media,
		placeNote: undefined,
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

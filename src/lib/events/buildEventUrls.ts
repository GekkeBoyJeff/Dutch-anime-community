// What: the addresses of "Evenementen", of an event and of the pages about one con: its page in the dashboard with each
// of its parts and on the site, its blocks, its packing list and its scanner.
// Why: the menu, lists, cards and the pages themselves link to the same places, so each address is built once. The
// database writes an event's page into its notifications as well (private.event_page_url(), and the "Rooster" part in
// request_withdrawal()), and a con's blocks (private.my_blocks_url()), in the same shape; a member's dot on
// "Evenementen" finds the notifications about an event by that address (src/data/menuCounts.ts).
// Use: buildEventPageUrl(event.id), buildEventPageUrl(event.id, 'rooster'), buildEditEventUrl(event.id),
// buildEventSitePath(event.slug)

import { buildSiteUrl } from '@/lib/buildSiteUrl';

// Where the coming events are listed: "Evenementen" in the dashboard.
export const EVENTS_URL = '/dashboard/evenementen/';

// "Mijn aanmeldingen": the events the member signed up for.
export const OWN_SIGNUPS_URL = '/dashboard/evenementen/aanmeldingen/';

// "Concepten": the events still being planned.
export const DRAFT_EVENTS_URL = '/dashboard/evenementen/concepten/';

// The plan form for a new event ("Nieuw evenement").
export const PLAN_EVENT_URL = '/dashboard/evenementen/plannen/';

// The plan form for an event that exists ("Aanpassen"), and filled in from one to save as a new draft ("Dupliceren").
export const buildEditEventUrl = (id: number): string => `${PLAN_EVENT_URL}?id=${id}`;
export const buildCopyEventUrl = (id: number): string => `${PLAN_EVENT_URL}?kopie=${id}`;

// A part of an event's page, as &deel= in its address says it; "overzicht" is the page without one.
export type EventPart = 'overzicht' | 'programma' | 'aanmeldingen' | 'staff' | 'rooster' | 'kosten' | 'na-afloop' | 'enquete';

// The one static page of every event in the dashboard, which reads ?id= and &deel=, because the site is a static export
// and the events are made after it is built.
export const EVENT_PAGE_URL = '/dashboard/evenementen/evenement/';

// The address of an event's page in the dashboard, or of one of its parts.
export const buildEventPageUrl = (id: number, part: EventPart = 'overzicht'): string => {
	const url = `${EVENT_PAGE_URL}?id=${id}`;

	return part === 'overzicht' ? url : `${url}&deel=${part}`;
};

// The path of the event's own page on the public site, and its full address, to share and to put in a calendar.
export const buildEventSitePath = (slug: string): string => `/events/${slug}/`;
export const buildEventSiteUrl = (slug: string): string => buildSiteUrl(buildEventSitePath(slug));

// "Kaart scannen": the scanner of the members' cards on a con day, which fills the screen.
export const SCANNER_URL = '/dashboard/evenementen/scannen/';

// The addresses of a con's own pages. Each is one static page that reads ?id=, because the site is a static export.
export const buildMyBlocksUrl = (eventId: number): string => `/dashboard/evenementen/mijn-blokken/?id=${eventId}`;
export const buildPackingUrl = (eventId: number): string => `/dashboard/evenementen/meenemen/?id=${eventId}`;
export const buildScannerUrl = (eventId: number): string => `${SCANNER_URL}?id=${eventId}`;

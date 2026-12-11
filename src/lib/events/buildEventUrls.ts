// What: the addresses of an event and of the pages about one con: its page in the dashboard and on the site, its
// roster, its blocks, its packing list and its scanner.
// Why: lists, cards and the pages themselves link to the same places, so each address is built once.
// Use: buildEventPageUrl(event.id), buildRosterUrl(event.id)

import { buildSiteUrl } from '@/lib/buildSiteUrl';

// Where the coming events are listed: "Evenementen" in the dashboard.
export const EVENTS_URL = '/dashboard/evenementen/';

// The address of an event's page in the dashboard. It is one static page that reads ?id=, because the site is a
// static export and the events are made after it is built.
export const buildEventPageUrl = (id: number): string => `/dashboard/evenementen/evenement/?id=${id}`;

// The address of the event's own page on the public site, to share and to put in a calendar.
export const buildEventSiteUrl = (slug: string): string => buildSiteUrl(`/events/${slug}/`);

// The addresses of a con's own pages. Each is one static page that reads ?id=, because the site is a static export.
export const buildMyBlocksUrl = (eventId: number): string => `/dashboard/evenementen/mijn-blokken/?id=${eventId}`;
export const buildPackingUrl = (eventId: number): string => `/dashboard/evenementen/meenemen/?id=${eventId}`;
export const buildScannerUrl = (eventId: number): string => `/dashboard/evenementen/scannen/?id=${eventId}`;
export const buildRosterUrl = (eventId: number): string => `/dashboard/evenementen/evenement/?id=${eventId}&deel=rooster`;

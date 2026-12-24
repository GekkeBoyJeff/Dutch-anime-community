// What: the addresses of "Evenementen", of an event and of the pages about one con: its page in the dashboard with each
// of its parts and on the site, its blocks, its packing list, and the scanner of a con or a meetup; and the terms for
// events on the site.
// Why: the menu, lists, cards and the pages themselves link to the same places, so each address is built once. The
// database writes an event's page into its notifications as well (private.event_page_url(), and the "Rooster" part in
// request_withdrawal()), and a con's blocks (private.my_blocks_url()), in the same shape.
// Use: buildEventPageUrl(event.id), buildEventPageUrl(event.id, 'rooster'), buildEditEventUrl(event),
// buildEventSitePath(event.slug)

import { buildSiteUrl } from '@/lib/buildSiteUrl';
import type { Tables } from '@/types/database.types';

// Where the coming events are listed: "Evenementen" in the dashboard.
export const EVENTS_URL = '/dashboard/evenementen/';

// The events that took place, on the site: the block "Geweest" on the agenda page, with the anchor geweest.
export const PAST_EVENTS_URL = '/agenda#geweest';

// "Mijn aanmeldingen": the events the member signed up for.
export const OWN_SIGNUPS_URL = '/dashboard/evenementen/aanmeldingen/';

// "Concepten": the events still being planned.
export const DRAFT_EVENTS_URL = '/dashboard/evenementen/concepten/';

// The plan form for a new event ("Nieuw evenement").
export const PLAN_EVENT_URL = '/dashboard/evenementen/plannen/';

// A step of "Nieuwe editie", as ?stap= in its address says it.
export type NewEditionStep = 'conventie' | 'naam' | 'dagen' | 'programma' | 'rooster' | 'staff' | 'controleren';

// What "Nieuwe editie" opens with.
type NewEditionPlace = {
	// The con to go on with, a draft or a published one. Defaults to none: a new edition.
	eventId?: number;
	// The con a new edition takes over ("Dupliceren"). Defaults to none: the newest edition of its convention.
	copyId?: number;
	// The convention a new edition is of. Defaults to none: it is still to choose.
	conventionId?: number;
	// The step on screen. Defaults to the first: choosing the convention, or "Naam en foto" when it is chosen.
	step?: NewEditionStep;
};

// "Nieuwe editie": a con in steps, new (?conventie=), from another con (?kopie=) or one to go on with (?id=), at one of
// its steps (?stap=).
export const NEW_EDITION_URL = '/dashboard/evenementen/nieuwe-editie/';
export const buildNewEditionUrl = ({ eventId, copyId, conventionId, step }: NewEditionPlace = {}): string => {
	const params = new URLSearchParams();

	if (eventId !== undefined) {
		params.set('id', String(eventId));
	}

	if (copyId !== undefined) {
		params.set('kopie', String(copyId));
	}

	if (conventionId !== undefined) {
		params.set('conventie', String(conventionId));
	}

	if (step) {
		params.set('stap', step);
	}

	const query = params.toString();

	return query ? `${NEW_EDITION_URL}?${query}` : NEW_EDITION_URL;
};

// Where an event that exists is changed ("Aanpassen"): the plan form, and for a con the steps it was made in, on the last
// one, which shows every part and what is still missing.
export const buildEditEventUrl = ({ id, kind }: Pick<Tables<'events'>, 'id' | 'kind'>): string => (
	kind === 'con'
		? buildNewEditionUrl({
			eventId: id,
			step: 'controleren',
		})
		: `${PLAN_EVENT_URL}?id=${id}`
);

// Where a new event starts from another ("Dupliceren"): the plan form filled in from it, and for a con the steps, which
// take it over.
export const buildCopyEventUrl = ({ id, kind }: Pick<Tables<'events'>, 'id' | 'kind'>): string => (
	kind === 'con' ? buildNewEditionUrl({ copyId: id }) : `${PLAN_EVENT_URL}?kopie=${id}`
);

// A part of an event's page, as &deel= in its address says it; "overzicht" is the page without one.
export type EventPart = 'overzicht' | 'programma' | 'aanmeldingen' | 'staff' | 'rooster' | 'informatie' | 'kosten' | 'na-afloop' | 'enquete';

// The address of an event's page in the dashboard, or of one of its parts. It is one static page that reads ?id= and
// &deel=, because the site is a static export and the events are made after it is built.
export const EVENT_PAGE_URL = '/dashboard/evenementen/evenement/';
export const buildEventPageUrl = (id: number, part: EventPart = 'overzicht'): string => {
	const url = `${EVENT_PAGE_URL}?id=${id}`;

	return part === 'overzicht' ? url : `${url}&deel=${part}`;
};

// The path of the event's own page on the public site, and its full address, to share and to put in a calendar.
export const buildEventSitePath = (slug: string): string => `/events/${slug}/`;
export const buildEventSiteUrl = (slug: string): string => buildSiteUrl(buildEventSitePath(slug));

// "Voorwaarden voor events", a page of the site made in the page editor: what holds when you sign up. Every sign-up
// button links to it, on an event's page on the site and in the sheet that confirms signing up in the dashboard, so the
// terms are there before you agree to them.
export const EVENT_TERMS_URL = '/voorwaarden/';

// "Kaart scannen": the scanner of the members' cards on the day of a con or a meetup, which fills the screen.
export const SCANNER_URL = '/dashboard/evenementen/scannen/';

// The addresses of a con's own pages, and the scanner of a con or a meetup. Each is one static page that reads ?id=,
// because the site is a static export.
export const MY_BLOCKS_URL = '/dashboard/evenementen/mijn-blokken/';
export const buildMyBlocksUrl = (eventId: number): string => `${MY_BLOCKS_URL}?id=${eventId}`;
export const PACKING_URL = '/dashboard/evenementen/meenemen/';
export const buildPackingUrl = (eventId: number): string => `${PACKING_URL}?id=${eventId}`;
export const buildScannerUrl = (eventId: number): string => `${SCANNER_URL}?id=${eventId}`;

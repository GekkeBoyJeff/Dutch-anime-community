// What: the query each dashboard page loads first, by its address, so a link can fetch it ahead while the pointer rests
// on it or a finger touches it (the layout's prefetch, src/hooks/usePagePrefetch.ts), and the dashboard the first page
// of each module a moment after it opens (src/hooks/usePrefetchModules.ts).
// Why: a page whose data is already in the cache opens with it, without showing its loading shape.
// Use: prefetchPageQuery(queryClient, '/dashboard/leden/lid/?id=4', map, own);
//
// Each entry is the query the page passes to DashboardPage, with the same arguments, taken from the address and the
// signed-in member. A page that narrows a query with `select` shares its cache entry, so its base query is listed;
// Start, whose frame combines several queries, lists the first of them, the events. Not listed: the page editor, which
// forgets its page as soon as it closes (gcTime 0), so a page fetched ahead would be gone before it opens; the pages
// without a query of their own (Apps, the placeholders); and Anime Pictionary with its library and the page of one
// anime's hints, which start from several queries and, like the page editor, forget one of them, the hints, as soon as
// they close (gcTime 0).

import type { QueryClient } from '@tanstack/react-query';

import type { OwnMember } from '@/data/viewer';
import { isClosedToViewer, type ViewerMap } from '@/lib/dashboardModules';
import { auditLogQuery } from '@/modules/access/data/auditLog';
import { internalRolesQuery } from '@/modules/access/data/internalRoleHolders';
import { roleQuery, rolesQuery } from '@/modules/access/data/roles';
import { mailOrganisationsQuery } from '@/modules/cons/data/contacts';
import { conventionQuery, conventionsQuery } from '@/modules/cons/data/conventions';
import { mediaWithEventsQuery } from '@/modules/content/data/media';
import { postQuery, postsQuery } from '@/modules/content/data/posts';
import { sitePagesQuery } from '@/modules/content/data/sitePages';
import { conEditionQuery } from '@/modules/events/data/conEdition';
import { newEditionQuery } from '@/modules/events/data/editionDraft';
import { eventDraftQuery } from '@/modules/events/data/eventDraft';
import { eventDetailsQuery, eventsQuery } from '@/modules/events/data/events';
import { badgeScanQuery } from '@/modules/events/data/scan';
import { undatedDraftsQuery } from '@/modules/events/data/undatedDrafts';
import { ownBadgesQuery } from '@/modules/me/data/ownBadges';
import { ownCardQuery } from '@/modules/me/data/ownCard';
import { claimFormQuery, ownClaimQuery, ownClaimsQuery } from '@/modules/me/data/ownClaims';
import { ownDetailsQuery } from '@/modules/me/data/ownDetails';
import { pushChoicesQuery, pushDeviceQuery } from '@/modules/me/data/push';
import { bansQuery } from '@/modules/members/data/bans';
import { dossierQuery } from '@/modules/members/data/dossier';
import { logQuery } from '@/modules/members/data/log';
import { memberCountsQuery } from '@/modules/members/data/members';
import { closingsQuery } from '@/modules/messages/data/closings';
import { formsQuery } from '@/modules/messages/data/forms';
import { mailQuery } from '@/modules/messages/data/mail';
import { mailboxesQuery } from '@/modules/messages/data/mailboxes';
import { claimQuery, claimsQuery } from '@/modules/money/data/claims';
import { moneyEventCostsQuery } from '@/modules/money/data/costsOfYear';
import { incomesQuery } from '@/modules/money/data/incomes';
import { moneyEventsQuery } from '@/modules/money/data/moneyEvents';
import { notificationsQuery } from '@/modules/notifications/data/notifications';
import { questionAnswersQuery, surveyQuery, surveyResultsQuery, surveysQuery } from '@/modules/surveys/data/surveys';
import { readSurveyFilters } from '@/modules/surveys/lib/readSurveyFilters';

// Fetches a page's query ahead into the cache, from the address's search parameters and the signed-in member.
// prefetchQuery loads nothing while the cached data is still fresh.
type PagePrefetch = (client: QueryClient, params: URLSearchParams, own: OwnMember) => Promise<void>;

// The id in ?id=, as every detail page reads it.
const getId = (params: URLSearchParams): number => Number(params.get('id'));

const PAGE_PREFETCHES: Record<string, PagePrefetch> = {
	'/dashboard/': (client, _params, own) => client.prefetchQuery(eventsQuery(own.id)),
	'/dashboard/beheer/': (client) => client.prefetchQuery(rolesQuery()),
	'/dashboard/beheer/interne-rollen/': (client) => client.prefetchQuery(internalRolesQuery()),
	'/dashboard/beheer/logboek/': (client) => client.prefetchQuery(auditLogQuery()),
	'/dashboard/beheer/rol/': (client, params) => client.prefetchQuery(roleQuery(params.get('id') ?? '')),
	'/dashboard/berichten/': (client) => client.prefetchQuery(formsQuery()),
	'/dashboard/berichten/afsluiting/': (client, _params, own) => client.prefetchQuery(closingsQuery(own)),
	// The mail, and the organisations of the cons its frame waits for (useMailFrame).
	'/dashboard/berichten/mail/': async (client, _params, own) => {
		await Promise.all([
			client.prefetchQuery(mailQuery(own.id)),
			client.prefetchQuery(mailOrganisationsQuery()),
		]);
	},
	'/dashboard/berichten/mailboxen/': (client) => client.prefetchQuery(mailboxesQuery()),
	'/dashboard/cons/': (client) => client.prefetchQuery(conventionsQuery()),
	'/dashboard/cons/conventie/': (client, params) => client.prefetchQuery(conventionQuery(getId(params))),
	'/dashboard/evenementen/': (client, _params, own) => client.prefetchQuery(eventsQuery(own.id)),
	'/dashboard/evenementen/aanmeldingen/': (client, _params, own) => client.prefetchQuery(eventsQuery(own.id)),
	'/dashboard/evenementen/concepten/': async (client, _params, own) => {
		await Promise.all([
			client.prefetchQuery(eventsQuery(own.id)),
			client.prefetchQuery(undatedDraftsQuery()),
		]);
	},
	'/dashboard/evenementen/evenement/': (client, params, own) => client.prefetchQuery(eventDetailsQuery(getId(params), own.id)),
	'/dashboard/evenementen/meenemen/': (client, params, own) => client.prefetchQuery(conEditionQuery(getId(params), own.id)),
	'/dashboard/evenementen/mijn-blokken/': (client, params, own) => client.prefetchQuery(conEditionQuery(getId(params), own.id)),
	// Without a convention or a con in the address, "Nieuwe editie" opens on choosing one, which loads its own list.
	'/dashboard/evenementen/nieuwe-editie/': (client, params) => (params.get('conventie') || params.get('id') || params.get('kopie')
		? client.prefetchQuery(newEditionQuery({
			eventId: getId(params) || undefined,
			copyId: Number(params.get('kopie')) || undefined,
			conventionId: Number(params.get('conventie')) || undefined,
		}))
		: client.prefetchQuery(conventionsQuery())),
	'/dashboard/evenementen/plannen/': (client, params, own) => client.prefetchQuery(eventDraftQuery(getId(params) || Number(params.get('kopie')) || undefined, own.id)),
	// Opened from Apps there is no ?id=: the scanner then counts for the con of today.
	'/dashboard/evenementen/scannen/': (client, params) => client.prefetchQuery(badgeScanQuery(getId(params) || undefined)),
	'/dashboard/geld/': (client) => client.prefetchQuery(moneyEventsQuery()),
	'/dashboard/geld/declaraties/': (client) => client.prefetchQuery(claimsQuery()),
	'/dashboard/geld/declaraties/declaratie/': (client, params) => client.prefetchQuery(claimQuery(getId(params))),
	'/dashboard/geld/evenement/': (client, params) => client.prefetchQuery(moneyEventCostsQuery(getId(params))),
	'/dashboard/geld/inkomsten/': (client) => client.prefetchQuery(incomesQuery()),
	'/dashboard/geld/jaaroverzicht/': (client) => client.prefetchQuery(moneyEventsQuery()),
	'/dashboard/inhoud/': (client) => client.prefetchQuery(sitePagesQuery()),
	'/dashboard/inhoud/enquetes/': (client) => client.prefetchQuery(surveysQuery()),
	// The survey, and its results with the filters in its address, which its "Resultaten" shows at once.
	'/dashboard/inhoud/enquetes/enquete/': async (client, params) => {
		await Promise.all([
			client.prefetchQuery(surveyQuery(getId(params))),
			client.prefetchQuery(surveyResultsQuery(getId(params), readSurveyFilters(params))),
		]);
	},
	'/dashboard/inhoud/enquetes/enquete/antwoorden/': (client, params) => client.prefetchQuery(questionAnswersQuery(getId(params), params.get('vraag') ?? '', readSurveyFilters(params))),
	'/dashboard/inhoud/media/': (client) => client.prefetchQuery(mediaWithEventsQuery()),
	'/dashboard/inhoud/posts/': (client) => client.prefetchQuery(postsQuery()),
	'/dashboard/inhoud/posts/post/': (client, params, own) => client.prefetchQuery(postQuery(getId(params), own.id)),
	'/dashboard/jij/': (client, _params, own) => client.prefetchQuery(ownCardQuery(own)),
	'/dashboard/jij/badges/': (client) => client.prefetchQuery(ownBadgesQuery()),
	'/dashboard/jij/declaraties/': (client, _params, own) => client.prefetchQuery(ownClaimsQuery(own.id)),
	'/dashboard/jij/declaraties/declaratie/': (client, params, own) => client.prefetchQuery(ownClaimQuery(getId(params), own.id)),
	'/dashboard/jij/declaraties/nieuw/': (client, params, own) => client.prefetchQuery(claimFormQuery(params.get('opnieuw') ? Number(params.get('opnieuw')) : undefined, own.id)),
	'/dashboard/jij/gegevens/': (client, _params, own) => client.prefetchQuery(ownDetailsQuery(own.id)),
	'/dashboard/jij/kaart-afmaken/': async (client, _params, own) => {
		await Promise.all([
			client.prefetchQuery(ownCardQuery(own)),
			client.prefetchQuery(ownDetailsQuery(own.id)),
			client.prefetchQuery(pushDeviceQuery()),
		]);
	},
	'/dashboard/jij/meldingen/': (client) => client.prefetchQuery(pushChoicesQuery()),
	'/dashboard/jij/supporter/': (client, _params, own) => client.prefetchQuery(ownCardQuery(own)),
	'/dashboard/leden/': (client) => client.prefetchQuery(memberCountsQuery()),
	'/dashboard/leden/bans/': (client) => client.prefetchQuery(bansQuery()),
	'/dashboard/leden/lid/': (client, params) => client.prefetchQuery(dossierQuery(getId(params))),
	'/dashboard/leden/logboek/': (client) => client.prefetchQuery(logQuery()),
	'/dashboard/meldingen/': (client) => client.prefetchQuery(notificationsQuery()),
};

// Fetches ahead the query of the page at an address; nothing for a page that has none listed, an address outside the
// dashboard, or a page closed to the signed-in member (map). A failed load is left for the page itself, which shows it
// with its retry.
export const prefetchPageQuery = (queryClient: QueryClient, url: string, map: ViewerMap, own: OwnMember) => {
	const address = new URL(url, window.location.origin);
	const path = address.pathname.endsWith('/') ? address.pathname : `${address.pathname}/`;
	const prefetch = PAGE_PREFETCHES[path];

	if (!prefetch || isClosedToViewer(map, path)) {
		return;
	}

	prefetch(queryClient, address.searchParams, own);
};

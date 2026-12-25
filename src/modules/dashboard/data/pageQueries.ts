// What: the query each dashboard page loads first, by its address, so a link can fetch it ahead while the pointer rests
// on it or a finger touches it (the layout's prefetch, src/hooks/usePageMove.ts), and the dashboard the first
// page of each module a moment after it opens (src/hooks/usePrefetchModules.ts).
// Why: a page whose data is already in the cache opens with it, without showing its loading shape.
// Use: prefetchPageQuery(queryClient, '/dashboard/leden/lid/?id=4', map, own);
//
// Each entry is the query the page passes to DashboardPage, with the same arguments, taken from the address and the
// signed-in member. A page that narrows a query with `select` shares its cache entry, so its base query is listed;
// Start, whose frame combines several queries, lists the first of them, the events. Not listed: the page editor, which
// forgets its page as soon as it closes (gcTime 0), so a page fetched ahead would be gone before it opens; the survey
// editor, which waits for its survey as it is loaded again on opening (surveyEditorQuery), so a copy fetched ahead
// would never be shown; the pages without a query of their own (Apps, the placeholders); and Anime Pictionary with its
// library and the page of one anime's hints, which start from several queries and, like the page editor, forget one of
// them, the hints, as soon as they close (gcTime 0).

import type { QueryClient } from '@tanstack/react-query';

import type { OwnMember } from '@/data/viewer';
import { DASHBOARD_URL, isClosedToViewer, type ViewerMap } from '@/lib/dashboardModules';
import { AUDIT_LOG_URL, INTERNAL_ROLES_URL, ROLE_URL, ROLES_URL } from '@/lib/urls/buildAccessUrls';
import { CONS_URL, CONVENTION_URL } from '@/lib/urls/buildConsUrls';
import { MEDIA_URL, POST_URL, POSTS_URL, SITE_PAGES_URL } from '@/lib/urls/buildContentUrls';
import {
	DRAFT_EVENTS_URL,
	EVENT_PAGE_URL,
	EVENTS_URL,
	MY_BLOCKS_URL,
	NEW_EDITION_URL,
	OWN_SIGNUPS_URL,
	PACKING_URL,
	PLAN_EVENT_URL,
	SCANNER_URL,
} from '@/lib/urls/buildEventUrls';
import { BANS_URL, DOSSIER_URL, MEMBER_LOG_URL, MEMBERS_URL } from '@/lib/urls/buildMemberUrls';
import { CLOSING_URL, FORMS_URL, MAIL_URL, MAILBOXES_URL } from '@/lib/urls/buildMessageUrls';
import { CLAIM_URL, CLAIMS_URL, COSTS_URL, EVENT_MONEY_URL, INCOMES_URL, YEAR_OVERVIEW_URL } from '@/lib/urls/buildMoneyUrls';
import { NOTIFICATIONS_URL } from '@/lib/urls/buildNotificationUrls';
import {
	FINISH_CARD_URL,
	NEW_CLAIM_URL,
	NOTIFICATION_SETTINGS_URL,
	OWN_BADGES_URL,
	OWN_CARD_URL,
	OWN_CLAIM_URL,
	OWN_CLAIMS_URL,
	OWN_DETAILS_URL,
	OWN_SUPPORT_URL,
} from '@/lib/urls/buildOwnUrls';
import { SURVEY_ANSWERS_URL, SURVEY_PAGE_URL, SURVEYS_URL } from '@/lib/urls/buildSurveyUrls';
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
import { questionAnswersQuery, surveyResultsQuery } from '@/modules/surveys/data/surveyResults';
import { surveyQuery, surveysQuery } from '@/modules/surveys/data/surveys';
import { readSurveyFilters } from '@/modules/surveys/lib/readSurveyFilters';

// Fetches a page's query ahead into the cache, from the address's search parameters and the signed-in member.
// prefetchQuery loads nothing while the cached data is still fresh.
type PagePrefetch = (client: QueryClient, params: URLSearchParams, own: OwnMember) => Promise<void>;

// The id in ?id=, as every detail page reads it.
const getId = (params: URLSearchParams): number => Number(params.get('id'));

const PAGE_PREFETCHES: Record<string, PagePrefetch> = {
	[DASHBOARD_URL]: (client, _params, own) => client.prefetchQuery(eventsQuery(own.id)),
	[ROLES_URL]: (client) => client.prefetchQuery(rolesQuery()),
	[INTERNAL_ROLES_URL]: (client) => client.prefetchQuery(internalRolesQuery()),
	[AUDIT_LOG_URL]: (client) => client.prefetchQuery(auditLogQuery()),
	[ROLE_URL]: (client, params) => client.prefetchQuery(roleQuery(params.get('id') ?? '')),
	[FORMS_URL]: (client) => client.prefetchQuery(formsQuery()),
	[CLOSING_URL]: (client, _params, own) => client.prefetchQuery(closingsQuery(own)),
	// The mail, and the organisations of the cons its frame waits for (useMailFrame).
	[MAIL_URL]: async (client, _params, own) => {
		await Promise.all([
			client.prefetchQuery(mailQuery(own.id)),
			client.prefetchQuery(mailOrganisationsQuery()),
		]);
	},
	[MAILBOXES_URL]: (client) => client.prefetchQuery(mailboxesQuery()),
	[CONS_URL]: (client) => client.prefetchQuery(conventionsQuery()),
	[CONVENTION_URL]: (client, params) => client.prefetchQuery(conventionQuery(getId(params))),
	[EVENTS_URL]: (client, _params, own) => client.prefetchQuery(eventsQuery(own.id)),
	[OWN_SIGNUPS_URL]: (client, _params, own) => client.prefetchQuery(eventsQuery(own.id)),
	[DRAFT_EVENTS_URL]: async (client, _params, own) => {
		await Promise.all([
			client.prefetchQuery(eventsQuery(own.id)),
			client.prefetchQuery(undatedDraftsQuery()),
		]);
	},
	[EVENT_PAGE_URL]: (client, params, own) => client.prefetchQuery(eventDetailsQuery(getId(params), own.id)),
	[PACKING_URL]: (client, params, own) => client.prefetchQuery(conEditionQuery(getId(params), own.id)),
	[MY_BLOCKS_URL]: (client, params, own) => client.prefetchQuery(conEditionQuery(getId(params), own.id)),
	// Without a convention or a con in the address, "Nieuwe editie" opens on choosing one, which loads its own list.
	[NEW_EDITION_URL]: (client, params) => (params.get('conventie') || params.get('id') || params.get('kopie')
		? client.prefetchQuery(newEditionQuery({
			eventId: getId(params) || undefined,
			copyId: Number(params.get('kopie')) || undefined,
			conventionId: Number(params.get('conventie')) || undefined,
		}))
		: client.prefetchQuery(conventionsQuery())),
	[PLAN_EVENT_URL]: (client, params, own) => client.prefetchQuery(eventDraftQuery(getId(params) || Number(params.get('kopie')) || undefined, own.id)),
	// Opened from Apps there is no ?id=: the scanner then counts for the con of today.
	[SCANNER_URL]: (client, params) => client.prefetchQuery(badgeScanQuery(getId(params) || undefined)),
	[COSTS_URL]: (client) => client.prefetchQuery(moneyEventsQuery()),
	[CLAIMS_URL]: (client) => client.prefetchQuery(claimsQuery()),
	[CLAIM_URL]: (client, params) => client.prefetchQuery(claimQuery(getId(params))),
	[EVENT_MONEY_URL]: (client, params) => client.prefetchQuery(moneyEventCostsQuery(getId(params))),
	[INCOMES_URL]: (client) => client.prefetchQuery(incomesQuery()),
	[YEAR_OVERVIEW_URL]: (client) => client.prefetchQuery(moneyEventsQuery()),
	[SITE_PAGES_URL]: (client) => client.prefetchQuery(sitePagesQuery()),
	[SURVEYS_URL]: (client) => client.prefetchQuery(surveysQuery()),
	// The survey, and its results with the filters in its address, which its "Resultaten" shows at once.
	[SURVEY_PAGE_URL]: async (client, params) => {
		await Promise.all([
			client.prefetchQuery(surveyQuery(getId(params))),
			client.prefetchQuery(surveyResultsQuery(getId(params), readSurveyFilters(params))),
		]);
	},
	[SURVEY_ANSWERS_URL]: (client, params) => client.prefetchQuery(questionAnswersQuery(getId(params), params.get('vraag') ?? '', readSurveyFilters(params))),
	[MEDIA_URL]: (client) => client.prefetchQuery(mediaWithEventsQuery()),
	[POSTS_URL]: (client) => client.prefetchQuery(postsQuery()),
	[POST_URL]: (client, params, own) => client.prefetchQuery(postQuery(getId(params), own.id)),
	[OWN_CARD_URL]: (client, _params, own) => client.prefetchQuery(ownCardQuery(own)),
	[OWN_BADGES_URL]: (client) => client.prefetchQuery(ownBadgesQuery()),
	[OWN_CLAIMS_URL]: (client, _params, own) => client.prefetchQuery(ownClaimsQuery(own.id)),
	[OWN_CLAIM_URL]: (client, params, own) => client.prefetchQuery(ownClaimQuery(getId(params), own.id)),
	[NEW_CLAIM_URL]: (client, params, own) => client.prefetchQuery(claimFormQuery(params.get('opnieuw') ? Number(params.get('opnieuw')) : undefined, own.id)),
	[OWN_DETAILS_URL]: (client, _params, own) => client.prefetchQuery(ownDetailsQuery(own.id)),
	[FINISH_CARD_URL]: async (client, _params, own) => {
		await Promise.all([
			client.prefetchQuery(ownCardQuery(own)),
			client.prefetchQuery(ownDetailsQuery(own.id)),
			client.prefetchQuery(pushDeviceQuery()),
		]);
	},
	[NOTIFICATION_SETTINGS_URL]: (client) => client.prefetchQuery(pushChoicesQuery()),
	[OWN_SUPPORT_URL]: (client, _params, own) => client.prefetchQuery(ownCardQuery(own)),
	[MEMBERS_URL]: (client) => client.prefetchQuery(memberCountsQuery()),
	[BANS_URL]: (client) => client.prefetchQuery(bansQuery()),
	[DOSSIER_URL]: (client, params) => client.prefetchQuery(dossierQuery(getId(params))),
	[MEMBER_LOG_URL]: (client) => client.prefetchQuery(logQuery()),
	[NOTIFICATIONS_URL]: (client) => client.prefetchQuery(notificationsQuery()),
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

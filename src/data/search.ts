// What the dashboard search (⌘K) finds beyond the pages: the members, events and conventions whose name matches what is
// typed, the people at those cons and the documents of their editions, and what you can do with them ("Warn geven aan
// Kiwi", "Nieuw evenement"). The layout opens the search on every page. It only searches the modules in the viewer's
// menu, and RLS decides which rows come back, so the search never shows more than the viewer may open: the people at a
// con only for whoever may change Cons.

import { queryOptions } from '@tanstack/react-query';

import { loadConsPeople } from '@/data/cons/consPeople';
import { selectConventions, toListedConvention } from '@/data/cons/conventions';
import type { ListedConvention } from '@/data/cons/conventions';
import { buildMemberNameFilter } from '@/data/members/buildMemberNameFilter';
import { MEMBER_ROW_COLUMNS } from '@/data/members/members';
import { getSupabase } from '@/data/supabase';
import { cleanSearch, MIN_SEARCH_LENGTH } from '@/lib/cleanSearch';
import { buildConventionContactUrl, buildConventionUrl } from '@/lib/cons/buildConsUrls';
import { formatConventionActivities } from '@/lib/cons/conventionActivities';
import { getEditionName } from '@/lib/cons/getEditionName';
import { RANK_LABELS, getModuleAccess } from '@/lib/dashboardModules';
import type { ViewerMap } from '@/lib/dashboardModules';
import { buildEventPageUrl, PLAN_EVENT_URL } from '@/lib/events/buildEventUrls';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { buildDossierUrl, buildGiveWarnUrl } from '@/lib/members/buildMemberUrls';
import { STANDING_COLUMNS, getStanding, getStandingTag } from '@/lib/members/getStanding';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { SearchResult } from '@/materials/dashboard/DashboardSearch/DashboardSearch';
import type { Enums } from '@/types/database.types';

// The columns of a member in the results: name, handle, rank, when they joined and were last seen, and what their
// standing needs (warns, and a ban that stands).
const MEMBER_COLUMNS = `${MEMBER_ROW_COLUMNS}, discord_id, ${STANDING_COLUMNS}, links:member_links!member_links_member_id_fkey(kind, other:members!member_links_other_member_id_fkey(discord_handle)), linkedFrom:member_links!member_links_other_member_id_fkey(kind, main:members!member_links_member_id_fkey(display_name, discord_name, discord_handle))` as const;

// How many members and events a search shows at most, and how many conventions, contacts and documents each.
const MAX_MEMBERS = 5;
const MAX_EVENTS = 4;
const MAX_CONS = 3;

// The statuses of an event as the search writes them after its date.
const EVENT_STATUS_WORDS: Record<Enums<'event_status'>, string> = {
	concept: 'concept',
	published: 'live',
};

// How many tickets each of these Discord accounts took part in, for the preview. RLS returns only the tickets the
// viewer may read, so without that right the count is simply not there.
const loadTicketCounts = async (discordIds: string[]): Promise<Map<string, number>> => {
	const { data } = await getSupabase()
		.from('ticket_participants')
		.select('ticket_id, discord_id')
		.in('discord_id', discordIds)
		.throwOnError();

	const counts = new Map<string, number>();

	for (const row of data) {
		counts.set(row.discord_id, (counts.get(row.discord_id) ?? 0) + 1);
	}

	return counts;
};

// The members whose name or handle holds the query, with their standing as a tag and a preview.
const searchMembers = async (query: string, canWarn: boolean): Promise<SearchResult[]> => {
	const { data } = await getSupabase()
		.from('members')
		.select(MEMBER_COLUMNS)
		.or(buildMemberNameFilter(query))
		// Only a ban that stands counts for the status.
		.is('bans.lifted_at', null)
		.limit(MAX_MEMBERS)
		.throwOnError();

	const ticketCounts = await loadTicketCounts(data.map((member) => member.discord_id));

	return data.map((member) => {
		const name = member.display_name ?? member.discord_name;
		const standing = getStanding(member.warns, member.bans.length > 0);
		const isFine = !standing.isBanned && standing.yellow === 0 && standing.red === 0;
		const url = buildDossierUrl(member.id);
		// A "same person" link from someone to this member makes it their second account; either way the preview names
		// the other account.
		const sameFrom = member.linkedFrom.filter((link) => link.kind === 'same_person');
		const sameTo = member.links.filter((link) => link.kind === 'same_person');
		const mainAccount = sameFrom[0]?.main;
		const linkedHandles = [
			...sameTo.map((link) => `@${link.other.discord_handle}`),
			...sameFrom.map((link) => `@${link.main.discord_handle}`),
		];
		const tickets = ticketCounts.get(member.discord_id) ?? 0;
		// A second account in good standing is tagged as linked; a warn or a ban says more and goes first.
		const linkedTag: TagProps | undefined = mainAccount ? { value: 'Gekoppeld' } : undefined;
		const facts = [
			{
				label: 'Laatst gezien',
				value: member.last_seen_at ? formatWhen(member.last_seen_at, 'day') : 'Nog nooit',
			},
		];

		if (tickets > 0) {
			facts.push({
				label: 'Tickets',
				value: String(tickets),
			});
		}

		if (linkedHandles.length > 0) {
			facts.push({
				label: 'Gekoppeld',
				value: linkedHandles.join(', '),
			});
		}

		return {
			id: `member-${member.id}`,
			kind: 'member',
			title: name,
			detail: mainAccount
				? `Tweede account van ${mainAccount.display_name ?? mainAccount.discord_name}`
				: `@${member.discord_handle} · lid sinds ${formatDate(member.joined_at ?? member.created_at, 'monthWithYear')}`,
			url,
			avatarUrl: member.discord_avatar_url ?? undefined,
			tag: isFine ? linkedTag : getStandingTag(standing),
			preview: {
				subtitle: `@${member.discord_handle} · ${RANK_LABELS[member.rank]}`,
				facts,
				actions: [
					{
						value: 'Dossier',
						variant: 'outline',
						url,
					},
					...(canWarn && !standing.isBanned
						? [{
							value: 'Warn geven',
							icon: 'flag' as const,
							url: buildGiveWarnUrl(member.id),
						}]
						: []),
				],
			},
		};
	});
};

// The events whose name holds the query, the latest date first.
const searchEvents = async (query: string): Promise<SearchResult[]> => {
	const { data } = await getSupabase()
		.from('events')
		.select('id, name, starts_at, status')
		.ilike('name', `*${query}*`)
		.order('starts_at', { ascending: false })
		.limit(MAX_EVENTS)
		.throwOnError();

	return data.map((event) => ({
		id: `event-${event.id}`,
		kind: 'event',
		title: event.name,
		detail: `${formatDate(event.starts_at, 'shortWeekdayShortDay')} · ${EVENT_STATUS_WORDS[event.status]}`,
		url: buildEventPageUrl(event.id),
		icon: 'calendar',
	}));
};

// How many people at the con each of these conventions has, for the preview. RLS returns only the people the viewer
// may read: with read access to Cons there are none, so the count is simply not there.
const loadContactCounts = async (conventionIds: number[]): Promise<Map<number, number>> => {
	const { data } = await getSupabase()
		.from('convention_contacts')
		.select('convention_id')
		.in('convention_id', conventionIds)
		.not('name', 'is', null)
		.throwOnError();

	const counts = new Map<number, number>();

	for (const row of data) {
		counts.set(row.convention_id, (counts.get(row.convention_id) ?? 0) + 1);
	}

	return counts;
};

// A convention as a result: what DAC does there, how many editions and its place, and a preview with its next edition,
// who at DAC keeps the contact and how many people at the con it has.
const toConventionResult = (convention: ListedConvention, contactCount: number): SearchResult => {
	const activities = formatConventionActivities(convention.activities);
	const editionCount = convention.editionCount === 1 ? '1 editie' : `${convention.editionCount} edities`;
	const url = buildConventionUrl(convention.id);
	const facts = [
		{
			label: 'Volgende editie',
			value: convention.nextEdition?.name ?? 'Nog niet gepland',
		},
	];

	if (convention.contact) {
		facts.push({
			label: 'Bij DAC',
			value: convention.contact.name,
		});
	}

	if (contactCount > 0) {
		facts.push({
			label: 'Contacten',
			value: String(contactCount),
		});
	}

	return {
		id: `convention-${convention.id}`,
		kind: 'convention',
		title: convention.name,
		detail: `${activities} · ${editionCount} · ${convention.place}`,
		url,
		letterMark: {
			value: convention.shortName,
			tone: convention.colour,
		},
		preview: {
			subtitle: `${activities} · ${convention.place}`,
			facts,
			actions: [
				{
					value: 'Contacten',
					variant: 'outline',
					url: buildConventionUrl(convention.id, 'contacten'),
				},
				{
					value: 'Openen',
					icon: 'arrow-right',
					iconPosition: 'end',
					url,
				},
			],
		},
	};
};

// The PostgREST filter for a row whose name holds the query, or whose id in this column is one of these. The second
// condition is only there when there are ids, so no search depends on how PostgREST reads an empty list.
const buildNameOrIdFilter = (query: string, idColumn: string, ids: number[]): string => {
	const conditions = [`name.ilike.*${query}*`];

	if (ids.length > 0) {
		conditions.push(`${idColumn}.in.(${ids.join(',')})`);
	}

	return conditions.join(',');
};

// The people at the con whose name holds the query, or who are at one of the conventions found, by name. A member of
// DAC around a con is found under Leden.
const searchConventionContacts = async (query: string, conventionIds: number[]): Promise<SearchResult[]> => {
	const { data } = await getSupabase()
		.from('convention_contacts')
		.select('id, name, role, convention_id, conventions (name)')
		.or(buildNameOrIdFilter(query, 'convention_id', conventionIds))
		.not('name', 'is', null)
		.order('name')
		.limit(MAX_CONS)
		.throwOnError();

	return data.map((contact) => ({
		id: `contact-${contact.id}`,
		kind: 'contact',
		title: contact.name,
		detail: `${contact.conventions.name} · ${contact.role}`,
		url: buildConventionContactUrl(contact.convention_id, contact.id),
	}));
};

// The documents whose name holds the query, or that belong to an edition of one of the conventions found, newest first.
// A document whose edition has no convention has no tab to open, and is left out.
const searchConventionDocuments = async (query: string, eventIds: number[]): Promise<SearchResult[]> => {
	const { data } = await getSupabase()
		.from('convention_documents')
		.select('id, name, con_editions!inner (events!inner (name, starts_at), conventions!inner (id, name))')
		.or(buildNameOrIdFilter(query, 'event_id', eventIds))
		.order('created_at', { ascending: false })
		.limit(MAX_CONS)
		.throwOnError();

	return data.map((document) => {
		const { conventions: convention, events: edition } = document.con_editions;

		return {
			id: `document-${document.id}`,
			kind: 'document',
			title: document.name,
			detail: `${convention.name} · ${getEditionName(edition.name, convention.name, edition.starts_at)}`,
			url: buildConventionUrl(convention.id, 'documenten'),
			icon: 'file',
		};
	});
};

// The conventions whose name holds the query, by name, and the people at the con and the documents found with them.
const searchCons = async (query: string): Promise<SearchResult[]> => {
	const { data } = await selectConventions()
		.ilike('name', `*${query}*`)
		.order('name')
		.limit(MAX_CONS)
		.throwOnError();
	const conventionIds = data.map((row) => row.id);
	const eventIds = data.flatMap((row) => row.con_editions.map((edition) => edition.events.id));
	const [people, contactCounts, contacts, documents] = await Promise.all([
		loadConsPeople(data.map((row) => row.contact_member_id)),
		loadContactCounts(conventionIds),
		searchConventionContacts(query, conventionIds),
		searchConventionDocuments(query, eventIds),
	]);
	const conventions = data.map((row) => toListedConvention(row, people));
	const conventionResults = conventions.map((convention) => toConventionResult(convention, contactCounts.get(convention.id) ?? 0));

	return [...conventionResults, ...contacts, ...documents];
};

// The members, events and cons that match the cleaned search, and under "Doen" what the viewer can do with them. A
// search needs MIN_SEARCH_LENGTH letters or more, as every search of the dashboard does.
const loadSearchResults = async (query: string, map: ViewerMap): Promise<SearchResult[]> => {
	if (query.length < MIN_SEARCH_LENGTH) {
		return [];
	}

	const membersAccess = getModuleAccess(map.modules, 'members');
	const eventsAccess = getModuleAccess(map.modules, 'events');
	const consAccess = getModuleAccess(map.modules, 'cons');
	const [members, events, cons] = await Promise.all([
		membersAccess === 'none' ? [] : searchMembers(query, membersAccess === 'edit'),
		eventsAccess === 'none' ? [] : searchEvents(query),
		consAccess === 'none' ? [] : searchCons(query),
	]);
	const actions: SearchResult[] = [];
	const firstMember = members[0];
	// The first member's own "Warn geven", there only when the viewer may warn them.
	const warnAction = firstMember?.preview?.actions?.find((action) => action.value === 'Warn geven');

	if (firstMember && warnAction?.url) {
		actions.push({
			id: `warn-${firstMember.id}`,
			kind: 'action',
			title: `Warn geven aan ${firstMember.title.split(' ')[0]}`,
			detail: `Leden › ${firstMember.title}`,
			url: warnAction.url,
			icon: 'flag',
			shortcut: 'W',
		});
	}

	if (eventsAccess === 'edit') {
		actions.push({
			id: 'new-event',
			kind: 'action',
			title: 'Nieuw evenement',
			detail: 'Evenementen',
			url: PLAN_EVENT_URL,
			icon: 'calendar',
			shortcut: 'N',
		});
	}

	return [...members, ...events, ...cons, ...actions];
};

// What matches what was typed, under that text, so the answer to an older search never shows over a newer one. While a
// new search loads it has no results yet, and the search says it is looking instead of showing the last one's.
export const searchResultsQuery = (typed: string, map: ViewerMap) => {
	const search = cleanSearch(typed);

	return queryOptions({
		queryKey: ['search', search],
		queryFn: () => loadSearchResults(search, map),
		// A save elsewhere (a warn, a ban) changes what a result shows, and no save refreshes the search: the same text
		// shows its last results at once and loads them again behind them.
		staleTime: 0,
		// Every text typed is an entry of its own: it is forgotten 5 minutes after its results leave the screen, not after
		// the dashboard's day, so old searches do not pile up in the cache and in its copy on the device.
		gcTime: 5 * 60 * 1000,
	});
};

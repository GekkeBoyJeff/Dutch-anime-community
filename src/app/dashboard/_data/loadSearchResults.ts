// What: what the dashboard search (⌘K) finds beyond the pages: the members and events whose name matches what is typed,
// and what you can do with them ("Warn geven aan Kiwi", "Nieuw evenement").
// Why: the layout opens the search on every page. It only searches the modules in the viewer's menu, and RLS decides
// which rows come back, so the search never shows more than the viewer may open.
// Use: loadSearchResults(query, readyMap).then(setFound);

import { cleanSearch } from '@/lib/cleanSearch';
import { RANK_LABELS } from '@/lib/dashboardModules';
import type { ViewerMap } from '@/lib/dashboardModules';
import { getStanding, getStandingTag } from '@/lib/getStanding';
import { buildEventPageUrl } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { SearchResult } from '@/materials/dashboard/DashboardSearch/DashboardSearch';
import type { Database } from '@/types/database.types';

// The columns of a member in the results: name, handle, rank, when they joined and were last seen, and what their
// standing needs (warns, and a ban that stands).
const MEMBER_COLUMNS = 'id, discord_id, discord_name, display_name, discord_handle, discord_avatar_url, rank, joined_at, created_at, last_seen_at, warns!warns_member_id_fkey(colour, counts_until, merged_into, revoked_at), bans!bans_member_id_fkey(lifted_at), links:member_links!member_links_member_id_fkey(kind, other:members!member_links_other_member_id_fkey(discord_handle)), linkedFrom:member_links!member_links_other_member_id_fkey(kind, main:members!member_links_member_id_fkey(display_name, discord_name, discord_handle))';

// How many members and events a search shows at most.
const MAX_MEMBERS = 5;
const MAX_EVENTS = 4;

const MONTH_YEAR_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	month: 'long',
	year: 'numeric',
});
const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'short',
	day: 'numeric',
	month: 'long',
});

// The statuses of an event as the search writes them after its date.
const EVENT_STATUS_WORDS: Record<Database['public']['Enums']['event_status'], string> = {
	concept: 'concept',
	published: 'live',
};

// "Vandaag", "Gisteren" or the date a member was last seen.
const formatLastSeenDay = (moment: string | null): string => {
	if (!moment) {
		return 'Nog nooit';
	}

	const days = Math.floor((Date.now() - new Date(moment).getTime()) / 86400000);

	if (days < 1) {
		return 'Vandaag';
	}

	if (days < 2) {
		return 'Gisteren';
	}

	return DAY_FORMAT.format(new Date(moment));
};

// What the viewer may do in a module: its access, or none when it is not in their menu.
const getModuleAccess = (map: ViewerMap, url: string): string => map.modules.find((module) => module.url === url)?.access ?? 'none';

// How many tickets each of these Discord accounts took part in, for the preview. RLS returns only the tickets the
// viewer may read, so without that right the count is simply not there.
const loadTicketCounts = async (discordIds: string[]): Promise<Map<string, number>> => {
	const { data, error } = await getSupabase()
		.from('ticket_participants')
		.select('ticket_id, discord_id')
		.in('discord_id', discordIds);

	if (error) {
		throw error;
	}

	const counts = new Map<string, number>();

	for (const row of data) {
		counts.set(row.discord_id, (counts.get(row.discord_id) ?? 0) + 1);
	}

	return counts;
};

// The members whose name or handle holds the query, with their standing as a tag and a preview.
const searchMembers = async (query: string, canWarn: boolean): Promise<SearchResult[]> => {
	const { data, error } = await getSupabase()
		.from('members')
		.select(MEMBER_COLUMNS)
		.or(`display_name.ilike.*${query}*,discord_name.ilike.*${query}*,discord_handle.ilike.*${query}*`)
		// Only a ban that stands counts for the status.
		.is('bans.lifted_at', null)
		.limit(MAX_MEMBERS);

	if (error) {
		throw error;
	}

	const ticketCounts = await loadTicketCounts(data.map((member) => member.discord_id));

	return data.map((member) => {
		const name = member.display_name ?? member.discord_name;
		const standing = getStanding(member.warns, member.bans.length > 0);
		const isFine = !standing.isBanned && standing.yellow === 0 && standing.red === 0;
		const url = `/dashboard/leden/lid/?id=${member.id}`;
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
				value: formatLastSeenDay(member.last_seen_at),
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
				: `@${member.discord_handle} · lid sinds ${MONTH_YEAR_FORMAT.format(new Date(member.joined_at ?? member.created_at))}`,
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
							url: `${url}&warn=1`,
						}]
						: []),
				],
			},
		};
	});
};

// The events whose name holds the query, the latest date first.
const searchEvents = async (query: string): Promise<SearchResult[]> => {
	const { data, error } = await getSupabase()
		.from('events')
		.select('id, name, starts_at, status')
		.ilike('name', `*${query}*`)
		.order('starts_at', { ascending: false })
		.limit(MAX_EVENTS);

	if (error) {
		throw error;
	}

	return data.map((event) => ({
		id: `event-${event.id}`,
		kind: 'event',
		title: event.name,
		detail: `${DAY_FORMAT.format(new Date(event.starts_at))} · ${EVENT_STATUS_WORDS[event.status]}`,
		url: buildEventPageUrl(event.id),
		icon: 'calendar',
	}));
};

// The members and events that match, and under "Doen" what the viewer can do with them. A query needs two letters or
// more.
export const loadSearchResults = async (typed: string, map: ViewerMap): Promise<SearchResult[]> => {
	const query = cleanSearch(typed);

	if (query.length < 2) {
		return [];
	}

	const membersAccess = getModuleAccess(map, '/dashboard/leden/');
	const eventsAccess = getModuleAccess(map, '/dashboard/evenementen/');
	const [members, events] = await Promise.all([
		membersAccess === 'none' ? [] : searchMembers(query, membersAccess === 'edit'),
		eventsAccess === 'none' ? [] : searchEvents(query),
	]);
	const actions: SearchResult[] = [];
	const firstMember = members[0];

	if (firstMember?.preview?.actions?.some((action) => action.value === 'Warn geven')) {
		actions.push({
			id: `warn-${firstMember.id}`,
			kind: 'action',
			title: `Warn geven aan ${firstMember.title.split(' ')[0]}`,
			detail: `Leden › ${firstMember.title}`,
			url: `${firstMember.url}&warn=1`,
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
			url: '/dashboard/evenementen/plannen/',
			icon: 'calendar',
			shortcut: 'N',
		});
	}

	return [...members, ...events, ...actions];
};

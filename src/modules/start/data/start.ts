// What "Start" shows every member, read from the queries of its subjects, so Start shares the cache with the other
// pages and their saves keep it current: the events still to come, the cons the member is on the staff of and the con
// of today with what was scanned, their declarations paid out lately, and, the one thing only Start holds, the modules a
// new internal role opened. RLS decides what each request returns.

import { queryOptions, useQueries, useQuery } from '@tanstack/react-query';

import { combineQueries } from '@/data/combineQueries';
import { getSupabase } from '@/data/supabase';
import type { OwnMember } from '@/data/viewer';
import type { ModuleKey } from '@/lib/dashboardModules';
import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import type { QueryContentQuery } from '@/materials/dashboard/QueryContent/QueryContent';
import type { ConEditionDay, LoadedConEdition } from '@/modules/events/data/conEdition';
import { conEditionQuery } from '@/modules/events/data/conEdition';
import type { LoadedEvent } from '@/modules/events/data/events';
import { eventsQuery } from '@/modules/events/data/events';
import { todayScansQuery } from '@/modules/events/data/scan';
import { findConDayOn } from '@/modules/events/lib/calculateConDay';
import { ownBadgesQuery } from '@/modules/me/data/ownBadges';
import { ownCardQuery } from '@/modules/me/data/ownCard';
import { ownClaimsQuery } from '@/modules/me/data/ownClaims';
import type { ClaimRow } from '@/modules/money/data/claims';
import type { LeadersAccess, LeadersStartData } from '@/modules/start/data/leadersStart';
import { useLeadersStart } from '@/modules/start/data/leadersStart';
import { isPaidLately } from '@/modules/start/lib/isPaidLately';

// How long "Nieuw voor jou" shows the modules a new internal role opened: two weeks after the role was given.
const NEW_ROLE_DAYS = 14;

// What was scanned at the stand today: every card, and the cards that were never scanned before.
export type TodayScans = {
	// Every card scanned today.
	scanned: number;
	// The cards scanned today that were never scanned before.
	firstTime: number;
};

// A con whose day is today, with that day and what was scanned so far.
export type ConToday = {
	edition: LoadedConEdition;
	day: ConEditionDay;
	scans: TodayScans;
};

// What the first screen of "Start" shows: the events that are still to come, the cons the member is on the staff of and
// the con of today when there is one, which choose its shape, and the queries of the two parts the page draws under
// them.
export type StartFrame = {
	events: LoadedEvent[];
	editions: LoadedConEdition[];
	conToday?: ConToday;
	// "Nieuw voor jou": the modules a new internal role opened.
	newModuleKeys: QueryContentQuery<ModuleKey[]>;
	// The blocks of LeadersStart; every part switched off for a member who is not a leader.
	leaders: QueryContentQuery<LeadersStartData>;
};

// The events still to come, out of every event.
const selectComingEvents = (events: LoadedEvent[]): LoadedEvent[] => events.filter((loaded) => !loaded.isPast);

// The con among the member's cons with a day that is on now, with that day; undefined on any other day.
const findConDay = (editions: LoadedConEdition[], now: Date) => {
	for (const edition of editions) {
		const day = findConDayOn(edition.days, now);

		if (day) {
			return {
				edition,
				day,
			};
		}
	}

	return undefined;
};

// The member's own declarations paid out lately, newest paid first.
const selectPaidClaims = ({ claims }: { claims: ClaimRow[] }): ClaimRow[] => {
	const now = Date.now();
	const paid = claims.filter((claim) => claim.status === 'paid' && isPaidLately(claim, now));

	return paid.toSorted((first, second) => new Date(second.paid_at ?? 0).getTime() - new Date(first.paid_at ?? 0).getTime());
};

// The member's claims of "Jij › Declaraties" narrowed with `select` to those paid out in the last two weeks, newest
// paid first, for "Te doen". Only their own: the list filters on the member's id.
export const paidClaimsQuery = (ownMemberId: number) => queryOptions({
	...ownClaimsQuery(ownMemberId),
	select: selectPaidClaims,
});

// module_access itself is only for "Beheer"; my_role_access() returns just the cells of the member's own roles, with
// when each role was given.
const loadNewModuleKeys = async (): Promise<ModuleKey[]> => {
	const { data } = await getSupabase().rpc('my_role_access').throwOnError();
	const since = Date.now() - NEW_ROLE_DAYS * MILLISECONDS_PER_DAY;
	const keys: ModuleKey[] = [];

	for (const cell of data) {
		if (new Date(cell.granted_at).getTime() >= since && !keys.includes(cell.module)) {
			keys.push(cell.module);
		}
	}

	return keys;
};

// The modules the member's internal roles opened in the last two weeks, for "Nieuw voor jou". Only Start shows them, so
// they are under 'start'.
export const newModuleKeysQuery = () => queryOptions({
	queryKey: ['start', 'new-modules'],
	queryFn: loadNewModuleKeys,
	// Loaded once per visit: Start shows only the modules the viewer's map opens, and that map loads once per visit too.
	staleTime: 'static',
});

// The frame of "Start", from the queries of "Evenementen": the events still to come, each coming con the member is on
// the staff of, and on a day of one of them what was scanned (a draft only for the event team, RLS on events). It also
// starts the parts of the first screen and waits for them (combineQueries): "Nieuw voor jou", the leaders' blocks (with
// `leadersAccess`, each only with access to its module), and the member's card, badges and claims, which their cards
// read too.
export const useStartFrame = (own: OwnMember, leadersAccess: LeadersAccess | undefined): QueryContentQuery<StartFrame> => {
	const events = useQuery({
		...eventsQuery(own.id),
		select: selectComingEvents,
	});
	const ownCons = (events.data ?? []).filter((loaded) => loaded.isOwnStaff);
	const editionResults = useQueries({ queries: ownCons.map((loaded) => conEditionQuery(loaded.event.id, own.id)) });
	// A con the member may not see (anymore) comes back null.
	const loadedEditions = editionResults.map((result) => result.data);
	const editions = loadedEditions.filter((edition) => edition !== undefined && edition !== null);
	const conDay = findConDay(editions, new Date());
	// Today's scans are only asked for on a con day: a list of that one day, or of none.
	const scanDays = conDay ? [conDay.day] : [];
	const scanResults = useQueries({ queries: scanDays.map((day) => todayScansQuery(day.id)) });
	const scans = scanResults[0]?.data;
	const newModuleKeys = useQuery(newModuleKeysQuery());
	const leaders = useLeadersStart(leadersAccess, events.data ?? [], own.id);
	// "Je status", "Supporter", "Badges" and "Te doen" read these themselves; the frame only waits for them.
	const ownCard = useQuery(ownCardQuery(own));
	const ownBadges = useQuery(ownBadgesQuery());
	const paidClaims = useQuery(paidClaimsQuery(own.id));

	// Built from what has loaded so far; combineQueries passes it on once every query has, and every part has answered.
	return combineQueries([events, ...editionResults, ...scanResults], {
		events: events.data ?? [],
		editions,
		conToday: conDay && scans && {
			...conDay,
			scans,
		},
		newModuleKeys,
		leaders,
	}, [newModuleKeys, leaders, ownCard, ownBadges, paidClaims]);
};

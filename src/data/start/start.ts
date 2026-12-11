// What "Start" shows every member, read from the queries of its subjects, so Start shares the cache with the other
// pages and their saves keep it current: the events still to come, the cons the member is on the staff of and the con
// of today with what was scanned (the frame), their declarations paid out lately, and, the one thing only Start holds,
// the modules a new internal role opened. RLS decides what each request returns.

import { queryOptions, useQueries, useQuery } from '@tanstack/react-query';

import { conventionQuery } from '@/data/events/convention';
import type { ConventionDay, LoadedConvention } from '@/data/events/convention';
import { eventsQuery } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import { todayScansQuery } from '@/data/events/scan';
import { ownClaimsQuery } from '@/data/me/ownClaims';
import type { OwnMember } from '@/data/me/viewer';
import type { ClaimRow } from '@/data/money/claims';
import { getSupabase } from '@/data/supabase';
import { combineQueries } from '@/lib/combineQueries';
import type { ModuleKey } from '@/lib/dashboardModules';
import { getDutchDay } from '@/lib/formatDates';
import { isPaidLately } from '@/lib/start/isPaidLately';
import type { QueryContentQuery } from '@/materials/dashboard/QueryContent/QueryContent';
import type { TodayScans } from '@/materials/dashboard/start/ConDay/ConDay';

const DAY = 24 * 60 * 60 * 1000;

// How long "Nieuw voor jou" shows the modules a new internal role opened: two weeks after the role was given.
const NEW_ROLE_DAYS = 14;

// A con whose day is today, with that day and what was scanned so far.
export type ConToday = {
	convention: LoadedConvention;
	day: ConventionDay;
	scans: TodayScans;
};

// What "Start" needs to choose its shape: the events that are still to come, the cons the member is on the staff of,
// and the con of today when there is one.
export type StartFrame = {
	events: LoadedEvent[];
	conventions: LoadedConvention[];
	conToday?: ConToday;
};

// The events still to come, out of every event.
const selectComingEvents = (events: LoadedEvent[]): LoadedEvent[] => events.filter((loaded) => !loaded.isPast);

// The con among the member's cons whose day is today, with that day; undefined on any other day.
const findConDay = (conventions: LoadedConvention[], today: string) => {
	for (const convention of conventions) {
		const day = convention.days.find((item) => item.day === today);

		if (day) {
			return {
				convention,
				day,
			};
		}
	}

	return undefined;
};

// The frame of "Start", from the queries of "Evenementen": the events list narrowed to what is still to come, then each
// coming con the member is on the staff of, in the order they happen, and on a day of one of them what was scanned.
// Which events come back is up to the database: a draft only for the event team (RLS on events). Pending until all are
// there, failed when one failed; the retry loads the failed ones again.
export const useStartFrame = (own: OwnMember): QueryContentQuery<StartFrame> => {
	const events = useQuery({
		...eventsQuery(own.id),
		select: selectComingEvents,
	});
	const ownCons = (events.data ?? []).filter((loaded) => loaded.isOwnStaff);
	const conventionResults = useQueries({ queries: ownCons.map((loaded) => conventionQuery(loaded.event.id, own.id)) });
	// A con the member may not see (anymore) comes back null.
	const loadedConventions = conventionResults.map((result) => result.data);
	const conventions = loadedConventions.filter((convention) => convention !== undefined && convention !== null);
	const conDay = findConDay(conventions, getDutchDay(new Date()));
	// Today's scans are only asked for on a con day: a list of that one day, or of none.
	const scanDays = conDay ? [conDay.day] : [];
	const scanResults = useQueries({ queries: scanDays.map((day) => todayScansQuery(day.id, own.id)) });
	const scans = scanResults[0]?.data;

	// Built from what has loaded so far; combineQueries passes it on once every query has.
	return combineQueries([events, ...conventionResults, ...scanResults], {
		events: events.data ?? [],
		conventions,
		conToday: conDay && scans && {
			...conDay,
			scans,
		},
	});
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
	const since = Date.now() - NEW_ROLE_DAYS * DAY;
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

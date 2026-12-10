// What "Start" shows every member: their own card, the events still to come, the cons they are on the staff of, the con
// of today with what was scanned, their declarations paid out lately and the modules a new internal role opened; for the
// yakuza and the Oyabun also what leadersStart.ts loads. RLS decides what each request returns. On a con day the member
// ticks off what goes home with them.

import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import type { ConventionDay, LoadedConvention } from '@/data/events/convention';
import { loadConvention } from '@/data/events/convention';
import type { LoadedEvent } from '@/data/events/events';
import { loadEvents } from '@/data/events/events';
import type { OwnCard } from '@/data/me/ownCard';
import { loadOwnCard } from '@/data/me/ownCard';
import type { LeadersAccess, LeadersStartData } from '@/data/start/leadersStart';
import { PAID_CLAIM_DAYS, loadLeadersStart } from '@/data/start/leadersStart';
import { getSupabase } from '@/data/supabase';
import type { OwnMember } from '@/hooks/useDashboard';
import type { ModuleKey } from '@/lib/dashboardModules';
import { getDutchDay } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import type { TodayScans } from '@/materials/dashboard/start/ConDay/ConDay';
import type { Tables } from '@/types/database.types';


const DAY = 24 * 60 * 60 * 1000;

// How long "Nieuw voor jou" shows the modules a new internal role opened: two weeks after the role was given.
const NEW_ROLE_DAYS = 14;

const START_KEY = ['start'];

// A con whose day is today, with that day and what was scanned so far.
type ConToday = {
	convention: LoadedConvention;
	day: ConventionDay;
	scans: TodayScans;
};

// What "Start" shows: the member's own card, the events that are still to come, the cons they are on the staff of, and
// the con of today when there is one.
export type StartData = {
	own: OwnCard;
	events: LoadedEvent[];
	conventions: LoadedConvention[];
	conToday?: ConToday;
	// The member's declarations paid in the last two weeks. The yakuza and the Oyabun see them under "Van jou" instead.
	paidClaims: Tables<'expense_claims'>[];
	// The modules an internal role opened in the last two weeks.
	newModuleKeys: ModuleKey[];
	// What the yakuza and the Oyabun see on top: only loaded with access to "Leden".
	leaders?: LeadersStartData;
};

// The coming cons the member is on the staff of, each loaded whole. RLS shows a member their own staff rows.
const loadOwnConventions = async (events: LoadedEvent[], ownMemberId: number): Promise<LoadedConvention[]> => {
	const conIds = events.filter((loaded) => loaded.event.kind === 'con').map((loaded) => loaded.event.id);

	if (conIds.length === 0) {
		return [];
	}

	const { data } = await getSupabase()
		.from('staff')
		.select('event_id')
		.eq('member_id', ownMemberId)
		.in('event_id', conIds)
		.throwOnError();
	const conventions = await Promise.all(data.map((row) => loadConvention(row.event_id, ownMemberId)));

	return conventions.filter((convention) => convention !== undefined);
};

// How many cards were scanned on a con day and how many of them for the first time, in all and by the member
// themselves (scanned_by). head: true only counts. The con's staff and the event team may read its scans (RLS).
const loadTodayScans = async (dayId: number, ownMemberId: number): Promise<TodayScans> => {
	const supabase = getSupabase();
	const countScans = () => supabase.from('scans').select('id', {
		count: 'exact',
		head: true,
	}).eq('day_id', dayId);
	const [scanned, firstTime, scannedByMe, firstTimeByMe] = await Promise.all([
		countScans().throwOnError(),
		countScans().eq('is_first_visit', true).throwOnError(),
		countScans().eq('scanned_by', ownMemberId).throwOnError(),
		countScans().eq('scanned_by', ownMemberId).eq('is_first_visit', true).throwOnError(),
	]);

	return {
		scanned: scanned.count ?? 0,
		firstTime: firstTime.count ?? 0,
		scannedByMe: scannedByMe.count ?? 0,
		firstTimeByMe: firstTimeByMe.count ?? 0,
	};
};

// The member's own declarations that were paid out in the last PAID_CLAIM_DAYS days, newest first. Filtered on the
// member's own id: with access to "Geld" the same select would return everyone's.
const loadPaidClaims = async (ownMemberId: number) => {
	const since = new Date(Date.now() - PAID_CLAIM_DAYS * DAY).toISOString();
	const { data } = await getSupabase()
		.from('expense_claims')
		.select('*')
		.eq('member_id', ownMemberId)
		.eq('status', 'paid')
		.gte('paid_at', since)
		.order('paid_at', { ascending: false })
		.throwOnError();

	return data;
};

// The modules the member's internal roles opened in the last NEW_ROLE_DAYS days. module_access itself is only for
// "Beheer"; my_role_access() returns just the cells of the member's own roles, with when each role was given.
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

// Loads the own card and the events side by side, then the cons the member helps at and, with access to "Leden", the
// blocks of the yakuza and the Oyabun. Which events come back is up to the database: a draft only for the event team
// (RLS on events).
const loadStart = async (ownMember: OwnMember, leadersAccess?: LeadersAccess): Promise<StartData> => {
	const [own, allEvents, newModuleKeys] = await Promise.all([loadOwnCard(ownMember), loadEvents(ownMember.id), loadNewModuleKeys()]);
	const events = allEvents.filter((loaded) => !loaded.isPast);
	const [conventions, leaders, paidClaims] = await Promise.all([
		loadOwnConventions(events, ownMember.id),
		leadersAccess ? loadLeadersStart(leadersAccess, events, ownMember.id) : undefined,
		leadersAccess ? [] : loadPaidClaims(ownMember.id),
	]);
	const data: StartData = {
		own,
		events,
		conventions,
		paidClaims,
		newModuleKeys,
		leaders,
	};
	const today = getDutchDay(new Date());

	for (const convention of conventions) {
		const day = convention.days.find((item) => item.day === today);

		if (day) {
			data.conToday = {
				convention,
				day,
				scans: await loadTodayScans(day.id, ownMember.id),
			};

			return data;
		}
	}

	return data;
};

// Everything "Start" shows, for the member's own version of it. Start gathers what the other modules change, and their
// saves load only their own data again, so Start loads again every time it opens and shows what it loaded before
// meanwhile.
export const startQuery = (ownMember: OwnMember, leadersAccess?: LeadersAccess) => queryOptions({
	queryKey: START_KEY,
	queryFn: () => loadStart(ownMember, leadersAccess),
	refetchOnMount: 'always',
});

// Which thing the member brought, and whether it is back in their bag.
type TakeHomeTick = {
	itemId: number;
	isTakenHome: boolean;
};

const tickTakeHomeItem = async ({ itemId, isTakenHome }: TakeHomeTick): Promise<void> => {
	await getSupabase().from('packing_list').update({ is_taken_home: isTakenHome }).eq('id', itemId).throwOnError();
};

// Ticks a thing off on "Mee naar huis" at the end of a con day, or unticks it. It saves by itself: the tick moves at
// once and goes back with a toast when saving fails. Only who brings a thing may tick it (RLS on packing_list).
export const useTickTakeHomeItem = () => {
	const queryClient = useQueryClient();
	// The ticks share this key, so the hook can tell whether another one is still on its way.
	const mutationKey = [...START_KEY, 'take-home'];

	// Puts one tick in the loaded con of today, over the ones there now, so two things ticked quickly do not undo each
	// other.
	const showTick = (itemId: number, isTakenHome: boolean) => queryClient.setQueryData<StartData>(START_KEY, (data) => data?.conToday && {
		...data,
		conToday: {
			...data.conToday,
			convention: {
				...data.conToday.convention,
				packing: data.conToday.convention.packing.map((item) => (item.id === itemId
					? {
						...item,
						is_taken_home: isTakenHome,
					}
					: item)),
			},
		},
	});

	return useMutation({
		mutationKey,
		mutationFn: tickTakeHomeItem,
		// A load still on its way is stopped first, so it cannot put the old tick back.
		onMutate: async ({ itemId, isTakenHome }) => {
			await queryClient.cancelQueries({ queryKey: START_KEY });
			showTick(itemId, isTakenHome);
		},
		onError: (_error, { itemId, isTakenHome }) => {
			showTick(itemId, !isTakenHome);
			notify({
				title: 'Afvinken lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
		},
		// Start loads again once the last of several quick ticks is saved, so one answer cannot undo another.
		onSettled: async () => {
			if (queryClient.isMutating({ mutationKey }) === 1) {
				await queryClient.invalidateQueries({ queryKey: START_KEY });
			}
		},
	});
};

// What "Start" shows every member: their own card, the events still to come, the cons they are on the staff of, the con
// of today with what was scanned, their declarations paid out lately and the modules a new internal role opened; for the
// yakuza and the Oyabun also what leadersStart.ts loads. RLS decides what each request returns.

import type { OwnMember } from '@/hooks/useDashboard';
import type { ModuleKey } from '@/lib/dashboardModules';
import { getDutchDay } from '@/lib/formatDates';
import type { ConventionDay, LoadedConvention } from '@/lib/loadConvention';
import { loadConvention } from '@/lib/loadConvention';
import type { LoadedEvent } from '@/lib/loadEvents';
import { loadEvents } from '@/lib/loadEvents';
import type { OwnCard } from '@/lib/loadOwnCard';
import { loadOwnCard } from '@/lib/loadOwnCard';
import { getSupabase } from '@/lib/supabase';

import type { TodayScans } from '../_parts/ConDay';

import type { LeadersAccess, LeadersStartData } from './leadersStart';
import { PAID_CLAIM_DAYS, loadLeadersStart } from './leadersStart';

const DAY = 24 * 60 * 60 * 1000;

// How long "Nieuw voor jou" shows the modules a new internal role opened: two weeks after the role was given.
const NEW_ROLE_DAYS = 14;

// A con whose day is today, with that day and what was scanned so far.
type ConToday = {
	convention: LoadedConvention;
	day: ConventionDay;
	scans: TodayScans;
};

// A declaration of the member's own that the treasurer paid out lately, for "Te doen".
export type PaidClaim = {
	id: number;
	description: string;
	// The date on the receipt, as the database writes it ("2026-11-16").
	receipt_date: string;
};

// What "Start" shows: the member's own card, the events that are still to come, the cons they are on the staff of, and
// the con of today when there is one.
export type StartData = {
	own: OwnCard;
	events: LoadedEvent[];
	conventions: LoadedConvention[];
	conToday?: ConToday;
	// The member's declarations paid in the last two weeks. The yakuza and the Oyabun see them under "Van jou" instead.
	paidClaims: PaidClaim[];
	// The modules an internal role opened in the last two weeks.
	newModuleKeys: ModuleKey[];
	// What the yakuza and the Oyabun see on top: only loaded with access to "Leden".
	leaders?: LeadersStartData;
};

// The coming cons the member is on the staff of, each loaded whole. RLS shows a member their own staff rows.
const loadOwnConventions = async (events: LoadedEvent[]): Promise<LoadedConvention[]> => {
	const conIds = events.filter((loaded) => loaded.event.kind === 'con').map((loaded) => loaded.event.id);
	const ownMemberId = events[0]?.ownMemberId;

	if (conIds.length === 0 || ownMemberId === undefined) {
		return [];
	}

	const { data, error } = await getSupabase()
		.from('staff')
		.select('event_id')
		.eq('member_id', ownMemberId)
		.in('event_id', conIds);

	if (error) {
		throw error;
	}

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
		countScans(),
		countScans().eq('is_first_visit', true),
		countScans().eq('scanned_by', ownMemberId),
		countScans().eq('scanned_by', ownMemberId).eq('is_first_visit', true),
	]);

	for (const result of [scanned, firstTime, scannedByMe, firstTimeByMe]) {
		if (result.error) {
			throw result.error;
		}
	}

	return {
		scanned: scanned.count ?? 0,
		firstTime: firstTime.count ?? 0,
		scannedByMe: scannedByMe.count ?? 0,
		firstTimeByMe: firstTimeByMe.count ?? 0,
	};
};

// The member's own declarations that were paid out in the last PAID_CLAIM_DAYS days, newest first. Filtered on the
// member's own row: with access to "Geld" the same select would return everyone's.
const loadPaidClaims = async (): Promise<PaidClaim[]> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();
	const own = await supabase.from('members').select('id').eq('auth_user_id', session?.user.id ?? '').single();

	if (own.error) {
		throw own.error;
	}

	const since = new Date(Date.now() - PAID_CLAIM_DAYS * DAY).toISOString();
	const { data, error } = await supabase
		.from('expense_claims')
		.select('id, description, receipt_date')
		.eq('member_id', own.data.id)
		.eq('status', 'paid')
		.gte('paid_at', since)
		.order('paid_at', { ascending: false });

	if (error) {
		throw error;
	}

	return data;
};

// The modules the member's internal roles opened in the last NEW_ROLE_DAYS days. module_access itself is only for
// "Beheer"; my_role_access() returns just the cells of the member's own roles, with when each role was given.
const loadNewModuleKeys = async (): Promise<ModuleKey[]> => {
	const { data, error } = await getSupabase().rpc('my_role_access');

	if (error) {
		throw error;
	}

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
export const loadStart = async (ownMember: OwnMember, leadersAccess?: LeadersAccess): Promise<StartData> => {
	const [own, allEvents, newModuleKeys] = await Promise.all([loadOwnCard(ownMember), loadEvents(ownMember.id), loadNewModuleKeys()]);
	const events = allEvents.filter((loaded) => !loaded.isPast);
	const [conventions, leaders, paidClaims] = await Promise.all([
		loadOwnConventions(events),
		leadersAccess ? loadLeadersStart(leadersAccess, events, ownMember.id) : undefined,
		leadersAccess ? [] : loadPaidClaims(),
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
				scans: await loadTodayScans(day.id, convention.loaded.ownMemberId),
			};

			return data;
		}
	}

	return data;
};

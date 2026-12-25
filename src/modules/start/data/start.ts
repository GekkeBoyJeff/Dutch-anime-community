// What "Start" shows, read from the queries of its subjects, so Start shares the cache with the other pages and their
// saves keep it current. Every member: the events still to come, the cons the member is on the staff of and the con of
// today with what was scanned, their declarations paid out lately, and, the one thing only Start holds, the modules a
// new internal role opened. The yakuza and the Oyabun, under "Op de planning": the numbers of "Leden", the claims to
// pay, the new forms, the member's own things ("Van jou") and what members want according to the newest survey, each
// narrowed with `select` where its query holds more, and each only asked for with access to its module, so nobody waits
// for a request the database would refuse anyway. RLS decides what each request returns.

import { queryOptions, useQueries, useQuery } from '@tanstack/react-query';

import { combineQueries } from '@/data/combineQueries';
import type { CombinedQuery } from '@/data/combineQueries';
import { getSupabase } from '@/data/supabase';
import type { OwnMember } from '@/data/viewer';
import type { ModuleKey } from '@/lib/dashboardModules';
import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import { formatTimeOfDay } from '@/lib/formatDates';
import type { QueryContentQuery } from '@/materials/dashboard/QueryContent/QueryContent';
import type { ConEditionDay, LoadedConEdition } from '@/modules/events/data/conEdition';
import { conEditionQuery } from '@/modules/events/data/conEdition';
import type { LoadedEvent } from '@/modules/events/data/events';
import { eventsQuery } from '@/modules/events/data/events';
import { hostedProgrammeQuery } from '@/modules/events/data/programme';
import type { TodayScans } from '@/modules/events/data/scan';
import { todayScansQuery } from '@/modules/events/data/scan';
import { findConDayOn } from '@/modules/events/lib/calculateConDay';
import { ownBadgesQuery } from '@/modules/me/data/ownBadges';
import { ownCardQuery } from '@/modules/me/data/ownCard';
import { ownClaimsQuery } from '@/modules/me/data/ownClaims';
import { memberNumbersQuery } from '@/modules/members/data/members';
import type { FormMessage } from '@/modules/messages/data/forms';
import { formsQuery } from '@/modules/messages/data/forms';
import type { MessageTopic } from '@/modules/messages/lib/messageTopics';
import type { ClaimRow, MoneyClaim } from '@/modules/money/data/claims';
import { claimsQuery } from '@/modules/money/data/claims';
import type { MoneyPerson } from '@/modules/money/data/moneyPeople';
import { isPaidLately } from '@/modules/start/lib/isPaidLately';
import type { MembersWish } from '@/modules/surveys/data/surveyResults';
import { membersWishQuery } from '@/modules/surveys/data/surveyResults';

// How long "Nieuw voor jou" shows the modules a new internal role opened: two weeks after the role was given.
const NEW_ROLE_DAYS = 14;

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

export type LeadersStartData = {
	// "Leden": members in the server, and how many joined this month.
	memberCount?: number;
	newMembersThisMonth?: number;
	// "Geld": the declarations approved and waiting to be paid.
	claimsToPay?: ClaimToPay[];
	// "Berichten": the forms not read yet and not archived, newest first.
	newForms?: NewForm[];
	// "Van jou": the member's own declarations and the parts of the programme they host. Every leader gets these.
	ownThings: OwnThing[];
	// "Inhoud": what members want, from the newest survey. Undefined when no sent survey has a choice question.
	wish?: MembersWish;
};

// Oldest first, by when they were sent in.
const sortBySubmitted = (first: ClaimRow, second: ClaimRow): number => new Date(first.submitted_at).getTime() - new Date(second.submitted_at).getTime();

// A declaration waiting to be paid, with who asked for it and where it was for.
export type ClaimToPay = {
	claim: ClaimRow;
	person?: MoneyPerson;
	// The event it was for ("Dutch Comic Con winter"), or "Algemeen".
	group: string;
};

// "Geld": every approved declaration that waits to be paid, oldest first, with its claimant and event, out of the
// claims "Geld › Declaraties" works with.
const toClaimsToPay = (claims: MoneyClaim[], people: Map<number, MoneyPerson>): ClaimToPay[] => {
	const approved = claims.filter((claim) => claim.status === 'approved');
	const oldestFirst = approved.toSorted(sortBySubmitted);

	return oldestFirst.map((claim) => ({
		claim,
		person: claim.claimant,
		group: claim.eventName,
	}));
};

// A form from the site that is not read yet and still in the inbox.
export type NewForm = {
	id: number;
	name: string;
	message: string;
	topic: MessageTopic;
	created_at: string;
};

// "Berichten": the forms nobody read yet and nobody archived, newest first as "Berichten › Formulieren" loads them. The
// message is the first bubble of the form's conversation.
const selectNewForms = (forms: FormMessage[]): NewForm[] => {
	const unread = forms.filter((form) => form.read_at === null && form.archived_at === null);

	return unread.map((form) => ({
		id: form.id,
		name: form.name,
		message: form.items.find((item) => item.key === 'form')?.text ?? '',
		topic: form.topic,
		created_at: form.created_at,
	}));
};

// The member's own declarations that are still on their way or were paid out lately, oldest first, out of their list on
// "Jij › Declaraties".
const selectOwnThingClaims = ({ claims }: { claims: ClaimRow[] }): ClaimRow[] => {
	const now = Date.now();
	const shown = claims.filter((claim) => claim.status === 'open' || claim.status === 'approved' || isPaidLately(claim, now));

	return shown.toSorted(sortBySubmitted);
};

// One of the member's own things: a declaration on its way, or a coming event they host a part of.
export type OwnThing =
	| { kind: 'claim'; claim: ClaimRow }
	| { kind: 'host'; event: LoadedEvent; time: string };

// "Van jou": the member's declarations, then each coming event where they host a part of the programme, once, at the
// time of their first part there.
const buildOwnThings = (claims: ClaimRow[], hosting: { event_id: number; starts_at: string }[], events: LoadedEvent[]): OwnThing[] => {
	const things: OwnThing[] = claims.map((claim) => ({
		kind: 'claim',
		claim,
	}));

	for (const item of hosting) {
		const event = events.find((loaded) => loaded.event.id === item.event_id);
		const isListed = things.some((thing) => thing.kind === 'host' && thing.event === event);

		if (event && !isListed) {
			things.push({
				kind: 'host',
				event,
				time: formatTimeOfDay(item.starts_at),
			});
		}
	}

	return things;
};

// Which modules the member may open, from my_access().
export type LeadersAccess = {
	canOpenMembers: boolean;
	canOpenMoney: boolean;
	canOpenMessages: boolean;
	canOpenContent: boolean;
};

// The parts for LeadersStart, side by side, which Start's frame starts together with its own queries; a part without
// access is not asked for and stays undefined, and without `access` (a member who is not a leader) none is. Pending
// until every part asked for is there, failed when one failed; the retry loads the failed ones again. `events` are the
// coming events Start shows, for the parts of the programme the member hosts.
const useLeadersStart = (access: LeadersAccess | undefined, events: LoadedEvent[], ownMemberId: number): CombinedQuery<LeadersStartData> => {
	const isLeader = access !== undefined;
	const memberNumbers = useQuery({
		...memberNumbersQuery(),
		enabled: isLeader && access.canOpenMembers,
	});
	const claimsToPay = useQuery({
		...claimsQuery(),
		select: (data) => toClaimsToPay(data.claims, data.people),
		enabled: isLeader && access.canOpenMoney,
	});
	const newForms = useQuery({
		...formsQuery(),
		select: selectNewForms,
		enabled: isLeader && access.canOpenMessages,
	});
	const ownClaims = useQuery({
		...ownClaimsQuery(ownMemberId),
		select: selectOwnThingClaims,
		enabled: isLeader,
	});
	const hosting = useQuery({
		...hostedProgrammeQuery(ownMemberId),
		enabled: isLeader,
	});
	const wish = useQuery({
		...membersWishQuery(),
		enabled: isLeader && access.canOpenContent,
	});

	// Built from what has loaded so far; combineQueries passes it on once every part asked for has.
	return combineQueries([memberNumbers, claimsToPay, newForms, ownClaims, hosting, wish], {
		...memberNumbers.data,
		claimsToPay: claimsToPay.data,
		newForms: newForms.data,
		ownThings: buildOwnThings(ownClaims.data ?? [], hosting.data ?? [], events),
		wish: wish.data ?? undefined,
	});
};

// The frame of "Start", from the queries of "Evenementen": the events still to come, each coming con the member is on
// the staff of, and on a day of one of them what was scanned (a draft only for the event team, RLS on events). It also
// starts the parts of the first screen and waits for them (combineQueries): "Nieuw voor jou", the leaders' blocks (with
// `leadersAccess`, each only with access to its module), and the member's card, badges and claims, which the page and
// its cards read too.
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
	// The page reads the card for "Je status" and "Supporter", and "Badges" and "Te doen" read theirs themselves; the
	// frame only waits for them.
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

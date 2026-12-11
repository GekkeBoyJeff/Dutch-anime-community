// What "Start" shows the yakuza and the Oyabun above the events: the numbers of "Leden", the claims to pay, the new
// forms, the member's own things ("Van jou") and what members want according to the newest survey. Each part comes
// from the query of its subject, narrowed with `select` where that query holds more, so it shares the cache with the
// pages of that subject and their saves keep it current. Each part is only asked for with access to its module, so
// nobody waits for a request the database would refuse anyway; RLS still decides what each request returns.

import { useQuery } from '@tanstack/react-query';

import type { LoadedEvent } from '@/data/events/events';
import { hostedProgrammeQuery } from '@/data/events/programme';
import { ownClaimsQuery } from '@/data/me/ownClaims';
import { memberNumbersQuery } from '@/data/members/members';
import { formsQuery } from '@/data/messages/forms';
import type { FormMessage } from '@/data/messages/forms';
import { claimsQuery } from '@/data/money/claims';
import type { ClaimRow, MoneyClaim } from '@/data/money/claims';
import type { MoneyPerson } from '@/data/money/moneyPeople';
import { membersWishQuery } from '@/data/surveys/surveys';
import type { MembersWish } from '@/data/surveys/surveys';
import { combineQueries } from '@/lib/combineQueries';
import type { MessageTopic } from '@/lib/messages/messageTopics';
import { isPaidLately } from '@/lib/start/isPaidLately';
import type { QueryContentQuery } from '@/materials/dashboard/QueryContent/QueryContent';

// Which modules the member may open, from my_access().
export type LeadersAccess = {
	canOpenMembers: boolean;
	canOpenMoney: boolean;
	canOpenMessages: boolean;
	canOpenContent: boolean;
};

// A declaration waiting to be paid, with who asked for it and where it was for.
export type ClaimToPay = {
	claim: ClaimRow;
	person?: MoneyPerson;
	// The event it was for ("Dutch Comic Con winter"), or "Algemeen".
	group: string;
};

// A form from the site that is not read yet and still in the inbox.
export type NewForm = {
	id: number;
	name: string;
	message: string;
	topic: MessageTopic;
	created_at: string;
};

// One of the member's own things: a declaration on its way, or a coming event they host a part of.
export type OwnThing =
	| { kind: 'claim'; claim: ClaimRow }
	| { kind: 'host'; event: LoadedEvent; time: string };

export type LeadersStartData = {
	// "Leden": members in the server, how many joined this month, and the tickets opened this week.
	memberCount?: number;
	newMembersThisMonth?: number;
	ticketsThisWeek?: number;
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

// "Geld": every approved declaration that waits to be paid, oldest first, with its claimant and event, out of the
// claims "Geld › Declaraties" works with.
const toClaimsToPay = (claims: MoneyClaim[], people: Map<number, MoneyPerson>): ClaimToPay[] => {
	const approved = claims.filter((claim) => claim.status === 'approved');
	const oldestFirst = approved.toSorted(sortBySubmitted);

	return oldestFirst.map((claim) => ({
		claim,
		person: people.get(claim.member_id),
		group: claim.eventName,
	}));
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
				time: item.starts_at.slice(0, 5),
			});
		}
	}

	return things;
};

// The parts for LeadersStart, side by side; a part without access is not asked for and stays undefined. Pending until
// every part asked for is there, failed when one failed; the retry loads the failed ones again. `events` are the coming
// events Start shows, for the parts of the programme the member hosts.
export const useLeadersStart = (access: LeadersAccess, events: LoadedEvent[], ownMemberId: number): QueryContentQuery<LeadersStartData> => {
	const memberNumbers = useQuery({
		...memberNumbersQuery(),
		enabled: access.canOpenMembers,
	});
	const claimsToPay = useQuery({
		...claimsQuery(),
		select: (data) => toClaimsToPay(data.claims, data.people),
		enabled: access.canOpenMoney,
	});
	const newForms = useQuery({
		...formsQuery(ownMemberId),
		select: selectNewForms,
		enabled: access.canOpenMessages,
	});
	const ownClaims = useQuery({
		...ownClaimsQuery(ownMemberId),
		select: selectOwnThingClaims,
	});
	const hosting = useQuery(hostedProgrammeQuery(ownMemberId));
	const wish = useQuery({
		...membersWishQuery(),
		enabled: access.canOpenContent,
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

// What: what the pages of Geld (Kosten, Inkomsten, Declaraties, Jaaroverzicht) and Jij › Declaraties share: the rows
// as the database gives them, the Dutch words and colours for categories and steps, how amounts and dates are written,
// the loaders for the events and the people that the rows point at, and a cost or claim as a row of MoneyList.
// Why: those pages show the same rows, so they word and count them the same way. Which rows come back is decided by
// the database: only Geld (the hoofd yakuza, the oyabun and the treasurer) reads costs and incomes, and a member reads
// only their own claims (RLS).
// Use: const events = await client.fetchQuery(moneyEventsQuery()); EUROS.format(cost.amount_cents / 100);

import { queryOptions } from '@tanstack/react-query';

import { getEventPhotoUrl } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import type { TagTone } from '@/materials/basics/Tag/Tag';
import type { MemberCardTier } from '@/materials/components/MemberCard/MemberCard';
import type { CategoryColor } from '@/materials/dashboard/Category/Category';
import type { MoneyListRow } from '@/materials/dashboard/MoneyList/MoneyList';
import type { TimelineStep } from '@/materials/dashboard/Timeline/Timeline';
import type { Database } from '@/types/database.types';

type Tables = Database['public']['Tables'];
type Enums = Database['public']['Enums'];

export type CostCategory = Enums['cost_category'];
export type IncomeKind = Enums['income_kind'];
export type ClaimStatus = Enums['expense_claim_status'];
export type ClaimRow = Tables['expense_claims']['Row'];
export type IncomeRow = Tables['incomes']['Row'];
// A cost with, for a paid claim, who claimed it.
export type CostRow = Tables['costs']['Row'] & {
	expense_claims: { member_id: number } | null;
};

// The columns to select for a CostRow: the cost, and the member of the paid claim it came from.
export const COST_COLUMNS = '*, expense_claims (member_id)';

// What the row of a claim in the list shows. A ClaimRow has it, and so does a claim the event team reads through
// event_claims(), which leaves out the account number.
export type ClaimSummary = {
	id: number;
	event_id: number | null;
	member_id: number;
	description: string;
	amount_cents: number;
	receipt_date: string;
	status: ClaimStatus;
};

// Who a row names, by member id: the name is all a row shows of them.
type PeopleNames = Map<number, { name: string }>;

// An event as Geld shows it: its name, and its kind to put meetups and online evenings together; its days and photo
// for the head of its own costs.
export type MoneyEvent = {
	id: number;
	name: string;
	kind: Enums['event_kind'];
	startsAt: Date;
	// When it ends, if it has an end: a con over two days ends on the second.
	endsAt?: Date;
	photoUrl?: string;
};

// A member as Geld shows them: who claimed, who decided, who a Ko-fi name belongs to.
export type MoneyPerson = {
	name: string;
	avatarUrl?: string;
	handle: string;
	tier?: MemberCardTier;
};

// The categories of a cost, in the order of the form. The same category always has the same colour.
export const COST_CATEGORIES: Record<CostCategory, { label: string; color: CategoryColor }> = {
	print: {
		label: 'Print',
		color: 'teal',
	},
	material: {
		label: 'Materiaal',
		color: 'gold',
	},
	stand_rent: {
		label: 'Standhuur',
		color: 'plum',
	},
	travel: {
		label: 'Reizen',
		color: 'blue',
	},
	transport: {
		label: 'Vervoer',
		color: 'grey',
	},
	prizes: {
		label: 'Prijzen',
		color: 'pink',
	},
	hosting: {
		label: 'Hosting',
		color: 'green',
	},
};

// The kinds of income, as a category and as a line of the year overview.
export const INCOME_KINDS: Record<IncomeKind, { label: string; yearLabel: string; color: CategoryColor }> = {
	kofi: {
		label: 'Ko-fi',
		yearLabel: 'Donaties via Ko-fi',
		color: 'pink',
	},
	sale: {
		label: 'Verkoop',
		yearLabel: 'Verkoop',
		color: 'gold',
	},
	sponsor: {
		label: 'Sponsor',
		yearLabel: 'Sponsors en advertenties',
		color: 'plum',
	},
	contribution: {
		label: 'Bijdrage',
		yearLabel: 'Bijdragen',
		color: 'teal',
	},
	other: {
		label: 'Anders',
		yearLabel: 'Anders',
		color: 'light-grey',
	},
};

// The steps of a claim as a tag: open and approved wait (yellow), paid is done (green), rejected is red.
export const CLAIM_STATUSES: Record<ClaimStatus, { label: string; tone: TagTone }> = {
	open: {
		label: 'Open',
		tone: 'yellow',
	},
	approved: {
		label: 'Te betalen',
		tone: 'yellow',
	},
	rejected: {
		label: 'Afgekeurd',
		tone: 'red',
	},
	paid: {
		label: 'Uitbetaald',
		tone: 'good',
	},
};

// "€ 1.320,00". Amounts are whole cents in the database; divide by 100 before formatting.
export const EUROS = new Intl.NumberFormat('nl-NL', {
	style: 'currency',
	currency: 'EUR',
});

// "21 nov".
export const SHORT_DAY = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
	timeZone: 'Europe/Amsterdam',
});

// "21 november".
export const LONG_DAY = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	timeZone: 'Europe/Amsterdam',
});

// "november 2026", for the month heads of a list.
export const MONTH = new Intl.DateTimeFormat('nl-NL', {
	month: 'long',
	year: 'numeric',
	timeZone: 'Europe/Amsterdam',
});

// "NL·· ·· 4821": enough of an account number to recognise it, without showing all of it on a screen someone looks
// over your shoulder at.
export const maskIban = (iban: string): string => `${iban.slice(0, 2)}·· ·· ${iban.slice(-4)}`;

// The events Geld can book money on, newest first. Every signed-in member reads the published ones; the event team
// also reads drafts.
export const loadMoneyEvents = async (): Promise<Map<number, MoneyEvent>> => {
	const { data, error } = await getSupabase()
		.from('events')
		.select('id, name, kind, starts_at, ends_at, photo_path')
		.order('starts_at', { ascending: false });

	if (error) {
		throw error;
	}

	return new Map(data.map((event) => [
		event.id,
		{
			id: event.id,
			name: event.name,
			kind: event.kind,
			startsAt: new Date(event.starts_at),
			endsAt: event.ends_at ? new Date(event.ends_at) : undefined,
			photoUrl: event.photo_path ? getEventPhotoUrl(event.photo_path) : undefined,
		},
	]));
};

// The events under the key ['money', 'events'], one list for every page of Geld that needs them all: "Kosten" and
// "Jaaroverzicht" frame it, and the loaders of "Inkomsten" and one event's costs take it with client.fetchQuery, so
// moving between those pages loads it once.
export const moneyEventsQuery = () => queryOptions({
	queryKey: ['money', 'events'],
	queryFn: loadMoneyEvents,
});

// The names, photos and supporter tiers of these members. Only Leden may read the members table, so this goes through
// money_people(), which gives Geld the people its rows point at, and a claimant who decided on their own claims.
export const loadMoneyPeople = async (memberIds: (number | null)[]): Promise<Map<number, MoneyPerson>> => {
	const ids = [...new Set(memberIds.filter((id) => id !== null))];

	if (ids.length === 0) {
		return new Map();
	}

	const { data, error } = await getSupabase().rpc('money_people', { member_ids: ids });

	if (error) {
		throw error;
	}

	return new Map(data.map((person) => [
		person.member_id,
		{
			name: person.name,
			avatarUrl: person.avatar_url ?? undefined,
			handle: person.handle,
			tier: person.tier ?? undefined,
		},
	]));
};

// Whether a receipt is a picture (shown on screen and in the pdf) or a pdf (opened on its own).
export const isPicture = (path: string): boolean => !path.toLowerCase().endsWith('.pdf');

const TIME = new Intl.DateTimeFormat('nl-NL', {
	hour: 'numeric',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

// When something happened, as a person says it: "Vandaag 17:42", "Gisteren 21:10", or "16 nov" for longer ago.
// Without the time ("Vandaag") for a column of dates.
export const formatMoneyWhen = (moment: string, hasTime = true): string => {
	const date = new Date(moment);
	const day = date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
	const today = new Date();
	const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

	if (day === today.toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })) {
		return hasTime ? `Vandaag ${TIME.format(date)}` : 'Vandaag';
	}

	if (day === yesterday.toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })) {
		return hasTime ? `Gisteren ${TIME.format(date)}` : 'Gisteren';
	}

	return SHORT_DAY.format(date);
};

// The first word of a name, as the dashboard calls people in a sentence ("Eva kijkt ernaar").
export const getFirstName = (name: string): string => name.split(' ')[0] ?? name;

// Who looks at a claim's steps: Geld (the treasurer and the others who decide), or the member whose claim it is.
type ClaimViewer =
	| { kind: 'money'; memberId: number }
	| { kind: 'own'; treasurerName?: string };

// The steps of a claim, from "Ingediend" to "Betaald", as Geld or the claimant sees them. A claim waits for Geld after
// it is submitted, is approved or rejected, and is paid in the bank app or in cash.
export const buildClaimSteps = (claim: ClaimRow, people: Map<number, MoneyPerson>, viewer: ClaimViewer): TimelineStep[] => {
	const claimant = getFirstName(people.get(claim.member_id)?.name ?? 'Lid');
	const decider = claim.decided_by === null ? 'Geld' : getFirstName(people.get(claim.decided_by)?.name ?? 'Geld');
	const steps: TimelineStep[] = [
		{
			title: 'Ingediend',
			sub: viewer.kind === 'money' ? `${formatMoneyWhen(claim.submitted_at)} · ${claimant}` : formatMoneyWhen(claim.submitted_at),
			state: 'done',
			icon: 'check',
		},
	];

	if (claim.status === 'open') {
		let waitingTitle = 'Wacht op jou';

		if (viewer.kind === 'own') {
			waitingTitle = `${viewer.treasurerName ?? 'De penningmeester'} kijkt ernaar`;
		} else if (viewer.memberId === claim.member_id) {
			// Nobody decides on their own claim: for the treasurer's own, someone else with Geld does.
			waitingTitle = 'Wacht op een ander van Geld';
		}

		steps.push({
			title: waitingTitle,
			sub: viewer.kind === 'own' ? 'Meestal binnen 3 dagen' : undefined,
			state: 'waiting',
			icon: 'clock',
		});
	}

	if (claim.status === 'rejected') {
		steps.push({
			title: `Afgekeurd door ${decider}`,
			sub: `“${claim.rejection_message ?? claim.rejection_reason}”`,
			state: 'stopped',
			icon: 'close',
		});
		return steps;
	}

	if (claim.status === 'approved' || claim.status === 'paid') {
		const decidedAt = claim.decided_at ?? claim.submitted_at;

		steps.push({
			title: viewer.kind === 'own' ? `Goedgekeurd door ${decider}` : 'Goedgekeurd',
			sub: viewer.kind === 'own' ? SHORT_DAY.format(new Date(decidedAt)) : `${formatMoneyWhen(decidedAt)} · ${decider}`,
			state: 'done',
			icon: 'check',
		});
	}

	if (claim.status === 'paid' && claim.paid_at) {
		steps.push({
			title: 'Betaald',
			sub: `${SHORT_DAY.format(new Date(claim.paid_at))} · ${claim.iban ? 'op je rekening' : 'contant'}`,
			state: 'done',
			icon: 'euro',
		});
		return steps;
	}

	steps.push({
		title: 'Betalen',
		sub: viewer.kind === 'money' && claim.status === 'approved' ? `Daarna krijgt ${claimant} een melding` : undefined,
		state: 'next',
		icon: 'euro',
	});

	return steps;
};

// The address of one claim's page in "Geld › Declaraties". Geld, the costs of one event and "Declaraties" all open a
// claim from their lists and must lead to the same page; the site is a static export, so that page is one built page
// that reads ?id= from the address.
export const buildClaimUrl = (claimId: number): string => `/dashboard/geld/declaraties/declaratie/?id=${claimId}`;

// One cost as a row of the list. The line under it says the event (on Kosten) and who paid: the DAC account, cash, or
// the member whose claim it was.
export const toCostRow = (
	cost: CostRow,
	events: Map<number, MoneyEvent>,
	people: PeopleNames,
	isEventShown: boolean,
	onSelect?: () => void,
): MoneyListRow => {
	const claimantId = cost.expense_claims?.member_id;
	const claimant = claimantId === undefined ? undefined : people.get(claimantId);
	const parts: string[] = [];

	if (isEventShown) {
		parts.push(cost.event_id === null ? 'Algemeen' : events.get(cost.event_id)?.name ?? 'Algemeen');
	}

	if (cost.paid_with) {
		parts.push(cost.paid_with === 'cash' ? 'Contant' : 'DAC-rekening');
	}

	if (claimant) {
		parts.push(getFirstName(claimant.name));
	}

	return {
		key: `cost-${cost.id}`,
		date: new Date(cost.spent_on),
		title: cost.description,
		sub: parts.join(' · '),
		note: cost.expense_claim_id === null
			? undefined
			: {
				text: 'declaratie betaald',
				tone: 'good',
			},
		// A paid claim has no category until the treasurer gives it one; the form does not ask the member for it.
		category: cost.category
			? {
				value: COST_CATEGORIES[cost.category].label,
				color: COST_CATEGORIES[cost.category].color,
			}
			: {
				value: 'Declaratie',
				color: 'light-grey',
			},
		amountCents: cost.amount_cents,
		// A paid claim opens its own page as a link; only a cost DAC paid itself opens with onSelect, to change it.
		url: cost.expense_claim_id === null ? undefined : buildClaimUrl(cost.expense_claim_id),
		onSelect: cost.expense_claim_id === null ? onSelect : undefined,
	};
};

// A claim that is open or approved but not paid yet, as a row of the list, so Geld sees what is still coming. The
// line under it says the event (on Kosten) and who claimed it, with where the claim stands: "Name, declaratie open".
// It counts in no total until it is paid; then it comes back as a cost.
export const toClaimRow = (
	claim: ClaimSummary,
	events: Map<number, MoneyEvent>,
	people: PeopleNames,
	isEventShown: boolean,
): MoneyListRow => {
	const claimant = people.get(claim.member_id);
	const parts: string[] = [];

	if (isEventShown) {
		parts.push(claim.event_id === null ? 'Algemeen' : events.get(claim.event_id)?.name ?? 'Algemeen');
	}

	if (claimant) {
		parts.push(getFirstName(claimant.name));
	}

	return {
		key: `claim-${claim.id}`,
		date: new Date(claim.receipt_date),
		title: claim.description,
		sub: parts.join(' · '),
		note: {
			text: `declaratie ${CLAIM_STATUSES[claim.status].label.toLowerCase()}`,
			tone: 'waiting',
		},
		// A claim has no category: the member does not choose one when claiming.
		category: {
			value: 'Declaratie',
			color: 'light-grey',
		},
		amountCents: claim.amount_cents,
		isPending: true,
		url: buildClaimUrl(claim.id),
	};
};

// The incomes on "Geld › Inkomsten": an income as the database gives it, the list, the Ko-fi names linked to members,
// adding, changing and removing an income. Only Geld reads and changes incomes (RLS); the database refuses a Ko-fi
// income from the browser, because the webhook stores those. The people come through money_people(), because only
// Leden may read the members table.

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { FoundMoneyMember } from '@/modules/members/data/memberSearches';
import type { MoneyListRow } from '@/modules/money/data/claims';
import { moneyEventsQuery } from '@/modules/money/data/moneyEvents';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';
import { loadMoneyPeople } from '@/modules/money/data/moneyPeople';
import type { MoneyPerson } from '@/modules/money/data/moneyPeople';
import { INCOME_KINDS } from '@/modules/money/lib/incomeKinds';
import type { Enums, Tables } from '@/types/database.types';
import type { CategoryColor } from '@/types/shapeNames';

// The kind of an income, as the database keeps it (the enum income_kind); INCOME_KINDS (incomeKinds.js) gives its
// words and colour.
export type IncomeKind = Enums<'income_kind'>;

export type IncomeRow = Tables<'incomes'>;

// A Ko-fi name to link: the name, the member it belongs to, and whether it is linked to someone already.
export type KofiLink = {
	name: string;
	member: FoundMoneyMember;
	hasLink: boolean;
};

// The columns of an income the browser may write (its insert grant), as the dialog fills them in; written out
// because the generated insert type would also allow `id` and a Ko-fi income, which the database refuses.
export type IncomeFields = {
	kind: IncomeKind;
	source: string;
	description: string | null;
	amount_cents: number;
	received_on: string;
	event_id: number | null;
};

// An income to save: the id of the one to change, or none for a new one, and its fields.
type IncomeSave = {
	id?: number;
	fields: IncomeFields;
};

// What "Geld › Inkomsten" loads: every income, newest first, the Ko-fi names linked to members, those members, and the
// events an income can be booked on.
export type LoadedIncomes = {
	incomes: IncomeRow[];
	// Which member each linked Ko-fi name belongs to.
	kofiLinks: Map<string, number>;
	// The members behind the linked Ko-fi names.
	people: Map<number, MoneyPerson>;
	// The events an income can be booked on, from the list the pages of Geld share.
	events: Map<number, MoneyEvent>;
};

// The member behind a Ko-fi donation's name, when the name is linked.
const findKofiMember = (income: IncomeRow, loaded: LoadedIncomes): MoneyPerson | undefined => {
	const memberId = loaded.kofiLinks.get(income.source);

	return memberId === undefined ? undefined : loaded.people.get(memberId);
};

// The line under an income on "Geld › Inkomsten", which its search reads too: who a Ko-fi name belongs to, or what the
// income was and for which event.
export const formatIncomeSub = (income: IncomeRow, loaded: LoadedIncomes): string => {
	if (income.kind === 'kofi') {
		const member = findKofiMember(income, loaded);

		if (!member) {
			return 'Nog niet gekoppeld';
		}

		return member.tier ? `Lid: ${member.name} · supporter` : `Lid: ${member.name}`;
	}

	const eventName = income.event_id === null ? undefined : loaded.events.get(income.event_id)?.name;

	return [income.description, eventName].filter(Boolean).join(' · ');
};

// One income as a row of the list on "Geld › Inkomsten". A Ko-fi donation whose name is not linked yet says
// "Koppelen"; clicking a row calls onSelect.
export const toIncomeRow = (income: IncomeRow, loaded: LoadedIncomes, onSelect: () => void): MoneyListRow => ({
	key: `income-${income.id}`,
	date: new Date(income.received_on),
	title: income.source,
	sub: formatIncomeSub(income, loaded),
	note: income.kind === 'kofi' && !findKofiMember(income, loaded)
		? {
			text: 'Koppelen',
			tone: 'action',
		}
		: undefined,
	category: {
		value: INCOME_KINDS[income.kind].label,
		color: INCOME_KINDS[income.kind].color as CategoryColor,
	},
	amountCents: income.amount_cents,
	onSelect,
});

const loadIncomes = async (client: QueryClient): Promise<LoadedIncomes> => {
	const supabase = getSupabase();
	const [incomes, links, events] = await Promise.all([
		supabase
			.from('incomes')
			.select('*')
			.order('received_on', { ascending: false })
			.order('id', { ascending: false })
			.throwOnError(),
		supabase.from('kofi_names').select('name, member_id').throwOnError(),
		client.query(moneyEventsQuery()),
	]);
	// Which member each linked Ko-fi name belongs to.
	const kofiLinks = new Map(links.data.map((link) => [link.name, link.member_id]));

	return {
		incomes: incomes.data,
		kofiLinks,
		people: await loadMoneyPeople([...kofiLinks.values()]),
		events,
	};
};

// Every income, newest first, with the Ko-fi names that are linked and the members they belong to.
export const incomesQuery = () => queryOptions({
	queryKey: ['money', 'incomes'],
	queryFn: ({ client }) => loadIncomes(client),
});

// Links a Ko-fi name to a member: "Ko-fi-naam koppelen". A name that was linked before moves to the new member; a new
// name gets its own row. Every donation under that name, earlier and later, then counts for that member's supporter
// tier, which gives the rim of their member card.
export const useLinkKofiName = () => useSave({
	save: (link: KofiLink) => (link.hasLink
		? getSupabase().from('kofi_names').update({ member_id: link.member.id }).eq('name', link.name).throwOnError()
		: getSupabase().from('kofi_names').insert({
			name: link.name,
			member_id: link.member.id,
		}).throwOnError()),
	success: (link) => `${link.name} hoort nu bij ${link.member.name}.`,
	failure: 'Niet gekoppeld. Probeer het opnieuw.',
	refresh: [['money']],
});

// Adds an income, or changes one: "Inkomsten toevoegen" and a click on an income open the same dialog.
export const useSaveIncome = () => useSave({
	save: ({ id, fields }: IncomeSave) => (id === undefined
		? getSupabase().from('incomes').insert(fields).throwOnError()
		: getSupabase().from('incomes').update(fields).eq('id', id).throwOnError()),
	success: (income) => (income.id === undefined ? 'Toegevoegd onder Inkomsten.' : 'Opgeslagen.'),
	failure: 'Niet opgeslagen. Probeer het opnieuw.',
	refresh: [['money']],
});

// Removes an income: "Inkomsten weghalen" in the dialog of an income.
export const useRemoveIncome = () => useSave({
	save: (income: IncomeRow) => getSupabase().from('incomes').delete().eq('id', income.id).throwOnError(),
	success: (income) => `${income.source} is weggehaald.`,
	failure: 'Niet weggehaald. Probeer het opnieuw.',
	refresh: [['money']],
});

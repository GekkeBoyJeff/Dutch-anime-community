// The incomes on "Geld › Inkomsten": the list, the Ko-fi names linked to members, adding, changing and removing an
// income. Only Geld reads and changes incomes (RLS); the database refuses a Ko-fi income from the browser, because the
// webhook stores those. Members come through money_people() and search_money_members(), because only Leden may read the
// members table.

import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import type { IncomeRow } from '@/data/money/incomes';
import { moneyEventsQuery } from '@/data/money/moneyEvents';
import { loadMoneyPeople } from '@/data/money/moneyPeople';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { cleanSearch } from '@/lib/cleanSearch';
import type { Rank } from '@/lib/dashboardModules';
import type { IncomeKind } from '@/lib/money/incomeKinds';


// A member found by the search.
export type FoundMoneyMember = {
	id: number;
	name: string;
	handle: string;
	rank: Rank;
};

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

const loadIncomes = async (client: QueryClient) => {
	const supabase = getSupabase();
	const [incomes, links, events] = await Promise.all([
		supabase
			.from('incomes')
			.select('*')
			.order('received_on', { ascending: false })
			.order('id', { ascending: false })
			.throwOnError(),
		supabase.from('kofi_names').select('name, member_id').throwOnError(),
		client.fetchQuery(moneyEventsQuery()),
	]);
	// Which member each linked Ko-fi name belongs to.
	const kofiLinks = new Map(links.data.map((link) => [link.name, link.member_id]));

	return {
		incomes: incomes.data,
		kofiLinks,
		people: await loadMoneyPeople([...kofiLinks.values()]),
		// The events an income can be booked on, from the list the pages of Geld share.
		events,
	};
};

// Every income, newest first, with the Ko-fi names that are linked and the members they belong to.
export const incomesQuery = () => queryOptions({
	queryKey: ['money', 'incomes'],
	queryFn: ({ client }) => loadIncomes(client),
});

// Up to eight members with an account whose name or Discord handle holds what was typed, with their handle and rank;
// a search of fewer than two letters finds nobody.
const searchMoneyMembers = async (search: string): Promise<FoundMoneyMember[]> => {
	if (search.length < 2) {
		return [];
	}

	const { data } = await getSupabase().rpc('search_money_members', { search }).throwOnError();

	return data.map((person) => ({
		id: person.member_id,
		name: person.name,
		handle: person.handle,
		rank: person.rank,
	}));
};

// The members found for "Welk lid" in the dialog "Ko-fi-naam koppelen". What was typed is cleaned before it goes into
// the key; while the next search loads, the dialog keeps the members it showed, so the choices do not flicker away.
export const moneyMemberSearchQuery = (query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'money', search],
		queryFn: () => searchMoneyMembers(search),
		placeholderData: keepPreviousData,
	});
};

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

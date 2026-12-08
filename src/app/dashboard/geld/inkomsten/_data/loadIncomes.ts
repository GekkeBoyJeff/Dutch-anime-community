// What: loads every income, newest first, with the Ko-fi names that are linked, the members they belong to and the
// events an income can be for, as a query.
// Why: "Geld › Inkomsten" lists them, and its dialog books an income on an event. Only Geld reads incomes (RLS); the
// members come through money_people(), because only Leden may read the members table.
// Use: const incomes = useQuery(incomesQuery());

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { loadMoneyPeople, moneyEventsQuery } from '@/lib/loadMoney';
import type { IncomeRow, MoneyEvent, MoneyPerson } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';

// Everything "Inkomsten" shows.
type LoadedIncomes = {
	incomes: IncomeRow[];
	// Which member each linked Ko-fi name belongs to.
	kofiLinks: Map<string, number>;
	people: Map<number, MoneyPerson>;
	events: Map<number, MoneyEvent>;
};

const loadIncomes = async (client: QueryClient): Promise<LoadedIncomes> => {
	const supabase = getSupabase();
	const [incomesResult, linksResult, events] = await Promise.all([
		supabase
			.from('incomes')
			.select('*')
			.order('received_on', { ascending: false })
			.order('id', { ascending: false }),
		supabase.from('kofi_names').select('name, member_id'),
		client.fetchQuery(moneyEventsQuery()),
	]);

	if (incomesResult.error) {
		throw incomesResult.error;
	}

	if (linksResult.error) {
		throw linksResult.error;
	}

	const kofiLinks = new Map(linksResult.data.map((link) => [link.name, link.member_id]));

	return {
		incomes: incomesResult.data,
		kofiLinks,
		people: await loadMoneyPeople([...kofiLinks.values()]),
		events,
	};
};

// The incomes under the key ['money', 'incomes']. The events come from the list the pages of Geld share.
export const incomesQuery = () => queryOptions({
	queryKey: ['money', 'incomes'],
	queryFn: ({ client }) => loadIncomes(client),
});

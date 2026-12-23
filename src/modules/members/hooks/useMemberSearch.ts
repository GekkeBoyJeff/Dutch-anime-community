// What: the state of a member search with a pick list: what was typed, the members its query found (as rows, and as
// choices), the one picked, and how the search went.
// Why: "Koppeling toevoegen", "Welk lid", "Rol geven", "Staff toevoegen" and "Zoek een bezoeker" search the same way:
// they wait until typing pauses, start at two letters, and drop the pick once the search changes, so a dialog never
// confirms someone it no longer shows. A list that acts on each row ("Tellen") reads `rows` instead of the choices.
// Use: const search = useMemberSearch(hostSearchQuery, (host) => ({ value: String(host.memberId), label: host.name }));
//      <SearchChoice label="Wie" placeholder="Zoek op naam" {...search.field} />

import { useQuery } from '@tanstack/react-query';
import type { QueryKey, UseQueryOptions } from '@tanstack/react-query';
import { useState } from 'react';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cleanSearch, MIN_SEARCH_LENGTH } from '@/lib/cleanSearch';
import type { SearchChoiceStatus } from '@/materials/dashboard/SearchChoice/SearchChoice';
import type { RadioGroupOption } from '@/materials/forms/RadioGroup/RadioGroup';

export const useMemberSearch = <Row, Key extends QueryKey>(
	getQuery: (search: string) => UseQueryOptions<Row[], Error, Row[], Key>,
	toChoice: (row: Row) => RadioGroupOption,
) => {
	const [query, setQuery] = useState('');
	const [chosenId, setChosenId] = useState<string>();
	// What was typed, once typing pauses: the search the members are loaded for.
	const search = useDebouncedValue(query, 250);
	const found = useQuery(getQuery(search));
	// The list follows the field at once: emptying it hides the members before the next search has loaded.
	const isTyped = cleanSearch(query).length >= MIN_SEARCH_LENGTH;
	const rows = isTyped ? found.data ?? [] : [];
	const chosen = rows.find((row) => toChoice(row).value === chosenId);
	// While the next search loads, the list keeps the members of the last one, so "nobody" waits for the real answer.
	const isNoneFound = isTyped && found.isSuccess && !found.isPlaceholderData && rows.length === 0;

	let status: SearchChoiceStatus | undefined;
	if (found.isError) {
		status = 'failed';
	} else if (isNoneFound) {
		status = 'none';
	}

	const changeQuery = (text: string) => {
		setQuery(text);
		setChosenId(undefined);
	};

	return {
		rows,
		chosen,
		// What SearchChoice takes; a list of its own reads what it needs from it.
		field: {
			query,
			items: rows.map(toChoice),
			value: chosenId,
			status,
			noneText: 'Niemand gevonden.',
			failedText: 'De leden zijn niet geladen.',
			onQueryChange: changeQuery,
			onValueChange: setChosenId,
			onRetry: () => found.refetch(),
		},
	};
};

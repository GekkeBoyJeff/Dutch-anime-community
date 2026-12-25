import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { ViewerMap } from '@/data/viewer';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getSearchablePages } from '@/lib/dashboardModules';
import { matchesSearch } from '@/lib/matchesSearch';
import { searchResultsQuery } from '@/modules/dashboard/data/search';
import type { SearchResult } from '@/modules/dashboard/data/search';
import { getSearchKinds } from '@/modules/dashboard/lib/getSearchKinds';

import DashboardSearch from './DashboardSearch';

// How long after the last key the search asks the database.
const SEARCH_DELAY = 250;

type SearchDialogProps = {
	// The viewer's map: which modules the search may look in, and the pages it finds without the database.
	map: ViewerMap;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

/**
 * SearchDialog is the search (⌘K): the members, events, cons and things to do that match, from the database a moment
 * after the last key, so typing a name is one search, not one per letter; and the pages of the viewer's menu, matched
 * without the database. What was typed stays while the search is closed, and it searches only while it is open.
 */
const SearchDialog = ({
	map,
	open,
	onOpenChange,
}: SearchDialogProps) => {
	const [query, setQuery] = useState('');
	const search = useDebouncedValue(query, SEARCH_DELAY);
	const found = useQuery({
		...searchResultsQuery(search, map),
		enabled: open,
	});
	const hasQuery = query.trim() !== '';
	// What was typed is looked up once the last key has rested and its search has loaded; until then the search shows
	// that it is looking, never the results of the text typed before.
	const isSearching = hasQuery && (search !== query || found.isPending);
	const matchingPages = getSearchablePages(map).filter((page) => matchesSearch([page.label], query));
	const searchResults: SearchResult[] = [
		...(hasQuery && !isSearching ? found.data ?? [] : []),
		...matchingPages.map((page) => ({
			id: page.url,
			kind: 'page' as const,
			title: page.label,
			url: page.url,
			icon: page.icon,
		})),
	];

	return (
		<DashboardSearch
			open={open}
			value={query}
			kinds={getSearchKinds(map)}
			items={searchResults}
			isSearching={isSearching}
			onValueChange={setQuery}
			onOpenChange={onOpenChange}
		/>
	);
};

export default SearchDialog;

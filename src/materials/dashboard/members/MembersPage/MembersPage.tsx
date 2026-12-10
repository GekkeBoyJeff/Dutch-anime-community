'use client';

import { usePrefetchInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { memberCountsQuery, membersQuery } from '@/data/members/members';
import type { MemberFilter } from '@/data/members/members';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cleanSearch } from '@/lib/cleanSearch';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import MemberList from '@/materials/dashboard/members/MemberList/MemberList';

import '@/materials/dashboard/members/members.scss';

// "Leden › Iedereen", at /dashboard/leden/: every member the dashboard knows from Discord, with their rank and where
// they stand (a warn, a ban). Searching and filtering happen in the database, because the server has thousands of
// members: the page loads them in pages of 50.

const FILTERS: { value: MemberFilter; label: string }[] = [
	{
		value: 'all',
		label: 'Alles',
	},
	{
		value: 'staff',
		label: 'Staff',
	},
	{
		value: 'warned',
		label: 'Met warn',
	},
];

// The frame loads the counts beside the filters, which do not change while you type; the list under the filters
// loads itself (MemberList), so a new search or filter never takes the search box away.
const MembersPage = () => {
	const counts = useQuery(memberCountsQuery());
	const [filter, setFilter] = useState<MemberFilter>('all');
	const [query, setQuery] = useState('');
	// Waits a moment after typing, so the database is not asked for every letter; an emptied box shows everyone at once.
	const search = useDebouncedValue(query, cleanSearch(query) ? 250 : 0);

	// Starts loading the list together with the counts, so MemberList finds it in the cache instead of waiting for them.
	usePrefetchInfiniteQuery(membersQuery(filter, search));

	return (
		<div className="members">
			<DashboardPage
				query={counts}
				failedText="De leden zijn niet geladen."
			>
				{(memberCounts) => (
					<>
						<FilterBar
							filters={{
								items: FILTERS.map((option) => ({
									value: option.value,
									label: option.label,
									count: memberCounts[option.value],
								})),
								value: filter,
								ariaLabel: 'Welke leden',
								onValueChange: setFilter,
							}}
							search={{
								value: query,
								placeholder: 'Naam of Discord-naam',
								ariaLabel: 'Zoek een lid op naam of Discord-naam',
								onValueChange: setQuery,
							}}
						/>

						<MemberList
							filter={filter}
							search={search}
						/>
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default MembersPage;

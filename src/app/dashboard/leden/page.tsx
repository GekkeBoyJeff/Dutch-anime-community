'use client';

// 'use client' makes this page also run in the browser: it loads the members there, with the signed-in member's
// session, and searches as you type.

import { usePrefetchInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { cleanSearch } from '@/lib/cleanSearch';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { memberCountsQuery, membersQuery } from './_data/loadMembers';
import type { MemberFilter } from './_data/loadMembers';
import MemberList from './_parts/MemberList';
import { useDebouncedValue } from './_parts/useDebouncedValue';

import './members.scss';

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
						<div className="members-filters">
							<TextInput
								type="search"
								size="small"
								icon="search"
								placeholder="Naam of Discord-naam"
								aria-label="Zoek een lid op naam of Discord-naam"
								value={query}
								onChange={(change) => setQuery(change.target.value)}
							/>
							<SegmentedControl
								items={FILTERS.map((option) => ({
									value: option.value,
									label: option.label,
									count: memberCounts[option.value],
								}))}
								value={filter}
								ariaLabel="Welke leden"
								onValueChange={setFilter}
							/>
						</div>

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

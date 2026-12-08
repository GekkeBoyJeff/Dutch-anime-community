'use client';

// 'use client' makes this page also run in the browser: it loads the bans there, with the signed-in member's session.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import Hint from '@/materials/dashboard/Hint/Hint';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { bansQuery } from './_data/loadBans';

import '../members.scss';

// "Leden › Bans", at /dashboard/leden/bans/: who is banned now, and the bans that were lifted. A ban is given from a
// dossier and has no end date; an unban goes through the separate unban Discord server, and Amelia then moves it here
// under "Opgeheven".

type BanFilter = 'standing' | 'lifted';

const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
});

// The hint below the list also shows while the bans load or when they did not load, so it stands after the frame.
const BansPage = () => {
	const bans = useQuery(bansQuery());
	const [filter, setFilter] = useState<BanFilter>('standing');
	const [query, setQuery] = useState('');

	return (
		<>
			<DashboardPage
				query={bans}
				failedText="De bans zijn niet geladen."
			>
				{(all) => {
					const standing = all.filter((ban) => !ban.liftedAt);
					const lifted = all.filter((ban) => ban.liftedAt);
					const search = query.trim().toLowerCase();
					const visibleBans = (filter === 'standing' ? standing : lifted).filter((ban) => !search
						|| `${ban.name} ${ban.handle} ${ban.reason}`.toLowerCase().includes(search));

					return (
						<>
							<div className="members-filters">
								<TextInput
									type="search"
									size="small"
									icon="search"
									placeholder="Zoek een ban"
									aria-label="Zoek een ban"
									value={query}
									onChange={(change) => setQuery(change.target.value)}
								/>
								<SegmentedControl
									items={[
										{
											value: 'standing',
											label: 'Gebannen',
											count: standing.length,
										},
										{
											value: 'lifted',
											label: 'Opgeheven',
											count: lifted.length,
										},
									]}
									value={filter}
									ariaLabel="Welke bans"
									onValueChange={setFilter}
								/>
							</div>

							{visibleBans.length === 0 && (
								<EmptyState
									amelia="peeking"
									text={filter === 'standing' ? 'Niemand is gebannen.' : 'Er is nog geen ban opgeheven.'}
								/>
							)}

							{visibleBans.length > 0 && (
								<DataTable
									columns={[
										{
											heading: 'Wie',
										},
										{
											heading: filter === 'standing' ? 'Sinds' : 'Opgeheven',
										},
										{
											heading: 'Reden',
											isDetail: true,
										},
										{
											heading: 'Door',
											isDetail: true,
										},
									]}
									items={visibleBans.map((ban): DataTableItem => ({
										id: ban.id,
										cells: [
											{
												kind: 'title',
												value: ban.name,
												url: `/dashboard/leden/lid/?id=${ban.memberId}`,
												sub: ban.handle,
												avatar: {
													src: ban.avatarUrl,
												},
											},
											{
												kind: 'text',
												value: DATE_FORMAT.format(new Date(ban.liftedAt ?? ban.createdAt)),
											},
											{
												kind: 'text',
												value: ban.reason,
											},
											ban.bannedBy
												? {
													kind: 'person',
													name: ban.bannedBy,
													avatar: {
														src: ban.bannedByAvatarUrl,
													},
												}
												: undefined,
										],
									}))}
								/>
							)}
						</>
					);
				}}
			</DashboardPage>

			<Hint
				icon="discord"
				text="Een unban vraag je aan op de unban-server, niet hier. Heft Discord een ban op, dan zet Amelia hem hier onder Opgeheven."
			/>
		</>
	);
};

export default BansPage;

'use client';

// BansPage is "Leden › Bans", at /dashboard/leden/bans/: who is banned now, and the bans that were lifted. A ban is
// given from a dossier and has no end date; an unban goes through the separate unban Discord server, and Amelia then
// moves it here under "Opgeheven".

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { bansQuery } from '@/data/members/bans';
import { formatDate } from '@/lib/formatDates';
import { matchesSearch } from '@/lib/matchesSearch';
import { buildDossierUrl } from '@/lib/members/buildMemberUrls';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import Hint from '@/materials/dashboard/Hint/Hint';

type BanFilter = 'standing' | 'lifted';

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
					const visibleBans = (filter === 'standing' ? standing : lifted)
						.filter((ban) => matchesSearch([ban.name, ban.handle, ban.reason], query));

					return (
						<>
							<FilterBar
								filters={{
									items: [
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
									],
									value: filter,
									ariaLabel: 'Welke bans',
									onValueChange: setFilter,
								}}
								search={{
									value: query,
									placeholder: 'Zoek een ban',
									ariaLabel: 'Zoek een ban',
									onValueChange: setQuery,
								}}
							/>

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
												url: buildDossierUrl(ban.memberId),
												sub: ban.handle,
												avatar: {
													src: ban.avatarUrl,
												},
											},
											{
												kind: 'text',
												value: formatDate(ban.liftedAt ?? ban.createdAt, 'dayWithYear'),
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

'use client';

// 'use client' makes this page also run in the browser: it loads the bans there, with the signed-in member's session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { getSupabase } from '@/lib/supabase';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import Hint from '@/materials/dashboard/Hint/Hint';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import '../members.scss';

// "Leden › Bans", at /dashboard/leden/bans/: who is banned now, and the bans that were lifted. A ban is given from a
// dossier and has no end date; an unban goes through the separate unban Discord server, and Amelia then moves it here
// under "Opgeheven".

type BanFilter = 'standing' | 'lifted';

type BanRow = {
	id: number;
	memberId: number;
	name: string;
	handle: string;
	avatarUrl?: string;
	reason: string;
	createdAt: string;
	liftedAt: string | null;
	bannedBy?: string;
	bannedByAvatarUrl?: string;
};

const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
});

const loadBans = async (): Promise<BanRow[]> => {
	const { data, error } = await getSupabase()
		.from('bans')
		.select('id, reason, created_at, lifted_at, member:members!bans_member_id_fkey(id, display_name, discord_name, discord_handle, discord_avatar_url), banner:members!bans_banned_by_fkey(display_name, discord_name, discord_avatar_url)')
		.order('created_at', { ascending: false });

	if (error) {
		throw error;
	}

	const rows: BanRow[] = [];

	for (const ban of data) {
		if (!ban.member) {
			continue;
		}

		rows.push({
			id: ban.id,
			memberId: ban.member.id,
			name: ban.member.display_name ?? ban.member.discord_name,
			handle: `@${ban.member.discord_handle}`,
			avatarUrl: ban.member.discord_avatar_url ?? undefined,
			reason: ban.reason,
			createdAt: ban.created_at,
			liftedAt: ban.lifted_at,
			bannedBy: ban.banner ? ban.banner.display_name ?? ban.banner.discord_name : undefined,
			bannedByAvatarUrl: ban.banner?.discord_avatar_url ?? undefined,
		});
	}

	return rows;
};

const BansPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [bans, setBans] = useState<BanRow[]>();
	const [hasFailed, setHasFailed] = useState(false);
	const [filter, setFilter] = useState<BanFilter>('standing');
	const [query, setQuery] = useState('');

	const showBans = useCallback(() => {
		loadBans()
			.then(setBans)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showBans();
	}, [showBans]);

	const all = bans ?? [];
	const standing = all.filter((ban) => !ban.liftedAt);
	const lifted = all.filter((ban) => ban.liftedAt);
	const search = query.trim().toLowerCase();
	const visibleBans = (filter === 'standing' ? standing : lifted).filter((ban) => !search
		|| `${ban.name} ${ban.handle} ${ban.reason}`.toLowerCase().includes(search));

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
			/>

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
							count: bans ? standing.length : undefined,
						},
						{
							value: 'lifted',
							label: 'Opgeheven',
							count: bans ? lifted.length : undefined,
						},
					]}
					value={filter}
					ariaLabel="Welke bans"
					onValueChange={setFilter}
				/>
			</div>

			{hasFailed && (
				<InlineError
					text="De bans zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showBans();
					}}
				/>
			)}

			{bans && visibleBans.length === 0 && (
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

			<Hint
				icon="discord"
				text="Een unban vraag je aan op de unban-server, niet hier. Heft Discord een ban op, dan zet Amelia hem hier onder Opgeheven."
			/>
		</>
	);
};

export default BansPage;

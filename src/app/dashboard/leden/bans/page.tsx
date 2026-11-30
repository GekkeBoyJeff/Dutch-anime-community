'use client';

// 'use client' makes this page also run in the browser: it loads the bans there, with the signed-in member's session.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { getSupabase } from '@/lib/supabase';
import Avatar from '@/materials/basics/Avatar/Avatar';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import Hint from '@/materials/dashboard/Hint/Hint';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import '../leden.scss';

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

			<div className="leden-filters">
				<TextInput
					type="search"
					size="small"
					icon="search"
					placeholder="Zoek een ban"
					aria-label="Zoek een ban"
					value={query}
					onChange={(change) => setQuery(change.target.value)}
					className="leden-search"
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
				<table className="leden-table">
					<thead>
						<tr>
							<th scope="col">Wie</th>
							<th scope="col">{filter === 'standing' ? 'Sinds' : 'Opgeheven'}</th>
							<th
								scope="col"
								className="is-wide-only"
							>
								Reden
							</th>
							<th
								scope="col"
								className="is-wide-only"
							>
								Door
							</th>
						</tr>
					</thead>
					<tbody>
						{visibleBans.map((ban) => (
							<tr key={ban.id}>
								<td>
									<span className="leden-person">
										<Avatar
											src={ban.avatarUrl}
											size={40}
										/>
										<span className="leden-person-text">
											<Link
												href={`/dashboard/leden/lid/?id=${ban.memberId}`}
												className="leden-row-link"
											>
												{ban.name}
											</Link>
											<span className="leden-person-sub">{ban.handle}</span>
										</span>
									</span>
								</td>
								<td>{DATE_FORMAT.format(new Date(ban.liftedAt ?? ban.createdAt))}</td>
								<td className="is-wide-only">{ban.reason}</td>
								<td className="is-wide-only">
									{ban.bannedBy && (
										<span className="leden-person">
											<Avatar
												src={ban.bannedByAvatarUrl}
												size={32}
											/>
											<span className="leden-person-name">{ban.bannedBy}</span>
										</span>
									)}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			)}

			<Hint
				icon="discord"
				text="Een unban vraag je aan op de unban-server, niet hier. Heft Discord een ban op, dan zet Amelia hem hier onder Opgeheven."
			/>
		</>
	);
};

export default BansPage;

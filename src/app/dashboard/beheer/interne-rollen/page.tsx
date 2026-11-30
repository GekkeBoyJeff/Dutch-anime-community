'use client';

// 'use client' makes this page also run in the browser: it loads who holds which role there, with the signed-in
// member's session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { MODULES, RANK_LABELS, hasEditAccess } from '@/lib/dashboardModules';
import type { Access, ModuleKey, Rank } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatWhen';
import { getSupabase } from '@/lib/supabase';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Tag from '@/materials/basics/Tag/Tag';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import Hint from '@/materials/dashboard/Hint/Hint';
import InlineError from '@/materials/dashboard/InlineError/InlineError';

import type { InternalRole } from '../internalRoles';
import { INTERNAL_ROLES, getRoleLabel } from '../internalRoles';

import GiveRoleDialog from './GiveRoleDialog';

import '../beheer.scss';

// "Beheer › Interne rollen", at /dashboard/beheer/interne-rollen/: who is "Redacteur", "Penningmeester" or
// "Web-developer", and what each role gives. Internal roles are given here, not in Discord; a rank comes from Discord
// and does not change here.

// One role held by one member.
type RoleHolder = {
	memberId: number;
	name: string;
	avatarUrl?: string;
	rank: Rank;
	role: InternalRole;
	grantedAt: string;
};

// One cell of the access table.
type AccessCell = {
	rank: Rank | null;
	internalRole: InternalRole | null;
	module: ModuleKey;
	access: Access;
};

type InternalRolesData = {
	holders: RoleHolder[];
	cells: AccessCell[];
	viewerRank: Rank;
};

// What a module holds, in the panel of a role ("Geeft Bewerken op").
const MODULE_DESCRIPTIONS: Record<ModuleKey, string> = {
	start: 'Je eigen startpagina',
	events: 'Maken, aanpassen, publiceren',
	members: 'Leden, tickets, bans en het logboek',
	money: 'Kosten, inkomsten en declaraties',
	content: 'Pagina’s, posts, media, enquêtes',
	messages: 'Formulieren en mail',
	manage: 'Rollen, interne rollen en het logboek',
	me: 'Je kaart, gegevens en meldingen',
};

// The order of access, to compare two levels.
const ACCESS_ORDER: Access[] = ['none', 'read', 'edit'];

const LIST_FORMAT = new Intl.ListFormat('nl', { type: 'conjunction' });

const findModule = (key: ModuleKey) => MODULES.find((module) => module.key === key);

// Loads every held role with its member, the whole access table and the viewer's rank.
const loadRoles = async (): Promise<InternalRolesData> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('Interne rollen needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const [holdersResult, cellsResult, ownResult] = await Promise.all([
		supabase
			.from('member_internal_roles')
			.select('internal_role, granted_at, member:members!member_internal_roles_member_id_fkey(id, display_name, discord_name, discord_avatar_url, rank)')
			.order('granted_at'),
		supabase.from('module_access').select('rank, internal_role, module, access'),
		supabase.from('members').select('rank').eq('auth_user_id', session.user.id).single(),
	]);

	if (holdersResult.error) {
		throw holdersResult.error;
	}

	if (cellsResult.error) {
		throw cellsResult.error;
	}

	if (ownResult.error) {
		throw ownResult.error;
	}

	return {
		holders: holdersResult.data.map((held) => ({
			memberId: held.member.id,
			name: held.member.display_name ?? held.member.discord_name,
			avatarUrl: held.member.discord_avatar_url ?? undefined,
			rank: held.member.rank,
			role: held.internal_role,
			grantedAt: held.granted_at,
		})),
		cells: cellsResult.data.map((row) => ({
			rank: row.rank,
			internalRole: row.internal_role,
			module: row.module,
			access: row.access,
		})),
		viewerRank: ownResult.data.rank,
	};
};

// What taking a role away does, in words: "Name kan dan Inhoud en Evenementen alleen nog lezen. Wat Name maakte blijft
// staan." It compares, per module the role gives, the role's access with what the member keeps through their rank and
// other roles.
const describeRemoval = (holder: RoleHolder, loaded: InternalRolesData): string => {
	const firstName = holder.name.split(' ')[0];
	const otherRoles = loaded.holders
		.filter((held) => held.memberId === holder.memberId && held.role !== holder.role)
		.map((held) => held.role);
	const onlyRead: string[] = [];
	const gone: string[] = [];

	for (const cell of loaded.cells.filter((item) => item.internalRole === holder.role && item.access !== 'none')) {
		let kept = 0;

		for (const other of loaded.cells) {
			const isTheirs = other.rank === holder.rank || (other.internalRole !== null && otherRoles.includes(other.internalRole));

			if (other.module === cell.module && isTheirs) {
				kept = Math.max(kept, ACCESS_ORDER.indexOf(other.access));
			}
		}

		if (kept >= ACCESS_ORDER.indexOf(cell.access)) {
			continue;
		}

		const label = findModule(cell.module)?.label ?? cell.module;

		if (kept === 1) {
			onlyRead.push(label);
		} else {
			gone.push(label);
		}
	}

	const sentences: string[] = [];

	if (onlyRead.length > 0) {
		sentences.push(`${firstName} kan dan ${LIST_FORMAT.format(onlyRead)} alleen nog lezen.`);
	}

	if (gone.length > 0) {
		sentences.push(`${firstName} ziet ${LIST_FORMAT.format(gone)} dan niet meer.`);
	}

	if (sentences.length === 0) {
		sentences.push(`${firstName} houdt dezelfde toegang via de rang.`);
	}

	sentences.push(`Wat ${firstName} maakte blijft staan.`);

	return sentences.join(' ');
};

// "Rol geven" opens a dialog with a member search; "Afhalen" asks first and says what the member loses. On a phone a
// row is only the person and their role, and tapping it asks the same question as "Afhalen". Only the Oyabun gives or
// takes away "Web-developer". The database checks all of it (RLS on member_internal_roles), writes every step in the
// log and tells the member about a new role.
const InternalRolesPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [loaded, setLoaded] = useState<InternalRolesData>();
	const [hasFailed, setHasFailed] = useState(false);
	// The role whose panel is open beside the list, or none for the overview of the three roles.
	const [openRole, setOpenRole] = useState<InternalRole>();
	// The give dialog: closed, or open with a role already chosen (or none).
	const [giving, setGiving] = useState<{ role?: InternalRole }>();
	const [removing, setRemoving] = useState<RoleHolder>();

	const showRoles = useCallback(() => {
		loadRoles()
			.then(setLoaded)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showRoles();
	}, [showRoles]);

	// Edit access to Beheer gives and takes roles; read access sees them. The database decides either way.
	const canEdit = hasEditAccess(modules, '/dashboard/beheer/');
	const isOyabun = loaded?.viewerRank === 'oyabun';
	// "Web-developer" is given and taken only by the Oyabun.
	const canChange = (role: InternalRole) => canEdit && (role !== 'web_developer' || isOyabun);
	const openEntry = INTERNAL_ROLES.find((entry) => entry.key === openRole);
	const openHolders = (loaded?.holders ?? []).filter((held) => held.role === openRole);
	const openCells = (loaded?.cells ?? []).filter((cell) => cell.internalRole === openRole);

	const handleGiven = () => {
		setGiving(undefined);
		showRoles();
	};

	const handleRemove = async () => {
		if (!removing) {
			return;
		}

		const { data, error } = await getSupabase()
			.from('member_internal_roles')
			.delete()
			.eq('member_id', removing.memberId)
			.eq('internal_role', removing.role)
			.select('member_id');
		const label = getRoleLabel(removing.role);

		// 23514 is Postgres's "check violation": the database refused because this role is what gives you your own
		// access to Beheer.
		if (error?.code === '23514') {
			notify({
				type: 'error',
				title: 'Dit is je eigen toegang tot Beheer. Die haal je niet weg.',
			});
			return;
		}

		// RLS hides a row you may not delete, so nothing deleted is a refusal too.
		if (error || data.length === 0) {
			notify({
				type: 'error',
				title: 'Niet afgehaald. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: `${label} afgehaald bij ${removing.name}.` });
		setRemoving(undefined);
		showRoles();
	};

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				actions={[
					{
						value: 'Rol geven',
						variant: 'primary',
						icon: 'plus',
						disabled: !loaded,
						onClick: () => setGiving({}),
					},
				]}
			/>

			{hasFailed && (
				<InlineError
					text="De interne rollen zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showRoles();
					}}
				/>
			)}

			{loaded && (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: openEntry ? 7 : 8,
						}}
					>
						<div className="beheer-stack">
							<section
								className="beheer-card beheer-holders"
								aria-labelledby="beheer-holders-title"
							>
								<h2
									id="beheer-holders-title"
									className="title is-h6"
								>
									Mensen met een interne rol
								</h2>
								{loaded.holders.length === 0 && (
									<EmptyState
										amelia="peeking"
										text="Nog niemand heeft een interne rol."
									/>
								)}
								<ul className="beheer-people">
									{loaded.holders.map((holder) => (
										<li key={`${holder.memberId}-${holder.role}`}>
											<Avatar
												src={holder.avatarUrl}
											/>
											<span className="beheer-person">
												<span className="beheer-person-name">{holder.name}</span>
												<span className="body is-small beheer-quiet">{`${RANK_LABELS[holder.rank]} in Discord`}</span>
											</span>
											<span className="beheer-row-actions">
												<Tag
													value={getRoleLabel(holder.role)}
													tone="purple"
													isPill
												/>
												{canChange(holder.role) && (
													<Button
														variant="outline"
														size="small"
														value="Afhalen"
														onClick={() => setRemoving(holder)}
														className="beheer-remove"
													/>
												)}
											</span>
											{/* On a phone this button covers the whole row in place of "Afhalen", which has no room
											    there. */}
											{canChange(holder.role) && (
												<button
													type="button"
													aria-label={`${getRoleLabel(holder.role)} afhalen bij ${holder.name}`}
													onClick={() => setRemoving(holder)}
													className="beheer-row-button"
												/>
											)}
										</li>
									))}
								</ul>
							</section>
							<Hint
								icon="lock"
								text="Alleen de oyabun geeft iemand de rol web-developer."
							/>
						</div>
					</Column>

					<Column
						span={{
							default: 12,
							desktop: openEntry ? 5 : 4,
						}}
						className="beheer-roles-column"
					>
						{!openEntry && (
							<section
								className="beheer-card"
								aria-labelledby="beheer-roles-title"
							>
								<h2
									id="beheer-roles-title"
									className="title is-h6"
								>
									Wat een interne rol geeft
								</h2>
								<ul className="beheer-roles">
									{INTERNAL_ROLES.map((entry) => (
										<li key={entry.key}>
											<button
												type="button"
												className="beheer-role"
												onClick={() => setOpenRole(entry.key)}
											>
												<span className={`beheer-tile is-${entry.key}`}>
													<Icon name={entry.icon} />
												</span>
												<span className="beheer-person">
													<span className="beheer-person-name">{entry.label}</span>
													<span className="body is-small beheer-quiet">{entry.description}</span>
												</span>
												<Icon
													name="chevron-right"
													className="beheer-chevron"
												/>
											</button>
										</li>
									))}
								</ul>
							</section>
						)}

						{openEntry && (
							<section
								className="beheer-card"
								aria-labelledby="beheer-role-title"
							>
								<div className="beheer-panel-head">
									<div>
										<h2
											id="beheer-role-title"
											className="title is-h4"
										>
											{openEntry.label}
										</h2>
										<p className="body is-small beheer-quiet">Interne rol · gegeven in Beheer</p>
									</div>
									<Tag
										value={openHolders.length === 1 ? '1 persoon' : `${openHolders.length} mensen`}
										isPill
									/>
									<Button
										variant="secondary"
										size="small"
										icon="close"
										ariaLabel="Terug naar alle rollen"
										onClick={() => setOpenRole(undefined)}
									/>
								</div>

								{(['edit', 'read'] as const).map((level) => {
									const levelCells = openCells.filter((cell) => cell.access === level);

									return levelCells.length > 0 && (
										<div
											key={level}
											className="beheer-panel-part"
										>
											<p className="body is-small beheer-quiet">{level === 'edit' ? 'Geeft Bewerken op' : 'Geeft Lezen op'}</p>
											<ul className="beheer-roles">
												{levelCells.map((cell) => (
													<li
														key={cell.module}
														className="beheer-role"
													>
														<span className="beheer-tile">
															<Icon name={findModule(cell.module)?.icon ?? 'sliders'} />
														</span>
														<span className="beheer-person">
															<span className="beheer-person-name">{findModule(cell.module)?.label}</span>
															<span className="body is-small beheer-quiet">{MODULE_DESCRIPTIONS[cell.module]}</span>
														</span>
													</li>
												))}
											</ul>
										</div>
									);
								})}

								<div className="beheer-panel-part">
									<p className="body is-small beheer-quiet">Wie</p>
									{openHolders.length === 0 && <p className="body is-small">Nog niemand.</p>}
									<ul className="beheer-people">
										{openHolders.map((holder) => (
											<li key={holder.memberId}>
												<Avatar
													src={holder.avatarUrl}
													size={32}
												/>
												<span className="beheer-person">
													<span className="beheer-person-name">{holder.name}</span>
													<span className="body is-small beheer-quiet">{`Sinds ${formatWhen(holder.grantedAt, false).toLowerCase()}`}</span>
												</span>
											</li>
										))}
									</ul>
								</div>

								{canChange(openEntry.key) && (
									<Button
										variant="primary"
										size="small"
										icon="plus"
										value="Rol geven"
										isWide
										onClick={() => setGiving({ role: openEntry.key })}
									/>
								)}
							</section>
						)}
					</Column>
				</Columns>
			)}

			{giving && (
				<GiveRoleDialog
					initialRole={giving.role}
					isOyabun={isOyabun}
					onClose={() => setGiving(undefined)}
					onGiven={handleGiven}
				/>
			)}

			<Modal
				open={removing !== undefined}
				onOpenChange={(isOpen) => {
					if (!isOpen) {
						setRemoving(undefined);
					}
				}}
				variant="danger"
				title={removing ? `${getRoleLabel(removing.role)} afhalen bij ${removing.name.split(' ')[0]}?` : ''}
				text={removing && loaded ? describeRemoval(removing, loaded) : ''}
				confirmLabel="Afhalen"
				onConfirm={handleRemove}
			/>
		</>
	);
};

export default InternalRolesPage;

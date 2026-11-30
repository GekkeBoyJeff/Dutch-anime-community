'use client';

// 'use client' makes this page also run in the browser: it loads the access table there and keeps the changes being
// made in state.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { classNames } from '@/lib/classNames';
import { MODULES, RANK_LABELS } from '@/lib/dashboardModules';
import type { Access, ModuleKey, Rank } from '@/lib/dashboardModules';
import { getSupabase } from '@/lib/supabase';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Hint from '@/materials/dashboard/Hint/Hint';
import InlineError from '@/materials/dashboard/InlineError/InlineError';

import type { InternalRole } from './internalRoles';
import { ACCESS_LABELS, INTERNAL_ROLES } from './internalRoles';

import './beheer.scss';

// "Beheer › Rollen", at /dashboard/beheer/: the access table. Per module (rows) and per rank or internal role (columns)
// one cell says "Bewerken", "Lezen" or nothing. It is the one source for RLS, the menu and the buttons, so a saved
// change works at once: the database asks this table on every request, and the menu reads it on the next load.

// One cell of the access table.
type AccessCell = {
	id: number;
	rank: Rank | null;
	internalRole: InternalRole | null;
	module: ModuleKey;
	access: Access;
};

// One column: a rank from Discord or an internal role.
type AccessColumn = {
	key: string;
	label: string;
	rank?: Rank;
	internalRole?: InternalRole;
};

// Who looks at the table: their rank and roles decide which Beheer cell is their own.
type AccessTableViewer = {
	rank: Rank;
	roles: InternalRole[];
};

// One change waiting in the save dialog, with who it affects: their count and the first few faces.
type PendingAccessChange = {
	cell: AccessCell;
	to: Access;
	count: number;
	people: AvatarProps[];
};

// The ranks first (the order of RANK_LABELS, "Lid" to "Oyabun"), then the internal roles.
const COLUMNS: AccessColumn[] = [
	...(Object.keys(RANK_LABELS) as Rank[]).map((rank) => ({
		key: rank,
		label: RANK_LABELS[rank],
		rank,
	})),
	...INTERNAL_ROLES.map((role) => ({
		key: role.key,
		// A soft hyphen (\u00AD) lets the long header break as "Penning-meester", so all eleven columns fit on a desktop.
		label: role.key === 'treasurer' ? 'Penning\u00ADmeester' : role.label,
		internalRole: role.key,
	})),
];

const ACCESS_ICONS: Record<Access, IconName | undefined> = {
	edit: 'success',
	read: 'eye',
	none: undefined,
};

// The choices of a cell, top to bottom.
const ACCESS_CHOICES: Access[] = ['edit', 'read', 'none'];

// How many faces the save dialog shows per change.
const FACES = 5;

const findColumn = (cell: AccessCell): AccessColumn | undefined => COLUMNS.find((column) => column.key === (cell.rank ?? cell.internalRole));

const getModuleLabel = (key: ModuleKey): string => MODULES.find((module) => module.key === key)?.label ?? key;

// "3 mensen", "1 persoon", "Nu niemand".
const formatPeopleCount = (count: number): string => {
	if (count === 0) {
		return 'Nu niemand';
	}

	return count === 1 ? '1 persoon' : `${count} mensen`;
};

// Loads the whole table, and the viewer's own rank and roles.
const loadTable = async (): Promise<{ cells: AccessCell[]; viewer: AccessTableViewer }> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('Rollen needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const [cellsResult, ownResult] = await Promise.all([
		supabase.from('module_access').select('id, rank, internal_role, module, access'),
		supabase.from('members').select('id, rank').eq('auth_user_id', session.user.id).single(),
	]);

	if (cellsResult.error) {
		throw cellsResult.error;
	}

	if (ownResult.error) {
		throw ownResult.error;
	}

	const { data: roles, error } = await supabase
		.from('member_internal_roles')
		.select('internal_role')
		.eq('member_id', ownResult.data.id);

	if (error) {
		throw error;
	}

	return {
		cells: cellsResult.data.map((row) => ({
			id: row.id,
			rank: row.rank,
			internalRole: row.internal_role,
			module: row.module,
			access: row.access,
		})),
		viewer: {
			rank: ownResult.data.rank,
			roles: roles.map((role) => role.internal_role),
		},
	};
};

// Who a change of this cell affects: everyone with an account and that rank, or everyone with that role.
const loadAffected = async (cell: AccessCell): Promise<{ count: number; people: AvatarProps[] }> => {
	const supabase = getSupabase();
	const toPerson = (member: { display_name: string | null; discord_name: string; discord_avatar_url: string | null }) => ({
		src: member.discord_avatar_url ?? undefined,
	});

	if (cell.rank) {
		const { data, count, error } = await supabase
			.from('members')
			.select('display_name, discord_name, discord_avatar_url', { count: 'exact' })
			.eq('rank', cell.rank)
			.not('auth_user_id', 'is', null)
			.limit(FACES);

		if (error) {
			throw error;
		}

		return {
			count: count ?? 0,
			people: data.map(toPerson),
		};
	}

	if (!cell.internalRole) {
		throw new Error('A cell of the access table has a rank or an internal role.');
	}

	const { data, count, error } = await supabase
		.from('member_internal_roles')
		.select('member:members!member_internal_roles_member_id_fkey(display_name, discord_name, discord_avatar_url)', { count: 'exact' })
		.eq('internal_role', cell.internalRole)
		.limit(FACES);

	if (error) {
		throw error;
	}

	return {
		count: count ?? 0,
		people: data.map((held) => toPerson(held.member)),
	};
};

// One access level as the table shows it: a tick and "Bewerken", an eye and "Lezen", or a dash.
const AccessValue = ({ access }: { access: Access }) => {
	const icon = ACCESS_ICONS[access];

	if (!icon) {
		return (
			<span className="beheer-access is-none">
				<span aria-hidden="true">—</span>
				<VisuallyHidden value={ACCESS_LABELS.none} />
			</span>
		);
	}

	return (
		<span className={`beheer-access is-${access}`}>
			<Icon name={icon} />
			{ACCESS_LABELS[access]}
		</span>
	);
};

// "Aanpassen" turns every cell that may change into a choice; "Opslaan" first shows a dialog with who each change
// affects, then saves all changes together through save_module_access(). The cells that never change (Start and Jij
// for everyone, Berichten for the Oyabun, the Oyabun's Beheer, your own Beheer, and the Web-developer column for anyone
// but the Oyabun) stay plain text, with the reason in their tooltip and in the line under the table. The database
// refuses them too; the screen only explains it.
const RolesPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [table, setTable] = useState<{ cells: AccessCell[]; viewer: AccessTableViewer }>();
	const [hasFailed, setHasFailed] = useState(false);
	const [isEditing, setIsEditing] = useState(false);
	// The changed cells while editing: cell id → new access.
	const [draft, setDraft] = useState<Record<number, Access>>({});
	const [pending, setPending] = useState<PendingAccessChange[]>();
	const [isSaving, setIsSaving] = useState(false);
	// The cell whose choice is open, so a choice closes its menu (a choice in a menu keeps it open by itself).
	const [openCellId, setOpenCellId] = useState<number>();

	const showTable = useCallback(() => {
		loadTable()
			.then(setTable)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showTable();
	}, [showTable]);

	const cells = table?.cells ?? [];
	const getCellAccess = (cell: AccessCell): Access => draft[cell.id] ?? cell.access;
	const isOwnCell = (cell: AccessCell): boolean => cell.rank === table?.viewer.rank
		|| (cell.internalRole !== null && (table?.viewer.roles ?? []).includes(cell.internalRole));
	// The Beheer cells that give the viewer edit access now: the last one of them stays.
	const ownManageCells = cells.filter((cell) => cell.module === 'manage' && isOwnCell(cell) && getCellAccess(cell) === 'edit');

	// Why a cell cannot change, or undefined when it can. The same rules as private.fixed_access() and
	// save_module_access() in the database, which refuse these changes whatever the screen shows.
	const findLockReason = (cell: AccessCell): string | undefined => {
		if (cell.module === 'start' || cell.module === 'me') {
			return 'Start en Jij heeft iedereen.';
		}

		if (cell.module === 'messages') {
			return 'Berichten is alleen voor de Oyabun.';
		}

		if (cell.module === 'manage' && cell.rank === 'oyabun') {
			return 'De Oyabun houdt altijd Beheer.';
		}

		// Only the Oyabun gives the web-developer role, so only the Oyabun changes what it opens.
		if (cell.internalRole === 'web_developer' && table?.viewer.rank !== 'oyabun') {
			return 'Alleen de Oyabun past Web-developer aan.';
		}

		if (ownManageCells.length === 1 && ownManageCells[0]?.id === cell.id) {
			return 'Je eigen toegang tot Beheer haal je niet weg.';
		}

		return undefined;
	};

	const changes = cells.filter((cell) => draft[cell.id] !== undefined && draft[cell.id] !== cell.access);

	const handleStartEditing = () => setIsEditing(true);

	const handleCancel = () => {
		setDraft({});
		setIsEditing(false);
	};

	const handleChoose = (cell: AccessCell, label: string) => {
		const access = ACCESS_CHOICES.find((choice) => ACCESS_LABELS[choice] === label) ?? cell.access;

		setDraft((current) => ({
			...current,
			[cell.id]: access,
		}));
		setOpenCellId(undefined);
	};

	// "Opslaan": without changes it only leaves editing; with changes it first loads who they affect for the dialog.
	const handleOpenSave = async () => {
		if (changes.length === 0) {
			setIsEditing(false);
			return;
		}

		try {
			const withPeople = await Promise.all(changes.map(async (cell) => ({
				cell,
				to: getCellAccess(cell),
				...await loadAffected(cell),
			})));

			setPending(withPeople);
		} catch {
			notify({
				type: 'error',
				title: 'Niet geladen wie dit raakt. Probeer het opnieuw.',
			});
		}
	};

	const handleSave = async () => {
		if (!pending) {
			return;
		}

		setIsSaving(true);
		const { error } = await getSupabase().rpc('save_module_access', {
			changes: pending.map((change) => ({
				id: change.cell.id,
				access: change.to,
			})),
		});
		setIsSaving(false);

		if (error) {
			notify({
				type: 'error',
				title: 'Niet opgeslagen. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: 'Toegang opgeslagen. Het geldt meteen.' });
		setPending(undefined);
		setDraft({});
		setIsEditing(false);
		showTable();
	};

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				actions={isEditing
					? [
						{
							value: 'Annuleren',
							variant: 'outline',
							onClick: handleCancel,
						},
						{
							value: 'Opslaan',
							variant: 'primary',
							onClick: handleOpenSave,
						},
					]
					: [
						{
							value: 'Aanpassen',
							variant: 'outline',
							icon: 'edit',
							disabled: !table,
							onClick: handleStartEditing,
						},
					]}
			/>

			{hasFailed && (
				<InlineError
					text="De rollen zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showTable();
					}}
				/>
			)}

			{table && (
				<div className="beheer-stack">
					{/* The table is wide, so its card keeps a smaller padding to fit all eleven columns on a desktop. */}
					<div className="beheer-card is-wide">
						<div className="beheer-legend">
							<ul className="beheer-legend-levels">
								<li><AccessValue access="edit" /></li>
								<li><AccessValue access="read" /></li>
								<li className="beheer-access is-none">— Geen toegang</li>
							</ul>
							<p className="body is-small beheer-quiet">Jij en Start heeft iedereen</p>
						</div>

						{/* Eleven columns do not fit a phone or a tablet, so the table scrolls sideways inside its card while
						    the module names stay put. tabIndex lets the keyboard scroll it too. */}
						<div
							className="beheer-scroll"
							role="region"
							aria-label="Toegang per module"
							tabIndex={0}
						>
							<table className={classNames('beheer-table', isEditing && 'is-editing')}>
								<thead>
									<tr>
										<th scope="col">Module</th>
										{COLUMNS.map((column) => (
											<th
												key={column.key}
												scope="col"
												className={classNames(column.internalRole && 'is-role')}
											>
												<span className="beheer-column-name">{column.label}</span>
												<span className="beheer-column-source">{column.internalRole ? 'Intern' : 'Discord'}</span>
											</th>
										))}
									</tr>
								</thead>
								<tbody>
									{MODULES.map((module) => (
										<tr key={module.key}>
											<th scope="row">
												<span className="beheer-module">
													<Icon name={module.icon} />
													{module.label}
												</span>
											</th>
											{COLUMNS.map((column) => {
												const cell = cells.find((item) => item.module === module.key
													&& (item.rank ?? item.internalRole) === column.key);

												if (!cell) {
													return <td key={column.key} />;
												}

												const access = getCellAccess(cell);
												const lockReason = findLockReason(cell);

												return (
													<td
														key={column.key}
														className={classNames(column.internalRole && 'is-role')}
													>
														{(!isEditing || lockReason) && (
															<span
																className="beheer-cell"
																title={isEditing ? lockReason : undefined}
															>
																<AccessValue access={access} />
																{isEditing && lockReason && <VisuallyHidden value={lockReason} />}
															</span>
														)}
														{isEditing && !lockReason && (
															<Menu
																open={openCellId === cell.id}
																onOpenChange={(isOpen) => setOpenCellId(isOpen ? cell.id : undefined)}
																items={ACCESS_CHOICES.map((choice) => ({
																	label: ACCESS_LABELS[choice],
																	icon: ACCESS_ICONS[choice],
																}))}
																value={ACCESS_LABELS[access]}
																onValueChange={(label) => handleChoose(cell, label)}
																trigger={(
																	<button
																		type="button"
																		className={`beheer-choice is-${access}`}
																		aria-label={`${column.label} · ${module.label}: ${ACCESS_LABELS[access]}`}
																	>
																		{access === 'none' ? '—' : ACCESS_LABELS[access]}
																		<Icon name="chevron-down" />
																	</button>
																)}
															/>
														)}
													</td>
												);
											})}
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</div>

					{isEditing && (
						<Hint
							icon="lock"
							text={table.viewer.rank === 'oyabun'
								? 'Een cel zonder keuze staat vast: Start en Jij heeft iedereen, Berichten alleen de Oyabun, en Beheer houden de Oyabun en jijzelf.'
								: 'Een cel zonder keuze staat vast: Start en Jij heeft iedereen, Berichten alleen de Oyabun, Beheer houden de Oyabun en jijzelf, en Web-developer past alleen de Oyabun aan.'}
						/>
					)}
					<p className="body is-small beheer-quiet">
						Rangen komen uit Discord en wisselen vanzelf. Interne rollen geef je hier, onder Interne rollen.
					</p>
				</div>
			)}

			<Modal
				open={pending !== undefined}
				onOpenChange={(isOpen) => {
					if (!isOpen) {
						setPending(undefined);
					}
				}}
				title="Toegang aanpassen?"
				text="Het gaat meteen in. Niemand hoeft opnieuw in te loggen."
				confirmLabel="Opslaan"
				isConfirmDisabled={isSaving}
				onConfirm={handleSave}
				content={(
					<ul className="beheer-changes">
						{(pending ?? []).map((change) => (
							<li key={change.cell.id}>
								<div className="beheer-change">
									<span className="beheer-tile">
										<Icon name={MODULES.find((module) => module.key === change.cell.module)?.icon ?? 'sliders'} />
									</span>
									<div>
										<p className="body">{`${findColumn(change.cell)?.label} · ${getModuleLabel(change.cell.module)}`}</p>
										<p className="body is-small beheer-quiet">
											{`${ACCESS_LABELS[change.cell.access]} wordt ${ACCESS_LABELS[change.to]}`}
										</p>
									</div>
								</div>
								<AvatarStack
									items={change.people}
									value={formatPeopleCount(change.count)}
								/>
							</li>
						))}
					</ul>
				)}
			/>
		</>
	);
};

export default RolesPage;

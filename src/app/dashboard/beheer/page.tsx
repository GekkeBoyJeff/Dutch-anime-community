'use client';

// 'use client' makes this page also run in the browser: it loads the access table there and keeps the changes being
// made in state.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { classNames } from '@/lib/classNames';
import { MODULES, RANK_LABELS } from '@/lib/dashboardModules';
import type { Access, ModuleKey, Rank } from '@/lib/dashboardModules';
import type { InternalRole } from '@/lib/internalRoles';
import { ACCESS_LABELS, INTERNAL_ROLES } from '@/lib/internalRoles';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Card from '@/materials/components/Card/Card';
import Menu from '@/materials/components/Menu/Menu';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';

import { accessCellsQuery } from './_data/loadAccessCells';
import type { AccessCell } from './_data/loadAccessCells';
import { loadAffectedMembers } from './_data/loadAffectedMembers';
import { useSaveAccess } from './_data/useSaveAccess';
import SaveAccessDialog from './_parts/SaveAccessDialog';
import type { AccessChange } from './_parts/SaveAccessDialog';

import './manage.scss';
import './roles.scss';

// "Beheer › Rollen", at /dashboard/beheer/: the access table. Per module (rows) and per rank or internal role (columns)
// one cell says "Bewerken", "Lezen" or nothing. It is the one source for RLS, the menu and the buttons, so a saved
// change works at once: the database asks this table on every request, and the menu reads it on the next load.

// One column: a rank from Discord or an internal role.
type AccessColumn = {
	key: string;
	label: string;
	rank?: Rank;
	internalRole?: InternalRole;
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

const findColumn = (cell: AccessCell): AccessColumn | undefined => COLUMNS.find((column) => column.key === (cell.rank ?? cell.internalRole));

const getModuleLabel = (key: ModuleKey): string => MODULES.find((module) => module.key === key)?.label ?? key;

// One access level as the table shows it: a tick and "Bewerken", an eye and "Lezen", or a dash.
const AccessValue = ({ access }: { access: Access }) => {
	const icon = ACCESS_ICONS[access];

	if (!icon) {
		return (
			<span className="roles-access is-none">
				<span aria-hidden="true">—</span>
				<VisuallyHidden value={ACCESS_LABELS.none} />
			</span>
		);
	}

	return (
		<span className={`roles-access is-${access}`}>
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
	const { own } = useDashboard();
	const accessCells = useQuery(accessCellsQuery());
	const saveAccess = useSaveAccess();
	const [isEditing, setIsEditing] = useState(false);
	// The changed cells while editing: cell id → new access.
	const [draft, setDraft] = useState<Record<number, Access>>({});
	// The changes in the save dialog, once "Opslaan" has loaded who they affect.
	const [pendingChanges, setPendingChanges] = useState<AccessChange[]>();

	const cells = accessCells.data ?? [];
	const getCellAccess = (cell: AccessCell): Access => draft[cell.id] ?? cell.access;
	const isOwnCell = (cell: AccessCell): boolean => cell.rank === own.rank
		|| (cell.internalRole !== null && own.roles.includes(cell.internalRole));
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
		if (cell.internalRole === 'web_developer' && own.rank !== 'oyabun') {
			return 'Alleen de Oyabun past Web-developer aan.';
		}

		if (ownManageCells.length === 1 && ownManageCells[0]?.id === cell.id) {
			return 'Je eigen toegang tot Beheer haal je niet weg.';
		}

		return undefined;
	};

	const changedCells = cells.filter((cell) => draft[cell.id] !== undefined && draft[cell.id] !== cell.access);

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
	};

	// "Opslaan": without changes it only leaves editing; with changes it first loads who they affect, so the dialog
	// opens with them.
	const handleOpenSave = async () => {
		if (changedCells.length === 0) {
			setIsEditing(false);
			return;
		}

		try {
			const changes = await Promise.all(changedCells.map(async (cell) => ({
				cell,
				name: `${findColumn(cell)?.label} · ${getModuleLabel(cell.module)}`,
				to: getCellAccess(cell),
				affected: await loadAffectedMembers(cell),
			})));

			setPendingChanges(changes);
		} catch {
			notify({
				type: 'error',
				title: 'Niet geladen wie dit raakt. Probeer het opnieuw.',
			});
		}
	};

	const handleSave = () => {
		if (!pendingChanges) {
			return;
		}

		saveAccess.mutate(pendingChanges, {
			onSuccess: () => {
				setPendingChanges(undefined);
				setDraft({});
				setIsEditing(false);
			},
		});
	};

	return (
		<div className="roles">
			<DashboardPage
				actions={isEditing
					? [
						{
							value: 'Annuleren',
							variant: 'outline',
							icon: 'close',
							onClick: handleCancel,
						},
						{
							value: 'Opslaan',
							variant: 'primary',
							icon: 'check',
							onClick: handleOpenSave,
						},
					]
					: [
						{
							value: 'Aanpassen',
							variant: 'outline',
							icon: 'edit',
							disabled: !accessCells.data,
							onClick: handleStartEditing,
						},
					]}
				query={accessCells}
				failedText="De rollen zijn niet geladen."
			>
				{(loadedCells) => (
					<>
						<div className="manage-stack">
							<Card variant="outline">
								<div className="roles-legend">
									<ul className="roles-legend-levels">
										<li><AccessValue access="edit" /></li>
										<li><AccessValue access="read" /></li>
										<li className="roles-access is-none">— Geen toegang</li>
									</ul>
									<p className="body is-small manage-quiet">Jij en Start heeft iedereen</p>
								</div>

								<div
									className="roles-scroll"
									role="region"
									aria-label="Toegang per module"
									tabIndex={0}
								>
									<table className={classNames('roles-table', isEditing && 'is-editing')}>
										<thead>
											<tr className="roles-table-head">
												<th
													scope="col"
													className="roles-table-cell"
												>
													Module
												</th>
												{COLUMNS.map((column) => (
													<th
														key={column.key}
														scope="col"
														className={classNames('roles-table-cell', column.internalRole && 'is-role')}
													>
														<span className="roles-column-name">{column.label}</span>
														<span className="roles-column-source">{column.internalRole ? 'Intern' : 'Discord'}</span>
													</th>
												))}
											</tr>
										</thead>
										<tbody>
											{MODULES.map((module) => (
												<tr
													key={module.key}
													className="roles-table-row"
												>
													<th
														scope="row"
														className="roles-table-cell"
													>
														<span className="roles-module">
															<Icon name={module.icon} />
															{module.label}
														</span>
													</th>
													{COLUMNS.map((column) => {
														const cell = loadedCells.find((item) => item.module === module.key
															&& (item.rank ?? item.internalRole) === column.key);

														if (!cell) {
															return (
																<td
																	key={column.key}
																	className="roles-table-cell"
																/>
															);
														}

														const access = getCellAccess(cell);
														const lockReason = findLockReason(cell);

														return (
															<td
																key={column.key}
																className={classNames('roles-table-cell', column.internalRole && 'is-role', `is-${access}`)}
															>
																{(!isEditing || lockReason) && (
																	<span
																		className="roles-cell"
																		title={isEditing ? lockReason : undefined}
																	>
																		<AccessValue access={access} />
																		{isEditing && lockReason && <VisuallyHidden value={lockReason} />}
																	</span>
																)}
																{isEditing && !lockReason && (
																	<Menu
																		items={ACCESS_CHOICES.map((choice) => ({
																			label: ACCESS_LABELS[choice],
																			icon: ACCESS_ICONS[choice],
																		}))}
																		value={ACCESS_LABELS[access]}
																		onValueChange={(label) => handleChoose(cell, label)}
																	>
																		<Interactive ariaLabel={`${column.label} · ${module.label}: ${ACCESS_LABELS[access]}`}>
																			{access === 'none' ? '—' : ACCESS_LABELS[access]}
																			<Icon name="chevron-down" />
																		</Interactive>
																	</Menu>
																)}
															</td>
														);
													})}
												</tr>
											))}
										</tbody>
									</table>
								</div>
							</Card>

							{isEditing && (
								<Hint
									icon="lock"
									text={own.rank === 'oyabun'
										? 'Een cel zonder keuze staat vast: Start en Jij heeft iedereen, Berichten alleen de Oyabun, en Beheer houden de Oyabun en jijzelf.'
										: 'Een cel zonder keuze staat vast: Start en Jij heeft iedereen, Berichten alleen de Oyabun, Beheer houden de Oyabun en jijzelf, en Web-developer past alleen de Oyabun aan.'}
								/>
							)}
							<p className="body is-small manage-quiet">
								Rangen komen uit Discord en wisselen vanzelf. Interne rollen geef je hier, onder Interne rollen.
							</p>
						</div>

						<SaveAccessDialog
							items={pendingChanges}
							isPending={saveAccess.isPending}
							onClose={() => setPendingChanges(undefined)}
							onConfirm={handleSave}
						/>
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default RolesPage;

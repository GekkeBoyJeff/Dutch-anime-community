'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { findModule, hasEditAccess, MODULES } from '@/lib/dashboardModules';
import type { ModuleEntry } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import { ACCESS_LABELS } from '@/lib/ranksAndRoles';
import type { Access } from '@/lib/ranksAndRoles';
import { AUDIT_LOG_URL, ROLES_URL } from '@/lib/urls/buildAccessUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import type { AuditLogItem } from '@/modules/access/components/AuditLogTable/AuditLogTable';
import type { AccessChange } from '@/modules/access/components/SaveAccessDialog/SaveAccessDialog';
import SaveAccessDialog from '@/modules/access/components/SaveAccessDialog/SaveAccessDialog';
import { loadAffectedMembers, useSaveAccess } from '@/modules/access/data/access';
import type { AccessCell } from '@/modules/access/data/access';
import type { LoadedRole } from '@/modules/access/data/roles';
import { roleQuery } from '@/modules/access/data/roles';

// The choice being made in the sheet on a phone: the module's cell and the access picked so far.
type AccessPick = {
	cell: AccessCell;
	access: Access;
};

// The short words of the choices beside a module.
const CHOICE_LABELS: Record<Access, string> = {
	edit: 'Bewerken',
	read: 'Lezen',
	none: 'Geen',
};

// The choices beside a module, from most to least.
const ACCESS_CHOICES: Access[] = ['edit', 'read', 'none'];

// The icon before the access a module shows on a phone; no access has none.
const LEVEL_ICONS: Record<Access, IconName | undefined> = {
	edit: 'success',
	read: 'eye',
	none: undefined,
};

// What a choice gives, under it in the sheet on a phone.
const describeChoice = (access: Access, module: ModuleEntry): string => {
	if (access === 'none') {
		return `${module.label} staat niet in hun menu`;
	}

	if (access === 'read') {
		return 'Alles zien, niets aanpassen';
	}

	return 'Alles zien en aanpassen';
};

// The header: "Rol" until the role has loaded (or when it does not exist), then its name, where it comes from and how
// many people have it.
const getRoleHeader = (loaded: LoadedRole | undefined): DashboardPageHeader => {
	if (!loaded) {
		return { title: 'Rol' };
	}

	return {
		title: loaded.name,
		tag: { value: loaded.isRank ? 'Rang uit Discord' : 'Interne rol' },
		facts: [{ text: loaded.countText }],
	};
};

type RolePeopleCardProps = {
	// The role, with how many have it and the first few of them.
	role: LoadedRole;
};

// The card "Wie": how many have the role and the first few of them, and where the role is given.
const RolePeopleCard = ({ role }: RolePeopleCardProps) => (
	<Card
		variant="outline"
		title="Wie"
		note={role.countText}
	>
		{role.people.length === 0 && <p className="body is-small role-empty">Nog niemand heeft deze rol.</p>}
		<ul>
			{role.people.map(({ key, ...item }) => (
				<ListItem
					key={key}
					{...item}
				/>
			))}
		</ul>
		<Hint
			icon={role.isRank ? 'discord' : 'id-card'}
			text={role.isRank ? `Wie ${role.name} is, komt uit Discord.` : `Wie ${role.name} is, geef je onder Interne rollen.`}
		/>
	</Card>
);

type RoleChangeCardProps = {
	// The newest change of the role's access. Defaults to none: it never changed.
	item?: AuditLogItem;
};

// The card "Laatst aangepast": who changed the role's access last, what and when, with a link to the whole log.
const RoleChangeCard = ({ item }: RoleChangeCardProps) => (
	<Card
		variant="outline"
		title="Laatst aangepast"
		link={{
			value: 'Alles in Logboek',
			url: AUDIT_LOG_URL,
		}}
		className="role-last-change"
	>
		{item && (
			<ul>
				<ListItem
					avatar={{ src: item.whoAvatarUrl }}
					title={item.who}
					sub={`${item.what} · ${formatWhen(item.createdAt, 'day').toLowerCase()}`}
				/>
			</ul>
		)}
		{!item && <p className="body is-small role-empty">Nog nooit aangepast.</p>}
	</Card>
);

type ModuleRowProps = {
	// The module of the row.
	module: ModuleEntry;
	// The role's cell for this module, with the access it has saved.
	cell: AccessCell;
	// The access the row shows: the one chosen and not saved yet, or the saved one.
	access: Access;
	// Why the access cannot change here, or undefined when it can.
	lockReason?: string;
	// Whether the viewer may change it: edit access to Beheer, and no lock.
	canChange: boolean;
	// Takes a choice from the control beside the module.
	onChoose: (access: Access) => void;
	// Opens the sheet with the choices, on a phone.
	onPick: () => void;
};

// One module of the role: its name and what it holds, and its access as the control beside it, or on a phone as a
// word that opens the sheet with the choices. Start has no choice: everyone has it.
const ModuleRow = ({
	module,
	cell,
	access,
	lockReason,
	canChange,
	onChoose,
	onPick,
}: ModuleRowProps) => {
	const isEveryone = module.key === 'start';
	const isChanged = access !== cell.access;
	const canPick = canChange && !isEveryone;

	return (
		<li className="role-module">
			<span className="role-module-icon">
				<Icon name={module.icon} />
			</span>
			<span className="role-module-text">
				<span className="role-module-name">{module.label}</span>
				<span className="body is-small role-module-sub">
					{lockReason}
					{!lockReason && (
						<span className="role-module-description">
							{module.description}
							{isChanged && ' · '}
						</span>
					)}
					{isChanged && `was ${ACCESS_LABELS[cell.access]}`}
				</span>
			</span>

			{isEveryone && <span className="body is-small role-module-everyone">Iedereen</span>}

			{!isEveryone && (
				<SegmentedControl
					ariaLabel={`Toegang tot ${module.label}`}
					value={access}
					items={ACCESS_CHOICES.map((choice) => ({
						value: choice,
						label: CHOICE_LABELS[choice],
					}))}
					disabled={!canChange}
					onValueChange={onChoose}
				/>
			)}

			{!isEveryone && (
				<span className={`role-module-level is-${access}`}>
					{LEVEL_ICONS[access] && <Icon name={LEVEL_ICONS[access]} />}
					{ACCESS_LABELS[access]}
				</span>
			)}

			{canPick && <Icon name="chevron-right" />}

			{canPick && (
				<Interactive
					ariaLabel={`${module.label}: ${ACCESS_LABELS[access]}. Kiezen`}
					onClick={onPick}
				/>
			)}
		</li>
	);
};

/**
 * RolePage is one role of "Beheer › Rollen", at /dashboard/beheer/rol/?id=yakuza: a rank from Discord or an internal
 * role, with its access per module ("Bewerken", "Lezen" or "Geen"), who has it, and its newest change in the log. A
 * change is saved through the dialog that first says who it affects (SaveAccessDialog).
 *
 * "Opslaan" first loads who each change affects and shows it in a dialog; the dialog saves every change together
 * through `save_module_access()`. Start has no choice, because everyone has it; the Oyabun's Beheer and your own last
 * Beheer keep their control locked, with the reason under the module's name, and so does every module of the
 * web-developer role for anyone but the Oyabun, with the reason above them. The database refuses those changes too;
 * the screen only explains it.
 */
const RolePage = () => {
	const searchParams = useSearchParams();
	const roleKey = searchParams.get('id') ?? '';
	const { modules, own } = useDashboard();
	const role = useQuery(roleQuery(roleKey));
	const saveAccess = useSaveAccess();
	// The access chosen but not saved yet: cell id → access.
	const [draft, setDraft] = useState<Record<number, Access>>({});
	const [picking, setPicking] = useState<AccessPick>();
	// The changes in the save dialog, once "Opslaan" has loaded who they affect.
	const [pendingChanges, setPendingChanges] = useState<AccessChange[]>();

	const loaded = role.data ?? undefined;
	const cells = loaded?.cells ?? [];
	const roleCells = loaded?.roleCells ?? [];
	const getCellAccess = (cell: AccessCell): Access => draft[cell.id] ?? cell.access;
	const changedCells = roleCells.filter((cell) => getCellAccess(cell) !== cell.access);

	// Only the Oyabun gives the web-developer role, so only the Oyabun changes what it opens.
	const roleLockReason = roleKey === 'web_developer' && !own.isOyabun ? 'Alleen de Oyabun past Web-developer aan.' : undefined;
	const canEdit = hasEditAccess(modules, 'manage') && !roleLockReason;
	const isOwnCell = (cell: AccessCell): boolean => cell.rank === own.rank
		|| (cell.internal_role !== null && own.roles.includes(cell.internal_role));
	// The Beheer cells that give the viewer edit access now: the last one of them stays.
	const ownManageCells = cells.filter((cell) => cell.module === 'manage' && isOwnCell(cell) && getCellAccess(cell) === 'edit');

	// Why one module cannot change, or undefined when it can: the same rules as private.fixed_access() and
	// save_module_access() in the database, which refuse these changes whatever the screen shows.
	const findLockReason = (cell: AccessCell): string | undefined => {
		if (cell.module === 'manage' && cell.rank === 'oyabun') {
			return 'De Oyabun houdt altijd Beheer.';
		}

		if (ownManageCells.length === 1 && ownManageCells[0]?.id === cell.id) {
			return 'Je eigen toegang tot Beheer haal je niet weg.';
		}

		return undefined;
	};

	const handleChoose = (cell: AccessCell, access: Access) => setDraft((current) => ({
		...current,
		[cell.id]: access,
	}));

	const handlePickConfirm = () => {
		if (picking) {
			handleChoose(picking.cell, picking.access);
		}

		setPicking(undefined);
	};

	// "Opslaan" loads who each change affects first, so the dialog opens with them.
	const handleOpenSave = async () => {
		if (!loaded) {
			return;
		}

		try {
			const changes = await Promise.all(changedCells.map(async (cell) => {
				const to = getCellAccess(cell);

				return {
					cell,
					name: loaded.name,
					to,
					affected: await loadAffectedMembers(cell, to, loaded),
				};
			}));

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
			},
		});
	};

	const actions: HeaderAction[] = changedCells.length === 0
		? []
		: [
			{
				value: 'Annuleren',
				variant: 'outline',
				icon: 'close',
				mobilePlace: 'none',
				onClick: () => setDraft({}),
			},
			{
				value: 'Opslaan',
				variant: 'primary',
				icon: 'check',
				onClick: handleOpenSave,
			},
		];

	const pickedModule = picking && findModule(picking.cell.module);

	return (
		<div className="role">
			<DashboardPage
				{...getRoleHeader(loaded)}
				actions={actions}
				query={role}
				failedText="De rol is niet geladen."
				missing={{
					title: 'Deze rol bestaat niet',
					text: 'Misschien klopt de link niet.',
					action: {
						value: 'Naar Rollen',
						url: ROLES_URL,
					},
				}}
			>
				{(details) => (
					<>
						{roleLockReason && (
							<Hint
								icon="lock"
								text={roleLockReason}
							/>
						)}

						<Columns>
							<Column
								span={{
									default: 12,
									desktop: 8,
								}}
							>
								<Card
									variant="outline"
									title="Toegang per module"
									className="role-access"
								>
									<ul className="role-modules">
										{MODULES.map((module) => {
											const cell = roleCells.find((item) => item.module === module.key);

											// Berichten has no cell: the database decides who opens it (private.may_open_messages()).
											if (!cell) {
												return null;
											}

											const lockReason = findLockReason(cell);

											return (
												<ModuleRow
													key={module.key}
													module={module}
													cell={cell}
													access={getCellAccess(cell)}
													lockReason={lockReason}
													canChange={canEdit && !lockReason}
													onChoose={(access) => handleChoose(cell, access)}
													onPick={() => setPicking({
														cell,
														access: getCellAccess(cell),
													})}
												/>
											);
										})}
									</ul>
								</Card>
							</Column>

							<Column
								span={{
									default: 12,
									desktop: 4,
								}}
							>
								<Stack>
									<RolePeopleCard role={details} />
									<RoleChangeCard item={details.lastChange} />
								</Stack>
							</Column>
						</Columns>

						<Modal
							open={picking !== undefined}
							onClose={() => setPicking(undefined)}
							title={pickedModule?.label ?? ''}
							text={picking ? `${details.name} · nu ${ACCESS_LABELS[getCellAccess(picking.cell)]}` : ''}
							confirmLabel="Kiezen"
							onConfirm={handlePickConfirm}
						>
							{picking && pickedModule && (
								<RadioGroup
									ariaLabel={`Toegang tot ${pickedModule.label}`}
									variant="card"
									value={picking.access}
									items={ACCESS_CHOICES.map((choice) => ({
										value: choice,
										label: ACCESS_LABELS[choice],
										description: describeChoice(choice, pickedModule),
									}))}
									onValueChange={(value) => setPicking({
										cell: picking.cell,
										access: ACCESS_CHOICES.find((choice) => choice === value) ?? picking.access,
									})}
								/>
							)}
						</Modal>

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

export default RolePage;

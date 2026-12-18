'use client';

// InternalRolesPage is "Beheer › Interne rollen", at /dashboard/beheer/interne-rollen/: who is "Redacteur",
// "Penningmeester" or "Web-developer", and what each role gives. Internal roles are given here, not in Discord; a rank
// comes from Discord and does not change here.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { ACCESS_ORDER, findModule, getModuleLabel, RANK_LABELS, hasEditAccess } from '@/lib/dashboardModules';
import type { Rank } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { formatPeople } from '@/lib/formatPeople';
import { getFirstName } from '@/lib/getFirstName';
import { INTERNAL_ROLES, getRoleLabel } from '@/lib/internalRoles';
import type { InternalRole } from '@/lib/internalRoles';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import type { IconMarkTone } from '@/materials/basics/IconMark/IconMark';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import ListItem from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import type { RoleGrant } from '@/modules/access/components/GiveRoleDialog/GiveRoleDialog';
import GiveRoleDialog from '@/modules/access/components/GiveRoleDialog/GiveRoleDialog';
import type { AccessCell } from '@/modules/access/data/access';
import { internalRolesQuery, useGiveRole, useRemoveRole } from '@/modules/access/data/internalRoleHolders';
import type { LoadedInternalRoles } from '@/modules/access/data/internalRoleHolders';
import { getHighestAccess } from '@/modules/access/lib/getHighestAccess';

// One role held by one member.
export type RoleHolder = {
	memberId: number;
	name: string;
	avatarUrl?: string;
	rank: Rank;
	role: InternalRole;
	grantedAt: string;
};

// The colour of a role's tile under "Wat een interne rol geeft"; a role without one keeps the purple tile.
const ROLE_TONES: Record<InternalRole, IconMarkTone> = {
	editor: 'purple',
	treasurer: 'yellow',
	web_developer: 'muted',
};

// What taking a role away does, in words: "Name ziet Inhoud en Cons dan niet meer en kan Evenementen alleen nog lezen.
// Wat Name maakte blijft staan." It compares, per module the role gives, the role's access with what the member keeps
// through their rank and other roles.
const describeRemoval = (holder: RoleHolder, loaded: LoadedInternalRoles): string => {
	const firstName = getFirstName(holder.name);
	const otherRoles = loaded.holders
		.filter((held) => held.memberId === holder.memberId && held.role !== holder.role)
		.map((held) => held.role);
	const onlyRead: string[] = [];
	const gone: string[] = [];

	for (const cell of loaded.cells.filter((item) => item.internal_role === holder.role && item.access !== 'none')) {
		const kept = getHighestAccess(loaded.cells, cell.module, {
			rank: holder.rank,
			roles: otherRoles,
		}).access;

		if (ACCESS_ORDER.indexOf(kept) >= ACCESS_ORDER.indexOf(cell.access)) {
			continue;
		}

		const label = getModuleLabel(cell.module);

		if (kept === 'read') {
			onlyRead.push(label);
		} else {
			gone.push(label);
		}
	}

	const made = `Wat ${firstName} maakte blijft staan.`;

	if (gone.length > 0 && onlyRead.length > 0) {
		return `${firstName} ziet ${formatList(gone)} dan niet meer en kan ${formatList(onlyRead)} alleen nog lezen. ${made}`;
	}

	if (gone.length > 0) {
		return `${firstName} ziet ${formatList(gone)} dan niet meer. ${made}`;
	}

	if (onlyRead.length > 0) {
		return `${firstName} kan ${formatList(onlyRead)} dan alleen nog lezen. ${made}`;
	}

	return `${firstName} houdt dezelfde toegang via de rang. ${made}`;
};

type RoleHoldersCardProps = {
	// Everyone with an internal role, one row per role they hold.
	items: RoleHolder[];
	// Whether the viewer may take this role away.
	canChange: (role: InternalRole) => boolean;
	// Asks before taking a role away from someone.
	onRemove: (holder: RoleHolder) => void;
};

// The card "Mensen met een interne rol": each person with their rank and role, and "Afhalen".
const RoleHoldersCard = ({
	items,
	canChange,
	onRemove,
}: RoleHoldersCardProps) => (
	<Card
		variant="outline"
		title="Mensen met een interne rol"
		className="internal-roles-holders"
	>
		{items.length === 0 && (
			<EmptyState
				amelia="peeking"
				text="Nog niemand heeft een interne rol."
			/>
		)}
		<ul>
			{items.map((holder) => (
				<ListItem
					key={`${holder.memberId}-${holder.role}`}
					avatar={{ src: holder.avatarUrl }}
					title={holder.name}
					sub={`${RANK_LABELS[holder.rank]} in Discord`}
					tag={{
						value: getRoleLabel(holder.role),
						tone: 'purple',
						isPill: true,
					}}
					actions={canChange(holder.role)
						? [{
							variant: 'text',
							value: 'Afhalen',
							ariaLabel: `${getRoleLabel(holder.role)} afhalen bij ${holder.name}`,
							onClick: () => onRemove(holder),
						}]
						: undefined}
				/>
			))}
		</ul>
	</Card>
);

type RoleOverviewCardProps = {
	// Opens the panel of one role.
	onOpen: (role: InternalRole) => void;
};

// The card "Wat een interne rol geeft": the three roles, each opening its own panel.
const RoleOverviewCard = ({ onOpen }: RoleOverviewCardProps) => (
	<Card
		variant="outline"
		title="Wat een interne rol geeft"
	>
		<ul>
			{INTERNAL_ROLES.map((entry) => (
				<ListItem
					key={entry.key}
					mark={{
						icon: entry.icon,
						tone: ROLE_TONES[entry.key],
					}}
					title={entry.label}
					sub={entry.description}
					trailingIcon="chevron-right"
					onClick={() => onOpen(entry.key)}
				/>
			))}
		</ul>
	</Card>
);

type RolePanelProps = {
	// The role the panel is about.
	role: InternalRole;
	// Who has the role.
	holders: RoleHolder[];
	// The access cells of the role, to list what it gives.
	cells: AccessCell[];
	// Shows "Rol geven" at the bottom.
	canGive: boolean;
	// Goes back to the overview of the three roles.
	onClose: () => void;
	// Opens "Rol geven" with this role chosen.
	onGive: () => void;
};

// The panel of one role: what it gives, per access level, and who has it.
const RolePanel = ({
	role,
	holders,
	cells,
	canGive,
	onClose,
	onGive,
}: RolePanelProps) => (
	<Card
		variant="outline"
		ariaLabel={getRoleLabel(role)}
	>
		<div className="internal-roles-panel-head">
			<div className="internal-roles-panel-text">
				<Title
					value={getRoleLabel(role)}
					size={4}
					element="h2"
				/>
				<p className="body is-small internal-roles-panel-sub">Interne rol · gegeven in Beheer</p>
			</div>
			<Tag
				value={formatPeople(holders.length)}
				isPill
			/>
			<Button
				variant="secondary"
				icon="close"
				ariaLabel="Terug naar alle rollen"
				onClick={onClose}
			/>
		</div>

		{(['edit', 'read'] as const).map((level) => {
			const levelCells = cells.filter((cell) => cell.access === level);

			return levelCells.length > 0 && (
				<div
					key={level}
					className="internal-roles-panel-part"
				>
					<p className="body is-small internal-roles-panel-label">{level === 'edit' ? 'Geeft Bewerken op' : 'Geeft Lezen op'}</p>
					<ul>
						{levelCells.map((cell) => (
							<ListItem
								key={cell.module}
								mark={{
									icon: findModule(cell.module)?.icon ?? 'sliders',
									tone: 'purple',
								}}
								title={getModuleLabel(cell.module)}
								sub={findModule(cell.module)?.description}
							/>
						))}
					</ul>
				</div>
			);
		})}

		<div className="internal-roles-panel-part">
			<p className="body is-small internal-roles-panel-label">Wie</p>
			{holders.length === 0 && <p className="body is-small">Nog niemand.</p>}
			<ul>
				{holders.map((holder) => (
					<ListItem
						key={holder.memberId}
						avatar={{ src: holder.avatarUrl }}
						title={holder.name}
						sub={`Sinds ${formatWhen(holder.grantedAt, 'day').toLowerCase()}`}
					/>
				))}
			</ul>
		</div>

		{canGive && (
			<Button
				variant="primary"
				icon="plus"
				value="Rol geven"
				isWide
				onClick={onGive}
			/>
		)}
	</Card>
);

// "Rol geven" opens a dialog with a member search; "Afhalen" asks first and says what the member loses. Only the Oyabun
// gives or takes away "Web-developer". The database checks all of it (RLS on member_internal_roles), writes every step
// in the log and tells the member about a new role.
const InternalRolesPage = () => {
	const { modules, own } = useDashboard();
	const internalRoles = useQuery(internalRolesQuery());
	const giveRole = useGiveRole();
	const removeRole = useRemoveRole();
	// The role whose panel is open beside the list, or none for the overview of the three roles.
	const [openRole, setOpenRole] = useState<InternalRole>();
	// The give dialog: closed, or open with a role already chosen (or none).
	const [giving, setGiving] = useState<{ role?: InternalRole }>();
	const [removing, setRemoving] = useState<RoleHolder>();

	// Edit access to Beheer gives and takes roles; read access sees them. The database decides either way.
	const canEdit = hasEditAccess(modules, 'manage');
	// "Web-developer" is given and taken only by the Oyabun.
	const canChange = (role: InternalRole) => canEdit && (role !== 'web_developer' || own.isOyabun);

	const handleGive = (grant: RoleGrant) => giveRole.mutate(grant, {
		onSuccess: () => setGiving(undefined),
	});

	const handleRemove = () => {
		if (!removing) {
			return;
		}

		removeRole.mutate(removing, {
			onSuccess: () => setRemoving(undefined),
		});
	};

	return (
		<div className="internal-roles">
			<DashboardPage
				actions={[
					{
						value: 'Rol geven',
						variant: 'primary',
						icon: 'plus',
						disabled: !internalRoles.data,
						onClick: () => setGiving({}),
					},
				]}
				query={internalRoles}
				failedText="De interne rollen zijn niet geladen."
			>
				{(loaded) => {
					const openHolders = loaded.holders.filter((held) => held.role === openRole);
					const openCells = loaded.cells.filter((cell) => cell.internal_role === openRole);

					return (
						<>
							<Columns>
								<Column
									span={{
										default: 12,
										desktop: openRole ? 7 : 8,
									}}
								>
									<div className="internal-roles-stack">
										<RoleHoldersCard
											items={loaded.holders}
											canChange={canChange}
											onRemove={setRemoving}
										/>
										<Hint
											icon="lock"
											text="Alleen de oyabun geeft iemand de rol web-developer."
										/>
									</div>
								</Column>

								<Column
									span={{
										default: 12,
										desktop: openRole ? 5 : 4,
									}}
									className="internal-roles-panel"
								>
									{!openRole && <RoleOverviewCard onOpen={setOpenRole} />}

									{openRole && (
										<RolePanel
											role={openRole}
											holders={openHolders}
											cells={openCells}
											canGive={canChange(openRole)}
											onClose={() => setOpenRole(undefined)}
											onGive={() => setGiving({ role: openRole })}
										/>
									)}
								</Column>
							</Columns>

							{giving && (
								<GiveRoleDialog
									initialRole={giving.role}
									isOyabun={own.isOyabun}
									isPending={giveRole.isPending}
									onClose={() => setGiving(undefined)}
									onConfirm={handleGive}
								/>
							)}

							<Modal
								open={removing !== undefined}
								onClose={() => setRemoving(undefined)}
								variant="danger"
								title={removing ? `${getRoleLabel(removing.role)} afhalen bij ${getFirstName(removing.name)}?` : ''}
								text={removing ? describeRemoval(removing, loaded) : ''}
								confirmLabel="Afhalen"
								isConfirmPending={removeRole.isPending}
								onConfirm={handleRemove}
							/>
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default InternalRolesPage;

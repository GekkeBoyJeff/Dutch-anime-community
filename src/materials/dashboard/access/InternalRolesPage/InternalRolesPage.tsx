'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { AccessCell } from '@/data/access/access';
import type { LoadedInternalRoles } from '@/data/access/internalRoles';
import { internalRolesQuery, useGiveRole, useRemoveRole } from '@/data/access/internalRoles';
import { useDashboard } from '@/hooks/useDashboard';
import type { InternalRole } from '@/lib/access/internalRoles';
import { INTERNAL_ROLES, getRoleLabel } from '@/lib/access/internalRoles';
import { classNames } from '@/lib/classNames';
import { getModuleLabel, MODULES, RANK_LABELS, hasEditAccess } from '@/lib/dashboardModules';
import type { Access, ModuleKey, Rank } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import GiveRoleDialog from '@/materials/dashboard/access/GiveRoleDialog/GiveRoleDialog';
import type { RoleGrant } from '@/materials/dashboard/access/GiveRoleDialog/GiveRoleDialog';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';

// "Beheer › Interne rollen", at /dashboard/beheer/interne-rollen/: who is "Redacteur", "Penningmeester" or
// "Web-developer", and what each role gives. Internal roles are given here, not in Discord; a rank comes from Discord
// and does not change here.

// What a module holds, in the panel of a role ("Geeft Bewerken op").
const MODULE_DESCRIPTIONS: Record<ModuleKey, string> = {
	start: 'Je eigen startpagina',
	events: 'Maken, aanpassen, publiceren',
	apps: 'Pictionary en de andere apps voor de stand',
	members: 'Leden, tickets, bans en het logboek',
	money: 'Kosten, inkomsten en declaraties',
	content: 'Pagina’s, posts, media, enquêtes',
	messages: 'Formulieren en mail',
	manage: 'Rollen, interne rollen en het logboek',
	me: 'Je kaart, gegevens en meldingen',
};

// The colour of a role's tile under "Wat een interne rol geeft"; a role without one keeps the purple tile.
const TILE_COLOURS: Record<InternalRole, 'yellow' | 'grey' | undefined> = {
	editor: undefined,
	treasurer: 'yellow',
	web_developer: 'grey',
};

// The order of access, to compare two levels.
const ACCESS_ORDER: Access[] = ['none', 'read', 'edit'];

const LIST_FORMAT = new Intl.ListFormat('nl', { type: 'conjunction' });

const findModule = (key: ModuleKey) => MODULES.find((module) => module.key === key);

// What taking a role away does, in words: "Name kan dan Inhoud en Evenementen alleen nog lezen. Wat Name maakte blijft
// staan." It compares, per module the role gives, the role's access with what the member keeps through their rank and
// other roles.
const describeRemoval = (holder: RoleHolder, loaded: LoadedInternalRoles): string => {
	const firstName = getFirstName(holder.name);
	const otherRoles = loaded.holders
		.filter((held) => held.memberId === holder.memberId && held.role !== holder.role)
		.map((held) => held.role);
	const onlyRead: string[] = [];
	const gone: string[] = [];

	for (const cell of loaded.cells.filter((item) => item.internal_role === holder.role && item.access !== 'none')) {
		let kept = 0;

		for (const other of loaded.cells) {
			const isTheirs = other.rank === holder.rank || (other.internal_role !== null && otherRoles.includes(other.internal_role));

			if (other.module === cell.module && isTheirs) {
				kept = Math.max(kept, ACCESS_ORDER.indexOf(other.access));
			}
		}

		if (kept >= ACCESS_ORDER.indexOf(cell.access)) {
			continue;
		}

		const label = getModuleLabel(cell.module);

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

// One role held by one member.
export type RoleHolder = {
	memberId: number;
	name: string;
	avatarUrl?: string;
	rank: Rank;
	role: InternalRole;
	grantedAt: string;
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
		<ul className="internal-roles-people">
			{items.map((holder) => (
				<li
					key={`${holder.memberId}-${holder.role}`}
					className="internal-roles-people-row"
				>
					<Avatar
						src={holder.avatarUrl}
					/>
					<span className="internal-roles-text">
						<span className="internal-roles-name">{holder.name}</span>
						<span className="body is-small internal-roles-sub">{`${RANK_LABELS[holder.rank]} in Discord`}</span>
					</span>
					<span className="internal-roles-people-actions">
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
								onClick={() => onRemove(holder)}
							/>
						)}
					</span>
					{canChange(holder.role) && (
						<Interactive
							ariaLabel={`${getRoleLabel(holder.role)} afhalen bij ${holder.name}`}
							onClick={() => onRemove(holder)}
						/>
					)}
				</li>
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
		<ul className="internal-roles-list">
			{INTERNAL_ROLES.map((entry) => (
				<li
					key={entry.key}
					className="internal-roles-list-row"
				>
					<Interactive onClick={() => onOpen(entry.key)}>
						<span className={classNames('internal-roles-tile', TILE_COLOURS[entry.key] && `is-${TILE_COLOURS[entry.key]}`)}>
							<Icon name={entry.icon} />
						</span>
						<span className="internal-roles-text">
							<span className="internal-roles-name">{entry.label}</span>
							<span className="body is-small internal-roles-sub">{entry.description}</span>
						</span>
						<Icon name="chevron-right" />
					</Interactive>
				</li>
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
				value={holders.length === 1 ? '1 persoon' : `${holders.length} mensen`}
				isPill
			/>
			<Button
				variant="secondary"
				size="small"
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
					<ul className="internal-roles-list">
						{levelCells.map((cell) => (
							<li
								key={cell.module}
								className="internal-roles-list-row is-static"
							>
								<span className="internal-roles-tile">
									<Icon name={findModule(cell.module)?.icon ?? 'sliders'} />
								</span>
								<span className="internal-roles-text">
									<span className="internal-roles-name">{getModuleLabel(cell.module)}</span>
									<span className="body is-small internal-roles-sub">{MODULE_DESCRIPTIONS[cell.module]}</span>
								</span>
							</li>
						))}
					</ul>
				</div>
			);
		})}

		<div className="internal-roles-panel-part">
			<p className="body is-small internal-roles-panel-label">Wie</p>
			{holders.length === 0 && <p className="body is-small">Nog niemand.</p>}
			<ul className="internal-roles-people">
				{holders.map((holder) => (
					<li
						key={holder.memberId}
						className="internal-roles-people-row"
					>
						<Avatar
							src={holder.avatarUrl}
							size={32}
						/>
						<span className="internal-roles-text">
							<span className="internal-roles-name">{holder.name}</span>
							<span className="body is-small internal-roles-sub">{`Sinds ${formatWhen(holder.grantedAt, 'day').toLowerCase()}`}</span>
						</span>
					</li>
				))}
			</ul>
		</div>

		{canGive && (
			<Button
				variant="primary"
				size="small"
				icon="plus"
				value="Rol geven"
				isWide
				onClick={onGive}
			/>
		)}
	</Card>
);

// "Rol geven" opens a dialog with a member search; "Afhalen" asks first and says what the member loses. On a phone a
// row is only the person and their role, and tapping it asks the same question as "Afhalen". Only the Oyabun gives or
// takes away "Web-developer". The database checks all of it (RLS on member_internal_roles), writes every step in the
// log and tells the member about a new role.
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
								isConfirmDisabled={removeRole.isPending}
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

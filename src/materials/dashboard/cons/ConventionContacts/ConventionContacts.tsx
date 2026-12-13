// ConventionContacts is the tab "Contacten" of a convention: the people at the con with their role, how to reach them
// and a note, under them who at DAC keeps the contact and the members with what they do for this con, and then what was
// agreed with the con. With edit access to Cons they are added, changed and removed here, and what was agreed is
// written down here.

import { useState } from 'react';

import type { ConsPerson } from '@/data/cons/consPeople';
import {
	useAddConventionContact,
	useAddConventionMember,
	useChangeConventionContact,
	useChangeConventionMember,
	useRemoveConventionContact,
} from '@/data/cons/contacts';
import { loadConsEditors } from '@/data/cons/conventions';
import type { ConventionContact, ConventionMember, LoadedConvention } from '@/data/cons/conventions';
import { useDashboard } from '@/hooks/useDashboard';
import { buildConventionContactUrl } from '@/lib/cons/buildConsUrls';
import { hasEditAccess } from '@/lib/dashboardModules';
import { notify } from '@/lib/notify';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import ConventionAgreements from '@/materials/dashboard/cons/ConventionAgreements/ConventionAgreements';
import ConventionContactDialog from '@/materials/dashboard/cons/ConventionContactDialog/ConventionContactDialog';
import type { ConventionContactDraft } from '@/materials/dashboard/cons/ConventionContactDialog/ConventionContactDialog';
import type { ConsEditor } from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import Hint from '@/materials/dashboard/Hint/Hint';
import PeopleList from '@/materials/dashboard/PeopleList/PeopleList';
import type { PeopleListItem } from '@/materials/dashboard/PeopleList/PeopleList';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type ConventionContactsProps = {
	// The convention with the people around it and what was agreed, as its page loaded it.
	convention: LoadedConvention;
};

// How many lines of what was agreed show, newest first, until "Alles" shows the rest.
const AGREEMENTS_SHOWN = 5;

// The row of who at DAC keeps the contact with the organisation, under "Bij DAC" here and on the "Overzicht".
export const buildContactKeeperItem = (keeper: ConsPerson): PeopleListItem => ({
	key: 'keeper',
	avatar: { src: keeper.avatarUrl },
	name: keeper.name,
	sub: 'Contact met de organisatie',
});

// A detail of someone at the con in its column, or "—" in the quiet colour when it is not known.
const buildDetailCell = (value: string | undefined) => {
	if (!value) {
		return {
			kind: 'text' as const,
			value: '—',
			tone: 'quiet' as const,
		};
	}

	return {
		kind: 'text' as const,
		value,
	};
};

// The row of someone at the con: their initials, name and organisation as the link to their contact, then their role,
// e-mail, phone and note; on a phone the role and organisation stand under the name instead.
const buildContactRow = (contact: ConventionContact, conventionId: number, actions: MenuItem[] | undefined): DataTableItem => ({
	id: contact.id,
	cells: [
		{
			kind: 'title',
			value: contact.name,
			url: buildConventionContactUrl(conventionId, contact.id),
			sub: contact.organisation,
			summary: [contact.role, contact.organisation].filter(Boolean).join(' · '),
			avatar: { name: contact.name },
		},
		{
			kind: 'text',
			value: contact.role,
		},
		buildDetailCell(contact.email),
		buildDetailCell(contact.phone),
		buildDetailCell(contact.note),
	],
	actions,
});

// Someone at the con as "Aanpassen" starts: as they are saved, an empty field for what is not known.
const toContactDraft = (contact: ConventionContact): ConventionContactDraft => ({
	name: contact.name,
	role: contact.role,
	organisation: contact.organisation ?? '',
	email: contact.email ?? '',
	phone: contact.phone ?? '',
	note: contact.note ?? '',
});

// A member of DAC as their dialog hands them back: who, when they are added, and what they do for this con.
type ConventionMemberDraft = {
	memberId: number | null;
	role: string;
};

type ConventionMemberDialogProps = {
	// The convention, in the line under the title.
	conventionName: string;
	// Who may be chosen, for "Iemand van DAC"; empty when a member's role changes.
	editors: ConsEditor[];
	// The member whose role changes. Defaults to none: someone is added.
	member?: ConventionMember;
	// Shows a spinner on the main button while it is saved.
	isPending: boolean;
	// Closes the dialog without saving.
	onClose: () => void;
	// Saves who was chosen and what was typed.
	onConfirm: (draft: ConventionMemberDraft) => void;
};

// "Iemand van DAC": someone who may change Cons, and what they do for this con; or, for a member on the list, only what
// they do.
const ConventionMemberDialog = ({
	conventionName,
	editors,
	member,
	isPending,
	onClose,
	onConfirm,
}: ConventionMemberDialogProps) => {
	const [draft, setDraft] = useState<ConventionMemberDraft>({
		memberId: member?.memberId ?? null,
		role: member?.role ?? '',
	});
	const isNew = member === undefined;

	return (
		<Modal
			open
			onClose={onClose}
			title={isNew ? 'Iemand van DAC toevoegen' : member.name}
			text={isNew ? `Bij ${conventionName}. Te kiezen uit wie Cons mag aanpassen.` : `Bij DAC voor ${conventionName}.`}
			confirmLabel={isNew ? 'Toevoegen' : 'Opslaan'}
			isConfirmDisabled={draft.memberId === null || !draft.role.trim()}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(draft)}
		>
			{isNew && (
				<Field label="Wie">
					<Select
						value={draft.memberId === null ? null : String(draft.memberId)}
						placeholder="Kies iemand"
						items={editors.map((editor) => ({
							value: String(editor.memberId),
							label: editor.name,
						}))}
						onValueChange={(value) => setDraft({
							...draft,
							memberId: value === null ? null : Number(value),
						})}
					/>
				</Field>
			)}
			<Field label="Taak voor deze con">
				<TextInput
					value={draft.role}
					placeholder="Bijv. Panels en facturen"
					maxLength={100}
					onChange={(change) => setDraft({
						...draft,
						role: change.target.value,
					})}
				/>
			</Field>
		</Modal>
	);
};

// The dialog for someone at the con while it is open: empty for "Contact toevoegen", or with the contact to change.
type ContactRequest = {
	contact?: ConventionContact;
};

type ConventionPeopleCardProps = {
	// The convention with the people at the con.
	convention: LoadedConvention;
	// Shows "Contact toevoegen" and the ⋯ of each row.
	canEdit: boolean;
};

// "Mensen bij de con": a row per person, each opening their contact; with "Contact toevoegen", and in the ⋯ of a row
// "Aanpassen" and "Verwijderen".
const ConventionPeopleCard = ({
	convention,
	canEdit,
}: ConventionPeopleCardProps) => {
	const addContact = useAddConventionContact();
	const changeContact = useChangeConventionContact();
	const removeContact = useRemoveConventionContact();
	const [contactRequest, setContactRequest] = useState<ContactRequest>();
	const { id, name } = convention.convention;

	const handleSave = (draft: ConventionContactDraft) => {
		const close = { onSuccess: () => setContactRequest(undefined) };
		const contact = contactRequest?.contact;

		if (contact) {
			changeContact.mutate({
				contactId: contact.id,
				draft,
			}, close);

			return;
		}

		addContact.mutate({
			conventionId: id,
			draft,
		}, close);
	};

	const buildContactMenu = (contact: ConventionContact): MenuItem[] | undefined => {
		if (!canEdit) {
			return undefined;
		}

		return [
			{
				label: 'Aanpassen',
				icon: 'edit',
				onClick: () => setContactRequest({ contact }),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: () => removeContact.mutate(contact),
			},
		];
	};

	return (
		<>
			<Card
				variant="outline"
				title="Mensen bij de con"
				action={canEdit
					? {
						value: 'Contact toevoegen',
						icon: 'plus',
						onClick: () => setContactRequest({}),
					}
					: undefined}
			>
				{convention.people.length === 0 && <p className="body is-small">Nog geen contacten bij de con.</p>}
				{convention.people.length > 0 && (
					<DataTable
						columns={[
							{
								heading: 'Naam',
							},
							{
								heading: 'Rol bij de con',
								isDetail: true,
							},
							{
								heading: 'E-mail',
								isDetail: true,
							},
							{
								heading: 'Telefoon',
								isDetail: true,
								isNowrap: true,
							},
							{
								heading: 'Notitie',
								isDetail: true,
							},
						]}
						items={convention.people.map((contact) => buildContactRow(contact, id, buildContactMenu(contact)))}
					/>
				)}
			</Card>

			{contactRequest && (
				<ConventionContactDialog
					conventionName={name}
					contact={contactRequest.contact && toContactDraft(contactRequest.contact)}
					isPending={addContact.isPending || changeContact.isPending}
					onClose={() => setContactRequest(undefined)}
					onConfirm={handleSave}
				/>
			)}
		</>
	);
};

// The dialog for a member of DAC while it is open: who may be added, or the member whose role changes.
type MemberRequest = {
	editors: ConsEditor[];
	member?: ConventionMember;
};

type ConventionMembersCardProps = {
	// The convention with who keeps the contact and the members around it.
	convention: LoadedConvention;
	// Shows "Iemand van DAC" and the buttons beside each member.
	canEdit: boolean;
};

// "Bij DAC": who keeps the contact with the organisation, then each member with what they do for this con, with
// "Aanpassen" and "Weghalen" beside them. "Iemand van DAC" first loads who may change Cons, so the dialog opens with
// that choice and does not change while it is open; who is already under "Bij DAC" is left out of it.
const ConventionMembersCard = ({
	convention,
	canEdit,
}: ConventionMembersCardProps) => {
	const addMember = useAddConventionMember();
	const changeMember = useChangeConventionMember();
	const removeMember = useRemoveConventionContact();
	const [memberRequest, setMemberRequest] = useState<MemberRequest>();
	const { id, name, contact_member_id: keeperId } = convention.convention;

	const handleAdd = async () => {
		try {
			const editors = await loadConsEditors();
			const listedIds = [keeperId, ...convention.members.map((member) => member.memberId)];

			setMemberRequest({ editors: editors.filter((editor) => !listedIds.includes(editor.memberId)) });
		} catch {
			notify({
				type: 'error',
				title: 'Niet geladen wie je kunt kiezen. Probeer het opnieuw.',
			});
		}
	};

	const handleSave = (draft: ConventionMemberDraft) => {
		const close = { onSuccess: () => setMemberRequest(undefined) };
		const member = memberRequest?.member;
		const chosen = memberRequest?.editors.find((editor) => editor.memberId === draft.memberId);

		if (member) {
			changeMember.mutate({
				member,
				role: draft.role,
			}, close);

			return;
		}

		if (chosen) {
			addMember.mutate({
				conventionId: id,
				member: chosen,
				role: draft.role,
			}, close);
		}
	};

	const memberItems = convention.members.map((member): PeopleListItem => ({
		key: String(member.id),
		avatar: { src: member.avatarUrl },
		name: member.name,
		sub: member.role,
		actions: canEdit
			? [
				{
					variant: 'outline',
					icon: 'edit',
					ariaLabel: `${member.name} aanpassen`,
					onClick: () => setMemberRequest({
						editors: [],
						member,
					}),
				},
				{
					variant: 'outline',
					icon: 'trash',
					ariaLabel: `${member.name} weghalen`,
					isPending: removeMember.isPending && removeMember.variables?.id === member.id,
					onClick: () => removeMember.mutate(member),
				},
			]
			: undefined,
	}));
	const items = convention.contact ? [buildContactKeeperItem(convention.contact), ...memberItems] : memberItems;

	return (
		<>
			<Card
				variant="outline"
				title="Bij DAC"
				action={canEdit
					? {
						value: 'Iemand van DAC',
						icon: 'plus',
						onClick: handleAdd,
					}
					: undefined}
			>
				{items.length === 0 && <p className="body is-small">Nog niemand.</p>}
				{items.length > 0 && <PeopleList items={items} />}
			</Card>

			{memberRequest && (
				<ConventionMemberDialog
					conventionName={name}
					editors={memberRequest.editors}
					member={memberRequest.member}
					isPending={addMember.isPending || changeMember.isPending}
					onClose={() => setMemberRequest(undefined)}
					onConfirm={handleSave}
				/>
			)}
		</>
	);
};

const ConventionContacts = ({ convention }: ConventionContactsProps) => {
	const { modules } = useDashboard();
	const canEdit = hasEditAccess(modules, 'cons');
	const [isEveryAgreementShown, setIsEveryAgreementShown] = useState(false);
	const hasHiddenAgreements = !isEveryAgreementShown && convention.agreements.length > AGREEMENTS_SHOWN;

	return (
		<Stack>
			<ConventionPeopleCard
				convention={convention}
				canEdit={canEdit}
			/>
			<ConventionMembersCard
				convention={convention}
				canEdit={canEdit}
			/>
			<Card
				variant="outline"
				title="Wat er is afgesproken"
				action={hasHiddenAgreements
					? {
						value: 'Alles',
						onClick: () => setIsEveryAgreementShown(true),
					}
					: undefined}
			>
				<ConventionAgreements
					items={hasHiddenAgreements ? convention.agreements.slice(0, AGREEMENTS_SHOWN) : convention.agreements}
					conventionId={canEdit ? convention.convention.id : undefined}
				/>
			</Card>
			<Hint
				icon="lock"
				text="Alleen wie Cons mag zien, ziet deze gegevens. Staff ziet ze niet."
			/>
		</Stack>
	);
};

export default ConventionContacts;

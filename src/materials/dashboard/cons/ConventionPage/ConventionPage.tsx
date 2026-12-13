'use client';

// ConventionPage is one convention, at /dashboard/cons/conventie/?id=…: its kind, place, how often it comes back and its
// site in the header, with "Aanpassen" and "Verwijderen", and under it its tabs "Overzicht", "Contacten", "Praktisch",
// "Documenten" and "Edities" (&deel=), with someone at the con opened over them (&contact=). It is one static page for
// every convention, because the site is a static export.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { conventionQuery, loadConsEditors, useChangeConvention, useRemoveConvention } from '@/data/cons/conventions';
import type { LoadedConvention } from '@/data/cons/conventions';
import { useSaveConventionPractical } from '@/data/cons/practicalParts';
import type { LoadedPracticalPart } from '@/data/cons/practicalParts';
import { useDashboard } from '@/hooks/useDashboard';
import { buildConventionUrl, CONS_URL } from '@/lib/cons/buildConsUrls';
import type { ConventionPart } from '@/lib/cons/buildConsUrls';
import { CONVENTION_KINDS } from '@/lib/cons/conventionKinds';
import { formatEditionsPerYear } from '@/lib/cons/formatEditionsPerYear';
import { STAFF_TAG } from '@/lib/cons/staffTag';
import { hasEditAccess } from '@/lib/dashboardModules';
import { notify } from '@/lib/notify';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import ConventionContacts from '@/materials/dashboard/cons/ConventionContacts/ConventionContacts';
import ConventionContactSheet from '@/materials/dashboard/cons/ConventionContactSheet/ConventionContactSheet';
import ConventionDialog from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import type { ConsEditor, ConventionDraft } from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import ConventionDocuments from '@/materials/dashboard/cons/ConventionDocuments/ConventionDocuments';
import ConventionEditions from '@/materials/dashboard/cons/ConventionEditions/ConventionEditions';
import ConventionOverview from '@/materials/dashboard/cons/ConventionOverview/ConventionOverview';
import ConventionPractical from '@/materials/dashboard/cons/ConventionPractical/ConventionPractical';
import type { PracticalPart } from '@/materials/dashboard/cons/ConventionPractical/ConventionPractical';
import ConventionPracticalEditor from '@/materials/dashboard/cons/ConventionPracticalEditor/ConventionPracticalEditor';
import type { PracticalDraft } from '@/materials/dashboard/cons/ConventionPracticalEditor/ConventionPracticalEditor';
import DeleteConventionDialog from '@/materials/dashboard/cons/DeleteConventionDialog/DeleteConventionDialog';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

// The tabs that &deel= can name; without one the page shows "Overzicht".
const PARTS: ConventionPart[] = ['contacten', 'praktisch', 'documenten', 'edities'];

// What the convention's header needs besides the convention.
type ConventionHeaderContext = {
	part: ConventionPart;
	canEdit: boolean;
	isEditing: boolean;
	onEdit: () => void;
	onDelete: () => void;
};

// The header: "Conventie" until the convention has loaded, or when it does not exist; then its name and kind, where it
// is, how often it comes back and its site, with "Verwijderen" and "Aanpassen" for whoever may change Cons except while
// Praktisch is changed, and the tabs with the number of people at the con, of documents and of editions.
const getConventionHeader = (loaded: LoadedConvention | undefined, {
	part,
	canEdit,
	isEditing,
	onEdit,
	onDelete,
}: ConventionHeaderContext): DashboardPageHeader => {
	if (!loaded) {
		return { title: 'Conventie' };
	}

	const { convention } = loaded;
	const kind = CONVENTION_KINDS[convention.kind];
	const facts: MetaItem[] = [
		{
			icon: 'map-pin',
			text: convention.place,
		},
		{
			icon: 'calendar',
			text: formatEditionsPerYear(convention.editions_per_year),
		},
	];

	if (convention.website) {
		facts.push({
			icon: 'globe',
			text: convention.website,
		});
	}

	return {
		currentPath: buildConventionUrl(convention.id, part),
		title: convention.name,
		tag: {
			value: kind.label,
			tone: kind.tone,
		},
		facts,
		actions: canEdit && !isEditing
			? [
				{
					value: 'Verwijderen',
					variant: 'text-danger',
					icon: 'trash',
					onClick: onDelete,
				},
				{
					value: 'Aanpassen',
					icon: 'edit',
					onClick: onEdit,
				},
			]
			: undefined,
		tabs: [
			{
				label: 'Overzicht',
				url: buildConventionUrl(convention.id),
			},
			{
				label: 'Contacten',
				url: buildConventionUrl(convention.id, 'contacten'),
				count: loaded.people.length || undefined,
			},
			{
				label: 'Praktisch',
				url: buildConventionUrl(convention.id, 'praktisch'),
			},
			{
				label: 'Documenten',
				url: buildConventionUrl(convention.id, 'documenten'),
				count: loaded.documents.length || undefined,
			},
			{
				label: 'Edities',
				url: buildConventionUrl(convention.id, 'edities'),
				count: loaded.editions.length || undefined,
			},
		],
	};
};

// The convention as "Aanpassen" starts: as it is saved.
const toConventionDraft = ({ convention }: LoadedConvention): ConventionDraft => ({
	name: convention.name,
	shortName: convention.short_name,
	kind: convention.kind,
	place: convention.place,
	editionsPerYear: convention.editions_per_year,
	website: convention.website ?? '',
	contactMemberId: convention.contact_member_id,
});

// A part of Praktisch as its card shows it, with "Staff ziet dit" when the staff reads it.
const toPracticalItem = (part: LoadedPracticalPart): PracticalPart => ({
	id: part.id,
	title: part.title,
	facts: part.facts,
	tag: part.isForStaff ? STAFF_TAG : undefined,
});

// Praktisch as "Aanpassen" starts it: as it is saved.
const toPracticalDraft = ({ convention, practicalParts }: LoadedConvention): PracticalDraft => ({
	address: convention.address ?? '',
	parts: practicalParts,
});

type PracticalTabProps = {
	// The convention with its place, address and the parts of its Praktisch.
	convention: LoadedConvention;
	// Shows "Aanpassen".
	canEdit: boolean;
	// Opens the form of Praktisch.
	onEdit: () => void;
};

// "Praktisch" as it is read: where the con is and each part as a card, with "Aanpassen" for whoever may change Cons.
const PracticalTab = ({
	convention,
	canEdit,
	onEdit,
}: PracticalTabProps) => {
	const { place, address } = convention.convention;

	return (
		<>
			<ConventionPractical
				icon="map-pin"
				text={[place, address].filter(Boolean).join(' · ')}
				action={canEdit
					? {
						value: 'Aanpassen',
						icon: 'edit',
						onClick: onEdit,
					}
					: undefined}
				items={convention.practicalParts.map(toPracticalItem)}
			/>
			{convention.practicalParts.length === 0 && (
				<EmptyState
					icon="info"
					title="Nog niets praktisch"
					text="Zet hier de ingang, de polsbandjes, parkeren en de regels van de con. Het geldt voor elke editie."
				/>
			)}
		</>
	);
};

// "Aanpassen" first loads who may keep the contact, so the dialog opens with that choice and does not change while it
// is open. After "Verwijderen" the page goes back to the list. Praktisch's form keeps what was typed while another tab
// is open, until it is saved or cancelled.
const ConventionPage = () => {
	const searchParams = useSearchParams();
	const router = useRouter();
	const { modules } = useDashboard();
	const canEdit = hasEditAccess(modules, 'cons');
	const conventionId = Number(searchParams.get('id'));
	const part: ConventionPart = PARTS.find((name) => name === searchParams.get('deel')) ?? 'overzicht';
	const openContactId = Number(searchParams.get('contact'));
	const convention = useQuery(conventionQuery(conventionId));
	// The person at the con opened over the tab; none when the address names nobody, or someone who was removed.
	const openContact = convention.data?.people.find((person) => person.id === openContactId);
	const change = useChangeConvention();
	const remove = useRemoveConvention();
	const savePractical = useSaveConventionPractical();
	// The members "Bij DAC" offers; the dialog "Aanpassen" is open while they are here.
	const [editors, setEditors] = useState<ConsEditor[]>();
	const [isDeleteOpen, setIsDeleteOpen] = useState(false);
	const [isPracticalEditing, setIsPracticalEditing] = useState(false);
	// What was typed in Praktisch's form; none until something is, so the form shows Praktisch as it is saved.
	const [practicalDraft, setPracticalDraft] = useState<PracticalDraft>();

	const handleEdit = async () => {
		try {
			setEditors(await loadConsEditors());
		} catch {
			notify({
				type: 'error',
				title: 'Niet geladen wie het contact kan houden. Probeer het opnieuw.',
			});
		}
	};

	const handleChange = (draft: ConventionDraft) => change.mutate({
		conventionId,
		draft,
	}, {
		onSuccess: () => setEditors(undefined),
	});

	const handleRemove = (loaded: LoadedConvention) => remove.mutate(loaded.convention, {
		onSuccess: () => router.push(CONS_URL),
	});

	const stopPracticalEditing = () => {
		setPracticalDraft(undefined);
		setIsPracticalEditing(false);
	};

	const handleSavePractical = (loaded: LoadedConvention) => savePractical.mutate({
		conventionId,
		draft: practicalDraft ?? toPracticalDraft(loaded),
	}, {
		onSuccess: stopPracticalEditing,
	});

	return (
		<DashboardPage
			{...getConventionHeader(convention.data ?? undefined, {
				part,
				canEdit,
				isEditing: part === 'praktisch' && isPracticalEditing,
				onEdit: handleEdit,
				onDelete: () => setIsDeleteOpen(true),
			})}
			query={convention}
			failedText="De conventie is niet geladen."
			missing={{
				title: 'Deze conventie bestaat niet',
				text: 'Misschien is hij verwijderd, of klopt de link niet.',
				action: {
					value: 'Naar Cons',
					url: CONS_URL,
				},
			}}
		>
			{(loaded) => (
				<>
					{part === 'overzicht' && <ConventionOverview convention={loaded} />}

					{part === 'contacten' && <ConventionContacts convention={loaded} />}

					{part === 'praktisch' && !isPracticalEditing && (
						<PracticalTab
							convention={loaded}
							canEdit={canEdit}
							onEdit={() => setIsPracticalEditing(true)}
						/>
					)}

					{part === 'praktisch' && isPracticalEditing && (
						<ConventionPracticalEditor
							conventionName={loaded.convention.name}
							value={practicalDraft ?? toPracticalDraft(loaded)}
							isPending={savePractical.isPending}
							onValueChange={setPracticalDraft}
							onCancel={stopPracticalEditing}
							onSave={() => handleSavePractical(loaded)}
						/>
					)}

					{part === 'documenten' && <ConventionDocuments convention={loaded} />}

					{part === 'edities' && <ConventionEditions convention={loaded} />}

					{openContact && (
						<ConventionContactSheet
							contact={openContact}
							onClose={() => router.replace(buildConventionUrl(conventionId, part), { scroll: false })}
						/>
					)}

					{editors && (
						<ConventionDialog
							convention={toConventionDraft(loaded)}
							editors={editors}
							isPending={change.isPending}
							onClose={() => setEditors(undefined)}
							onConfirm={handleChange}
						/>
					)}

					{isDeleteOpen && (
						<DeleteConventionDialog
							convention={loaded}
							isPending={remove.isPending}
							onClose={() => setIsDeleteOpen(false)}
							onConfirm={() => handleRemove(loaded)}
						/>
					)}
				</>
			)}
		</DashboardPage>
	);
};

export default ConventionPage;

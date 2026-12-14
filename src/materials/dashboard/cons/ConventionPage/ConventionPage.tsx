'use client';

// ConventionPage is one convention, at /dashboard/cons/conventie/?id=…: its short name, what DAC does there, its place,
// how often it comes back and its site in the header, with "Aanpassen" (which also holds "Conventie verwijderen") and "Nieuwe editie", and
// under it its tabs "Overzicht", "Contacten", "Praktisch", "Documenten", "Edities" and, for whoever may change Cons,
// "Mail" (&deel=), with someone at the con opened over them (&contact=). It is one static page for every convention,
// because the site is a static export.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { conventionQuery, loadConsEditors, useChangeConvention, useRemoveConvention } from '@/data/cons/conventions';
import type { ConventionEdition, LoadedConvention } from '@/data/cons/conventions';
import { loadLatestConventionEdition, useCreateConventionEdition } from '@/data/cons/editions';
import { useSaveConventionPractical } from '@/data/cons/practicalParts';
import type { LoadedPracticalPart } from '@/data/cons/practicalParts';
import { useDashboard } from '@/hooks/useDashboard';
import { buildConventionUrl, CONS_URL } from '@/lib/cons/buildConsUrls';
import type { ConventionPart } from '@/lib/cons/buildConsUrls';
import { CONVENTION_ACTIVITIES, getConventionActivities } from '@/lib/cons/conventionActivities';
import { formatEditionsPerYear } from '@/lib/cons/formatEditionsPerYear';
import { STAFF_TAG } from '@/lib/cons/staffTag';
import { hasEditAccess } from '@/lib/dashboardModules';
import { buildEditEventUrl, buildPlanConUrl } from '@/lib/events/buildEventUrls';
import { notify } from '@/lib/notify';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import ConventionContacts from '@/materials/dashboard/cons/ConventionContacts/ConventionContacts';
import ConventionContactSheet from '@/materials/dashboard/cons/ConventionContactSheet/ConventionContactSheet';
import ConventionDialog from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import type { ConsEditor, ConventionDraft } from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import ConventionDocuments from '@/materials/dashboard/cons/ConventionDocuments/ConventionDocuments';
import ConventionEditions from '@/materials/dashboard/cons/ConventionEditions/ConventionEditions';
import ConventionMail from '@/materials/dashboard/cons/ConventionMail/ConventionMail';
import ConventionOverview from '@/materials/dashboard/cons/ConventionOverview/ConventionOverview';
import ConventionPractical from '@/materials/dashboard/cons/ConventionPractical/ConventionPractical';
import type { PracticalPart } from '@/materials/dashboard/cons/ConventionPractical/ConventionPractical';
import ConventionPracticalEditor from '@/materials/dashboard/cons/ConventionPracticalEditor/ConventionPracticalEditor';
import type { PracticalDraft } from '@/materials/dashboard/cons/ConventionPracticalEditor/ConventionPracticalEditor';
import DeleteConventionDialog from '@/materials/dashboard/cons/DeleteConventionDialog/DeleteConventionDialog';
import NewConventionEditionDialog from '@/materials/dashboard/cons/NewConventionEditionDialog/NewConventionEditionDialog';
import type {
	LatestConventionEdition,
	NewConventionEditionDraft,
} from '@/materials/dashboard/cons/NewConventionEditionDialog/NewConventionEditionDialog';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

// The tabs that &deel= can name; without one the page shows "Overzicht". "Mail" comes after them for who may change
// Cons only, because it shows who wrote to DAC.
const PARTS: ConventionPart[] = ['contacten', 'praktisch', 'documenten', 'edities'];

// What the convention's header needs besides the convention.
type ConventionHeaderContext = {
	part: ConventionPart;
	// Shows the tab "Mail": who wrote to DAC is contact data, which only whoever may change Cons sees.
	canEdit: boolean;
	isEditing: boolean;
	// Shows "Nieuwe editie": the edition is a con under Evenementen, so it also takes edit access to Evenementen.
	canCreateEdition: boolean;
	onEdit: () => void;
	// Opens "Nieuwe editie" with what it takes over from the latest edition.
	onCreateEdition: (latest: ConventionEdition) => void;
};

// "Nieuwe editie": the dialog that takes over the latest edition, or without an edition the plan form of a new con of
// this convention.
const buildNewEditionAction = (loaded: LoadedConvention, onCreateEdition: (latest: ConventionEdition) => void): HeaderAction => {
	const latest = loaded.editions.at(-1);

	if (!latest) {
		return {
			value: 'Nieuwe editie',
			icon: 'calendar-plus',
			url: buildPlanConUrl(loaded.convention.id),
		};
	}

	return {
		value: 'Nieuwe editie',
		icon: 'calendar-plus',
		onClick: () => onCreateEdition(latest),
	};
};

// The header's buttons, none while Praktisch is changed: "Aanpassen", and for whoever may also change Evenementen
// "Nieuwe editie" as the main button, with "Aanpassen" stepping back beside it. The header shows them only to whoever
// may change Cons.
const buildConventionActions = (loaded: LoadedConvention, {
	isEditing,
	canCreateEdition,
	onEdit,
	onCreateEdition,
}: ConventionHeaderContext): HeaderAction[] | undefined => {
	const editAction: HeaderAction = {
		value: 'Aanpassen',
		icon: 'edit',
		onClick: onEdit,
	};

	if (isEditing) {
		return undefined;
	}

	if (!canCreateEdition) {
		return [editAction];
	}

	return [
		{
			...editAction,
			variant: 'outline',
		},
		buildNewEditionAction(loaded, onCreateEdition),
	];
};

// The header: "Conventie" until the convention has loaded, or when it does not exist; then its short name and name,
// what DAC does there as tags, where it is, how often it comes back and its site, its buttons, and the tabs with the
// number of people at the con, of documents, of editions and, for whoever may change Cons, of its mail.
const getConventionHeader = (loaded: LoadedConvention | undefined, context: ConventionHeaderContext): DashboardPageHeader => {
	if (!loaded) {
		return { title: 'Conventie' };
	}

	const { convention } = loaded;
	const activityFacts: MetaItem[] = getConventionActivities(convention).map((activity) => ({
		text: CONVENTION_ACTIVITIES[activity].label,
		tone: CONVENTION_ACTIVITIES[activity].tone,
	}));
	const facts: MetaItem[] = [
		...activityFacts,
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
		currentPath: buildConventionUrl(convention.id, context.part),
		title: convention.name,
		letterMark: {
			value: convention.short_name,
			tone: convention.colour,
		},
		facts,
		actions: buildConventionActions(loaded, context),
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
			...(context.canEdit
				? [{
					label: 'Mail',
					url: buildConventionUrl(convention.id, 'mail'),
					count: loaded.mail.length || undefined,
				}]
				: []),
		],
	};
};

// The convention as "Aanpassen" starts: as it is saved.
const toConventionDraft = ({ convention }: LoadedConvention): ConventionDraft => ({
	name: convention.name,
	shortName: convention.short_name,
	colour: convention.colour,
	activities: getConventionActivities(convention),
	place: convention.place,
	editionsPerYear: convention.editions_per_year,
	website: convention.website ?? '',
	contactMemberId: convention.contact_member_id,
});

// A part of Praktisch as it is shown, with "Staff ziet dit" when the staff reads it.
const toPracticalItem = (part: LoadedPracticalPart): PracticalPart => ({
	id: part.id,
	title: part.title,
	icon: part.icon,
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

// "Praktisch" as it is read: where the con is and each part with its icon, with "Aanpassen" for who may change Cons. On
// a phone the header already says where the con is, so only "Aanpassen" stands above the parts.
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
				title={place}
				text={address ?? undefined}
				action={canEdit
					? {
						value: 'Aanpassen',
						icon: 'edit',
						onClick: onEdit,
					}
					: undefined}
				isSourceHiddenOnPhone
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

// "Aanpassen" first loads who may keep the contact, and "Nieuwe editie" what it takes over from the latest edition, so
// each dialog opens with what it shows and does not change while it is open. "Conventie verwijderen" in "Aanpassen"
// closes it and asks again in its own dialog; after that the page goes back to the list, and after "Nieuwe editie" to the
// new edition's plan form. Praktisch's form keeps what was typed while another
// tab is open, until it is saved or cancelled.
const ConventionPage = () => {
	const searchParams = useSearchParams();
	const router = useRouter();
	const { modules } = useDashboard();
	const canEdit = hasEditAccess(modules, 'cons');
	const conventionId = Number(searchParams.get('id'));
	const parts: ConventionPart[] = canEdit ? [...PARTS, 'mail'] : PARTS;
	const part: ConventionPart = parts.find((name) => name === searchParams.get('deel')) ?? 'overzicht';
	const openContactId = Number(searchParams.get('contact'));
	const convention = useQuery(conventionQuery(conventionId));
	// The person at the con opened over the tab; none when the address names nobody, or someone who was removed.
	const openContact = convention.data?.people.find((person) => person.id === openContactId);
	const change = useChangeConvention();
	const remove = useRemoveConvention();
	const savePractical = useSaveConventionPractical();
	const createEdition = useCreateConventionEdition();
	// The members "Bij DAC" offers; the dialog "Aanpassen" is open while they are here.
	const [editors, setEditors] = useState<ConsEditor[]>();
	const [isDeleteOpen, setIsDeleteOpen] = useState(false);
	const [isPracticalEditing, setIsPracticalEditing] = useState(false);
	// What was typed in Praktisch's form; none until something is, so the form shows Praktisch as it is saved.
	const [practicalDraft, setPracticalDraft] = useState<PracticalDraft>();
	// What "Nieuwe editie" takes over from the latest edition; the dialog is open while it is here.
	const [latestEdition, setLatestEdition] = useState<LatestConventionEdition>();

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

	const handleCreateEditionOpen = async (latest: ConventionEdition) => {
		try {
			setLatestEdition(await loadLatestConventionEdition(latest));
		} catch {
			notify({
				type: 'error',
				title: 'Niet geladen wat de nieuwe editie overneemt. Probeer het opnieuw.',
			});
		}
	};

	const handleCreateEdition = (source: LatestConventionEdition, draft: NewConventionEditionDraft) => createEdition.mutate({
		source,
		draft,
	}, {
		onSuccess: (eventId) => router.push(buildEditEventUrl(eventId)),
	});

	const handleChange = (draft: ConventionDraft) => change.mutate({
		conventionId,
		draft,
	}, {
		onSuccess: () => setEditors(undefined),
	});

	const handleDeleteOpen = () => {
		setEditors(undefined);
		setIsDeleteOpen(true);
	};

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
				canCreateEdition: hasEditAccess(modules, 'events'),
				onEdit: handleEdit,
				onCreateEdition: handleCreateEditionOpen,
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

					{part === 'mail' && <ConventionMail convention={loaded} />}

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
							onDelete={handleDeleteOpen}
						/>
					)}

					{latestEdition && (
						<NewConventionEditionDialog
							conventionName={loaded.convention.name}
							latestEdition={latestEdition}
							isPending={createEdition.isPending}
							onClose={() => setLatestEdition(undefined)}
							onConfirm={(draft) => handleCreateEdition(latestEdition, draft)}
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

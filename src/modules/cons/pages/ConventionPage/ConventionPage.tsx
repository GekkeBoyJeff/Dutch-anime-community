'use client';

// ConventionPage is one convention, at /dashboard/cons/conventie/?id=…: its short name, what DAC does there, its place,
// how often it comes back and its site in the header, with "Aanpassen" (which also holds "Conventie verwijderen") and "Nieuwe editie", and
// under it its tabs "Overzicht", "Contacten", "Praktisch", "Documenten", "Edities" and, for whoever may change Cons,
// "Mail" (&deel=), with someone at the con opened over them, or on a phone in their place (&contact=). A phone has room for four tabs: the first
// three and "Meer", a list of the others. It is one static page for every convention, because the site is a static
// export.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { hasEditAccess } from '@/lib/dashboardModules';
import { notify } from '@/lib/notify';
import type { ConventionPart } from '@/lib/urls/buildConsUrls';
import { buildConventionUrl, CONS_URL } from '@/lib/urls/buildConsUrls';
import { buildNewEditionUrl } from '@/lib/urls/buildEventUrls';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { HeaderAction, HeaderTab } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import ConventionContactFacts from '@/modules/cons/components/ConventionContactFacts/ConventionContactFacts';
import ConventionContacts from '@/modules/cons/components/ConventionContacts/ConventionContacts';
import ConventionContactSheet, { buildContactActions, formatContactLine } from '@/modules/cons/components/ConventionContactSheet/ConventionContactSheet';
import ConventionDialog from '@/modules/cons/components/ConventionDialog/ConventionDialog';
import type { ConsEditor, ConventionDraft } from '@/modules/cons/components/ConventionDialog/ConventionDialog';
import ConventionDocuments from '@/modules/cons/components/ConventionDocuments/ConventionDocuments';
import ConventionEditions from '@/modules/cons/components/ConventionEditions/ConventionEditions';
import ConventionMail from '@/modules/cons/components/ConventionMail/ConventionMail';
import ConventionMore from '@/modules/cons/components/ConventionMore/ConventionMore';
import type { ConventionMoreItem } from '@/modules/cons/components/ConventionMore/ConventionMore';
import ConventionOverview from '@/modules/cons/components/ConventionOverview/ConventionOverview';
import ConventionPractical from '@/modules/cons/components/ConventionPractical/ConventionPractical';
import type { PracticalPart } from '@/modules/cons/components/ConventionPractical/ConventionPractical';
import ConventionPracticalEditor from '@/modules/cons/components/ConventionPracticalEditor/ConventionPracticalEditor';
import type { PracticalDraft } from '@/modules/cons/components/ConventionPracticalEditor/ConventionPracticalEditor';
import DeleteConventionDialog from '@/modules/cons/components/DeleteConventionDialog/DeleteConventionDialog';
import type { ConventionContact, LoadedConvention } from '@/modules/cons/data/conventions';
import { conventionQuery, loadConsEditors, useChangeConvention, useRemoveConvention } from '@/modules/cons/data/conventions';
import type { LoadedPracticalPart } from '@/modules/cons/data/practicalParts';
import { useSaveConventionPractical } from '@/modules/cons/data/practicalParts';
import { CONVENTION_ACTIVITIES, formatConventionActivities, getConventionActivities } from '@/modules/cons/lib/conventionActivities';
import { formatEditionsPerYear } from '@/modules/cons/lib/formatEditionsPerYear';
import { formatPracticalChange } from '@/modules/cons/lib/formatPracticalChange';
import { STAFF_TAG } from '@/modules/cons/lib/staffTag';

// The tabs that &deel= can name; without one the page shows "Overzicht". "Mail" comes after them for who may change
// Cons only, because it shows who wrote to DAC, and "Meer" on a phone only.
const PARTS: ConventionPart[] = ['contacten', 'praktisch', 'documenten', 'edities'];

// What the convention's header needs besides the convention.
type ConventionHeaderContext = {
	part: ConventionPart;
	// Shows the tab "Mail": who wrote to DAC is contact data, which only whoever may change Cons sees.
	canEdit: boolean;
	// Whether the screen is a phone's, which has room for four tabs.
	isPhone: boolean;
	// Shows "Nieuwe editie": the edition is a con under Evenementen, so it also takes edit access to Evenementen.
	canCreateEdition: boolean;
	onEdit: () => void;
};

// The header's buttons: "Aanpassen", and for whoever may also change Evenementen
// "Nieuwe editie" as the main button, with "Aanpassen" stepping back beside it. The header shows them only to whoever
// may change Cons.
const buildConventionActions = (loaded: LoadedConvention, {
	canCreateEdition,
	onEdit,
}: ConventionHeaderContext): HeaderAction[] => {
	const editAction: HeaderAction = {
		value: 'Aanpassen',
		icon: 'edit',
		onClick: onEdit,
	};

	if (!canCreateEdition) {
		return [editAction];
	}

	return [
		{
			...editAction,
			variant: 'outline',
		},
		{
			value: 'Nieuwe editie',
			icon: 'calendar-plus',
			url: buildNewEditionUrl({ conventionId: loaded.convention.id }),
		},
	];
};

// The parts after the first three tabs: the documents, the editions and, for whoever may change Cons, the mail, each with
// how many there are. From the tablet up they are tabs too; a phone lists them under "Meer".
const buildMoreItems = (loaded: LoadedConvention, canEdit: boolean): ConventionMoreItem[] => {
	const { id } = loaded.convention;
	const items: ConventionMoreItem[] = [
		{
			label: 'Documenten',
			url: buildConventionUrl(id, 'documenten'),
			count: loaded.documents.length || undefined,
			icon: 'folder',
			sub: 'Per editie; de plattegrond en de handleiding',
		},
		{
			label: 'Edities',
			url: buildConventionUrl(id, 'edities'),
			count: loaded.editions.length || undefined,
			icon: 'layers',
			sub: 'Elke editie met stand, staff en kosten',
		},
	];

	if (canEdit) {
		items.push({
			label: 'Mail',
			url: buildConventionUrl(id, 'mail'),
			count: loaded.mail.length || undefined,
			icon: 'mail',
			sub: 'Van de adressen van de con',
		});
	}

	return items;
};

// The tabs: "Overzicht", "Contacten" with the number of people at the con, "Praktisch", and the other parts, which on a
// phone are behind one tab, "Meer".
const buildConventionTabs = (loaded: LoadedConvention, {
	canEdit,
	isPhone,
}: ConventionHeaderContext): HeaderTab[] => {
	const { id } = loaded.convention;
	const tabs: HeaderTab[] = [
		{
			label: 'Overzicht',
			url: buildConventionUrl(id),
		},
		{
			label: 'Contacten',
			url: buildConventionUrl(id, 'contacten'),
			count: loaded.people.length || undefined,
		},
		{
			label: 'Praktisch',
			url: buildConventionUrl(id, 'praktisch'),
		},
	];

	if (isPhone) {
		return [
			...tabs,
			{
				label: 'Meer',
				url: buildConventionUrl(id, 'meer'),
			},
		];
	}

	return [...tabs, ...buildMoreItems(loaded, canEdit)];
};

// The header: "Conventie" until the convention has loaded, or when it does not exist; then its short name and name,
// what DAC does there as tags, where it is, how often it comes back and its site, its buttons and its tabs. On a phone
// "Meer" is the tab marked on every part under it.
const getConventionHeader = (loaded: LoadedConvention | undefined, context: ConventionHeaderContext): DashboardPageHeader => {
	if (!loaded) {
		return { title: 'Conventie' };
	}

	const { convention } = loaded;
	const tabs = buildConventionTabs(loaded, context);
	const partUrl = buildConventionUrl(convention.id, context.part);
	const hasTab = tabs.some((tab) => tab.url === partUrl);
	const phoneFacts: MetaItem[] = [{ text: `${formatConventionActivities(getConventionActivities(convention))} · ${convention.place}` }];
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
		currentPath: hasTab ? partUrl : buildConventionUrl(convention.id, 'meer'),
		title: convention.name,
		letterMark: {
			value: convention.short_name,
			tone: convention.colour,
			src: loaded.logoUrl,
		},
		facts: context.isPhone ? phoneFacts : facts,
		actions: buildConventionActions(loaded, context),
		tabs,
	};
};

// The header on a phone of someone at the con, whose details are the page there: their letters and name, what they do
// and for whom, the way back to "Contacten", and "Bellen" with "Mailen" beside it.
const getContactHeader = (contact: ConventionContact, { convention }: LoadedConvention): DashboardPageHeader => ({
	currentPath: buildConventionUrl(convention.id, 'contacten'),
	title: contact.name,
	crumb: 'Contacten',
	parent: {
		value: convention.name,
		url: buildConventionUrl(convention.id, 'contacten'),
	},
	avatar: { name: contact.name },
	facts: [{ text: formatContactLine(contact) }],
	actions: buildContactActions(contact).map((action, index) => ({
		...action,
		mobilePlace: index === 0 ? 'bottom' : 'beside',
	})),
});

// The convention as "Aanpassen" starts: as it is saved.
const toConventionDraft = ({ convention, logoUrl }: LoadedConvention): ConventionDraft => ({
	name: convention.name,
	shortName: convention.short_name,
	colour: convention.colour,
	logo: convention.logo_path && logoUrl
		? {
			path: convention.logo_path,
			previewUrl: logoUrl,
		}
		: undefined,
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
	parts: practicalParts.map((part) => ({
		...part,
		key: String(part.id),
	})),
});

// The convention and who may keep its contact, as "Aanpassen" opened with them.
type ConventionEditing = {
	loaded: LoadedConvention;
	editors: ConsEditor[];
};

type PracticalTabProps = {
	// The convention with its place, address and the parts of its Praktisch.
	convention: LoadedConvention;
	// Shows "Aanpassen".
	canEdit: boolean;
	// Opens the form of Praktisch.
	onEdit: () => void;
};

// "Praktisch" as it is read: where the con is and each part with its icon, with "Aanpassen" for who may change Cons. On
// a phone the header already says where the con is, so there the line says that it holds for every edition, and who
// changed it last.
const PracticalTab = ({
	convention,
	canEdit,
	onEdit,
}: PracticalTabProps) => {
	const { own } = useDashboard();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const { place, address } = convention.convention;
	const lastChange = convention.practicalLastChange && formatPracticalChange(convention.practicalLastChange, own.id);
	const phoneText = ['Hetzelfde voor elke editie', lastChange].filter(Boolean).join(' · ');

	return (
		<>
			<ConventionPractical
				icon="map-pin"
				title={isPhone ? undefined : place}
				text={isPhone ? phoneText : address ?? undefined}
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
	const isPhone = useMediaQuery(PHONE_QUERY);
	const parts: ConventionPart[] = [...PARTS];

	if (canEdit) {
		parts.push('mail');
	}

	// From the tablet up "Meer" does not exist: its address then shows "Overzicht".
	if (isPhone) {
		parts.push('meer');
	}

	const part: ConventionPart = parts.find((name) => name === searchParams.get('deel')) ?? 'overzicht';
	const openContactId = Number(searchParams.get('contact'));
	const convention = useQuery(conventionQuery(conventionId));
	// The person at the con opened over the tab; none when the address names nobody, or someone who was removed.
	const openContact = convention.data?.people.find((person) => person.id === openContactId);
	const change = useChangeConvention();
	const remove = useRemoveConvention();
	const savePractical = useSaveConventionPractical();
	// What "Aanpassen" opened with: the convention as it was then, so a save compares with what the dialog shows, and the
	// members "Bij DAC" offers. The dialog is open while it is here.
	const [editing, setEditing] = useState<ConventionEditing>();
	const [isDeleteOpen, setIsDeleteOpen] = useState(false);
	const [isPracticalEditing, setIsPracticalEditing] = useState(false);
	// What was typed in Praktisch's form; none until something is, so the form shows Praktisch as it is saved.
	const [practicalDraft, setPracticalDraft] = useState<PracticalDraft>();
	const practicalForm = useRef<HTMLFormElement>(null);

	const handleEdit = async () => {
		if (!convention.data) {
			return;
		}

		try {
			setEditing({
				loaded: convention.data,
				editors: await loadConsEditors(),
			});
		} catch {
			notify({
				type: 'error',
				title: 'Niet geladen wie het contact kan houden. Probeer het opnieuw.',
			});
		}
	};

	const handleChange = ({ loaded }: ConventionEditing, draft: ConventionDraft) => change.mutate({
		convention: loaded.convention,
		draft,
	}, {
		onSuccess: () => setEditing(undefined),
	});

	const handleDeleteOpen = () => {
		setEditing(undefined);
		setIsDeleteOpen(true);
	};

	const handleRemove = (loaded: LoadedConvention) => remove.mutate(loaded.convention, {
		onSuccess: () => router.push(CONS_URL),
	});

	const stopPracticalEditing = () => {
		setPracticalDraft(undefined);
		setIsPracticalEditing(false);
	};

	// While it saves, Enter in a field saves nothing more.
	const handleSavePractical = (loaded: LoadedConvention) => {
		if (savePractical.isPending) {
			return;
		}

		savePractical.mutate({
			conventionId,
			draft: practicalDraft ?? toPracticalDraft(loaded),
		}, {
			onSuccess: stopPracticalEditing,
		});
	};

	// The header's buttons while Praktisch is changed, below the desktop width only: on a computer the form has its own.
	// "Opslaan" submits the form, which first checks that every part has a title.
	const practicalActions: HeaderAction[] = [
		{
			value: 'Annuleren',
			variant: 'outline',
			mobilePlace: 'beside',
			isMobileOnly: true,
			onClick: stopPracticalEditing,
		},
		{
			value: 'Opslaan',
			isMobileOnly: true,
			isPending: savePractical.isPending,
			onClick: () => practicalForm.current?.requestSubmit(),
		},
	];

	// On a phone someone at the con is a page of their own, in place of the tab they were opened from.
	if (isPhone && openContact && convention.data) {
		return (
			<DashboardPage {...getContactHeader(openContact, convention.data)}>
				<Card variant="filled">
					<ConventionContactFacts contact={openContact} />
				</Card>
			</DashboardPage>
		);
	}

	const header = getConventionHeader(convention.data ?? undefined, {
		part,
		canEdit,
		isPhone,
		canCreateEdition: hasEditAccess(modules, 'events'),
		onEdit: handleEdit,
	});

	return (
		<DashboardPage
			{...header}
			actions={part === 'praktisch' && isPracticalEditing ? practicalActions : header.actions}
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
							ref={practicalForm}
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

					{part === 'meer' && <ConventionMore items={buildMoreItems(loaded, canEdit)} />}

					{openContact && (
						<ConventionContactSheet
							contact={openContact}
							onClose={() => router.replace(buildConventionUrl(conventionId, part), { scroll: false })}
						/>
					)}

					{editing && (
						<ConventionDialog
							convention={toConventionDraft(editing.loaded)}
							editors={editing.editors}
							isPending={change.isPending}
							onClose={() => setEditing(undefined)}
							onConfirm={(draft) => handleChange(editing, draft)}
							onDelete={handleDeleteOpen}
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

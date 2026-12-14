'use client';

// PlanEventPage is "Evenementen › Nieuw evenement" and "Aanpassen", at /dashboard/evenementen/plannen/ (?id= to change
// one, ?kopie= to start from a copy, ?conventie= for a new con of that convention): the event form, with beside it how
// the event will look on the site and what is still needed to publish. Only the event team gets here; the database
// refuses anyone else.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { EMPTY_CON_DRAFT, EMPTY_EVENT_DRAFT, EVENT_AGES, eventDraftQuery, useSaveEventDraft } from '@/data/events/eventDraft';
import type { EventDraft } from '@/data/events/eventDraft';
import { countEventList, useDeleteEvent } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { buildEventPageUrl, DRAFT_EVENTS_URL, EVENTS_URL } from '@/lib/events/buildEventUrls';
import { EVENT_KIND_LABELS } from '@/lib/events/eventKinds';
import { parseDutchDateTime } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import Alert from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Divider from '@/materials/basics/Divider/Divider';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import ConventionPicker from '@/materials/dashboard/cons/ConventionPicker/ConventionPicker';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import ConPlanning, { getConDates } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import type { ConDraft } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import DeleteEventDialog from '@/materials/dashboard/events/DeleteEventDialog/DeleteEventDialog';
import EventPhotoField from '@/materials/dashboard/events/EventPhotoField/EventPhotoField';
import EventPreview from '@/materials/dashboard/events/EventPreview/EventPreview';
import type { MissingEventFields } from '@/materials/dashboard/events/EventPreview/EventPreview';
import PublishEventDialog from '@/materials/dashboard/events/PublishEventDialog/PublishEventDialog';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import NumberField from '@/materials/forms/NumberField/NumberField';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Enums } from '@/types/database.types';

const EVENT_KINDS = [
	{
		value: 'online',
		label: EVENT_KIND_LABELS.online,
		description: 'In Discord',
		icon: 'tv' as const,
	},
	{
		value: 'meetup',
		label: EVENT_KIND_LABELS.meetup,
		description: 'Ergens in het land',
		icon: 'users' as const,
	},
	{
		value: 'con',
		label: EVENT_KIND_LABELS.con,
		description: 'Een stand, meer dagen',
		icon: 'ticket' as const,
	},
];

// "Als het vol is": what happens to a sign-up once every spot is taken.
const WHEN_FULL_CHOICES = [
	{
		value: 'waitlist',
		label: 'Wachtlijst',
	},
	{
		value: 'closed',
		label: 'Aanmelden sluit',
	},
];

// "Bijdrage": free, or a contribution: how to pay under "Wat en hoe", and the price visitors see under "Bedrag".
const CONTRIBUTIONS = [
	{
		value: 'free',
		label: 'Gratis',
	},
	{
		value: 'contribution',
		label: 'Een bijdrage',
	},
];

// "Leeftijd": the ages to pick, then "Ouder" to type one in.
const AGE_CHOICES = [
	...EVENT_AGES.map((age) => ({
		value: String(age),
		label: `${age}+`,
	})),
	{
		value: 'other',
		label: 'Ouder',
	},
];

// The age typed in under "Ouder" starts one year above the oldest age to pick.
const OTHER_AGE_MIN = Math.max(...EVENT_AGES) + 1;

const REPEATS = [
	{
		value: 'once',
		label: 'Niet · één keer',
	},
	{
		value: 'weekly',
		label: 'Elke week',
	},
];

// What still has to be filled in before the event can be published: when and where, and for a meetup or a con the
// photo (it is the first thing people see in the agenda). An online event without a photo shows Amelia.
const findMissingFields = (draft: EventDraft): MissingEventFields => ({
	whenAndWhere: !draft.name.trim() || !draft.date || !draft.startTime || !draft.place.trim(),
	photo: draft.kind !== 'online' && !draft.photo,
});

// The form of a new event before anything is typed: a con of one convention when its address names that convention
// (?conventie=), else the empty form.
const buildNewEventForm = (conventionId: number | undefined) => {
	if (!conventionId) {
		return {
			draft: EMPTY_EVENT_DRAFT,
			conDraft: EMPTY_CON_DRAFT,
		};
	}

	return {
		draft: {
			...EMPTY_EVENT_DRAFT,
			kind: 'con' as const,
		},
		conDraft: {
			...EMPTY_CON_DRAFT,
			conventionId,
		},
	};
};

// The header: "Nieuw evenement", or the event's name with its step. Changing a published event is a step under its page,
// so the header shows "Aanpassen" under it.
const getPlanHeader = (existing: LoadedEvent | undefined): DashboardPageHeader => {
	if (!existing) {
		return { title: 'Nieuw evenement' };
	}

	if (existing.event.status !== 'published') {
		return {
			title: existing.event.name,
			tag: { value: 'Concept' },
		};
	}

	const eventUrl = buildEventPageUrl(existing.event.id);

	return {
		currentPath: eventUrl,
		title: existing.event.name,
		parent: {
			value: existing.event.name,
			url: eventUrl,
		},
		crumb: 'Aanpassen',
		tag: {
			value: 'Live',
			tone: 'good',
		},
	};
};

// When the event starts and ends, from the form. A con ends on its last day.
const buildDraftTimes = (draft: EventDraft) => {
	const startsAt = parseDutchDateTime(`${draft.date}T${draft.startTime}`);
	const endsAt = draft.endTime ? parseDutchDateTime(`${(draft.kind === 'con' && draft.lastDate) || draft.date}T${draft.endTime}`) : undefined;

	return {
		startsAt,
		endsAt,
	};
};

// Why the form cannot be saved with this status yet, as the toast says it; undefined when it can. A draft needs a name,
// a date and a time; publishing also needs the place and, for a meetup or a con, the photo. `draft` is what was typed,
// `effectiveDraft` the same with a con's dates taken from its days.
const findDraftProblem = (draft: EventDraft, effectiveDraft: EventDraft, status: Enums<'event_status'>): string | undefined => {
	const missing = findMissingFields(effectiveDraft);

	if (missing.whenAndWhere && (status === 'published' || !draft.name.trim() || !effectiveDraft.date || !effectiveDraft.startTime)) {
		if (draft.kind === 'con') {
			return 'Vul eerst de naam, de plek en minstens één dag in.';
		}

		if (status === 'published') {
			return 'Vul eerst de naam, de datum, de tijd en de plek in.';
		}

		return 'Vul eerst de naam, de datum en de tijd in.';
	}

	if (status === 'published' && missing.photo) {
		return 'Kies eerst een foto.';
	}

	const { startsAt, endsAt } = buildDraftTimes(effectiveDraft);

	if (endsAt && endsAt <= startsAt) {
		return 'Het einde moet na het begin liggen.';
	}

	return undefined;
};

// The header's buttons. A published event is saved as it is, or the change is cancelled; a new event or a draft is saved
// as a draft or published, which asks first and needs what the checklist names. While a save runs (savingStatus), the
// button that saves shows a spinner and the others are off.
const buildPlanActions = (
	existing: LoadedEvent | undefined,
	savingStatus: Enums<'event_status'> | undefined,
	isMissingSomething: boolean,
	onSave: (status: Enums<'event_status'>) => void,
	onPublishOpen: () => void,
): HeaderAction[] => {
	if (existing?.event.status === 'published') {
		return [
			{
				value: 'Annuleren',
				variant: 'outline',
				icon: 'close',
				url: buildEventPageUrl(existing.event.id),
			},
			{
				value: 'Opslaan',
				icon: 'check',
				isPending: savingStatus !== undefined,
				onClick: () => onSave('published'),
			},
		];
	}

	return [
		{
			// A new event is saved "als concept"; a draft that exists already is simply saved.
			value: existing ? 'Opslaan' : 'Opslaan als concept',
			variant: 'outline',
			icon: 'file',
			disabled: savingStatus === 'published',
			isPending: savingStatus === 'concept',
			onClick: () => onSave('concept'),
		},
		{
			value: 'Publiceren',
			icon: 'globe',
			disabled: savingStatus !== undefined || isMissingSomething,
			onClick: onPublishOpen,
		},
	];
};

type EventSectionProps = {
	// The form as it is filled in now.
	draft: EventDraft;
	// Called with what changed.
	onChange: (change: Partial<EventDraft>) => void;
};

type EventKindSectionProps = EventSectionProps & {
	// Whether the event exists already: then its kind is fixed.
	isExisting: boolean;
};

// "Soort": online, a meetup or a con, chosen once; after that it is fixed.
const EventKindSection = ({
	draft,
	isExisting,
	onChange,
}: EventKindSectionProps) => (
	<section className="plan-event-section">
		<Title
			value="Soort"
			size={4}
			element="h2"
		/>
		{isExisting && (
			<ListItem
				title={EVENT_KIND_LABELS[draft.kind]}
				sub="Ligt vast nadat het evenement gemaakt is. Iets anders nodig? Maak een nieuw evenement."
				icon="lock"
			/>
		)}
		{!isExisting && (
			<RadioGroup
				variant="card"
				columns={3}
				ariaLabel="Soort"
				items={EVENT_KINDS}
				value={draft.kind}
				onValueChange={(kind) => onChange({ kind: kind as Enums<'event_kind'> })}
			/>
		)}
	</section>
);

// "Wat het is": the name, the short description for lists and the description for the event's page.
const EventAboutSection = ({
	draft,
	onChange,
}: EventSectionProps) => (
	<section className="plan-event-section">
		<Title
			value="Wat het is"
			size={4}
			element="h2"
		/>
		<Field label="Naam">
			<TextInput
				required
				maxLength={100}
				value={draft.name}
				onChange={(change) => onChange({ name: change.target.value })}
			/>
		</Field>
		<Field
			label="Korte beschrijving"
			description="In de agenda, in lijsten en op Start. Hooguit 120 tekens."
		>
			<TextInput
				maxLength={120}
				value={draft.shortDescription}
				onChange={(change) => onChange({ shortDescription: change.target.value })}
			/>
		</Field>
		<Field
			label="Beschrijving"
			description="Op de eventpagina."
		>
			<TextArea
				rows={4}
				maxLength={4000}
				value={draft.description}
				onChange={(change) => onChange({ description: change.target.value })}
			/>
		</Field>
	</section>
);

// "Wanneer en waar": for a meetup or online the date and times, the place, the address after signing up and whether it
// repeats. A con takes its dates from its days, so it has only the place and the address here.
const EventWhenWhereSection = ({
	draft,
	onChange,
}: EventSectionProps) => (
	<section className="plan-event-section">
		<Title
			value="Wanneer en waar"
			size={4}
			element="h2"
		/>
		{draft.kind !== 'con' && (
			<>
				<Field label="Datum">
					<TextInput
						type="date"
						required
						value={draft.date}
						onChange={(change) => onChange({ date: change.target.value })}
					/>
				</Field>
				<FieldRow>
					<Field label="Begint om">
						<TextInput
							type="time"
							icon="clock"
							required
							value={draft.startTime}
							onChange={(change) => onChange({ startTime: change.target.value })}
						/>
					</Field>
					<Field label="Tot">
						<TextInput
							type="time"
							icon="clock"
							value={draft.endTime}
							onChange={(change) => onChange({ endTime: change.target.value })}
						/>
					</Field>
				</FieldRow>
			</>
		)}
		<Field
			label="Plek"
			description={draft.kind === 'online' ? 'Het kanaal, zoals Discord #bioscoop.' : 'Wat iedereen ziet, zoals Den Haag of Pathé Leiden.'}
		>
			<TextInput
				icon="map-pin"
				maxLength={200}
				value={draft.place}
				onChange={(change) => onChange({ place: change.target.value })}
			/>
		</Field>
		{draft.kind !== 'online' && (
			<Switch
				label="Het adres pas na aanmelden"
				description="Wie nog niet is aangemeld, ziet alleen de plek"
				checked={draft.hasPrivateAddress}
				onCheckedChange={(hasPrivateAddress) => onChange({ hasPrivateAddress })}
			/>
		)}
		{draft.kind !== 'online' && draft.hasPrivateAddress && (
			<Field
				label="Adres"
				description="Alleen voor wie een plek heeft, en voor het event-team."
			>
				<TextInput
					maxLength={200}
					value={draft.address}
					onChange={(change) => onChange({ address: change.target.value })}
				/>
			</Field>
		)}
		{draft.kind !== 'con' && (
			<Field label="Herhalen">
				<Select
					items={REPEATS}
					value={draft.isWeekly ? 'weekly' : 'once'}
					onValueChange={(value) => onChange({ isWeekly: value === 'weekly' })}
				/>
			</Field>
		)}
	</section>
);

// "Aanmelden" for a meetup or online: the limit, what happens when it is full, and the contribution with its amount.
const EventSignUpSection = ({
	draft,
	onChange,
}: EventSectionProps) => {
	let limitDescription = 'Uit: iedereen kan zich aanmelden';

	if (draft.hasLimit) {
		const spots = draft.limit === null ? 'Plekken' : `${draft.limit} plekken`;

		limitDescription = draft.hasWaitlist ? `${spots}, daarna een wachtlijst` : `${spots}, daarna sluit het aanmelden`;
	}

	return (
		<section className="plan-event-section">
			<Title
				value="Aanmelden"
				size={4}
				element="h2"
			/>
			<Switch
				label="Een limiet op het aantal plekken"
				description={limitDescription}
				checked={draft.hasLimit}
				onCheckedChange={(hasLimit) => onChange({ hasLimit })}
			/>
			{draft.hasLimit && (
				<FieldRow>
					<Field label="Plekken">
						<NumberField
							min={1}
							max={10000}
							value={draft.limit}
							onValueChange={(limit) => onChange({ limit })}
						/>
					</Field>
					<Field label="Als het vol is">
						<Select
							items={WHEN_FULL_CHOICES}
							value={draft.hasWaitlist ? 'waitlist' : 'closed'}
							onValueChange={(value) => onChange({ hasWaitlist: value === 'waitlist' })}
						/>
					</Field>
				</FieldRow>
			)}
			<Field label="Bijdrage">
				<SegmentedControl
					items={CONTRIBUTIONS}
					value={draft.hasContribution ? 'contribution' : 'free'}
					ariaLabel="Bijdrage"
					onValueChange={(value) => onChange({ hasContribution: value === 'contribution' })}
				/>
			</Field>
			{draft.hasContribution && (
				<FieldRow>
					<Field
						label="Wat en hoe"
						description="Hoe je betaalt, zoals aan de deur of via Tikkie. Zonder bedrag ook wat het kost."
					>
						<TextInput
							maxLength={200}
							placeholder="aan de deur"
							value={draft.contribution}
							onChange={(change) => onChange({ contribution: change.target.value })}
						/>
					</Field>
					<Field
						label="Bedrag"
						description="Wat een bezoeker betaalt. Leeg als het geen vast bedrag is."
					>
						<NumberField
							isMoney
							min={0}
							value={draft.contributionEuros}
							onValueChange={(contributionEuros) => onChange({ contributionEuros })}
						/>
					</Field>
				</FieldRow>
			)}
		</section>
	);
};

// "Goed om te weten" (not required): what visitors bring, and from which age they may come. An event is for everyone
// (16+) unless an older age is picked, or typed in under "Ouder".
const EventGoodToKnowSection = ({
	draft,
	onChange,
}: EventSectionProps) => {
	const handleAgeChange = (value: string) => {
		if (value !== 'other') {
			onChange({
				isOtherAge: false,
				minimumAge: Number(value),
			});
			return;
		}

		// Pressing "Ouder" again keeps the age typed in.
		if (!draft.isOtherAge) {
			onChange({
				isOtherAge: true,
				minimumAge: OTHER_AGE_MIN,
			});
		}
	};

	return (
		<section className="plan-event-section">
			<h2 className="title is-h4">
				Goed om te weten
				<span className="body is-caption plan-event-optional">Niet verplicht</span>
			</h2>
			<Field
				label="Meenemen"
				description="Wat bezoekers zelf meenemen."
			>
				<TextInput
					maxLength={200}
					placeholder="Een spel als je wilt; er zijn er genoeg"
					value={draft.bringAlong}
					onChange={(change) => onChange({ bringAlong: change.target.value })}
				/>
			</Field>
			<Field
				label="Leeftijd"
				description="Iedereen bij DAC is 16+. Een hogere leeftijd staat op de eventpagina."
			>
				<SegmentedControl
					items={AGE_CHOICES}
					value={draft.isOtherAge ? 'other' : String(draft.minimumAge)}
					ariaLabel="Leeftijd"
					onValueChange={handleAgeChange}
				/>
			</Field>
			{draft.isOtherAge && (
				<Field label="Vanaf welke leeftijd">
					<NumberField
						min={OTHER_AGE_MIN}
						max={99}
						value={draft.minimumAge}
						onValueChange={(minimumAge) => onChange({ minimumAge })}
					/>
				</Field>
			)}
		</section>
	);
};

type DeleteEventSectionProps = {
	// How many are on the event's list, who hear that it is deleted.
	listCount: number;
	// Called by "Verwijderen": opens the question first.
	onDelete: () => void;
};

// "Evenement verwijderen" at the bottom of the form of an event that exists: what deleting does, and the button.
const DeleteEventSection = ({
	listCount,
	onDelete,
}: DeleteEventSectionProps) => {
	// The event leaves the site, and whoever signed up gets a notification.
	const whoIsTold = listCount === 1 ? 'De aanmelding krijgt een melding.' : `De ${listCount} aanmeldingen krijgen een melding.`;
	const deleteText = listCount > 0
		? `Het verdwijnt van de site en uit de agenda. ${whoIsTold}`
		: 'Het verdwijnt van de site en uit de agenda.';

	return (
		<section className="plan-event-section is-delete">
			<div>
				<Title
					value="Evenement verwijderen"
					size={4}
					element="h2"
				/>
				<p className="body is-small">{deleteText}</p>
			</div>
			<Button
				variant="danger"
				value="Verwijderen"
				icon="trash"
				onClick={onDelete}
			/>
		</section>
	);
};

type PlanEventFormProps = {
	// The form as it is filled in now.
	draft: EventDraft;
	// A con's part of the form.
	conDraft: ConDraft;
	// The event being changed. Defaults to none: a new event or a copy.
	existing?: LoadedEvent;
	// Called with what changed in the form.
	onChange: (change: Partial<EventDraft>) => void;
	// Called with a con's whole part after it changed.
	onConDraftChange: (conDraft: ConDraft) => void;
	// Called by "Verwijderen".
	onDelete: () => void;
};

// The form itself, in one card: its sections one under the other, for a con its convention and its own part instead of
// "Aanmelden", and for an event that exists "Evenement verwijderen" at the bottom.
const PlanEventForm = ({
	draft,
	conDraft,
	existing,
	onChange,
	onConDraftChange,
	onDelete,
}: PlanEventFormProps) => (
	<Card variant="outline">
		<EventKindSection
			draft={draft}
			isExisting={existing !== undefined}
			onChange={onChange}
		/>

		{draft.kind === 'con' && (
			<>
				<Divider />
				<section className="plan-event-section">
					<Title
						value="Conventie"
						size={4}
						element="h2"
					/>
					<ConventionPicker
						value={conDraft.conventionId}
						onValueChange={(conventionId) => onConDraftChange({
							...conDraft,
							conventionId,
						})}
					/>
				</section>
			</>
		)}

		<Divider />

		<section className="plan-event-section">
			<Title
				value="Foto"
				size={4}
				element="h2"
			/>
			<EventPhotoField
				photo={draft.photo}
				onChange={(photo) => onChange({ photo })}
			/>
		</section>

		<Divider />

		<EventAboutSection
			draft={draft}
			onChange={onChange}
		/>

		<Divider />

		<EventWhenWhereSection
			draft={draft}
			onChange={onChange}
		/>

		{draft.kind === 'con' && (
			<>
				<Divider />
				<ConPlanning
					value={conDraft}
					onValueChange={onConDraftChange}
				/>
			</>
		)}

		{draft.kind !== 'con' && (
			<>
				<Divider />
				<EventSignUpSection
					draft={draft}
					onChange={onChange}
				/>
			</>
		)}

		<Divider />

		<EventGoodToKnowSection
			draft={draft}
			onChange={onChange}
		/>

		{existing && (
			<>
				<Divider />
				<DeleteEventSection
					listCount={countEventList(existing)}
					onDelete={onDelete}
				/>
			</>
		)}
	</Card>
);

const PlanEventPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const editId = Number(searchParams.get('id')) || undefined;
	const copyId = Number(searchParams.get('kopie')) || undefined;
	const newForm = buildNewEventForm(Number(searchParams.get('conventie')) || undefined);
	const { modules, own, setMenuPath } = useDashboard();
	const canEdit = hasEditAccess(modules, 'events');
	const deleteEvent = useDeleteEvent();
	const save = useSaveEventDraft();
	const plan = useQuery({
		...eventDraftQuery(editId ?? copyId, own.id),
		// Only the event team plans events: for anyone else the page counts as missing.
		select: (start) => (canEdit ? start : null),
		// Once the event is being deleted, the form is not loaded again: it would come back missing just before the page
		// moves on to "Overzicht".
		enabled: deleteEvent.isIdle || deleteEvent.isError,
	});
	// What the team typed, over the event the form starts from: undefined until they change something.
	const [changedDraft, setChangedDraft] = useState<EventDraft>();
	const [changedConDraft, setChangedConDraft] = useState<ConDraft>();
	const [isPublishOpen, setIsPublishOpen] = useState(false);
	const [isDeleteOpen, setIsDeleteOpen] = useState(false);
	const start = plan.data ?? undefined;
	const source = start?.source;
	// Until something is typed the form shows the event it starts from, or for a new event its new form; until the event
	// has loaded the header shows no buttons.
	const draft = changedDraft ?? (start?.source ? start.draft : newForm.draft);
	const conDraft = changedConDraft ?? source?.conDraft ?? newForm.conDraft;
	// What is being saved, from the save until the browser has moved on to the event or to "Concepten".
	const savingStatus = save.isPending || save.isSuccess ? save.variables?.status : undefined;

	// Every change goes into the draft, over what the form shows now.
	const updateDraft = (change: Partial<EventDraft>) => setChangedDraft((current) => ({
		...(current ?? draft),
		...change,
	}));

	// A con takes its dates and times from its days: the first opening and the last closing.
	const effectiveDraft: EventDraft = draft.kind === 'con'
		? {
			...draft,
			...getConDates(conDraft),
		}
		: draft;

	const existing = editId ? source?.loaded : undefined;
	const listCount = existing ? countEventList(existing) : 0;
	const missing = findMissingFields(effectiveDraft);
	const isPublished = existing?.event.status === 'published';
	// The address of the event's own page, once it is published. Changing a published event is a step under that page.
	const publishedUrl = isPublished ? buildEventPageUrl(existing.event.id) : undefined;

	// This page's address puts it under "Concepten", which is right for a new event and a draft. A published event is
	// changed from its own page, so the menu marks "Overzicht", as on that page.
	useEffect(() => {
		if (publishedUrl) {
			setMenuPath(publishedUrl);
		}
	}, [publishedUrl, setMenuPath]);

	// Saves the form as a draft or published, then goes to "Concepten" or to the event's page.
	const handleSave = (status: Enums<'event_status'>) => {
		const problem = findDraftProblem(draft, effectiveDraft, status);

		if (problem) {
			notify({
				title: problem,
				type: 'error',
			});
			return;
		}

		const { startsAt, endsAt } = buildDraftTimes(effectiveDraft);

		save.mutate({
			status,
			draft,
			conDraft,
			startsAt,
			endsAt,
			source,
			isCopy: copyId !== undefined,
		}, {
			onSuccess: (eventId) => {
				setIsPublishOpen(false);
				router.push(status === 'concept' ? DRAFT_EVENTS_URL : buildEventPageUrl(eventId));
			},
		});
	};

	// The delete dialog opens only for an event that exists; once it is gone, the form goes to "Overzicht".
	const handleDelete = (message?: string) => {
		if (!existing) {
			return;
		}

		deleteEvent.mutate({
			loaded: existing,
			message,
		}, { onSuccess: () => router.push(EVENTS_URL) });
	};

	return (
		<div className="plan-event">
			<DashboardPage
				{...getPlanHeader(existing)}
				actions={start && buildPlanActions(existing, savingStatus, missing.whenAndWhere || missing.photo, handleSave, () => setIsPublishOpen(true))}
				query={plan}
				failedText="Het evenement is niet geladen."
				missing={{
					size: 'page',
					title: 'Deze pagina bestaat niet',
					text: 'Amelia heeft overal gezocht, maar hier is niets. Mis je iets? Vraag het in #staff.',
					action: {
						value: 'Naar het overzicht',
						url: EVENTS_URL,
					},
				}}
			>
				{() => (
					<>
						{isPublished && listCount > 0 && (
							<Alert
								variant="info"
								value={`Verander je de datum, de tijd of de plek, dan ${listCount === 1 ? 'krijgt de aanmelding' : `krijgen de ${listCount} aanmeldingen`} een melding.`}
							/>
						)}

						<Columns>
							<Column
								span={{
									default: 12,
									desktop: 7,
								}}
								className="plan-event-form"
							>
								<PlanEventForm
									draft={draft}
									conDraft={conDraft}
									existing={existing}
									onChange={updateDraft}
									onConDraftChange={setChangedConDraft}
									onDelete={() => setIsDeleteOpen(true)}
								/>
							</Column>

							<Column
								span={{
									default: 12,
									desktop: 5,
								}}
								className="plan-event-preview"
							>
								<EventPreview
									draft={effectiveDraft}
									conDraft={conDraft}
									isPublished={isPublished}
									missing={missing}
								/>
							</Column>
						</Columns>

						<PublishEventDialog
							name={draft.name || 'Het evenement'}
							open={isPublishOpen}
							isPending={save.isPending}
							onClose={() => setIsPublishOpen(false)}
							onConfirm={() => handleSave('published')}
						/>

						<DeleteEventDialog
							event={isDeleteOpen ? existing : undefined}
							isPending={deleteEvent.isPending}
							onClose={() => setIsDeleteOpen(false)}
							onConfirm={handleDelete}
						/>
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default PlanEventPage;

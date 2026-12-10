'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useDeleteEvent } from '@/data/events/event';
import { EMPTY_EVENT_DRAFT, eventDraftQuery, useSaveEventDraft } from '@/data/events/eventDraft';
import type { EventDraft } from '@/data/events/eventDraft';
import { countEventList } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { EVENT_KIND_LABELS } from '@/lib/events/eventKinds';
import { formatDate, parseDutchDateTime } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import Alert from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Divider from '@/materials/basics/Divider/Divider';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { ConDraft } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import ConPlanning, { countBlocksInDay, getConDates, EMPTY_CON_DRAFT } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import DeleteEventDialog, { formatWhoIsTold } from '@/materials/dashboard/events/DeleteEventDialog/DeleteEventDialog';
import EventPreview from '@/materials/dashboard/events/EventPreview/EventPreview';
import PhotoField from '@/materials/dashboard/events/PhotoField/PhotoField';
import PublishDialog from '@/materials/dashboard/events/PublishDialog/PublishDialog';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Enums } from '@/types/database.types';

import '@/materials/dashboard/events/events.scss';
import './PlanEventPage.scss';

// "Evenementen › Nieuw evenement" and "Aanpassen", at /dashboard/evenementen/plannen/ (?id= to change one, ?kopie= to
// start from a copy): the event form, with beside it how the event will look on the site and what is still needed to
// publish. Only the event team gets here; the database refuses anyone else.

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

// "Bijdrage": free, or a contribution that is described under "Wat en hoe".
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
const findMissingFields = (draft: EventDraft) => ({
	whenAndWhere: !draft.name.trim() || !draft.date || !draft.startTime || !draft.place.trim(),
	photo: draft.kind !== 'online' && !draft.photo,
});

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

const PlanEventPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const editId = Number(searchParams.get('id')) || undefined;
	const copyId = Number(searchParams.get('kopie')) || undefined;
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
	// Until the event has loaded the form is empty; the header shows no buttons then.
	const draft = changedDraft ?? start?.draft ?? EMPTY_EVENT_DRAFT;
	const conDraft = changedConDraft ?? source?.conDraft ?? EMPTY_CON_DRAFT;
	// Once saved, the buttons stay off while the browser moves on to the event or to "Concepten".
	const isSaveStarted = save.isPending || save.isSuccess;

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
		if (missing.whenAndWhere && (status === 'published' || !draft.name.trim() || !effectiveDraft.date || !effectiveDraft.startTime)) {
			let missingTitle = 'Vul eerst de naam, de datum en de tijd in.';

			if (draft.kind === 'con') {
				missingTitle = 'Vul eerst de naam, de plek en minstens één dag in.';
			} else if (status === 'published') {
				missingTitle = 'Vul eerst de naam, de datum, de tijd en de plek in.';
			}

			notify({
				title: missingTitle,
				type: 'error',
			});
			return;
		}

		if (status === 'published' && missing.photo) {
			notify({
				title: 'Kies eerst een foto.',
				type: 'error',
			});
			return;
		}

		const startsAt = parseDutchDateTime(`${effectiveDraft.date}T${effectiveDraft.startTime}`);
		const endsAt = effectiveDraft.endTime ? parseDutchDateTime(`${(draft.kind === 'con' && effectiveDraft.lastDate) || effectiveDraft.date}T${effectiveDraft.endTime}`) : undefined;

		if (endsAt && endsAt <= startsAt) {
			notify({
				title: 'Het einde moet na het begin liggen.',
				type: 'error',
			});
			return;
		}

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
				router.push(status === 'concept' ? '/dashboard/evenementen/concepten/' : buildEventPageUrl(eventId));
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
		}, { onSuccess: () => router.push('/dashboard/evenementen/') });
	};

	const previewStart = effectiveDraft.date ? parseDutchDateTime(`${effectiveDraft.date}T${effectiveDraft.startTime || '00:00'}`) : undefined;
	const previewEnd = effectiveDraft.lastDate ? parseDutchDateTime(`${effectiveDraft.lastDate}T12:00`) : undefined;
	let limitDescription = 'Uit: iedereen kan zich aanmelden';

	if (draft.hasLimit) {
		const spots = draft.limit === null ? 'Plekken' : `${draft.limit} plekken`;

		limitDescription = draft.hasWaitlist ? `${spots}, daarna een wachtlijst` : `${spots}, daarna sluit het aanmelden`;
	}

	// What "Evenement verwijderen" says: the event leaves the site, and whoever signed up gets a notification.
	const deleteText = listCount > 0
		? `Het verdwijnt van de site en uit de agenda. ${formatWhoIsTold(listCount)}.`
		: 'Het verdwijnt van de site en uit de agenda.';

	// A new event is saved "als concept"; a draft that exists already is simply saved.
	const draftSaveLabel = existing ? 'Opslaan' : 'Opslaan als concept';
	const actions: HeaderAction[] = isPublished
		? [
			{
				value: 'Annuleren',
				variant: 'outline',
				icon: 'close',
				url: buildEventPageUrl(existing.event.id),
			},
			{
				value: 'Opslaan',
				icon: 'check',
				disabled: isSaveStarted,
				onClick: () => handleSave('published'),
			},
		]
		: [
			{
				value: draftSaveLabel,
				variant: 'outline',
				icon: 'file',
				disabled: isSaveStarted,
				onClick: () => handleSave('concept'),
			},
			{
				value: 'Publiceren',
				icon: 'globe',
				disabled: isSaveStarted || missing.whenAndWhere || missing.photo,
				onClick: () => setIsPublishOpen(true),
			},
		];

	return (
		<div className="plan-event">
			<DashboardPage
				{...getPlanHeader(existing)}
				actions={start && actions}
				query={plan}
				failedText="Het evenement is niet geladen."
				missing={{
					size: 'page',
					title: 'Deze pagina bestaat niet',
					text: 'Amelia heeft overal gezocht, maar hier is niets. Mis je iets? Vraag het in #staff.',
					action: {
						value: 'Naar het overzicht',
						url: '/dashboard/evenementen/',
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
								<Card variant="outline">
									<section className="plan-event-section">
										<Title
											value="Soort"
											size={4}
											element="h2"
										/>
										{existing && (
											<ListItem
												title={EVENT_KIND_LABELS[draft.kind]}
												sub="Ligt vast nadat het evenement gemaakt is. Iets anders nodig? Maak een nieuw evenement."
												icon="lock"
											/>
										)}
										{!existing && (
											<RadioGroup
												variant="card"
												columns={3}
												ariaLabel="Soort"
												items={EVENT_KINDS}
												value={draft.kind}
												onValueChange={(kind) => updateDraft({ kind: kind as Enums<'event_kind'> })}
											/>
										)}
									</section>

									<Divider />

									<section className="plan-event-section">
										<Title
											value="Foto"
											size={4}
											element="h2"
										/>
										<PhotoField
											photo={draft.photo}
											onChange={(photo) => updateDraft({ photo })}
										/>
									</section>

									<Divider />

									<section className="plan-event-section">
										<Title
											value="Wat het is"
											size={4}
											element="h2"
										/>
										<Field label="Naam">
											<TextInput
												size="small"
												required
												maxLength={100}
												value={draft.name}
												onChange={(change) => updateDraft({ name: change.target.value })}
											/>
										</Field>
										<Field
											label="Korte beschrijving"
											description="In de agenda, in lijsten en op Start. Hooguit 120 tekens."
										>
											<TextInput
												size="small"
												maxLength={120}
												value={draft.shortDescription}
												onChange={(change) => updateDraft({ shortDescription: change.target.value })}
											/>
										</Field>
										<Field
											label="Beschrijving"
											description="Op de eventpagina."
										>
											<TextArea
												size="small"
												rows={4}
												maxLength={4000}
												value={draft.description}
												onChange={(change) => updateDraft({ description: change.target.value })}
											/>
										</Field>
									</section>

									<Divider />

									<section className="plan-event-section">
										<Title
											value="Wanneer en waar"
											size={4}
											element="h2"
										/>
										{draft.kind !== 'con' && (
											<>
												<div className="events-form-pair">
													<Field label="Datum">
														<TextInput
															type="date"
															size="small"
															required
															value={draft.date}
															onChange={(change) => updateDraft({ date: change.target.value })}
														/>
													</Field>
												</div>
												<div className="events-form-pair">
													<Field label="Begint om">
														<TextInput
															type="time"
															size="small"
															icon="clock"
															required
															value={draft.startTime}
															onChange={(change) => updateDraft({ startTime: change.target.value })}
														/>
													</Field>
													<Field label="Tot">
														<TextInput
															type="time"
															size="small"
															icon="clock"
															value={draft.endTime}
															onChange={(change) => updateDraft({ endTime: change.target.value })}
														/>
													</Field>
												</div>
											</>
										)}
										<Field
											label="Plek"
											description={draft.kind === 'online' ? 'Het kanaal, zoals Discord #bioscoop.' : 'Wat iedereen ziet, zoals Den Haag of Pathé Leiden.'}
										>
											<TextInput
												size="small"
												icon="map-pin"
												maxLength={200}
												value={draft.place}
												onChange={(change) => updateDraft({ place: change.target.value })}
											/>
										</Field>
										{draft.kind !== 'online' && (
											<Switch
												label="Het adres pas na aanmelden"
												description="Wie nog niet is aangemeld, ziet alleen de plek"
												checked={draft.hasPrivateAddress}
												onCheckedChange={(hasPrivateAddress) => updateDraft({ hasPrivateAddress })}
											/>
										)}
										{draft.kind !== 'online' && draft.hasPrivateAddress && (
											<Field
												label="Adres"
												description="Alleen voor wie een plek heeft, en voor het event-team."
											>
												<TextInput
													size="small"
													maxLength={200}
													value={draft.address}
													onChange={(change) => updateDraft({ address: change.target.value })}
												/>
											</Field>
										)}
										{draft.kind !== 'con' && (
											<Field label="Herhalen">
												<Select
													size="small"
													items={REPEATS}
													value={draft.isWeekly ? 'weekly' : 'once'}
													onValueChange={(value) => updateDraft({ isWeekly: value === 'weekly' })}
												/>
											</Field>
										)}
									</section>

									{draft.kind === 'con' && (
										<>
											<Divider />
											<ConPlanning
												value={conDraft}
												onChange={setChangedConDraft}
											/>
										</>
									)}

									{draft.kind !== 'con' && (
										<>
											<Divider />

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
													onCheckedChange={(hasLimit) => updateDraft({ hasLimit })}
												/>
												{draft.hasLimit && (
													<div className="events-form-pair">
														<Field label="Plekken">
															<NumberField
																min={1}
																max={10000}
																value={draft.limit}
																onValueChange={(limit) => updateDraft({ limit })}
															/>
														</Field>
														<Field label="Als het vol is">
															<Select
																size="small"
																items={WHEN_FULL_CHOICES}
																value={draft.hasWaitlist ? 'waitlist' : 'closed'}
																onValueChange={(value) => updateDraft({ hasWaitlist: value === 'waitlist' })}
															/>
														</Field>
													</div>
												)}
												<div className="plan-event-choice">
													<p className="body is-small plan-event-choice-label">Bijdrage</p>
													<SegmentedControl
														items={CONTRIBUTIONS}
														value={draft.hasContribution ? 'contribution' : 'free'}
														ariaLabel="Bijdrage"
														onValueChange={(value) => updateDraft({ hasContribution: value === 'contribution' })}
													/>
												</div>
												{draft.hasContribution && (
													<Field label="Wat en hoe">
														<TextInput
															size="small"
															maxLength={200}
															placeholder="€ 3, aan de deur"
															value={draft.contribution}
															onChange={(change) => updateDraft({ contribution: change.target.value })}
														/>
													</Field>
												)}
											</section>
										</>
									)}

									<Divider />

									<section className="plan-event-section">
										<h2 className="title is-h4">
											Goed om te weten
											<span className="body is-caption plan-event-optional">Niet verplicht</span>
										</h2>
										<Field label="Meenemen">
											<TextInput
												size="small"
												maxLength={200}
												value={draft.bringAlong}
												onChange={(change) => updateDraft({ bringAlong: change.target.value })}
											/>
										</Field>
										<Field
											label="Leeftijd"
											description="Staat op de eventpagina onder Goed om te weten: wat bezoekers zelf meenemen en voor wie het is."
										>
											<TextInput
												size="small"
												maxLength={200}
												value={draft.ageNote}
												onChange={(change) => updateDraft({ ageNote: change.target.value })}
											/>
										</Field>
									</section>

									{existing && (
										<>
											<Divider />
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
													size="small"
													value="Verwijderen"
													icon="trash"
													onClick={() => setIsDeleteOpen(true)}
												/>
											</section>
										</>
									)}
								</Card>
							</Column>

							<Column
								span={{
									default: 12,
									desktop: 5,
								}}
							>
								<EventPreview
									kind={draft.kind}
									name={draft.name}
									shortDescription={draft.shortDescription}
									photoUrl={draft.photo?.previewUrl}
									startsAt={previewStart}
									endsAt={previewEnd}
									startTime={effectiveDraft.startTime}
									place={draft.place}
									limit={draft.hasLimit ? draft.limit : null}
									contribution={draft.hasContribution ? draft.contribution : ''}
									bringAlong={draft.bringAlong}
									ageNote={draft.ageNote}
									isConTicketNeeded={draft.kind === 'con' && conDraft.isConTicketNeeded}
									days={draft.kind === 'con'
										? conDraft.days.filter((day) => day.day).map((day) => ({
											key: day.day,
											weekday: formatDate(day.day, 'shortWeekday'),
											blocks: countBlocksInDay(day, conDraft.blockMinutes),
										}))
										: []}
									isPublished={isPublished}
									isMissingWhenAndWhere={missing.whenAndWhere}
									isMissingPhoto={missing.photo}
									photoName={draft.photo?.file?.name ?? (draft.photo ? 'De huidige foto' : undefined)}
								/>
							</Column>
						</Columns>

						<PublishDialog
							name={draft.name || 'Het evenement'}
							open={isPublishOpen}
							isPending={save.isPending}
							onOpenChange={setIsPublishOpen}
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

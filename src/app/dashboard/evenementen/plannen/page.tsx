'use client';

// 'use client' makes this page also run in the browser: it reads ?id= or ?kopie= and loads the event there.

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { EVENT_KIND_LABELS } from '@/lib/eventKinds';
import { buildEventPageUrl, countEventList } from '@/lib/loadEvents';
import Alert from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Divider from '@/materials/basics/Divider/Divider';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

import { useDeleteEvent } from '../_data/useDeleteEvent';
import DeleteEventDialog from '../_parts/DeleteEventDialog';
import PublishDialog from '../_parts/PublishDialog';

import { buildEventDraft, loadEventDraft } from './_data/loadEventDraft';
import type { EventDraft, EventDraftSource } from './_data/loadEventDraft';
import { saveEventDraft } from './_data/saveEventDraft';
import type { ConDraft } from './_parts/ConPlanning';
import ConPlanning, { countBlocksInDay, getConDates, EMPTY_CON_DRAFT } from './_parts/ConPlanning';
import EventPreview from './_parts/EventPreview';
import PhotoField from './_parts/PhotoField';

import '../events.scss';
import './plan-event.scss';

// "Evenementen › Nieuw evenement" and "Aanpassen", at /dashboard/evenementen/plannen/ (?id= to change one, ?kopie= to
// start from a copy): the event form, with beside it how the event will look on the site and what is still needed to
// publish. Only the event team gets here; the database refuses anyone else.

type EventKind = Database['public']['Enums']['event_kind'];
type EventStatus = Database['public']['Enums']['event_status'];

const EMPTY_DRAFT: EventDraft = {
	kind: 'meetup',
	name: '',
	shortDescription: '',
	description: '',
	date: '',
	lastDate: '',
	startTime: '',
	endTime: '',
	place: '',
	hasPrivateAddress: false,
	address: '',
	isWeekly: false,
	hasLimit: false,
	limit: null,
	hasWaitlist: true,
	hasContribution: false,
	contribution: '',
	bringAlong: '',
	ageNote: '',
};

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

const PREVIEW_WEEKDAY_FORMAT = new Intl.DateTimeFormat('nl-NL', { weekday: 'short' });

// What still has to be filled in before the event can be published: when and where, and for a meetup or a con the
// photo (it is the first thing people see in the agenda). An online event without a photo shows Amelia.
const findMissingFields = (draft: EventDraft) => ({
	whenAndWhere: !draft.name.trim() || !draft.date || !draft.startTime || !draft.place.trim(),
	photo: draft.kind !== 'online' && !draft.photo,
});

const PlanEventPage = () => {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const editId = Number(searchParams.get('id')) || undefined;
	const copyId = Number(searchParams.get('kopie')) || undefined;
	const { modules, ownModule, own, setMenuPath } = useDashboard();
	const canEdit = hasEditAccess(modules, '/dashboard/evenementen/');
	const [source, setSource] = useState<EventDraftSource>();
	const [draft, setDraft] = useState<EventDraft>(EMPTY_DRAFT);
	const [conDraft, setConDraft] = useState<ConDraft>(EMPTY_CON_DRAFT);
	const [loadState, setLoadState] = useState<'loading' | 'ready' | 'missing' | 'failed'>(editId || copyId ? 'loading' : 'ready');
	const [isPublishOpen, setIsPublishOpen] = useState(false);
	const [isDeleteOpen, setIsDeleteOpen] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const deleteEvent = useDeleteEvent();
	const sourceId = editId ?? copyId;

	useEffect(() => {
		if (!sourceId) {
			return;
		}

		loadEventDraft(sourceId, own.id)
			.then((loadedSource) => {
				if (!loadedSource) {
					setLoadState('missing');
					return;
				}

				setSource(loadedSource);
				setDraft(buildEventDraft(loadedSource));
				setConDraft(loadedSource.conDraft ?? EMPTY_CON_DRAFT);
				setLoadState('ready');
			})
			.catch(() => setLoadState('failed'));
	}, [sourceId, own.id]);

	const updateDraft = (change: Partial<EventDraft>) => setDraft((current) => ({
		...current,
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
	const handleSave = async (status: EventStatus) => {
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

		const startsAt = new Date(`${effectiveDraft.date}T${effectiveDraft.startTime}`);
		const endsAt = effectiveDraft.endTime ? new Date(`${(draft.kind === 'con' && effectiveDraft.lastDate) || effectiveDraft.date}T${effectiveDraft.endTime}`) : undefined;

		if (endsAt && endsAt <= startsAt) {
			notify({
				title: 'Het einde moet na het begin liggen.',
				type: 'error',
			});
			return;
		}

		setIsSaving(true);
		setIsPublishOpen(false);

		try {
			const eventId = await saveEventDraft({
				status,
				draft,
				startsAt,
				endsAt,
				conDraft,
				source,
				editId,
				copyId,
			});

			if (status === 'concept') {
				notify({ title: 'Opgeslagen als concept. Alleen het event-team ziet het.' });
				router.push('/dashboard/evenementen/concepten/');
				return;
			}

			notify({ title: isPublished ? 'Opgeslagen.' : 'Gepubliceerd. Het staat op de site en in de agenda.' });
			router.push(buildEventPageUrl(eventId));
		} catch (error) {
			setIsSaving(false);

			// generate_blocks refuses (check_violation, 23514) to redraw the blocks of a day where people already
			// stand, so a con day's hours or block length cannot change under them. Say that, instead of "try again".
			const message = error instanceof Object && 'message' in error ? String(error.message) : '';
			const isRosterInTheWay = message.startsWith('generate_blocks: people stand');

			notify({
				title: isRosterInTheWay
					? 'Op die dag staan al mensen in het rooster. Haal ze eerst uit hun blokken, dan kun je de tijden of de bloklengte veranderen.'
					: 'Opslaan lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
		}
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

	if (!canEdit || loadState === 'missing') {
		return (
			<EmptyState
				size="page"
				amelia="peeking"
				title="Deze pagina bestaat niet"
				text="Amelia heeft overal gezocht, maar hier is niets. Mis je iets? Vraag het in #staff."
				action={{
					value: 'Naar het overzicht',
					url: '/dashboard/evenementen/',
				}}
			/>
		);
	}

	const previewStart = effectiveDraft.date ? new Date(`${effectiveDraft.date}T${effectiveDraft.startTime || '00:00'}`) : undefined;
	const previewEnd = effectiveDraft.lastDate ? new Date(`${effectiveDraft.lastDate}T12:00:00`) : undefined;
	let limitDescription = 'Uit: iedereen kan zich aanmelden';

	if (draft.hasLimit) {
		const spots = draft.limit === null ? 'Plekken' : `${draft.limit} plekken`;

		limitDescription = draft.hasWaitlist ? `${spots}, daarna een wachtlijst` : `${spots}, daarna sluit het aanmelden`;
	}
	// What "Evenement verwijderen" says: the event leaves the site, and whoever signed up gets a notification.
	let deleteText = 'Het verdwijnt van de site en uit de agenda.';

	if (listCount === 1) {
		deleteText = 'Het verdwijnt van de site en uit de agenda. De aanmelding krijgt een melding.';
	} else if (listCount > 1) {
		deleteText = `Het verdwijnt van de site en uit de agenda. De ${listCount} aanmeldingen krijgen een melding.`;
	}

	// A new event is saved "als concept"; a draft that exists already is simply saved.
	const draftSaveLabel = existing ? 'Opslaan' : 'Opslaan als concept';
	let statusTag: { value: string; tone?: 'good' } | undefined;

	if (existing) {
		statusTag = isPublished
			? {
				value: 'Live',
				tone: 'good',
			}
			: { value: 'Concept' };
	}

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={publishedUrl ?? pathname}
				title={existing ? existing.event.name : 'Nieuw evenement'}
				parent={existing && publishedUrl
					? {
						value: existing.event.name,
						url: publishedUrl,
					}
					: undefined}
				crumb={publishedUrl ? 'Aanpassen' : undefined}
				tag={statusTag}
				actions={isPublished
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
							disabled: isSaving,
							onClick: () => handleSave('published'),
						},
					]
					: [
						{
							value: draftSaveLabel,
							variant: 'outline',
							icon: 'file',
							disabled: isSaving,
							onClick: () => handleSave('concept'),
						},
						{
							value: 'Publiceren',
							icon: 'globe',
							disabled: isSaving || missing.whenAndWhere || missing.photo,
							onClick: () => setIsPublishOpen(true),
						},
					]}
			/>

			{loadState === 'failed' && <InlineError text="Het evenement is niet geladen. Laad de pagina opnieuw." />}

			{isPublished && listCount > 0 && (
				<Alert
					variant="info"
					value={`Verander je de datum, de tijd of de plek, dan ${listCount === 1 ? 'krijgt de aanmelding' : `krijgen de ${listCount} aanmeldingen`} een melding.`}
				/>
			)}

			{loadState === 'ready' && (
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
										onValueChange={(kind) => updateDraft({ kind: kind as EventKind })}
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
										onChange={setConDraft}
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
									weekday: PREVIEW_WEEKDAY_FORMAT.format(new Date(`${day.day}T12:00:00`)),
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
			)}

			<PublishDialog
				name={draft.name || 'Het evenement'}
				open={isPublishOpen}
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
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// or ?kopie= in the browser.
const PlanEventPageWithSearchParams = () => (
	<div className="plan-event">
		<Suspense>
			<PlanEventPage />
		</Suspense>
	</div>
);

export default PlanEventPageWithSearchParams;

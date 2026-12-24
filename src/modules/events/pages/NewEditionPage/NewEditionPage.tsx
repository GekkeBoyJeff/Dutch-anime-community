'use client';

// NewEditionPage is "Evenementen › Nieuwe editie", at /dashboard/evenementen/nieuwe-editie/ (?conventie= to start with a
// convention chosen, ?kopie= to take over another con, ?id= to go on with one): a con in seven steps. Which con, its
// name and picture, its days, its programme, the roster, who helps, and a check of it all. A published con is changed in
// the same steps: it opens on that check, where every part has its "Aanpassen", and "Opslaan" saves it all at once. The
// step on screen is in the address (?stap=), so every step is a move of the dashboard: it starts at its top and enters
// as a page does, and the browser's back button goes to the step before. What was filled in stays while you go back and
// forth, because the page stays on screen while only its address changes. "Opslaan als concept" works at every step,
// also while something is missing; after that the steps go on with the saved draft. A new edition takes over the texts,
// the place, the stand and the ticket link of the convention's newest edition, and gets the convention's picture unless
// someone uploads another. Only the event team gets here; the database refuses anyone else.

import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { combineQueries } from '@/data/combineQueries';
import { useDashboard } from '@/hooks/useDashboard';
import { classNames } from '@/lib/classNames';
import { formatList } from '@/lib/formatList';
import { formatPeople } from '@/lib/formatPeople';
import { buildConventionUrl } from '@/lib/urls/buildConsUrls';
import type { NewEditionStep } from '@/lib/urls/buildEventUrls';
import { buildEventPageUrl, buildNewEditionUrl, DRAFT_EVENTS_URL, NEW_EDITION_URL } from '@/lib/urls/buildEventUrls';
import Alert from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import ConventionPicker from '@/modules/cons/components/ConventionPicker/ConventionPicker';
import EditionCheckStep from '@/modules/events/components/EditionCheckStep/EditionCheckStep';
import EditionDaysStep from '@/modules/events/components/EditionDaysStep/EditionDaysStep';
import EditionNameStep from '@/modules/events/components/EditionNameStep/EditionNameStep';
import EditionProgrammeStep from '@/modules/events/components/EditionProgrammeStep/EditionProgrammeStep';
import EditionRosterStep from '@/modules/events/components/EditionRosterStep/EditionRosterStep';
import EditionStaffStep from '@/modules/events/components/EditionStaffStep/EditionStaffStep';
import type { ConDayDraft, ConDraft, EditionDraft, NewEditionStart, SavedEdition } from '@/modules/events/data/editionDraft';
import { EMPTY_CON_DRAFT, newEditionQuery, useSaveEdition } from '@/modules/events/data/editionDraft';
import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';
import type { MissingPart } from '@/modules/events/lib/describeEdition';
import { buildStepSub, findMissingParts, findPackingToCopy, getPublishedEvent } from '@/modules/events/lib/describeEdition';
import { formatChangeNotice } from '@/modules/events/lib/formatChangeNotice';
import { getChangeEventHeader } from '@/modules/events/lib/getChangeEventHeader';
import { moveProgramme, pickConDays } from '@/modules/events/lib/planConDays';
import type { Enums } from '@/types/database.types';

// The steps, in their order, each with its value of ?stap= in the address.
const STEPS: {
	key: NewEditionStep;
	label: string;
	// What stands under it while it is still to come. Defaults to none.
	note?: string;
}[] = [
	{
		key: 'conventie',
		label: 'Conventie',
	},
	{
		key: 'naam',
		label: 'Naam en foto',
	},
	{
		key: 'dagen',
		label: 'Dagen',
	},
	{
		key: 'programma',
		label: 'Programma',
		note: 'Niet verplicht',
	},
	{
		key: 'rooster',
		label: 'Rooster',
	},
	{
		key: 'staff',
		label: 'Staff',
	},
	{
		key: 'controleren',
		label: 'Controleren',
	},
];

// What the steps fill in: the con, and the con it was when they opened, so saving sends only what was changed here.
type EditionForm = EditionDraft & {
	// Defaults to none: a new edition.
	startedFrom?: SavedEdition;
};

// The form the steps start from: the saved con, or a new edition with the texts, the place, the photo and the roster
// settings of the newest edition, whose days, staff and deadline are left for this one; saving gives the photo a file
// of its own. Its name is the convention's; without an earlier photo the convention's picture stands for it.
const buildStartForm = ({ saved, convention, latest }: NewEditionStart): EditionForm => {
	if (saved) {
		return {
			draft: saved.draft,
			conDraft: saved.conDraft,
			programme: saved.programme,
			startedFrom: saved,
		};
	}

	return {
		draft: {
			...(latest?.draft ?? EMPTY_EVENT_DRAFT),
			kind: 'con',
			name: convention ? `${convention.name} ` : latest?.name ?? '',
			place: latest?.draft.place || convention?.place || '',
			photo: latest?.draft.photo,
			date: '',
			startTime: '',
			endTime: '',
		},
		conDraft: {
			...(latest?.conDraft ?? EMPTY_CON_DRAFT),
			days: [],
			staff: [],
			signupClosesAt: '',
			setupAt: '',
		},
		programme: [],
	};
};

type StepLabelProps = {
	// What stands in the circle: a check for a step that is done, else its number.
	mark: 'done' | number;
	// The step's name.
	label: string;
	// The line under it. Defaults to none.
	sub?: string;
};

// A step in the list: its mark, its name and the line under it; the same whether it is a link or not.
const StepLabel = ({
	mark,
	label,
	sub,
}: StepLabelProps) => (
	<>
		<span className="new-edition-step-mark">
			{mark === 'done' ? <Icon name="check" /> : mark}
		</span>
		<span className="new-edition-step-text">
			<span className="body is-small new-edition-step-label">{label}</span>
			{sub && <span className="body is-caption new-edition-step-sub">{sub}</span>}
		</span>
	</>
);

type StepListProps = {
	// The con as it is filled in so far.
	form: EditionDraft;
	// What the steps started from.
	start: NewEditionStart;
	// The step on screen.
	step: NewEditionStep;
	// The steps that still miss something; one already passed is marked red.
	missing: MissingPart[];
	// The address of a step.
	buildStepUrl: (step: NewEditionStep) => string;
};

// The seven steps down the side on a computer: a done step with a check and what was chosen, a link that opens it
// again, or in red when it still misses something; the step on screen marked; the steps to come with their number. A
// saved con can open every step, and of a published one every step is done. Below that width the header says which step
// it is.
const StepList = ({
	step,
	form,
	start,
	missing,
	buildStepUrl,
}: StepListProps) => {
	const current = STEPS.findIndex((item) => item.key === step);
	const isPublished = getPublishedEvent(start) !== undefined;

	return (
		<ol className="new-edition-steps">
			{STEPS.map((item, index) => {
				const isCurrent = index === current;
				const isPassed = isPublished ? !isCurrent && item.key !== 'controleren' : index < current;
				const missingPart = isPassed ? missing.find((part) => part.step === item.key) : undefined;
				const isMissing = missingPart !== undefined;
				const isLink = !isCurrent && (isPassed || start.saved !== undefined);
				let sub = isPassed ? buildStepSub(item.key, form, start) : item.note;

				if (missingPart) {
					sub = missingPart.isEmpty ? 'Nog leeg' : 'Nog niet klaar';
				}

				const stepLabel: StepLabelProps = {
					mark: isPassed && !isMissing ? 'done' : index + 1,
					label: item.label,
					sub,
				};

				return (
					<li
						key={item.key}
						className={classNames('new-edition-step', isCurrent && 'is-current', isPassed && 'is-done', isMissing && 'is-missing')}
					>
						{isLink && (
							<Interactive
								url={buildStepUrl(item.key)}
								className="new-edition-step-button"
							>
								<StepLabel {...stepLabel} />
							</Interactive>
						)}
						{!isLink && (
							<span className="new-edition-step-button">
								<StepLabel {...stepLabel} />
							</span>
						)}
					</li>
				);
			})}
		</ol>
	);
};

type StepHeadProps = {
	// The step's title.
	title: string;
	// What the step asks.
	text: string;
	// Hides it below the desktop width, where the header names the step of a new edition. Defaults to false.
	isDesktopOnly?: boolean;
};

// The title of a step with what it asks under it.
const StepHead = ({
	title,
	text,
	isDesktopOnly = false,
}: StepHeadProps) => (
	<div className={classNames('new-edition-head', isDesktopOnly && 'is-hidden')}>
		<Title
			value={title}
			size={3}
			element="h2"
		/>
		<p className="body new-edition-head-text">{text}</p>
	</div>
);

type StepButtonsProps = {
	// The address of the step before, for "Terug". Defaults to none: the first step has no way back.
	backUrl?: string;
	// A line before the buttons, such as what is still missing. Defaults to none.
	note?: string;
	// The button that goes on: a link to the next step, "Klaar" back to the check of a published con, or "Publiceren".
	// Defaults to none: the header's buttons are enough.
	action?: ButtonProps;
};

// "Terug" and the button that goes on, at the foot of a step.
const StepButtons = ({
	backUrl,
	note,
	action,
}: StepButtonsProps) => (
	<div className="new-edition-foot">
		{note && <p className="body is-small new-edition-note">{note}</p>}
		{action && (
			<div className="new-edition-buttons">
				{backUrl && (
					<Button
						variant="outline"
						value="Terug"
						url={backUrl}
					/>
				)}
				<Button {...action} />
			</div>
		)}
	</div>
);

// The title of each step and what it asks. `latestName` is the newest edition the step takes over from.
const getStepHead = (step: NewEditionStep, latestName: string | undefined, isTeamFillingRoster: boolean, isPublished: boolean): StepHeadProps => {
	const whenTold = isPublished ? 'Wie je toevoegt, krijgt' : 'Wie je kiest, krijgt na het publiceren';

	switch (step) {
		case 'conventie':
			return {
				title: 'Van welke con?',
				text: 'Een editie hoort bij een conventie. De stand, de kaartverkoop en wat er mee moet, komen dan van de vorige editie.',
			};
		case 'naam':
			return {
				title: 'Naam en foto',
				text: 'Hoe de editie heet, en welke afbeelding erbij staat in de agenda en op de site.',
			};
		case 'dagen':
			return {
				title: 'Dagen',
				text: latestName
					? 'Kies de dagen van de con. Elke dag krijgt de tijden van vorige keer; pas ze aan waar het anders is.'
					: 'Kies de dagen van de con en wanneer de stand open is.',
			};
		case 'programma':
			return {
				title: 'Programma',
				text: 'Wat er op de dagen gebeurt, met een tijd: de opbouw, een meet & greet, een quiz. Het staat daarna in het rooster en op de con-dag.',
			};
		case 'rooster':
			return {
				title: 'Rooster',
				text: latestName
					? `De blokken komen van ${latestName}. Kies wie de staff erin zet, en tot wanneer.`
					: 'Kies wie de staff in het rooster zet, tot wanneer, en hoe de blokken zijn.',
			};
		case 'staff':
			return {
				title: 'Staff',
				text: `${whenTold} een melding en ${isTeamFillingRoster ? 'geeft door wanneer die kan' : 'kiest zelf blokken'}.${isPublished ? ' Wie je weghaalt, gaat ook uit het rooster.' : ''}`,
			};
		case 'controleren':
			if (isPublished) {
				return {
					title: 'Wat wil je aanpassen?',
					text: 'Pas zoveel delen aan als je wilt. Er verandert pas iets als je opslaat.',
				};
			}

			return {
				title: 'Controleren',
				text: 'Klopt het? Pas een deel aan, of publiceer. Opslaan als concept kan altijd, bovenaan.',
			};
	}
};

type EditionHeaderOptions = {
	// The step on screen.
	step: NewEditionStep;
	// The address of the convention's page, for who may open it. Defaults to none.
	conventionUrl?: string;
	// Whether it takes over a con that was chosen for it ("Dupliceren"), instead of the newest.
	isCopy: boolean;
};

// The header: a published con as a step under its page; else "Nieuwe editie" under its convention, with the step.
const getEditionHeader = (start: NewEditionStart, { step, conventionUrl, isCopy }: EditionHeaderOptions): DashboardPageHeader => {
	const { convention, latest } = start;
	const publishedEvent = getPublishedEvent(start);

	if (publishedEvent) {
		return getChangeEventHeader(publishedEvent);
	}

	const stepIndex = STEPS.findIndex((item) => item.key === step);
	const latestLine = latest && (isCopy ? `naar ${latest.name}` : `de vorige was ${latest.name}`);

	return {
		title: 'Nieuwe editie',
		currentPath: conventionUrl,
		parent: convention && conventionUrl
			? {
				value: convention.name,
				url: conventionUrl,
			}
			: undefined,
		letterMark: convention && {
			value: convention.shortName,
			tone: convention.colour,
			src: convention.logoUrl,
		},
		facts: convention ? [{ text: [convention.name, latestLine].filter(Boolean).join(' · ') }] : [],
		step: {
			number: stepIndex + 1,
			count: STEPS.length,
			label: STEPS[stepIndex]?.label ?? '',
			note: STEPS[stepIndex]?.note?.toLowerCase(),
		},
	};
};

const NewEditionPage = () => {
	const searchParams = useSearchParams();
	const router = useRouter();
	const queryClient = useQueryClient();
	const { own, modules, setMenuPath } = useDashboard();
	const save = useSaveEdition();
	const conventionFromAddress = Number(searchParams.get('conventie')) || undefined;
	// The con the steps go on with: the one in the address, or the one just saved, until the address has it too.
	const [savedId, setSavedId] = useState<number>();
	const eventId = savedId ?? (Number(searchParams.get('id')) || undefined);
	// The con a new edition takes over; once it is saved, it goes on with itself.
	const copyId = eventId === undefined ? Number(searchParams.get('kopie')) || undefined : undefined;
	const isFromCon = eventId !== undefined || copyId !== undefined;
	// The convention picked in the first step; null for a one-off con, undefined until one is picked.
	const [pickedId, setPickedId] = useState<number | null>();
	// A new edition without a convention in the address starts as a one-off con; a saved or copied con keeps its own.
	const chosenId = pickedId === undefined ? conventionFromAddress ?? (isFromCon ? undefined : null) : pickedId;
	const firstStep: NewEditionStep = conventionFromAddress === undefined && !isFromCon ? 'conventie' : 'naam';
	const step = STEPS.find((item) => item.key === searchParams.get('stap'))?.key ?? firstStep;
	const stepIndex = STEPS.findIndex((item) => item.key === step);
	const [form, setForm] = useState<EditionForm>();
	// The edition from before the first of the two clicks that pick its days, so the days that stay keep what they have.
	const [beforePick, setBeforePick] = useState<EditionForm>();
	// What is being saved. "Publiceren" stays until the browser has moved on to the event.
	const [savingStatus, setSavingStatus] = useState<Enums<'event_status'>>();
	const start = useQuery({
		...newEditionQuery({
			eventId,
			copyId,
			conventionId: chosenId,
		}),
		// Once it is saved the page moves on to the event: loading it again would first show it here as a published con.
		enabled: savingStatus !== 'published',
		// A saved con stays on screen while another convention is loaded for it; a new edition is made of that convention.
		placeholderData: eventId === undefined ? undefined : keepPreviousData,
	});
	const startData = start.data ?? {};
	const { convention, latest, saved } = startData;
	const publishedEvent = getPublishedEvent(startData);
	const isPublished = publishedEvent !== undefined;
	const conventionId = chosenId === undefined ? convention?.id ?? null : chosenId;
	// What the first step has typed is not asked yet, so it shows while the convention picked there loads.
	const isWaiting = step !== 'conventie' || (isFromCon && pickedId === undefined);
	const isGone = isWaiting && start.data === null;
	const startForm = form ?? buildStartForm(startData);
	const current: EditionForm = {
		...startForm,
		// What was typed while it saved goes on from the con as it is saved now.
		startedFrom: startForm.startedFrom ?? saved,
		conDraft: {
			...startForm.conDraft,
			conventionId,
		},
	};
	const missing = findMissingParts(current, convention !== undefined);
	const canOpenCons = modules.some((module) => module.key === 'cons');
	const conventionUrl = convention && canOpenCons ? buildConventionUrl(convention.id) : undefined;

	// A published con is changed from its own page; a new edition of a convention is a step under that convention. The
	// menu marks "Evenementen" or "Cons", as on that page.
	const header = getEditionHeader(startData, {
		step,
		conventionUrl,
		isCopy: copyId !== undefined,
	});
	const menuPath = header.currentPath;

	useEffect(() => {
		if (menuPath) {
			setMenuPath(menuPath);
		}
	}, [menuPath, setMenuPath]);

	// The address of a step, with the con or the convention chosen in it, so a reload starts from the same.
	const buildStepUrl = (target: NewEditionStep): string => buildNewEditionUrl({
		eventId,
		copyId,
		conventionId: eventId === undefined ? conventionId ?? undefined : undefined,
		step: target,
	});

	// Every change but a pick of days ends that pick.
	const changeForm = (next: EditionDraft) => {
		setBeforePick(undefined);
		setForm({
			...next,
			startedFrom: current.startedFrom,
		});
	};

	const changeCon = (change: Partial<ConDraft>) => changeForm({
		...current,
		conDraft: {
			...current.conDraft,
			...change,
		},
	});

	const handleSave = (status: Enums<'event_status'>) => {
		setSavingStatus(status);
		save.mutate({
			status,
			edition: {
				...current,
				draft: {
					...current.draft,
					// A draft goes on showing the convention's picture; an edition that goes out gets it as its own.
					photo: current.draft.photo ?? (status === 'published' ? convention?.picture : undefined),
				},
			},
			saved: current.startedFrom,
			packing: status === 'published' ? findPackingToCopy(current, startData) : undefined,
		}, {
			onSuccess: async (id) => {
				if (status === 'published') {
					router.push(buildEventPageUrl(id));
					return;
				}

				// The steps go on with the draft as it is saved now, once it has loaded, so nothing on screen jumps. When it
				// does not load, the frame says so, with a retry.
				await queryClient.query(newEditionQuery({ eventId: id })).catch(() => undefined);
				setSavedId(id);
				setPickedId(undefined);
				// What was changed while it saved stays on screen, for the next save.
				setForm((now) => (now === form || !now
					? undefined
					: {
						...now,
						startedFrom: undefined,
					}));
				setSavingStatus(undefined);
				router.replace(buildNewEditionUrl({
					eventId: id,
					step: STEPS.find((item) => item.key === new URLSearchParams(window.location.search).get('stap'))?.key,
				}));
			},
			onError: () => setSavingStatus(undefined),
		});
	};

	// The days after a click on the calendar, the first or the last of the two, with the programme moved along.
	const handlePickDays = ([first, last]: string[]) => {
		const before = beforePick ?? current;
		const days = first ? pickConDays(first, last ?? first, before.conDraft.days, latest?.conDraft.days ?? []) : [];

		setBeforePick(last === undefined ? before : undefined);
		setForm({
			...current,
			conDraft: {
				...current.conDraft,
				days,
			},
			programme: moveProgramme(before.programme, before.conDraft.days, days),
		});
	};

	// Taking a day out takes its programme with it.
	const handleRemoveDay = (removed: ConDayDraft) => {
		const days = current.conDraft.days.filter((day) => day.day !== removed.day);

		changeForm({
			...current,
			conDraft: {
				...current.conDraft,
				days,
			},
			programme: moveProgramme(current.programme, current.conDraft.days, days),
		});
	};

	const nextStep = STEPS[stepIndex + 1];
	const previousStep = STEPS[stepIndex - 1];
	const isCheck = step === 'controleren';
	const signupCount = saved?.signupCount ?? 0;
	const isLoaded = start.isSuccess && start.data !== null && !start.isFetching;
	const missingNames = formatList(missing.map((part) => part.name));
	let nextValue = nextStep ? `Verder: ${nextStep.label.toLowerCase()}` : 'Publiceren';

	if (step === 'staff') {
		nextValue = `Verder met ${formatPeople(current.conDraft.staff.length)}`;
	}

	// The button that saves a published con, or publishes a draft.
	const publishAction: ButtonProps = {
		value: isPublished ? 'Opslaan' : nextValue,
		disabled: missing.length > 0 || !isLoaded || savingStatus === 'concept',
		isPending: savingStatus === 'published',
		onClick: () => handleSave('published'),
	};
	// The button that goes on in a new edition: the next step, once this one has what it cannot do without, or
	// "Publiceren".
	const nextAction: ButtonProps = nextStep
		? {
			value: nextValue,
			url: buildStepUrl(nextStep.key),
			disabled: missing.some((part) => part.step === step),
		}
		: publishAction;
	const actions: HeaderAction[] = publishedEvent
		? [
			{
				value: 'Annuleren',
				variant: 'outline',
				mobilePlace: 'beside',
				url: buildEventPageUrl(publishedEvent.id),
			},
			publishAction,
		]
		: [
			{
				value: 'Opslaan als concept',
				variant: 'outline',
				mobilePlace: 'beside',
				disabled: !isLoaded || savingStatus === 'published',
				isPending: savingStatus === 'concept',
				onClick: () => handleSave('concept'),
			},
			{
				...nextAction,
				value: nextStep ? 'Verder' : nextValue,
				isMobileOnly: true,
			},
		];
	// Below the desktop width the button that goes on stands in the card of the tab bar instead; "Klaar" is only here.
	let footAction: ButtonProps | undefined = {
		...nextAction,
		className: 'new-edition-next',
	};

	if (isPublished) {
		footAction = isCheck
			? undefined
			: {
				value: 'Klaar',
				variant: 'outline',
				url: buildStepUrl('controleren'),
			};
	}

	let footNote: string | undefined;

	if (missing.length > 0 && isPublished) {
		footNote = `Nog nodig om op te slaan: ${missingNames}.`;
	} else if (isCheck && missing.length > 0) {
		footNote = `Nog nodig om te publiceren: ${missingNames}. Opslaan als concept kan al.`;
	} else if (isCheck && !isPublished) {
		footNote = `Na het publiceren krijgt de staff een melding en ${current.conDraft.isTeamFillingRoster ? 'geeft iedereen door wanneer die kan' : 'kiest iedereen zelf blokken'}.`;
	}

	// The first step asks nothing that has to load, so the frame waits for the draft and the newest edition only in the
	// steps after it.
	return (
		<div className="new-edition">
			<DashboardPage
				{...header}
				// Whoever plans may only read "Cons", but makes the edition here.
				isOwn
				actions={actions}
				query={combineQueries(isWaiting ? [start] : [], isGone ? null : startData)}
				failedText="De editie is niet geladen."
				missing={{
					title: 'Deze editie is er niet meer',
					text: 'Ze is verwijderd, of de conventie bestaat niet meer.',
					action: {
						value: eventId === undefined ? 'Naar het begin' : 'Naar Concepten',
						url: eventId === undefined ? NEW_EDITION_URL : DRAFT_EVENTS_URL,
					},
				}}
			>
				{() => (
					<Columns className="new-edition-layout">
						<Column
							span={{
								default: 12,
								desktop: 3,
							}}
							className="new-edition-side"
						>
							<StepList
								step={step}
								form={current}
								start={startData}
								missing={missing}
								buildStepUrl={buildStepUrl}
							/>
						</Column>
						<Column
							span={{
								default: 12,
								desktop: 9,
							}}
							className="new-edition-step-content"
						>
							<StepHead
								{...getStepHead(step, latest?.name, current.conDraft.isTeamFillingRoster, isPublished)}
								isDesktopOnly={!isPublished}
							/>
							{isCheck && isPublished && signupCount > 0 && (
								<Alert
									tone="info"
									text={formatChangeNotice(signupCount)}
								/>
							)}
							{step === 'conventie' && (
								<div className="new-edition-convention">
									<ConventionPicker
										value={conventionId}
										onValueChange={(id) => {
											setPickedId(id);

											// A new edition starts again from the convention picked; a saved con keeps what it has.
											if (eventId === undefined) {
												setForm(undefined);
											}
										}}
									/>
								</div>
							)}
							{step === 'naam' && (
								<EditionNameStep
									form={current}
									onFormChange={changeForm}
									start={startData}
								/>
							)}
							{step === 'dagen' && (
								<EditionDaysStep
									items={current.conDraft.days}
									blockMinutes={current.conDraft.blockMinutes}
									latestName={latest?.name}
									onPick={handlePickDays}
									onItemChange={(changed) => changeCon({ days: current.conDraft.days.map((day) => (day.day === changed.day ? changed : day)) })}
									onRemove={handleRemoveDay}
								/>
							)}
							{step === 'programma' && (
								<EditionProgrammeStep
									days={current.conDraft.days}
									items={current.programme}
									latest={latest && {
										name: latest.name,
										items: latest.programme,
									}}
									onItemsChange={(programme) => changeForm({
										...current,
										programme,
									})}
								/>
							)}
							{step === 'rooster' && (
								<EditionRosterStep
									form={current}
									onFormChange={changeForm}
									start={startData}
								/>
							)}
							{step === 'staff' && (
								<EditionStaffStep
									value={current.conDraft.staff}
									latest={latest && {
										name: latest.name,
										staff: latest.conDraft.staff.map(({ id, ...person }) => person),
									}}
									ownMemberId={own.id}
									onValueChange={(staff) => changeCon({ staff })}
								/>
							)}
							{step === 'controleren' && (
								<EditionCheckStep
									form={current}
									onFormChange={changeForm}
									start={startData}
									missing={missing}
									buildStepUrl={buildStepUrl}
								/>
							)}
							{(footNote || footAction) && (
								<StepButtons
									backUrl={previousStep && !isPublished ? buildStepUrl(previousStep.key) : undefined}
									note={footNote}
									action={footAction}
								/>
							)}
						</Column>
					</Columns>
				)}
			</DashboardPage>
		</div>
	);
};

export default NewEditionPage;

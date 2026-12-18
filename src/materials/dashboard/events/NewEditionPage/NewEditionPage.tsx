'use client';

// NewEditionPage is "Evenementen › Nieuwe editie", at /dashboard/evenementen/nieuwe-editie/ (?conventie= to start with a
// convention chosen, ?id= to go on with a draft): an edition of a con in seven steps. Which con, its name and picture,
// its days, its programme, the roster, who helps, and a check of it all before it is published. The step on screen is in
// the address (?stap=), so every step is a move of the dashboard: it starts at its top and enters as a page does, and
// the browser's back button goes to the step before. What was filled in stays while you go back and forth, because the
// page stays on screen while only its address changes. "Opslaan als concept" works at every step, also while something
// is missing; after that the steps go on with the saved draft. A new edition takes over the texts, the place, the stand
// and the ticket link of the convention's newest edition, and gets the convention's picture unless someone uploads
// another. Only the event team gets here; the database refuses anyone else.

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { EMPTY_CON_DRAFT, EMPTY_EVENT_DRAFT, newEditionQuery, useSaveEventDraft } from '@/data/events/eventDraft';
import type { EditionDraft, EventDraft, NewEditionStart } from '@/data/events/eventDraft';
import { EVENT_PHOTO_TYPES, MAX_EVENT_PHOTO_BYTES } from '@/data/events/eventPhotos';
import { useDashboard } from '@/hooks/useDashboard';
import { classNames } from '@/lib/classNames';
import { combineQueries } from '@/lib/combineQueries';
import { buildConventionUrl } from '@/lib/cons/buildConsUrls';
import { getEditionName } from '@/lib/cons/getEditionName';
import { buildEventPageUrl, buildNewEditionUrl, DRAFT_EVENTS_URL, NEW_EDITION_URL } from '@/lib/events/buildEventUrls';
import type { NewEditionStep } from '@/lib/events/buildEventUrls';
import { buildTimeChoices } from '@/lib/events/buildTimeChoices';
import { hasConDayHours } from '@/lib/events/calculateConDay';
import { formatBlockCount } from '@/lib/events/formatBlockCount';
import { isSamePerson } from '@/lib/events/isSamePerson';
import { moveProgramme, pickConDays } from '@/lib/events/planConDays';
import { formatDate, formatTimeOfDay, formatWeekdaysWithMonth, getDutchDay, parseDutchDateTime } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/members/getFirstName';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import Modal from '@/materials/components/Modal/Modal';
import Popover from '@/materials/components/Popover/Popover';
import ConventionPicker from '@/materials/dashboard/cons/ConventionPicker/ConventionPicker';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import { BLOCK_LENGTHS, countBlocksInDay, getConDates } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import type { ConDayDraft, ConDraft } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import EditionDaysStep from '@/materials/dashboard/events/EditionDaysStep/EditionDaysStep';
import EditionProgrammeStep from '@/materials/dashboard/events/EditionProgrammeStep/EditionProgrammeStep';
import type { ProgrammePartDraft } from '@/materials/dashboard/events/EditionProgrammeStep/EditionProgrammeStep';
import EditionStaffStep from '@/materials/dashboard/events/EditionStaffStep/EditionStaffStep';
import EventPreview from '@/materials/dashboard/events/EventPreview/EventPreview';
import DayPicker from '@/materials/forms/DayPicker/DayPicker';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import NumberField from '@/materials/forms/NumberField/NumberField';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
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

const DAY = 24 * 60 * 60 * 1000;

// The time signing up closes unless another is chosen: the last minute of its day.
const DEFAULT_CLOSING_TIME = '23:59';

const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// The form the steps start from: the saved draft, or a new edition with the texts, the place and the roster settings of
// the newest edition, whose name, picture, days, staff and deadline are left for this one.
const buildStartForm = ({ saved, convention, latest }: NewEditionStart): EditionDraft => {
	if (saved) {
		return {
			draft: saved.draft,
			conDraft: saved.conDraft,
			programme: saved.programme,
		};
	}

	return {
		draft: {
			...(latest?.draft ?? EMPTY_EVENT_DRAFT),
			kind: 'con',
			name: convention ? `${convention.name} ` : '',
			place: latest?.draft.place || convention?.place || '',
			photo: undefined,
			date: '',
			lastDate: '',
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

// The day before a day, as the database writes a date ("2027-12-10" for "2027-12-11").
const getDayBefore = (day: string): string => new Date(new Date(`${day}T12:00:00Z`).getTime() - DAY).toISOString().slice(0, 10);

// "Zaterdag 11 dec" for a day of the con, in the check.
const formatDayName = (day: string): string => capitalize(formatDate(`${day}T12:00:00Z`, 'weekdayShortDay'));

// "Dinsdag 7 december, 23:59" for the moment signing up closes.
const formatSignupClose = (moment: string): string => `${capitalize(formatDate(parseDutchDateTime(moment), 'weekdayDay'))}, ${formatTimeOfDay(moment.slice(11, 16))}`;

// "za 11 – zo 12 december" for the days of the con; undefined while there are none.
const formatConDays = (days: ConDayDraft[]): string | undefined => {
	const first = days[0];
	const last = days.at(-1);

	return first && last ? formatWeekdaysWithMonth(`${first.day}T12:00:00Z`, `${last.day}T12:00:00Z`) : undefined;
};

const formatRosterWay = ({ isTeamFillingRoster }: ConDraft): string => (isTeamFillingRoster ? 'Jij deelt iedereen in' : 'Iedereen kiest zelf');

const formatPeople = (count: number): string => (count === 1 ? '1 persoon' : `${count} mensen`);

// Something the edition still needs before it can be published: the step that asks for it, how the line beside
// "Publiceren" names it ("de dagen") and what its part says in the check.
type MissingPart = {
	step: NewEditionStep;
	name: string;
	text: string;
};

// What is still missing. With a convention the place and the picture are always there; a one-off con asks for both.
const findMissingParts = ({ draft, conDraft }: EditionDraft, hasConvention: boolean): MissingPart[] => {
	const missing: MissingPart[] = [];
	const hasRosterNumbers = (conDraft.minPerBlock ?? 0) >= 1 && (conDraft.maxPerBlock ?? 0) >= (conDraft.minPerBlock ?? 0);

	if (!draft.name.trim()) {
		missing.push({
			step: 'naam',
			name: 'de naam',
			text: 'Nog geen naam.',
		});
	}

	if (!draft.place.trim()) {
		missing.push({
			step: 'naam',
			name: 'de plek',
			text: 'Nog geen plek.',
		});
	}

	if (!draft.photo && !hasConvention) {
		missing.push({
			step: 'naam',
			name: 'een foto',
			text: 'Nog geen foto. Een eenmalige con heeft geen logo om te laten zien.',
		});
	}

	if (conDraft.days.length === 0) {
		missing.push({
			step: 'dagen',
			name: 'de dagen',
			text: 'Nog geen dagen. Zonder dagen kan de editie niet in de agenda.',
		});
	} else if (!conDraft.days.every(hasConDayHours)) {
		missing.push({
			step: 'dagen',
			name: 'de openingstijden',
			text: 'Een dag gaat dicht voordat hij open is.',
		});
	}

	if (!hasRosterNumbers) {
		missing.push({
			step: 'rooster',
			name: 'het aantal per blok',
			text: 'Er passen minder mensen in een blok dan er minimaal nodig zijn.',
		});
	}

	return missing;
};

// What every step gets.
type EditionStepProps = {
	// The edition as it is filled in so far.
	form: EditionDraft;
	// Called with the edition after a change.
	onFormChange: (form: EditionDraft) => void;
	// What the steps started from: the convention with its picture, and the newest edition.
	start: NewEditionStart;
};

// The line under a step that is done, in the list of steps.
const buildStepSub = (step: NewEditionStep, form: EditionDraft, { convention }: NewEditionStart): string | undefined => {
	const { draft, conDraft, programme } = form;

	switch (step) {
		case 'conventie':
			return convention?.name ?? 'Eenmalig, zonder conventie';
		case 'naam':
			return [
				convention ? getEditionName(draft.name.trim(), convention.name, null) : draft.name.trim(),
				draft.photo || !convention ? 'eigen foto' : `de afbeelding van ${convention.shortName}`,
			].filter(Boolean).join(' · ');
		case 'dagen':
			return formatConDays(conDraft.days);
		case 'programma':
			if (programme.length === 0) {
				return 'Overgeslagen';
			}

			return programme.length === 1 ? '1 onderdeel' : `${programme.length} onderdelen`;
		case 'rooster':
			return formatRosterWay(conDraft);
		case 'staff':
			return formatPeople(conDraft.staff.length);
		default:
			return undefined;
	}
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

type StepListProps = Omit<EditionStepProps, 'onFormChange'> & {
	// The step on screen.
	step: NewEditionStep;
	// The steps that still miss something; one already passed is marked red.
	missing: MissingPart[];
	// The address of a step.
	buildStepUrl: (step: NewEditionStep) => string;
};

// The seven steps down the side on a computer: a done step with a check and what was chosen, a link that opens it
// again, or in red when it still misses something; the step on screen marked; the steps to come with their number. A
// saved draft can open every step. Below that width the header says which step it is.
const StepList = ({
	step,
	form,
	start,
	missing,
	buildStepUrl,
}: StepListProps) => {
	const current = STEPS.findIndex((item) => item.key === step);

	return (
		<ol className="new-edition-steps">
			{STEPS.map((item, index) => {
				const isCurrent = index === current;
				const isPassed = index < current;
				const isMissing = isPassed && missing.some((part) => part.step === item.key);
				const isLink = !isCurrent && (isPassed || start.saved !== undefined);
				let sub = isPassed ? buildStepSub(item.key, form, start) : item.note;

				if (isMissing) {
					sub = 'Nog niet klaar';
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
};

// The title of a step with what it asks under it, on a computer; below that width the header names the step.
const StepHead = ({
	title,
	text,
}: StepHeadProps) => (
	<div className="new-edition-head">
		<Title
			value={title}
			size={3}
			element="h2"
		/>
		<p className="body new-edition-head-text">{text}</p>
	</div>
);

// "Afbeelding": the convention's picture, or a photo of one's own. Choosing the second opens the files; a file that is
// no photo or is too large stays out, and says so.
const PictureField = ({
	form,
	onFormChange,
	start,
}: EditionStepProps) => {
	const inputRef = useRef<HTMLInputElement>(null);
	const [problem, setProblem] = useState<string>();
	const { draft } = form;
	const { convention } = start;

	const changePhoto = (photo: EventDraft['photo']) => onFormChange({
		...form,
		draft: {
			...draft,
			photo,
		},
	});

	const handleFile = (file: File) => {
		if (!EVENT_PHOTO_TYPES.includes(file.type)) {
			setProblem(`${file.name} is geen foto. Kies een JPG of PNG.`);
			return;
		}

		if (file.size > MAX_EVENT_PHOTO_BYTES) {
			setProblem(`${file.name} is groter dan 5 MB. Kies een kleinere foto.`);
			return;
		}

		setProblem(undefined);
		changePhoto({
			file,
			previewUrl: URL.createObjectURL(file),
		});
	};

	let ownDescription = 'Bijvoorbeeld de poster van deze editie. JPG of PNG, liggend.';

	if (draft.photo?.file) {
		ownDescription = `${draft.photo.file.name} · ${NUMBER_FORMAT.format(draft.photo.file.size / 1024 / 1024)} MB`;
	} else if (draft.photo) {
		ownDescription = 'De foto die al opgeslagen is.';
	}

	return (
		<div className="new-edition-group">
			<p className="body is-small new-edition-group-title">Afbeelding</p>
			<RadioGroup
				variant="card"
				ariaLabel="Afbeelding"
				items={[
					...(convention
						? [{
							value: 'convention',
							label: `De afbeelding van ${convention.name}`,
							description: convention.logoUrl
								? 'Het logo van de conventie, op zijn kleur. Zo heeft elke editie er een.'
								: 'De beginletters van de conventie, op zijn kleur. Zo heeft elke editie er een.',
							media: { src: convention.picture.previewUrl },
						}]
						: []),
					{
						value: 'own',
						label: draft.photo ? 'Een eigen foto' : 'Een eigen foto uploaden',
						description: ownDescription,
						error: problem,
						media: draft.photo && { src: draft.photo.previewUrl },
						icon: 'upload',
					},
				]}
				value={draft.photo || !convention ? 'own' : 'convention'}
				onValueChange={(choice) => {
					if (choice === 'own') {
						inputRef.current?.click();
						return;
					}

					setProblem(undefined);
					changePhoto(undefined);
				}}
			/>
			{(draft.photo || !convention) && (
				<div>
					<Button
						variant="text"
						value={draft.photo ? 'Andere kiezen' : 'Foto kiezen'}
						onClick={() => inputRef.current?.click()}
					/>
				</div>
			)}
			{convention && (
				<p className="body is-caption new-edition-note">Een editie heeft altijd een afbeelding. Kies je niets, dan staat die van de conventie erbij.</p>
			)}
			<input
				ref={inputRef}
				type="file"
				accept={EVENT_PHOTO_TYPES.join(',')}
				hidden
				onChange={(change) => {
					const file = change.target.files?.[0];

					// Emptied, so the same file can be chosen again.
					change.target.value = '';

					if (file) {
						handleFile(file);
					}
				}}
			/>
		</div>
	);
};

// How the edition stands in the agenda: its picture, its days, its name and where it is.
const EditionPreview = ({
	form,
	start,
}: Omit<EditionStepProps, 'onFormChange'>) => (
	<div>
		<EventPreview
			draft={{
				...form.draft,
				photo: form.draft.photo ?? start.convention?.picture,
			}}
			conDraft={form.conDraft}
			hasBlocks={false}
		/>
	</div>
);

// "Naam en foto": what the edition is called, where a one-off con is (with a convention the place is its own), and its
// picture, with how that stands in the agenda beside it.
const NameStep = ({
	form,
	onFormChange,
	start,
}: EditionStepProps) => {
	const { draft } = form;
	const changeDraft = (change: Partial<EventDraft>) => onFormChange({
		...form,
		draft: {
			...draft,
			...change,
		},
	});

	return (
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
				className="new-edition-fields"
			>
				<Field
					label="Naam"
					description="Zo staat hij in de agenda en op Start."
				>
					<TextInput
						required
						maxLength={100}
						value={draft.name}
						onChange={(change) => changeDraft({ name: change.target.value })}
					/>
				</Field>
				{!start.convention && (
					<Field
						label="Plek"
						description="Wat iedereen ziet, zoals Jaarbeurs Utrecht."
					>
						<TextInput
							icon="map-pin"
							maxLength={200}
							value={draft.place}
							onChange={(change) => changeDraft({ place: change.target.value })}
						/>
					</Field>
				)}
				<PictureField
					form={form}
					onFormChange={onFormChange}
					start={start}
				/>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
				className="new-edition-preview"
			>
				<EditionPreview
					form={form}
					start={start}
				/>
			</Column>
		</Columns>
	);
};

type DeadlineFieldProps = {
	// The moment ("2027-12-07T23:59"), or empty for "until the con starts".
	value: string;
	// The days of the con, marked on the calendar; the deadline is before the first.
	days: ConDayDraft[];
	// Whether the event team fills the roster: then it is until when the staff passes on when they can.
	isTeamFillingRoster: boolean;
	// Called with the moment after another day or time is chosen.
	onValueChange: (value: string) => void;
};

// "Inschrijven kan tot", or "Doorgeven wanneer je kunt, tot": the moment as a button that opens a calendar with the days of the con marked, and the time.
// Signing up closes from today to the day before the con: a moment that has passed would fix the roster before anyone
// chose, and from the con's first day the roster runs as on the day anyway.
const DeadlineField = ({
	value,
	days,
	isTeamFillingRoster,
	onValueChange,
}: DeadlineFieldProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const label = isTeamFillingRoster ? 'Doorgeven wanneer je kunt, tot' : 'Inschrijven kan tot';
	const day = value.slice(0, 10);
	const time = value.slice(11, 16) || DEFAULT_CLOSING_TIME;
	const firstDay = days[0]?.day;

	return (
		<Field
			label={label}
			description={isTeamFillingRoster
				? 'Daarna deel jij in. De staff ziet de blokken pas als jij het rooster verstuurt.'
				: 'Tot dan wijzigt de staff zelf; daarna staat het rooster vast.'}
		>
			<Popover
				open={isOpen}
				onOpenChange={setIsOpen}
				title={label}
				confirmLabel="Klaar"
				cancelLabel=""
				onConfirm={() => setIsOpen(false)}
				action={value
					? {
						value: 'Tot de con begint',
						variant: 'text',
						onClick: () => onValueChange(''),
					}
					: undefined}
				trigger={(
					<Button
						variant="outline"
						icon="calendar"
						iconPosition="start"
						value={value ? formatSignupClose(value) : 'Tot de con begint'}
					/>
				)}
			>
				<DayPicker
					value={day ? [day] : []}
					mode="day"
					marked={days.map((item) => item.day)}
					min={getDutchDay(new Date())}
					max={firstDay ? getDayBefore(firstDay) : undefined}
					ariaLabel={label}
					onValueChange={([picked]) => onValueChange(picked ? `${picked}T${time}` : '')}
				/>
				<Field label="Om">
					<Select
						size="small"
						items={buildTimeChoices(day || getDutchDay(new Date()), {
							value: time,
							hasNight: false,
						})}
						value={time}
						disabled={!day}
						onValueChange={(chosen) => onValueChange(`${day}T${chosen ?? time}`)}
					/>
				</Field>
			</Popover>
		</Field>
	);
};

// "Rooster": who puts the staff in it, until when, how long a block is and how many stand in one, taken over from last
// time.
const RosterStep = ({
	form,
	onFormChange,
	start,
}: EditionStepProps) => {
	const { conDraft } = form;
	const { latest } = start;
	const isBlockLengthOfLatest = latest?.conDraft.blockMinutes === conDraft.blockMinutes;
	const changeCon = (change: Partial<ConDraft>) => onFormChange({
		...form,
		conDraft: {
			...conDraft,
			...change,
		},
	});

	return (
		<div className="new-edition-fields is-narrow">
			<div className="new-edition-group">
				<p className="body is-small new-edition-group-title">Wie zet de staff in het rooster?</p>
				<RadioGroup
					variant="card"
					ariaLabel="Wie zet de staff in het rooster?"
					items={[
						{
							value: 'choose',
							label: 'Iedereen kiest zelf',
							description: 'De staff tikt zelf blokken aan tot het inschrijven sluit. Daarna vul jij de gaten.',
						},
						{
							value: 'assign',
							label: 'Ik deel iedereen in',
							description: 'De staff geeft door wanneer ze kunnen. Jij zet ze in blokken en verstuurt het rooster; iedereen krijgt een melding.',
						},
					]}
					value={conDraft.isTeamFillingRoster ? 'assign' : 'choose'}
					onValueChange={(way) => changeCon({ isTeamFillingRoster: way === 'assign' })}
				/>
				<p className="body is-caption new-edition-note">Iemand zonder account zet jij altijd zelf in.</p>
			</div>
			<DeadlineField
				value={conDraft.signupClosesAt}
				days={conDraft.days}
				isTeamFillingRoster={conDraft.isTeamFillingRoster}
				onValueChange={(signupClosesAt) => changeCon({ signupClosesAt })}
			/>
			<Field
				label="Blokken van"
				description={latest && isBlockLengthOfLatest ? `Zoals bij ${latest.name}.` : undefined}
			>
				<Select
					items={BLOCK_LENGTHS}
					value={String(conDraft.blockMinutes)}
					onValueChange={(minutes) => changeCon({ blockMinutes: Number(minutes ?? conDraft.blockMinutes) })}
				/>
			</Field>
			<FieldRow>
				<Field label="Minimaal op de stand">
					<NumberField
						min={1}
						max={50}
						value={conDraft.minPerBlock}
						onValueChange={(minPerBlock) => changeCon({ minPerBlock })}
					/>
				</Field>
				<Field
					label="Maximaal op de stand"
					description="Daarna is een blok vol."
				>
					<NumberField
						min={1}
						max={50}
						value={conDraft.maxPerBlock}
						onValueChange={(maxPerBlock) => changeCon({ maxPerBlock })}
					/>
				</Field>
			</FieldRow>
		</div>
	);
};

type StandDialogProps = {
	// The con as it is filled in so far.
	value: ConDraft;
	// Called with what changed, on "Opslaan".
	onConfirm: (change: Partial<ConDraft>) => void;
	// Called when it closes without changing anything.
	onClose: () => void;
};

// "Stand en kaartverkoop": what comes from last time and a one-off con fills in itself: the stand, the staff's entrance,
// and whether a visitor needs a ticket of the con and where those are sold.
const StandDialog = ({
	value,
	onConfirm,
	onClose,
}: StandDialogProps) => {
	const [draft, setDraft] = useState({
		stand: value.stand,
		staffEntrance: value.staffEntrance,
		isConTicketNeeded: value.isConTicketNeeded,
		ticketUrl: value.ticketUrl,
	});

	return (
		<Modal
			open
			title="Stand en kaartverkoop"
			text="Mag leeg blijven; het kan ook later nog."
			confirmLabel="Opslaan"
			onConfirm={() => onConfirm(draft)}
			onClose={onClose}
		>
			<FieldRow>
				<Field label="Stand">
					<TextInput
						maxLength={100}
						placeholder="F12"
						value={draft.stand}
						onChange={(change) => setDraft({
							...draft,
							stand: change.target.value,
						})}
					/>
				</Field>
				<Field label="Ingang voor de staff">
					<TextInput
						maxLength={100}
						placeholder="Hal 7"
						value={draft.staffEntrance}
						onChange={(change) => setDraft({
							...draft,
							staffEntrance: change.target.value,
						})}
					/>
				</Field>
			</FieldRow>
			<Switch
				label="Bezoekers hebben een eigen conticket nodig"
				description="Op de eventpagina staat het, met een link naar de kaartverkoop"
				checked={draft.isConTicketNeeded}
				onCheckedChange={(isConTicketNeeded) => setDraft({
					...draft,
					isConTicketNeeded,
				})}
			/>
			{draft.isConTicketNeeded && (
				<Field label="Kaartverkoop">
					<TextInput
						type="url"
						maxLength={300}
						placeholder="https://"
						value={draft.ticketUrl}
						onChange={(change) => setDraft({
							...draft,
							ticketUrl: change.target.value,
						})}
					/>
				</Field>
			)}
		</Modal>
	);
};

// What last time's staff brought, of whoever is on the staff again.
const findPackingToCopy = ({ conDraft }: EditionDraft, { latest }: NewEditionStart) => (latest?.packing ?? []).filter((item) => (
	conDraft.staff.some((person) => isSamePerson(person, item.person))
));

// One part of the edition in the check: its title, what was filled in, and its step to change it.
type EditionPart = {
	// The step that asks for it. Defaults to none: the part has a dialog of its own here.
	step?: NewEditionStep;
	title: string;
	facts: Fact[];
};

// "Opbouw 9:00 · Meet & greet 13:00" for the programme of one day.
const formatDayProgramme = (programme: ProgrammePartDraft[], dayIndex: number): string => {
	const parts = programme.filter((part) => part.dayIndex === dayIndex);

	return parts.map((part) => `${part.title} ${formatTimeOfDay(part.startsAt)}`).join(' · ') || 'Geen programma';
};

// Every part of the edition, in the order of the steps.
const buildEditionParts = (form: EditionDraft, start: NewEditionStart): EditionPart[] => {
	const { draft, conDraft, programme } = form;
	const { convention, latest } = start;
	const withoutAccount = conDraft.staff.filter((person) => person.memberId === undefined);
	const packingCount = findPackingToCopy(form, start).length;

	return [
		{
			step: 'naam',
			title: 'Naam en foto',
			facts: [
				{
					label: 'Naam',
					value: draft.name.trim(),
				},
				...(convention
					? []
					: [{
						label: 'Plek',
						value: draft.place.trim(),
					}]),
				{
					label: 'Afbeelding',
					value: draft.photo || !convention ? 'Een eigen foto' : `De afbeelding van ${convention.name}`,
				},
			],
		},
		{
			step: 'dagen',
			title: 'Dagen',
			facts: conDraft.days.map((day) => ({
				label: formatDayName(day.day),
				value: `${formatTimeOfDay(day.opensAt)} – ${formatTimeOfDay(day.closesAt)} · ${formatBlockCount(countBlocksInDay(day, conDraft.blockMinutes))}`,
			})),
		},
		{
			step: 'programma',
			title: 'Programma',
			facts: programme.length === 0
				? [{
					label: 'Onderdelen',
					value: 'Nog geen. Dat mag ook later.',
				}]
				: conDraft.days.map((day, index) => ({
					label: formatDayName(day.day),
					value: formatDayProgramme(programme, index),
				})),
		},
		{
			step: 'rooster',
			title: 'Rooster',
			facts: [
				{
					label: 'Wie',
					value: formatRosterWay(conDraft),
				},
				{
					label: conDraft.isTeamFillingRoster ? 'Doorgeven tot' : 'Inschrijven tot',
					value: conDraft.signupClosesAt ? formatSignupClose(conDraft.signupClosesAt) : 'De con begint',
				},
				{
					label: 'Blokken',
					value: `${NUMBER_FORMAT.format(conDraft.blockMinutes / 60)} uur · ${conDraft.minPerBlock} tot ${conDraft.maxPerBlock} per blok`,
				},
			],
		},
		{
			step: 'staff',
			title: 'Staff',
			facts: [
				{
					label: formatPeople(conDraft.staff.length),
					value: conDraft.staff.length > 0 ? formatList(conDraft.staff.map((person) => getFirstName(person.name))) : 'Nog niemand',
				},
				...(withoutAccount.length > 0
					? [{
						label: 'Zonder account',
						value: `${formatList(withoutAccount.map((person) => getFirstName(person.name)))}: die zet jij in het rooster`,
					}]
					: []),
			],
		},
		{
			title: latest ? `Van ${latest.name}` : 'Stand en kaartverkoop',
			facts: [
				{
					label: 'Stand en ingang',
					value: [conDraft.stand, conDraft.staffEntrance].filter(Boolean).join(', ') || 'Nog niet ingevuld',
				},
				{
					label: 'Kaartverkoop',
					value: conDraft.isConTicketNeeded ? conDraft.ticketUrl.replace(/^https?:\/\//, '') || 'Nog niet ingevuld' : 'Geen conticket nodig',
				},
				...(packingCount > 0
					? [{
						label: 'Meenemen',
						value: `${packingCount === 1 ? '1 ding' : `${packingCount} dingen`} van wie er weer bij is`,
					}]
					: []),
			],
		},
	];
};

type CheckStepProps = EditionStepProps & {
	// What is still missing: its part is marked and says what.
	missing: MissingPart[];
	// The address of a step, for a part's "Aanpassen".
	buildStepUrl: (step: NewEditionStep) => string;
};

// "Controleren": every part with "Aanpassen", marked when it still misses something, and beside it how the edition will
// stand in the agenda.
const CheckStep = ({
	form,
	onFormChange,
	start,
	missing,
	buildStepUrl,
}: CheckStepProps) => {
	const [isStandOpen, setIsStandOpen] = useState(false);

	return (
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
				className="new-edition-parts"
			>
				{buildEditionParts(form, start).map(({ step, title, facts }) => {
					const problems = missing.filter((part) => part.step === step);

					return (
						<div
							key={title}
							className={classNames('new-edition-part', problems.length > 0 && 'is-missing')}
						>
							<Card
								variant="filled"
								title={title}
								action={step
									? {
										value: problems.length > 0 ? 'Aanvullen' : 'Aanpassen',
										variant: 'text',
										url: buildStepUrl(step),
									}
									: {
										value: 'Aanpassen',
										variant: 'text',
										onClick: () => setIsStandOpen(true),
									}}
							>
								{problems.map((problem) => (
									<p
										key={problem.name}
										className="body is-small new-edition-problem"
									>
										{problem.text}
									</p>
								))}
								{problems.length === 0 && (
									<FactList
										variant="label-column"
										items={facts}
									/>
								)}
							</Card>
						</div>
					);
				})}
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
			>
				<EditionPreview
					form={form}
					start={start}
				/>
			</Column>
			{isStandOpen && (
				<StandDialog
					value={form.conDraft}
					onConfirm={(change) => {
						onFormChange({
							...form,
							conDraft: {
								...form.conDraft,
								...change,
							},
						});
						setIsStandOpen(false);
					}}
					onClose={() => setIsStandOpen(false)}
				/>
			)}
		</Columns>
	);
};

type StepButtonsProps = {
	// The address of the step before, for "Terug". Defaults to none: the first step has no way back.
	backUrl?: string;
	// A line before the buttons, such as what is still missing. Defaults to none.
	note?: string;
	// The button that goes on: a link to the next step, or "Publiceren". Below the desktop width it stands in the card of
	// the tab bar instead.
	action: ButtonProps;
};

// "Terug" and the button that goes on, at the foot of a step.
const StepButtons = ({
	backUrl,
	note,
	action,
}: StepButtonsProps) => (
	<div className="new-edition-foot">
		{note && <p className="body is-small new-edition-note">{note}</p>}
		<div className="new-edition-buttons">
			{backUrl && (
				<Button
					variant="outline"
					value="Terug"
					url={backUrl}
				/>
			)}
			<Button
				{...action}
				className="new-edition-next"
			/>
		</div>
	</div>
);

// The title of each step and what it asks. `latestName` is the newest edition the step takes over from.
const getStepHead = (step: NewEditionStep, latestName: string | undefined, isTeamFillingRoster: boolean): StepHeadProps => {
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
				text: isTeamFillingRoster
					? 'Wie je kiest, krijgt na het publiceren een melding en geeft door wanneer die kan.'
					: 'Wie je kiest, krijgt na het publiceren een melding en kiest zelf blokken.',
			};
		case 'controleren':
			return {
				title: 'Controleren',
				text: 'Klopt het? Pas een deel aan, of publiceer. Opslaan als concept kan altijd, bovenaan.',
			};
	}
};

const NewEditionPage = () => {
	const searchParams = useSearchParams();
	const router = useRouter();
	const queryClient = useQueryClient();
	const { own, modules, setMenuPath } = useDashboard();
	const save = useSaveEventDraft();
	const conventionFromAddress = Number(searchParams.get('conventie')) || undefined;
	// The draft the steps go on with: the one in the address, or the one just saved, until the address has it too.
	const [savedId, setSavedId] = useState<number>();
	const eventId = savedId ?? (Number(searchParams.get('id')) || undefined);
	// The convention picked in the first step; null for a one-off con, undefined until one is picked.
	const [pickedId, setPickedId] = useState<number | null>();
	// A new edition without a convention in the address starts as a one-off con; a draft keeps the one it was saved with.
	const chosenId = pickedId === undefined ? conventionFromAddress ?? (eventId === undefined ? null : undefined) : pickedId;
	const firstStep: NewEditionStep = conventionFromAddress === undefined && eventId === undefined ? 'conventie' : 'naam';
	const step = STEPS.find((item) => item.key === searchParams.get('stap'))?.key ?? firstStep;
	const stepIndex = STEPS.findIndex((item) => item.key === step);
	const [form, setForm] = useState<EditionDraft>();
	// The edition from before the first of the two clicks that pick its days, so the days that stay keep what they have.
	const [beforePick, setBeforePick] = useState<EditionDraft>();
	// What is being saved. "Publiceren" stays until the browser has moved on to the event.
	const [savingStatus, setSavingStatus] = useState<Enums<'event_status'>>();
	const choice = {
		eventId,
		conventionId: chosenId,
	};
	const start = useQuery({
		...newEditionQuery(choice),
		// A published con has left the steps: loading it again would show the page as missing just before it moves on.
		enabled: savingStatus !== 'published',
	});
	const startData = start.data ?? {};
	const { convention, latest, saved } = startData;
	const conventionId = chosenId === undefined ? saved?.conDraft.conventionId ?? null : chosenId;
	// What the first step has typed is not asked yet, so it shows while the convention picked there loads.
	const isWaiting = step !== 'conventie' || (eventId !== undefined && pickedId === undefined);
	const isGone = isWaiting && start.data === null;
	const startForm = form ?? buildStartForm(startData);
	const current: EditionDraft = {
		...startForm,
		conDraft: {
			...startForm.conDraft,
			conventionId,
		},
	};
	const missing = findMissingParts(current, convention !== undefined);
	const canOpenCons = modules.some((module) => module.key === 'cons');
	const conventionUrl = convention && canOpenCons ? buildConventionUrl(convention.id) : undefined;

	// An edition of a convention is a step under that convention, so the menu marks "Cons", as on its page.
	useEffect(() => {
		if (conventionUrl) {
			setMenuPath(conventionUrl);
		}
	}, [conventionUrl, setMenuPath]);

	// The address of a step, with the draft or the convention chosen in it, so a reload starts from the same.
	const buildStepUrl = (target: NewEditionStep): string => buildNewEditionUrl({
		eventId,
		conventionId: eventId === undefined ? conventionId ?? undefined : undefined,
		step: target,
	});

	// Every change but a pick of days ends that pick.
	const changeForm = (next: EditionDraft) => {
		setBeforePick(undefined);
		setForm(next);
	};

	const changeCon = (change: Partial<ConDraft>) => changeForm({
		...current,
		conDraft: {
			...current.conDraft,
			...change,
		},
	});

	const handleSave = (status: Enums<'event_status'>) => {
		const dates = getConDates(current.conDraft);
		const hasDays = current.conDraft.days.length > 0;

		setSavingStatus(status);
		save.mutate({
			status,
			// A draft goes on showing the convention's picture; an edition that goes out gets it as its own.
			draft: {
				...current.draft,
				photo: current.draft.photo ?? (status === 'published' ? convention?.picture : undefined),
			},
			conDraft: current.conDraft,
			programme: current.programme,
			packing: status === 'published' ? findPackingToCopy(current, startData) : undefined,
			startsAt: hasDays ? parseDutchDateTime(`${dates.date}T${dates.startTime}`) : undefined,
			endsAt: hasDays ? parseDutchDateTime(`${dates.lastDate}T${dates.endTime}`) : undefined,
			source: saved?.source,
			isCopy: false,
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
				setForm((now) => (now === form ? undefined : now));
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
	const staffCount = current.conDraft.staff.length;
	let nextValue = nextStep ? `Verder: ${nextStep.label.toLowerCase()}` : 'Publiceren';

	if (step === 'staff') {
		nextValue = `Verder met ${formatPeople(staffCount)}`;
	}

	// The button that goes on: the next step, once this one has what it cannot do without, or "Publiceren".
	const isLoaded = start.isSuccess && start.data !== null && !start.isFetching;
	const nextAction: ButtonProps = nextStep
		? {
			value: nextValue,
			url: buildStepUrl(nextStep.key),
			disabled: missing.some((part) => part.step === step),
		}
		: {
			value: nextValue,
			disabled: missing.length > 0 || !isLoaded || savingStatus === 'concept',
			isPending: savingStatus === 'published',
			onClick: () => handleSave('published'),
		};
	const actions: HeaderAction[] = [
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
	let footNote: string | undefined;

	if (step === 'controleren' && missing.length > 0) {
		footNote = `Nog nodig om te publiceren: ${formatList(missing.map((part) => part.name))}. Opslaan als concept kan al.`;
	} else if (step === 'controleren' && current.conDraft.isTeamFillingRoster) {
		footNote = 'Na het publiceren krijgt de staff een melding en geeft iedereen door wanneer die kan.';
	} else if (step === 'controleren') {
		footNote = 'Na het publiceren krijgt de staff een melding en kiest iedereen zelf blokken.';
	}

	// The first step asks nothing that has to load, so the frame waits for the draft and the newest edition only in the
	// steps after it.
	return (
		<div className="new-edition">
			<DashboardPage
				title="Nieuwe editie"
				currentPath={conventionUrl}
				parent={convention && conventionUrl
					? {
						value: convention.name,
						url: conventionUrl,
					}
					: undefined}
				// Whoever plans may only read "Cons", but makes the edition here.
				isOwn
				letterMark={convention && {
					value: convention.shortName,
					tone: convention.colour,
					src: convention.logoUrl,
				}}
				facts={convention ? [{ text: latest ? `${convention.name} · de vorige was ${latest.name}` : convention.name }] : []}
				step={{
					number: stepIndex + 1,
					count: STEPS.length,
					label: STEPS[stepIndex]?.label ?? '',
					note: STEPS[stepIndex]?.note?.toLowerCase(),
				}}
				actions={actions}
				query={combineQueries(isWaiting ? [start] : [], isGone ? null : startData)}
				failedText="De editie is niet geladen."
				missing={{
					title: 'Dit concept is er niet meer',
					text: 'Het is gepubliceerd of verwijderd, of de conventie bestaat niet meer.',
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
									<StepHead {...getStepHead(step, latest?.name, current.conDraft.isTeamFillingRoster)} />
									{step === 'conventie' && (
										<div className="new-edition-fields is-narrow">
											<ConventionPicker
												value={conventionId}
												onValueChange={(id) => {
													setPickedId(id);

													// A new edition starts again from the convention picked; a saved draft keeps what it has.
													if (eventId === undefined) {
														setForm(undefined);
													}
												}}
											/>
										</div>
									)}
									{step === 'naam' && (
										<NameStep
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
										<RosterStep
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
										<CheckStep
											form={current}
											onFormChange={changeForm}
											start={startData}
											missing={missing}
											buildStepUrl={buildStepUrl}
										/>
									)}
									<StepButtons
										backUrl={previousStep && buildStepUrl(previousStep.key)}
										note={footNote}
										action={nextAction}
									/>
								</Column>
							</Columns>
				)}
			</DashboardPage>
		</div>
	);
};

export default NewEditionPage;

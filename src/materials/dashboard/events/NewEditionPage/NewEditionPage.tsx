'use client';

// NewEditionPage is "Evenementen › Nieuwe editie", at /dashboard/evenementen/nieuwe-editie/ (?conventie= to start with a
// convention chosen): a new edition of a con in five steps. Which con, then its name and days with the opening hours of
// last time, the roster taken over from last time with until when the staff signs up, who helps (last time's staff to
// tick), and a check of it all before it is published or saved as a draft. The new edition takes over the photo, the
// texts, the place, the stand and the ticket link of the convention's newest edition (without one, the convention's
// place); what publishing needs and nothing gives (a photo, the place of a con without a convention), the steps ask for.
// Only the event team gets here; the database refuses anyone else.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { EMPTY_CON_DRAFT, EMPTY_EVENT_DRAFT, newEditionQuery, useSaveEventDraft } from '@/data/events/eventDraft';
import type { EventDraft, NewEditionStart } from '@/data/events/eventDraft';
import { useDashboard } from '@/hooks/useDashboard';
import { buildEventPageUrl, DRAFT_EVENTS_URL } from '@/lib/events/buildEventUrls';
import { findMissingEventFields } from '@/lib/events/findMissingEventFields';
import { formatBlockCount } from '@/lib/events/formatBlockCount';
import { formatDate, formatDaysWithMonth, getDutchDay, parseDutchDateTime } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/members/getFirstName';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import ConventionPicker from '@/materials/dashboard/cons/ConventionPicker/ConventionPicker';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import AddStaffDialog from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog';
import type { PickedStaff } from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog';
import { BLOCK_LENGTHS, countBlocksInDay, getConDates } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import type { ConDayDraft, ConDraft } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import EventPhotoField from '@/materials/dashboard/events/EventPhotoField/EventPhotoField';
import EventPreview from '@/materials/dashboard/events/EventPreview/EventPreview';
import type { MissingEventFields } from '@/materials/dashboard/events/EventPreview/EventPreview';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import DayPicker from '@/materials/forms/DayPicker/DayPicker';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Enums } from '@/types/database.types';

// The steps, in their order.
const STEPS = [
	{
		key: 'convention',
		label: 'Conventie',
	},
	{
		key: 'days',
		label: 'Naam en dagen',
	},
	{
		key: 'roster',
		label: 'Rooster',
	},
	{
		key: 'staff',
		label: 'Staff',
	},
	{
		key: 'check',
		label: 'Controleren',
	},
] as const;

type NewEditionStep = (typeof STEPS)[number]['key'];

// The new edition as the steps fill it in: the event's part and the con's part of the plan form.
type NewEditionForm = {
	draft: EventDraft;
	conDraft: ConDraft;
};

// The opening hours a day gets when there is no last time to take them from.
const DEFAULT_HOURS = {
	opensAt: '10:00',
	closesAt: '18:00',
};

const DAY = 24 * 60 * 60 * 1000;

// Every half hour of the day, for the opening hours and the time signing up closes ("10:00", "10:30" …).
const HALF_HOURS = Array.from({ length: 48 }, (_, index) => `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 === 0 ? '00' : '30'}`);
const TIME_CHOICES = HALF_HOURS.map((time) => ({
	value: time,
	label: time,
}));

// The times signing up can close: the half hours, and a minute before midnight.
const CLOSING_TIME_CHOICES = [
	...TIME_CHOICES,
	{
		value: '23:59',
		label: '23:59',
	},
];

const HOURS_FORMAT = new Intl.NumberFormat('nl-NL');

// The form the steps start from: the newest edition's event and con with its name, days, staff and signing up left
// for this edition, or an empty con of the convention or without one.
const buildStartForm = (conventionId: number | null, start: NewEditionStart | undefined): NewEditionForm => {
	const emptyForm: NewEditionForm = {
		draft: {
			...EMPTY_EVENT_DRAFT,
			kind: 'con',
			name: start ? `${start.conventionName} ` : '',
			place: start?.conventionPlace ?? '',
		},
		conDraft: {
			...EMPTY_CON_DRAFT,
			conventionId,
		},
	};
	const sourceCon = start?.latest?.source.conDraft;

	if (!start?.latest || !sourceCon) {
		return emptyForm;
	}

	return {
		draft: {
			...start.latest.draft,
			name: `${start.conventionName} `,
			date: '',
			lastDate: '',
			startTime: '',
			endTime: '',
		},
		conDraft: {
			...sourceCon,
			conventionId,
			days: [],
			staff: [],
			signupClosesAt: '',
			setupAt: '',
		},
	};
};

// Every day from the first to the last, each with the opening hours of the same day last time (the last day's for any
// further day), or the standard hours.
const buildDays = (first: string, last: string, sourceDays: ConDayDraft[]): ConDayDraft[] => {
	const days: ConDayDraft[] = [];
	const firstTime = new Date(`${first}T12:00:00Z`).getTime();
	const lastTime = new Date(`${last}T12:00:00Z`).getTime();

	for (let time = firstTime; time <= lastTime; time += DAY) {
		const hours = sourceDays[days.length] ?? sourceDays.at(-1) ?? DEFAULT_HOURS;

		days.push({
			day: new Date(time).toISOString().slice(0, 10),
			opensAt: hours.opensAt,
			closesAt: hours.closesAt,
		});
	}

	return days;
};

// The day before a day, as the database writes a date ("2027-12-10" for "2027-12-11").
const getDayBefore = (day: string): string => new Date(new Date(`${day}T12:00:00Z`).getTime() - DAY).toISOString().slice(0, 10);

// "Za 11 dec" for a day of the con.
const formatShortDay = (day: string): string => {
	const text = formatDate(`${day}T12:00:00Z`, 'shortWeekdayShortDay');

	return text.charAt(0).toUpperCase() + text.slice(1);
};

// "Dinsdag 7 december, 23:59" for the moment signing up closes.
const formatSignupClose = (moment: string): string => {
	const text = formatDate(parseDutchDateTime(moment), 'weekdayDay');

	return `${text.charAt(0).toUpperCase()}${text.slice(1)}, ${moment.slice(11, 16)}`;
};

// Whether the name and the days are filled in, each day closing after it opens: enough to save a draft.
const hasNameAndDays = ({ draft, conDraft }: NewEditionForm): boolean => (
	draft.name.trim() !== ''
	&& conDraft.days.length > 0
	&& conDraft.days.every((day) => day.closesAt > day.opensAt)
);

// Whether the roster's numbers make sense: at least one per block, and no fewer places than are needed.
const hasRosterNumbers = ({ conDraft }: NewEditionForm): boolean => (
	(conDraft.minPerBlock ?? 0) >= 1 && (conDraft.maxPerBlock ?? 0) >= (conDraft.minPerBlock ?? 0)
);

// The line under a step that is done, in the list of steps.
const buildStepSub = (step: NewEditionStep, form: NewEditionForm, conventionName: string | undefined): string | undefined => {
	const { conDraft } = form;
	const dates = getConDates(conDraft);

	if (step === 'convention') {
		return conventionName ?? 'Eenmalig, zonder conventie';
	}

	if (step === 'days' && dates.date) {
		return formatDaysWithMonth(`${dates.date}T12:00:00Z`, `${dates.lastDate}T12:00:00Z`);
	}

	if (step === 'roster') {
		return `${HOURS_FORMAT.format(conDraft.blockMinutes / 60)} uur · ${conDraft.minPerBlock} tot ${conDraft.maxPerBlock} per blok`;
	}

	if (step === 'staff') {
		return conDraft.staff.length === 1 ? '1 persoon' : `${conDraft.staff.length} mensen`;
	}

	return undefined;
};

type StepListProps = {
	// The step on screen.
	step: NewEditionStep;
	// The form so far, for the line under each step that is done.
	form: NewEditionForm;
	// The convention's name, under "Conventie". Defaults to none: a con without convention.
	conventionName?: string;
	// Called with a step that is done, to go back to it.
	onStepChange: (step: NewEditionStep) => void;
};

// The five steps down the side from a tablet up: a done step with a check and what was chosen, which it opens again;
// the step on screen marked; the steps to come with their number. On a phone a line names the step on screen instead.
const StepList = ({
	step,
	form,
	conventionName,
	onStepChange,
}: StepListProps) => {
	const current = STEPS.findIndex((item) => item.key === step);

	return (
		<>
			<p className="body is-small new-edition-step-line">{`Stap ${current + 1} van ${STEPS.length} · ${STEPS[current]?.label}`}</p>
			<ol className="new-edition-steps">
				{STEPS.map((item, index) => {
					const sub = index < current ? buildStepSub(item.key, form, conventionName) : undefined;
					const content = (
						<>
							<span className="new-edition-step-mark">
								{index < current ? <Icon name="check" /> : index + 1}
							</span>
							<span className="new-edition-step-text">
								<span className="body is-small new-edition-step-label">{item.label}</span>
								{sub && <span className="body is-caption new-edition-step-sub">{sub}</span>}
							</span>
						</>
					);

					return (
						<li
							key={item.key}
							className={index === current ? 'new-edition-step is-current' : 'new-edition-step'}
						>
							{index < current && (
								<Interactive
									className="new-edition-step-button"
									onClick={() => onStepChange(item.key)}
								>
									{content}
								</Interactive>
							)}
							{index >= current && <span className="new-edition-step-button">{content}</span>}
						</li>
					);
				})}
			</ol>
		</>
	);
};

type StepHeadProps = {
	// The step's title.
	title: string;
	// What the step asks.
	text: string;
};

// The title of a step with what it asks under it.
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

type StepButtonsProps = {
	// The text of the button that goes on ("Verder: rooster").
	nextLabel: string;
	// Whether the step is filled in far enough to go on.
	canGoOn: boolean;
	// Whether going on saves: the button shows a spinner then.
	isPending?: boolean;
	// Called by "Terug". Defaults to none: the first step has no way back.
	onBack?: () => void;
	// Called by the button that goes on.
	onNext: () => void;
};

// "Terug" and the button that goes on, at the foot of a step.
const StepButtons = ({
	nextLabel,
	canGoOn,
	isPending = false,
	onBack,
	onNext,
}: StepButtonsProps) => (
	<div className="new-edition-buttons">
		{onBack && (
			<Button
				variant="outline"
				value="Terug"
				onClick={onBack}
			/>
		)}
		<Button
			value={nextLabel}
			disabled={!canGoOn}
			isPending={isPending}
			onClick={onNext}
		/>
	</div>
);

type FormStepProps = {
	// The form so far.
	form: NewEditionForm;
	// Called with the form after a change.
	onFormChange: (form: NewEditionForm) => void;
	// The newest edition's name, which the edition takes over from ("Zomer 2027"). Defaults to none.
	latestName?: string;
};

type DaysStepProps = FormStepProps & {
	// The days of the newest edition, whose opening hours the days take over, day by day. Empty without one.
	sourceDays: ConDayDraft[];
	// Whether the step asks where the con is: a con without a convention has no place to take over.
	isPlaceAsked: boolean;
};

// "Naam en dagen": the name, for a con without a convention the place, the first and the last day on a calendar from
// today on, and per day its opening hours, taken over from last time, as half hours to choose. A day can go again.
const DaysStep = ({
	form,
	onFormChange,
	latestName,
	sourceDays,
	isPlaceAsked,
}: DaysStepProps) => {
	const { draft, conDraft } = form;
	const dates = getConDates(conDraft);
	// One day picked is the first and the last day at once, and the calendar waits for the last.
	const pickedDays = dates.date === dates.lastDate ? [dates.date].filter(Boolean) : [dates.date, dates.lastDate];

	const changeDay = (changed: ConDayDraft) => onFormChange({
		...form,
		conDraft: {
			...conDraft,
			days: conDraft.days.map((day) => (day.day === changed.day ? changed : day)),
		},
	});

	return (
		<>
			<Field
				label="Naam"
				description="Zo staat hij in de agenda en op Start."
			>
				<TextInput
					required
					maxLength={100}
					value={draft.name}
					onChange={(change) => onFormChange({
						...form,
						draft: {
							...draft,
							name: change.target.value,
						},
					})}
				/>
			</Field>
			{isPlaceAsked && (
				<Field
					label="Plek"
					description="Wat iedereen ziet, zoals Jaarbeurs Utrecht."
				>
					<TextInput
						icon="map-pin"
						maxLength={200}
						value={draft.place}
						onChange={(change) => onFormChange({
							...form,
							draft: {
								...draft,
								place: change.target.value,
							},
						})}
					/>
				</Field>
			)}
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 6,
					}}
				>
					<div className="new-edition-group">
						<p className="body is-small new-edition-group-title">Welke dagen?</p>
						<DayPicker
							value={pickedDays}
							mode="stretch"
							min={getDutchDay(new Date())}
							ariaLabel="Welke dagen?"
							onValueChange={([first, last]) => onFormChange({
								...form,
								conDraft: {
									...conDraft,
									days: first ? buildDays(first, last ?? first, sourceDays) : [],
								},
							})}
						/>
						<p className="body is-caption new-edition-note">Klik de eerste en de laatste dag.</p>
					</div>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 6,
					}}
				>
					<div className="new-edition-group">
						<p className="body is-small new-edition-group-title">{latestName ? `Openingstijden van ${latestName}` : 'Openingstijden'}</p>
						{conDraft.days.length === 0 && <p className="body is-small new-edition-note">Kies eerst de dagen.</p>}
						{conDraft.days.map((day) => (
							<div
								key={day.day}
								className="new-edition-day"
							>
								<span className="new-edition-day-name">
									<span className="body is-small">{formatShortDay(day.day)}</span>
									<span className="body is-caption new-edition-note">{formatBlockCount(countBlocksInDay(day, conDraft.blockMinutes))}</span>
								</span>
								<Select
									size="compact"
									items={TIME_CHOICES}
									value={day.opensAt}
									ariaLabel={`${formatShortDay(day.day)} open om`}
									onValueChange={(opensAt) => changeDay({
										...day,
										opensAt: opensAt ?? day.opensAt,
									})}
								/>
								<span className="body is-small new-edition-note">tot</span>
								<Select
									size="compact"
									items={TIME_CHOICES}
									value={day.closesAt}
									ariaLabel={`${formatShortDay(day.day)} open tot`}
									onValueChange={(closesAt) => changeDay({
										...day,
										closesAt: closesAt ?? day.closesAt,
									})}
								/>
								<Button
									variant="text"
									icon="close"
									ariaLabel={`${formatShortDay(day.day)} weghalen`}
									onClick={() => onFormChange({
										...form,
										conDraft: {
											...conDraft,
											days: conDraft.days.filter((item) => item.day !== day.day),
										},
									})}
								/>
							</div>
						))}
						{conDraft.days.length > 0 && (
							<p className="body is-caption new-edition-note">
								{`Een dag die niet uitkomt op ${HOURS_FORMAT.format(conDraft.blockMinutes / 60)} uur, krijgt aan het eind een korter blok.`}
							</p>
						)}
					</div>
				</Column>
			</Columns>
		</>
	);
};

// "Rooster": until when the staff signs up, on the same calendar with the con's days marked, and the blocks: their
// length and how many stand in one, taken over from last time. Signing up closes from today to the day before the con:
// a moment that has passed would fix the roster before anyone chose, and from the con's first day the roster runs as
// on the day anyway.
const RosterStep = ({
	form,
	onFormChange,
}: FormStepProps) => {
	const { conDraft } = form;
	const firstDay = getConDates(conDraft).date;
	const closesOn = conDraft.signupClosesAt.slice(0, 10);
	const closesAt = conDraft.signupClosesAt.slice(11, 16) || '23:59';

	const changeCon = (change: Partial<ConDraft>) => onFormChange({
		...form,
		conDraft: {
			...conDraft,
			...change,
		},
	});

	return (
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: 6,
				}}
			>
				<div className="new-edition-group">
					<p className="body is-small new-edition-group-title">Inschrijven kan tot</p>
					<p className="body">{conDraft.signupClosesAt ? formatSignupClose(conDraft.signupClosesAt) : 'Tot de con begint'}</p>
					<DayPicker
						value={closesOn ? [closesOn] : []}
						mode="day"
						marked={conDraft.days.map((day) => day.day)}
						min={getDutchDay(new Date())}
						max={firstDay ? getDayBefore(firstDay) : undefined}
						ariaLabel="Inschrijven kan tot"
						onValueChange={([day]) => changeCon({ signupClosesAt: day ? `${day}T${closesAt}` : '' })}
					/>
					<Field label="Om">
						<Select
							size="small"
							items={CLOSING_TIME_CHOICES}
							value={closesAt}
							disabled={!closesOn}
							onValueChange={(time) => changeCon({ signupClosesAt: closesOn ? `${closesOn}T${time ?? closesAt}` : '' })}
						/>
					</Field>
				</div>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 6,
				}}
			>
				<div className="new-edition-group">
					<Field label="Blokken van">
						<Select
							size="small"
							items={BLOCK_LENGTHS}
							value={String(conDraft.blockMinutes)}
							onValueChange={(minutes) => changeCon({ blockMinutes: Number(minutes ?? conDraft.blockMinutes) })}
						/>
					</Field>
					<Field label="Minimaal op de stand">
						<NumberField
							min={1}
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
							value={conDraft.maxPerBlock}
							onValueChange={(maxPerBlock) => changeCon({ maxPerBlock })}
						/>
					</Field>
					<p className="body is-small new-edition-group-title">Het rooster</p>
					<FactList
						variant="end-value"
						items={conDraft.days.map((day) => ({
							label: formatShortDay(day.day),
							value: `${day.opensAt} – ${day.closesAt} · ${formatBlockCount(countBlocksInDay(day, conDraft.blockMinutes))}`,
						}))}
					/>
					<p className="body is-caption new-edition-note">Na het publiceren kiest de staff zelf blokken.</p>
				</div>
			</Column>
		</Columns>
	);
};

type StaffStepProps = FormStepProps & {
	// The staff of the newest edition, to tick. Empty without one.
	sourceStaff: PickedStaff[];
};

// Whether two picks are the same person: the same member, or the same name without an account.
const isSamePerson = (first: PickedStaff, second: PickedStaff): boolean => (
	first.memberId === undefined ? second.memberId === undefined && first.name === second.name : first.memberId === second.memberId
);

// "Staff": who helped last time, to tick (all at once with "Alle … kiezen"), and anyone else, a member or a name
// without an account, through "Staff toevoegen".
const StaffStep = ({
	form,
	onFormChange,
	latestName,
	sourceStaff,
}: StaffStepProps) => {
	const { conDraft } = form;
	const [isAddOpen, setIsAddOpen] = useState(false);
	const isChosen = (person: PickedStaff) => conDraft.staff.some((item) => isSamePerson(item, person));
	const others = conDraft.staff.filter((person) => !sourceStaff.some((item) => isSamePerson(item, person)));
	const listed = [...sourceStaff, ...others];

	const changeStaff = (staff: PickedStaff[]) => onFormChange({
		...form,
		conDraft: {
			...conDraft,
			staff,
		},
	});

	return (
		<>
			{latestName && sourceStaff.length > 0 && (
				<div className="new-edition-staff-head">
					<p className="body is-small new-edition-group-title">{`Bij ${latestName}`}</p>
					<Button
						variant="text"
						value={`Alle ${sourceStaff.length} kiezen`}
						onClick={() => changeStaff([...sourceStaff, ...others])}
					/>
				</div>
			)}
			<div className="new-edition-staff">
				{listed.map((person) => (
					<Checkbox
						key={person.memberId ?? person.name}
						variant="row"
						label={person.name}
						description={person.memberId === undefined ? 'Zonder account · jij zet hem in het rooster' : undefined}
						avatar={{ src: person.avatarUrl }}
						checked={isChosen(person)}
						onCheckedChange={(checked) => changeStaff(checked
							? [...conDraft.staff, person]
							: conDraft.staff.filter((item) => !isSamePerson(item, person)))}
					/>
				))}
			</div>
			<Button
				variant="dashed"
				icon="plus"
				value="Iemand anders toevoegen"
				onClick={() => setIsAddOpen(true)}
			/>
			<AddStaffDialog
				open={isAddOpen}
				takenMemberIds={conDraft.staff.flatMap((person) => (person.memberId === undefined ? [] : [person.memberId]))}
				isPending={false}
				onClose={() => setIsAddOpen(false)}
				onConfirm={(person) => {
					changeStaff([...conDraft.staff, person]);
					setIsAddOpen(false);
				}}
			/>
		</>
	);
};

type CheckStepProps = FormStepProps & {
	// What the edition still needs before it can be published, which the preview lists.
	missing: MissingEventFields;
	// Whether the photo is the newest edition's. Without one the step asks for a photo.
	isPhotoTakenOver: boolean;
	// Called by a part's "Aanpassen" with its step.
	onStepChange: (step: NewEditionStep) => void;
};

// "Controleren": every part with "Aanpassen", what comes from last time, a photo to choose when last time gave none,
// and beside it how the edition will stand in the agenda, with what it still needs before it can be published.
const CheckStep = ({
	form,
	onFormChange,
	latestName,
	missing,
	isPhotoTakenOver,
	onStepChange,
}: CheckStepProps) => {
	const { draft, conDraft } = form;
	const effectiveDraft = {
		...draft,
		...getConDates(conDraft),
	};
	const withoutAccount = conDraft.staff.filter((person) => person.memberId === undefined);
	const edit = (step: NewEditionStep) => ({
		value: 'Aanpassen',
		onClick: () => onStepChange(step),
	});

	return (
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
			>
				<div className="new-edition-check">
					<Card
						variant="filled"
						title="Naam en dagen"
						action={edit('days')}
					>
						<FactList
							variant="label-column"
							items={[
								{
									label: 'Naam',
									value: draft.name.trim(),
								},
								...conDraft.days.map((day) => ({
									label: formatShortDay(day.day),
									value: `${day.opensAt} – ${day.closesAt} · ${formatBlockCount(countBlocksInDay(day, conDraft.blockMinutes))}`,
								})),
							]}
						/>
					</Card>
					<Card
						variant="filled"
						title="Rooster"
						action={edit('roster')}
					>
						<FactList
							variant="label-column"
							items={[
								{
									label: 'Blokken van',
									value: `${HOURS_FORMAT.format(conDraft.blockMinutes / 60)} uur`,
								},
								{
									label: 'Op de stand',
									value: `${conDraft.minPerBlock} tot ${conDraft.maxPerBlock} per blok`,
								},
								{
									label: 'Inschrijven tot',
									value: conDraft.signupClosesAt ? formatSignupClose(conDraft.signupClosesAt) : 'De con begint',
								},
							]}
						/>
					</Card>
					<Card
						variant="filled"
						title="Staff"
						action={edit('staff')}
					>
						<FactList
							variant="label-column"
							items={[
								{
									label: conDraft.staff.length === 1 ? '1 persoon' : `${conDraft.staff.length} mensen`,
									value: conDraft.staff.length > 0 ? formatList(conDraft.staff.map((person) => getFirstName(person.name))) : 'Nog niemand',
								},
								...(withoutAccount.length > 0
									? [{
										label: 'Zonder account',
										value: `${formatList(withoutAccount.map((person) => getFirstName(person.name)))}: jij zet ${withoutAccount.length === 1 ? 'hem' : 'ze'} in het rooster`,
									}]
									: []),
							]}
						/>
					</Card>
					{!isPhotoTakenOver && (
						<Card
							variant="filled"
							title="Foto"
						>
							<EventPhotoField
								photo={draft.photo}
								onChange={(photo) => onFormChange({
									...form,
									draft: {
										...draft,
										photo,
									},
								})}
							/>
						</Card>
					)}
					{latestName && (
						<Card
							variant="filled"
							title={`Van ${latestName}`}
						>
							<FactList
								variant="label-column"
								items={[
									{
										label: 'Stand en ingang',
										value: [conDraft.stand, conDraft.staffEntrance].filter(Boolean).join(', ') || 'Nog niet ingevuld',
									},
									{
										label: 'Kaartverkoop',
										value: conDraft.ticketUrl || 'Geen',
									},
									{
										label: isPhotoTakenOver ? 'Foto en tekst' : 'Tekst',
										value: 'Van de vorige editie',
									},
								]}
							/>
						</Card>
					)}
				</div>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
			>
				<EventPreview
					draft={effectiveDraft}
					conDraft={conDraft}
					isPublished={false}
					missing={missing}
				/>
			</Column>
		</Columns>
	);
};

type NewEditionStepsProps = {
	// The step on screen.
	step: NewEditionStep;
	// Called with the step to show.
	onStepChange: (step: NewEditionStep) => void;
	// The convention chosen; null for a con without one.
	conventionId: number | null;
	// Called with another convention, or null for a con without one.
	onConventionChange: (conventionId: number | null) => void;
	// What the edition starts from, once a convention is chosen and loaded. Defaults to none.
	start?: NewEditionStart;
	// The form so far.
	form: NewEditionForm;
	// Called with the form after a change.
	onFormChange: (form: NewEditionForm) => void;
	// Whether it is being published: "Publiceren" shows a spinner then.
	isPublishing: boolean;
	// Called by "Publiceren".
	onPublish: () => void;
};

// The steps down the side and the step on screen with its buttons.
const NewEditionSteps = ({
	step,
	onStepChange,
	conventionId,
	onConventionChange,
	start,
	form,
	onFormChange,
	isPublishing,
	onPublish,
}: NewEditionStepsProps) => {
	const latestName = start?.latest?.name;
	const sourceCon = start?.latest?.source.conDraft;
	const sourceStaff: PickedStaff[] = (sourceCon?.staff ?? []).map((person) => ({
		memberId: person.memberId,
		name: person.name,
		avatarUrl: person.avatarUrl,
	}));
	const staffCount = form.conDraft.staff.length;
	const missing = findMissingEventFields({
		...form.draft,
		...getConDates(form.conDraft),
	});

	return (
		<Columns className="new-edition-layout">
			<Column
				span={{
					default: 12,
					desktop: 3,
				}}
			>
				<StepList
					step={step}
					form={form}
					conventionName={start?.conventionName}
					onStepChange={onStepChange}
				/>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 9,
				}}
			>
				<div className="new-edition-step-content">
					{step === 'convention' && (
						<>
							<StepHead
								title="Van welke con?"
								text="Een editie hoort bij een conventie. De stand, de kaartverkoop en wat er mee moet, komen dan van de vorige editie."
							/>
							<ConventionPicker
								value={conventionId}
								onValueChange={onConventionChange}
							/>
							<StepButtons
								nextLabel="Verder: naam en dagen"
								canGoOn
								onNext={() => onStepChange('days')}
							/>
						</>
					)}
					{step === 'days' && (
						<>
							<StepHead
								title="Naam en dagen"
								text={latestName ? 'Kies de dagen van de con. Elke dag krijgt de tijden van vorige keer; pas ze aan waar het anders is.' : 'Kies de dagen van de con en wanneer de stand open is.'}
							/>
							<DaysStep
								form={form}
								onFormChange={onFormChange}
								latestName={latestName}
								sourceDays={sourceCon?.days ?? []}
								isPlaceAsked={conventionId === null}
							/>
							<StepButtons
								nextLabel="Verder: rooster"
								canGoOn={hasNameAndDays(form)}
								onBack={() => onStepChange('convention')}
								onNext={() => onStepChange('roster')}
							/>
						</>
					)}
					{step === 'roster' && (
						<>
							<StepHead
								title="Rooster"
								text={latestName ? `Overgenomen van ${latestName}. Kies alleen nog tot wanneer de staff zich kan inschrijven.` : 'Kies tot wanneer de staff zich kan inschrijven, en hoe de blokken zijn.'}
							/>
							<RosterStep
								form={form}
								onFormChange={onFormChange}
							/>
							<StepButtons
								nextLabel="Verder: staff"
								canGoOn={hasRosterNumbers(form)}
								onBack={() => onStepChange('days')}
								onNext={() => onStepChange('staff')}
							/>
						</>
					)}
					{step === 'staff' && (
						<>
							<StepHead
								title="Staff"
								text="Wie je kiest, krijgt na het publiceren een melding en kiest zelf blokken."
							/>
							<StaffStep
								form={form}
								onFormChange={onFormChange}
								latestName={latestName}
								sourceStaff={sourceStaff}
							/>
							<StepButtons
								nextLabel={staffCount === 1 ? 'Verder met 1 persoon' : `Verder met ${staffCount} mensen`}
								canGoOn
								onBack={() => onStepChange('roster')}
								onNext={() => onStepChange('check')}
							/>
						</>
					)}
					{step === 'check' && (
						<>
							<StepHead
								title="Controleren"
								text="Klopt het? Pas een deel aan, of publiceer. Opslaan als concept kan ook, bovenaan."
							/>
							<CheckStep
								form={form}
								onFormChange={onFormChange}
								latestName={latestName}
								missing={missing}
								isPhotoTakenOver={start?.latest?.draft.photo !== undefined}
								onStepChange={onStepChange}
							/>
							<p className="body is-small new-edition-note">Na het publiceren krijgt de staff een melding en kiest iedereen zelf blokken.</p>
							<StepButtons
								nextLabel="Publiceren"
								canGoOn={hasNameAndDays(form) && hasRosterNumbers(form) && !missing.whenAndWhere && !missing.photo}
								isPending={isPublishing}
								onBack={() => onStepChange('staff')}
								onNext={onPublish}
							/>
						</>
					)}
				</div>
			</Column>
		</Columns>
	);
};

// Only the event team plans; the database checks every save again.
const NewEditionPage = () => {
	const searchParams = useSearchParams();
	const router = useRouter();
	const { own } = useDashboard();
	const save = useSaveEventDraft();
	const conventionFromAddress = Number(searchParams.get('conventie')) || undefined;
	const [conventionId, setConventionId] = useState<number | null>(conventionFromAddress ?? null);
	const [step, setStep] = useState<NewEditionStep>(conventionFromAddress === undefined ? 'convention' : 'days');
	const [form, setForm] = useState<NewEditionForm>();
	const [savingStatus, setSavingStatus] = useState<Enums<'event_status'>>();
	const isLoadingStart = conventionId !== null && step !== 'convention';
	const start = useQuery({
		...newEditionQuery(conventionId ?? 0, own.id),
		enabled: conventionId !== null,
	});
	const startData = start.data ?? undefined;
	const current = form ?? buildStartForm(conventionId, conventionId === null ? undefined : startData);
	const facts = startData ? [{ text: startData.latest ? `${startData.conventionName} · de vorige was ${startData.latest.name}` : startData.conventionName }] : [];

	// A new edition takes over from the newest edition: its photo is copied, its programme is not (its times are of the
	// days of last time).
	const handleSave = (status: Enums<'event_status'>) => {
		const dates = getConDates(current.conDraft);
		const latest = conventionId === null ? undefined : startData?.latest;

		setSavingStatus(status);
		save.mutate({
			status,
			draft: current.draft,
			conDraft: current.conDraft,
			startsAt: parseDutchDateTime(`${dates.date}T${dates.startTime}`),
			endsAt: parseDutchDateTime(`${dates.lastDate}T${dates.endTime}`),
			source: latest
				? {
					...latest.source,
					programme: [],
				}
				: undefined,
			isCopy: latest !== undefined,
		}, {
			onSuccess: (eventId) => router.push(status === 'concept' ? DRAFT_EVENTS_URL : buildEventPageUrl(eventId)),
			onSettled: () => setSavingStatus(undefined),
		});
	};

	const actions: HeaderAction[] = step === 'convention'
		? []
		: [{
			value: 'Opslaan als concept',
			variant: 'outline',
			disabled: !hasNameAndDays(current) || savingStatus === 'published',
			isPending: savingStatus === 'concept',
			onClick: () => handleSave('concept'),
		}];
	const steps = (loadedStart?: NewEditionStart) => (
		<NewEditionSteps
			step={step}
			onStepChange={setStep}
			conventionId={conventionId}
			onConventionChange={(id) => {
				setConventionId(id);
				setForm(undefined);
			}}
			start={loadedStart}
			form={current}
			onFormChange={setForm}
			isPublishing={savingStatus === 'published'}
			onPublish={() => handleSave('published')}
		/>
	);

	return (
		<div className="new-edition">
			{!isLoadingStart && (
				<DashboardPage
					title="Nieuwe editie"
					facts={facts}
					actions={actions}
				>
					{steps(conventionId === null ? undefined : startData)}
				</DashboardPage>
			)}
			{isLoadingStart && (
				<DashboardPage
					title="Nieuwe editie"
					facts={facts}
					actions={actions}
					query={start}
					failedText="De conventie is niet geladen."
					missing={{
						title: 'Deze conventie bestaat niet',
						text: 'Kies een andere, of maak een con zonder conventie.',
						action: {
							value: 'Naar het begin',
							url: '/dashboard/evenementen/nieuwe-editie/',
						},
					}}
				>
					{(loadedStart) => steps(loadedStart)}
				</DashboardPage>
			)}
		</div>
	);
};

export default NewEditionPage;

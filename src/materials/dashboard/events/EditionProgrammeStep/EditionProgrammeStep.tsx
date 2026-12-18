// EditionProgrammeStep is the step "Programma" of a new edition of a con: per day what happens when, in the order of the
// day, between the doors opening and closing, which come from the step "Dagen" and are fixed here. Last time's programme
// can be taken over at once. A part is added and changed in a small form under its day, on a phone in a sheet, where one
// day shows at a time. Nothing here is required.

import { useState } from 'react';
import type { SyntheticEvent } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildTimeChoices } from '@/lib/events/buildTimeChoices';
import { addMinutes, isLaterOnDay } from '@/lib/events/calculateConDay';
import { formatDate, formatTimeOfDay } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Card from '@/materials/components/Card/Card';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import type { ConDayDraft } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

// A part of the programme as the steps hold it until the edition is saved.
export type ProgrammePartDraft = {
	// Tells the parts apart; one that is not saved has no id of its own yet.
	key: string;
	// Which day of the con it is on, counted from 0, so it stays on that day when the dates move.
	dayIndex: number;
	// From when ("13:00"). A time before six is in the night after its day.
	startsAt: string;
	// Until when ("13:30"), or empty when nobody said.
	endsAt: string;
	// What happens ("Meet & greet").
	title: string;
	// Where ("Zaal 2"), or empty.
	place: string;
	// Whether only the staff and the event team see it, such as setting up.
	isStaffOnly: boolean;
	// The member who hosts it, taken over with the part. Defaults to none.
	hostMemberId?: number;
};

// The newest edition, whose programme can be taken over.
type LatestProgramme = {
	// Its name ("Zomer 2027").
	name: string;
	items: ProgrammePartDraft[];
};

export type EditionProgrammeStepProps = {
	// The days of the edition with their opening hours, in their order.
	days: ConDayDraft[];
	// The parts of every day.
	items: ProgrammePartDraft[];
	// The newest edition. Defaults to none: there is no programme to take over.
	latest?: LatestProgramme;
	// Called with the parts after one is added, changed or taken out, or after last time's are taken over.
	onItemsChange: (items: ProgrammePartDraft[]) => void;
};

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// "Zaterdag 11 december" above a day, and "Zaterdag" on the switch between the days.
const formatDayName = (day: ConDayDraft): string => capitalize(formatDate(`${day.day}T12:00:00Z`, 'weekdayDay'));
const formatWeekday = (day: ConDayDraft): string => capitalize(formatDate(`${day.day}T12:00:00Z`, 'weekday'));

// A new part starts when the last one on its day ends, else when the doors open, and takes an hour.
const buildNewPart = (day: ConDayDraft, dayIndex: number, dayParts: ProgrammePartDraft[]): ProgrammePartDraft => {
	const startsAt = dayParts.at(-1)?.endsAt || day.opensAt;

	return {
		key: crypto.randomUUID(),
		dayIndex,
		startsAt,
		endsAt: addMinutes(startsAt, 60),
		title: '',
		place: '',
		isStaffOnly: false,
	};
};

// A line of a day's list: a part, or the doors opening or closing.
type ProgrammeLine = {
	key: string;
	startsAt: string;
	endsAt?: string;
	title: string;
	sub: string;
	// The part itself. Defaults to none: the doors, which the step "Dagen" sets.
	part?: ProgrammePartDraft;
};

// The lines of a day in the order they happen: the doors first among things at the same time, closing last.
const buildDayLines = (day: ConDayDraft, dayParts: ProgrammePartDraft[]): ProgrammeLine[] => {
	const lines: ProgrammeLine[] = dayParts.map((part) => ({
		key: part.key,
		startsAt: part.startsAt,
		endsAt: part.endsAt || undefined,
		title: part.title,
		sub: [part.place, part.isStaffOnly && 'alleen de staff'].filter(Boolean).join(' · '),
		part,
	}));
	const opening: ProgrammeLine = {
		key: 'opens',
		startsAt: day.opensAt,
		title: 'Deuren open',
		sub: 'Uit Dagen',
	};
	const closing: ProgrammeLine = {
		key: 'closes',
		startsAt: day.closesAt,
		title: 'Dicht',
		sub: 'Uit Dagen',
	};

	return [
		...lines.filter((line) => isLaterOnDay(day.opensAt, line.startsAt)),
		opening,
		...lines.filter((line) => !isLaterOnDay(day.opensAt, line.startsAt) && isLaterOnDay(day.closesAt, line.startsAt)),
		closing,
		...lines.filter((line) => !isLaterOnDay(day.closesAt, line.startsAt)),
	];
};

type PartFieldsProps = {
	// The day the part is on.
	day: ConDayDraft;
	// The part as it is filled in now.
	value: ProgrammePartDraft;
	// Called with the part after every change.
	onValueChange: (value: ProgrammePartDraft) => void;
};

// The fields of a part: what, from when until when, where, and whether it is for the staff only.
const PartFields = ({
	day,
	value,
	onValueChange,
}: PartFieldsProps) => {
	const changeStart = (startsAt: string) => onValueChange({
		...value,
		startsAt,
		// A part that would end before it starts takes an hour again.
		endsAt: value.endsAt && !isLaterOnDay(value.endsAt, startsAt) ? addMinutes(startsAt, 60) : value.endsAt,
	});

	return (
		<>
			<Field label="Naam">
				<TextInput
					maxLength={100}
					value={value.title}
					onChange={(change) => onValueChange({
						...value,
						title: change.target.value,
					})}
				/>
			</Field>
			<FieldRow>
				<Field label="Van">
					<Select
						items={buildTimeChoices(day.day, { value: value.startsAt })}
						value={value.startsAt}
						onValueChange={(startsAt) => changeStart(startsAt ?? value.startsAt)}
					/>
				</Field>
				<Field label="Tot">
					<Select
						items={buildTimeChoices(day.day, {
							after: value.startsAt,
							value: value.endsAt,
						})}
						value={value.endsAt || null}
						placeholder="Geen eindtijd"
						onValueChange={(endsAt) => onValueChange({
							...value,
							endsAt: endsAt ?? '',
						})}
					/>
				</Field>
			</FieldRow>
			<Field label="Waar">
				<TextInput
					maxLength={100}
					placeholder="Mag leeg"
					value={value.place}
					onChange={(change) => onValueChange({
						...value,
						place: change.target.value,
					})}
				/>
			</Field>
			<Checkbox
				label="Alleen voor de staff"
				description="Zoals de opbouw: de bezoekers zien het niet"
				checked={value.isStaffOnly}
				onCheckedChange={(isStaffOnly) => onValueChange({
					...value,
					isStaffOnly,
				})}
			/>
		</>
	);
};

const EditionProgrammeStep = ({
	days,
	items,
	latest,
	onItemsChange,
}: EditionProgrammeStepProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	// The day on screen on a phone, by its place.
	const [shownIndex, setShownIndex] = useState(0);
	// The part in the form: a new one, or one that is changed, which keeps its key.
	const [editing, setEditing] = useState<ProgrammePartDraft>();
	const isNew = editing !== undefined && !items.some((part) => part.key === editing.key);
	const editingDay = editing && days[editing.dayIndex];
	const canConfirm = editing !== undefined && editing.title.trim() !== '';
	const confirmLabel = isNew ? 'Toevoegen' : 'Opslaan';
	const sortedItems = items.toSorted((first, second) => Number(isLaterOnDay(first.startsAt, second.startsAt)) - Number(isLaterOnDay(second.startsAt, first.startsAt)));
	const shownDays = isPhone ? days.slice(shownIndex, shownIndex + 1) : days;
	// Last time's parts on the days this edition has too.
	const latestItems = (latest?.items ?? []).filter((part) => part.dayIndex < days.length);

	const handleConfirm = () => {
		if (!editing || !canConfirm) {
			return;
		}

		const part = {
			...editing,
			title: editing.title.trim(),
			place: editing.place.trim(),
		};

		onItemsChange([...items.filter((item) => item.key !== part.key), part]);
		setEditing(undefined);
	};

	if (days.length === 0) {
		return (
			<Card
				variant="filled"
				title="Nog geen dagen"
			>
				<p className="body is-small">Een onderdeel hoort bij een dag. Kies eerst de dagen van de con.</p>
			</Card>
		);
	}

	return (
		<div className="edition-programme-step">
			{items.length === 0 && latest && latestItems.length > 0 && (
				<div className="edition-programme-step-offer">
					<IconMark icon="copy" shape="square" />
					<div className="edition-programme-step-offer-text">
						<p className="body is-small edition-programme-step-title">{`Het programma van ${latest.name} overnemen?`}</p>
						<p className="body is-caption edition-programme-step-note">
							{`${formatList([...new Set(latestItems.map((part) => part.title))])}, met dezelfde tijden. Daarna pas je aan wat anders is.`}
						</p>
					</div>
					<Button
						variant="outline"
						value="Overnemen"
						onClick={() => onItemsChange(latestItems)}
					/>
				</div>
			)}

			{isPhone && days.length > 1 && (
				<SegmentedControl
					items={days.map((day, index) => ({
						value: String(index),
						label: formatWeekday(day),
					}))}
					value={String(shownIndex)}
					ariaLabel="Dag"
					onValueChange={(index) => setShownIndex(Number(index))}
				/>
			)}

			<Columns>
				{shownDays.map((day) => {
					const dayIndex = days.indexOf(day);
					const dayParts = sortedItems.filter((part) => part.dayIndex === dayIndex);
					const isEditingHere = !isPhone && editing?.dayIndex === dayIndex;

					return (
						<Column
							key={day.day}
							span={{
								default: 12,
								desktop: 6,
							}}
						>
							<section className="edition-programme-step-day">
								<div className="edition-programme-step-head">
									<h3 className="body is-small edition-programme-step-title">{formatDayName(day)}</h3>
									<p className="body is-caption edition-programme-step-note">{`${formatTimeOfDay(day.opensAt)} – ${formatTimeOfDay(day.closesAt)}`}</p>
								</div>
								<ul className="edition-programme-step-list">
									{buildDayLines(day, dayParts).map(({ part, ...line }) => (
										<li
											key={line.key}
											className={part ? 'edition-programme-step-line' : 'edition-programme-step-line is-fixed'}
										>
											<span className="edition-programme-step-times">
												<span className="body is-small edition-programme-step-title">{formatTimeOfDay(line.startsAt)}</span>
												{line.endsAt && <span className="body is-caption edition-programme-step-note">{formatTimeOfDay(line.endsAt)}</span>}
											</span>
											<span className="edition-programme-step-text">
												<span className="body is-small edition-programme-step-title">{line.title}</span>
												{line.sub && <span className="body is-caption edition-programme-step-note">{line.sub}</span>}
											</span>
											{!part && <Icon name="lock" />}
											{part && (
												<Menu
													triggerLabel={`Acties voor ${part.title}`}
													items={[
														{
															label: 'Aanpassen',
															icon: 'edit',
															onClick: () => setEditing(part),
														},
														{
															label: 'Weghalen',
															icon: 'trash',
															isDanger: true,
															onClick: () => onItemsChange(items.filter((item) => item.key !== part.key)),
														},
													]}
												/>
											)}
										</li>
									))}
								</ul>
								{isEditingHere && (
									<form
										className="edition-programme-step-form"
										onSubmit={(submit: SyntheticEvent) => {
											submit.preventDefault();
											handleConfirm();
										}}
									>
										<PartFields
											day={day}
											value={editing}
											onValueChange={setEditing}
										/>
										<div className="edition-programme-step-buttons">
											<Button
												variant="outline"
												value="Annuleren"
												onClick={() => setEditing(undefined)}
											/>
											<Button
												type="submit"
												value={confirmLabel}
												disabled={!canConfirm}
											/>
										</div>
									</form>
								)}
								{!isEditingHere && (
									<Button
										variant="outline"
										icon="plus"
										iconPosition="start"
										value="Onderdeel toevoegen"
										isWide
										onClick={() => setEditing(buildNewPart(day, dayIndex, dayParts))}
									/>
								)}
							</section>
						</Column>
					);
				})}
			</Columns>

			{isPhone && editing && editingDay && (
				<Modal
					open
					title={isNew ? 'Onderdeel toevoegen' : 'Onderdeel aanpassen'}
					text={formatDayName(editingDay)}
					confirmLabel={confirmLabel}
					cancelLabel=""
					isConfirmDisabled={!canConfirm}
					onConfirm={handleConfirm}
					onClose={() => setEditing(undefined)}
				>
					<PartFields
						day={editingDay}
						value={editing}
						onValueChange={setEditing}
					/>
				</Modal>
			)}

			<p className="body is-caption edition-programme-step-note">
				{items.length === 0 ? 'Niet verplicht. Het kan ook later, onder Programma.' : 'Een onderdeel aanpassen of weghalen kan met ⋯.'}
			</p>
		</div>
	);
};

export default EditionProgrammeStep;

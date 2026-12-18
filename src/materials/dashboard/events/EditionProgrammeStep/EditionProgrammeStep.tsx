// EditionProgrammeStep is the step "Programma" of a new edition of a con: per day what happens when, in the order of the
// day, between the doors opening and closing, which come from the step "Dagen" and are fixed here. Last time's programme
// can be taken over at once. A part is added and changed in a small form under its day, on a phone in a sheet, where one
// day shows at a time. Nothing here is required.

import { useState } from 'react';
import type { SyntheticEvent } from 'react';

import type { ConDayDraft } from '@/data/events/editionDraft';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { addMinutes, isLaterOnDay } from '@/lib/events/calculateConDay';
import { formatDate, formatTimeOfDay } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import Alert from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import ProgrammePartFields, { DEFAULT_PART_MINUTES } from '@/materials/dashboard/events/ProgrammePartFields/ProgrammePartFields';
import type { ProgrammePartValue } from '@/materials/dashboard/events/ProgrammePartFields/ProgrammePartFields';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';

// A part of the programme as the steps hold it until the edition is saved.
export type ProgrammePartDraft = ProgrammePartValue & {
	// Tells the parts apart.
	key: string;
	// Its row, once it is saved.
	id?: number;
	// Which day of the con it is on, counted from 0, so it stays on that day when the dates move.
	dayIndex: number;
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
		endsAt: addMinutes(startsAt, DEFAULT_PART_MINUTES),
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

	const handleEditingChange = (value: ProgrammePartValue) => setEditing((current) => current && {
		...current,
		...value,
	});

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
				<Alert
					tone="neutral"
					icon="copy"
					title={`Het programma van ${latest.name} overnemen?`}
					text={`${formatList([...new Set(latestItems.map((part) => part.title))])}, met dezelfde tijden. Daarna pas je aan wat anders is.`}
					action={{
						variant: 'outline',
						value: 'Overnemen',
						onClick: () => onItemsChange(latestItems),
					}}
				/>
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
										<ListItem
											key={line.key}
											time={{
												from: formatTimeOfDay(line.startsAt),
												until: line.endsAt && formatTimeOfDay(line.endsAt),
											}}
											title={line.title}
											sub={line.sub}
											isMuted={!part}
											trailingIcon={part ? undefined : 'lock'}
											menuItems={part && [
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
										<ProgrammePartFields
											key={editing.key}
											value={editing}
											day={day.day}
											canBeStaffOnly
											onValueChange={handleEditingChange}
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
					<ProgrammePartFields
						value={editing}
						day={editingDay.day}
						canBeStaffOnly
						onValueChange={handleEditingChange}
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

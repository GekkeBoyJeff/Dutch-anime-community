'use client';

// DayPicker is a month of days to pick from: one day, or the first and the last day of a stretch, with the days in
// between filled. The arrows change the month; some days can carry a mark, such as the days of a con, and the days
// outside a range can be closed. It opens on the month of the first day picked, else of the first day marked, else on
// this month.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { formatDate } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';

const WEEKDAYS = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];

export type DayPickerProps = {
	// The days picked, as the database writes a date ("2027-12-11"): one, or the first and the last of a stretch.
	value: string[];
	// 'day' picks one day; 'stretch' picks the first and then the last day, and a click after that starts again.
	mode: 'day' | 'stretch';
	// Days with a mark under their number, such as the days of the con. Defaults to none.
	marked?: string[];
	// The first day that can be picked, as the database writes a date; the days before it are closed. Defaults to none.
	min?: string;
	// The last day that can be picked; the days after it are closed. Defaults to none.
	max?: string;
	// The name a screen reader reads for the month ("Welke dagen?").
	ariaLabel: string;
	// Called with the days picked after a click.
	onValueChange: (value: string[]) => void;
};

// The weeks of a month, Monday first, each day with whether it lies in the month: the days of the month before and after
// fill the first and the last week.
const buildWeeks = (year: number, month: number) => {
	const firstWeekday = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
	const dayCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	const cellCount = Math.ceil((firstWeekday + dayCount) / 7) * 7;
	const weeks: { day: string; number: number; isInMonth: boolean }[][] = [];

	for (let cell = 0; cell < cellCount; cell += 1) {
		const date = new Date(Date.UTC(year, month, cell - firstWeekday + 1));
		const week = Math.floor(cell / 7);

		weeks[week] = [
			...(weeks[week] ?? []),
			{
				day: date.toISOString().slice(0, 10),
				number: date.getUTCDate(),
				isInMonth: date.getUTCMonth() === month,
			},
		];
	}

	return weeks;
};

// The days picked after a click: in 'stretch' mode a first click starts a stretch, a second on or after it ends it, and
// a second before it starts again there.
const pickDay = (value: string[], day: string, mode: DayPickerProps['mode']): string[] => {
	const first = value[0];

	if (mode === 'day' || value.length !== 1 || !first || day < first) {
		return [day];
	}

	return [first, day];
};

const DayPicker = ({
	value,
	mode,
	marked = [],
	min,
	max,
	ariaLabel,
	onValueChange,
}: DayPickerProps) => {
	const shownDay = value[0] ?? marked[0];
	const shownFirst = shownDay ? new Date(`${shownDay}T12:00:00Z`) : new Date();
	const [shown, setShown] = useState({
		year: shownFirst.getUTCFullYear(),
		month: shownFirst.getUTCMonth(),
	});
	const first = value[0];
	const last = value.at(-1);

	const moveMonth = (step: number) => {
		const date = new Date(Date.UTC(shown.year, shown.month + step, 1));

		setShown({
			year: date.getUTCFullYear(),
			month: date.getUTCMonth(),
		});
	};

	return (
		<div className="day-picker">
			<div className="day-picker-head">
				<p className="body day-picker-month">{formatDate(new Date(Date.UTC(shown.year, shown.month, 1, 12)), 'monthWithYear')}</p>
				<Button
					variant="text"
					icon="chevron-left"
					ariaLabel="Vorige maand"
					onClick={() => moveMonth(-1)}
				/>
				<Button
					variant="text"
					icon="chevron-right"
					ariaLabel="Volgende maand"
					onClick={() => moveMonth(1)}
				/>
			</div>
			<table
				className="day-picker-month-days"
				aria-label={ariaLabel}
			>
				<thead>
					<tr>
						{WEEKDAYS.map((weekday) => (
							<th
								key={weekday}
								className="body is-caption day-picker-weekday"
								scope="col"
							>
								{weekday}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{buildWeeks(shown.year, shown.month).map((week) => (
						<tr key={week[0]?.day}>
							{week.map((cell) => {
								const isPicked = cell.day === first || cell.day === last;
								const isClosed = (min !== undefined && cell.day < min) || (max !== undefined && cell.day > max);
								const isBetween = mode === 'stretch' && first !== undefined && last !== undefined && cell.day > first && cell.day < last;

								return (
									<td
										key={cell.day}
										className={classNames(
											'day-picker-cell',
											isBetween && 'is-between',
											value.length === 2 && cell.day === first && first !== last && 'is-first',
											value.length === 2 && cell.day === last && first !== last && 'is-last',
										)}
									>
										<Interactive
											className={classNames(
												'day-picker-day',
												!cell.isInMonth && 'is-outside',
												isPicked && 'is-picked',
												marked.includes(cell.day) && 'is-marked',
											)}
											ariaPressed={isPicked || isBetween}
											ariaLabel={formatDate(new Date(`${cell.day}T12:00:00Z`), 'weekdayDayWithYear')}
											disabled={isClosed}
											onClick={() => onValueChange(pickDay(value, cell.day, mode))}
										>
											{cell.number}
										</Interactive>
									</td>
								);
							})}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
};

export default DayPicker;

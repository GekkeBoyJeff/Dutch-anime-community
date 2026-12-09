'use client';

// MoneyList is the rows of "Geld › Kosten", of one event's costs (in "Geld" and in the event's own "Kosten" tab) and of
// "Inkomsten", per month: each with its date, what it was, the event and who paid, its category and its amount. It runs
// in the browser ('use client') because "Meer laden" shows more rows without loading a new page.

import { useState } from 'react';

import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import Category from '@/materials/dashboard/Category/Category';
import type { CategoryColor } from '@/materials/dashboard/Category/Category';

// One cost, claim or income in the list.
export type MoneyListRow = {
	// Unique in the list, also between a cost and a claim with the same id: 'cost-12', 'claim-4', 'income-3'.
	key: string;
	// The day it was paid or came in; it also decides the month it stands under.
	date: Date;
	// What it was ("Busje huren") or who it came from ("Name Surname").
	title: string;
	// The line under it: the event and who paid ("Dutch Comic Con winter · DAC-rekening").
	sub: string;
	// A coloured word at the end of that line: a claim that was paid (good) or is still on its way (waiting), after a
	// comma; or a Ko-fi name still to link (action), after a dot.
	note?: {
		// The words themselves ("declaratie betaald", "Koppelen").
		text: string;
		// How it looks: green for good, yellow for waiting, heavier text for something to do.
		tone: 'good' | 'waiting' | 'action';
	};
	// The category, as a Category: its name and the colour of its square.
	category: {
		// The name ("Standhuur").
		value: string;
		// The colour of its square (see CategoryColor).
		color: CategoryColor;
	};
	// The amount in cents, so sums stay exact.
	amountCents: number;
	// A claim that is not paid yet: it shows in the list, but counts in no total, because a claim becomes a cost only
	// when it is paid. Defaults to false.
	isPending?: boolean;
	// The row's own page, such as a claim's, opened as a link. Defaults to none.
	url?: string;
	// Opens the row to change it, such as a cost in a panel. Without it and without url the row is only read (no button,
	// no arrow), as for the event team, who cannot change a cost. Defaults to none.
	onSelect?: () => void;
};

export type MoneyListProps = {
	// The rows, newest first.
	items: MoneyListRow[];
	// Writes the amounts as money coming in: green, with a plus. Defaults to false (costs).
	isIncome?: boolean;
	// How many rows show before "Meer laden", which shows this many more. Defaults to all.
	pageSize?: number;
	// A last line with the total, such as "Samen · 7 kosten". Defaults to none.
	total?: string;
};

// A month and its rows.
type MonthGroup = {
	label: string;
	totalCents: number;
	rows: MoneyListRow[];
};

// Puts the rows under their month, in the order they come. The month head carries the month's total, without the
// claims that are not paid yet.
const groupPerMonth = (rows: MoneyListRow[]): MonthGroup[] => {
	const groups: MonthGroup[] = [];

	for (const row of rows) {
		const month = formatDate(row.date, 'monthWithYear');
		const label = month.charAt(0).toUpperCase() + month.slice(1);
		let group = groups.at(-1);

		if (!group || group.label !== label) {
			group = {
				label,
				totalCents: 0,
				rows: [],
			};
			groups.push(group);
		}

		if (!row.isPending) {
			group.totalCents += row.amountCents;
		}

		group.rows.push(row);
	}

	return groups;
};

type MoneyListRowTextProps = {
	row: MoneyListRow;
	isIncome: boolean;
};

// What a row says, from its date to its amount; the same whether the row opens or is only read.
const MoneyListRowText = ({
	row,
	isIncome,
}: MoneyListRowTextProps) => (
	<>
		<span className="money-list-date body is-small">{formatDate(row.date, 'shortDay')}</span>
		<span className="money-list-text">
			<span className="money-list-title body">{row.title}</span>
			<span className="money-list-sub body is-caption">
				{row.sub}
				{row.note && (
					<>
						{row.sub && (row.note.tone === 'action' ? ' · ' : ', ')}
						<span className={`money-list-note is-${row.note.tone}`}>{row.note.text}</span>
					</>
				)}
			</span>
		</span>
		<Category
			value={row.category.value}
			color={row.category.color}
		/>
		<span className={isIncome ? 'money-list-amount is-income' : 'money-list-amount'}>
			{isIncome ? '+ ' : ''}
			{formatEuros(row.amountCents)}
		</span>
	</>
);

// A row with a url or onSelect opens with a click. "Geld" and "Evenementen" both use it, so it lives in the dashboard folder
// instead of next to one page.
const MoneyList = ({
	items,
	isIncome = false,
	pageSize,
	total,
}: MoneyListProps) => {
	const [visibleCount, setVisibleCount] = useState(pageSize ?? items.length);
	const visibleItems = pageSize ? items.slice(0, visibleCount) : items;
	let totalCents = 0;

	for (const row of items) {
		if (!row.isPending) {
			totalCents += row.amountCents;
		}
	}

	return (
		<div className="money-list">
			{groupPerMonth(visibleItems).map((group) => (
				<section
					key={group.label}
					className="money-list-month"
				>
					<h3 className="money-list-month-head body is-small">
						<span>{group.label}</span>
						{!total && <span className="money-list-month-total">{formatEuros(group.totalCents)}</span>}
					</h3>
					<ul className="money-list-rows">
						{group.rows.map((row) => (
							<li key={row.key}>
								{(row.url || row.onSelect) && (
									<Interactive
										url={row.url}
										onClick={row.onSelect}
									>
										<MoneyListRowText
											row={row}
											isIncome={isIncome}
										/>
										<Icon name="chevron-right" />
									</Interactive>
								)}
								{!row.url && !row.onSelect && (
									<div className="money-list-row">
										<MoneyListRowText
											row={row}
											isIncome={isIncome}
										/>
									</div>
								)}
							</li>
						))}
					</ul>
				</section>
			))}

			{total && (
				<p className="money-list-total">
					<span className="body is-small">{total}</span>
					<Title
						value={formatEuros(totalCents)}
						size={4}
						element="span"
					/>
				</p>
			)}

			{pageSize && visibleCount < items.length && (
				<div className="money-list-more">
					<Button
						variant="outline"
						size="small"
						value="Meer laden"
						onClick={() => setVisibleCount(visibleCount + pageSize)}
					/>
				</div>
			)}
		</div>
	);
};

export default MoneyList;

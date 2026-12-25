'use client';

import { useState } from 'react';

import { animateListRows } from '@/lib/animateListRows';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import Category from '@/materials/dashboard/Category/Category';

// Puts the rows under their month, in the order they come. The month head carries the month's total, without the claims
// that are not paid yet. Each group is a month and its rows.
const groupPerMonth = (rows) => {
	const groups = [];

	for (const row of rows) {
		const label = formatDate(row.date, 'monthWithYear');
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

// What a row says, from its date to its amount; the same whether the row opens or is only read.
const MoneyListRowText = ({
	row,
	isIncome,
}) => (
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

/**
 * MoneyList is the rows of "Geld › Kosten", of one event's costs (in "Geld" and in the event's own "Kosten" tab) and of
 * "Inkomsten", per month: each with its date, what it was, the event and who paid, its category and its amount.
 *
 * A row with a url or onSelect opens with a click. It shows the rows it is given and loads nothing: a shape of the
 * dashboard tier.
 */
const MoneyList = ({
	// The rows, newest first.
	items,
	// Writes the amounts as money coming in: green, with a plus. Defaults to false (costs).
	isIncome = false,
	// How many rows show before "Meer laden", which shows this many more. Defaults to all.
	pageSize,
	// A last line with the total, such as "Samen · 7 kosten".
	total,
}) => {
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
						<span className="money-list-month-name">{group.label}</span>
						{!total && <span className="money-list-month-total">{formatEuros(group.totalCents)}</span>}
					</h3>
					<ul
						ref={animateListRows}
						className="money-list-rows"
					>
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
						value="Meer laden"
						onClick={() => setVisibleCount(visibleCount + pageSize)}
					/>
				</div>
			)}
		</div>
	);
};

export default MoneyList;

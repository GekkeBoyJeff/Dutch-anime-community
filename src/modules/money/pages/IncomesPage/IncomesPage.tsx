'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { formatEuros } from '@/lib/formatEuros';
import { matchesSearch } from '@/lib/matchesSearch';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import Hint from '@/materials/dashboard/Hint/Hint';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import IncomeDialog from '@/modules/money/components/IncomeDialog/IncomeDialog';
import KofiLinkDialog from '@/modules/money/components/KofiLinkDialog/KofiLinkDialog';
import MoneyList from '@/modules/money/components/MoneyList/MoneyList';
import type { IncomeFields, IncomeRow, KofiLink } from '@/modules/money/data/incomes';
import { formatIncomeSub, incomesQuery, toIncomeRow, useLinkKofiName, useRemoveIncome, useSaveIncome } from '@/modules/money/data/incomes';
import { INCOME_KINDS } from '@/modules/money/lib/incomeKinds';
import type { IncomeKind } from '@/modules/money/lib/incomeKinds';

// The open dialog: adding or changing an income, or linking a Ko-fi name.
type OpenDialog =
	| { kind: 'income'; income?: IncomeRow }
	| { kind: 'kofi'; income: IncomeRow };

type KindFilter = 'all' | IncomeKind;

// The list shows this many incomes, and "Meer laden" this many more.
const PAGE_SIZE = 20;

// What came in during one year: through Ko-fi (the sum, and how many donations) and everything else.
const sumIncomesOfYear = (incomes: IncomeRow[], year: number) => {
	let kofiCents = 0;
	let kofiCount = 0;
	let otherCents = 0;

	for (const income of incomes) {
		if (new Date(income.received_on).getFullYear() !== year) {
			continue;
		}

		if (income.kind === 'kofi') {
			kofiCents += income.amount_cents;
			kofiCount += 1;
		} else {
			otherCents += income.amount_cents;
		}
	}

	return {
		kofiCents,
		kofiCount,
		otherCents,
	};
};

type IncomeTilesProps = {
	// The year the tiles count.
	year: number;
	// What came in through Ko-fi that year, in cents.
	kofiCents: number;
	// How many Ko-fi donations came in that year.
	kofiCount: number;
	// What else came in that year, in cents.
	otherCents: number;
};

// The year in three tiles: Ko-fi, the rest, and both together (the last only from a tablet up).
const IncomeTiles = ({
	year,
	kofiCents,
	kofiCount,
	otherCents,
}: IncomeTilesProps) => (
	<>
		<Column
			span={{
				default: 6,
				tablet: 4,
			}}
		>
			<NumberTile
				label={`Ko-fi ${year}`}
				value={kofiCents}
				format={formatEuros}
				context={`${kofiCount} ${kofiCount === 1 ? 'donatie' : 'donaties'}, komt vanzelf binnen`}
			/>
		</Column>
		<Column
			span={{
				default: 6,
				tablet: 4,
			}}
		>
			<NumberTile
				label={`Overig ${year}`}
				value={otherCents}
				format={formatEuros}
				context="De stand, sponsors, bijdragen"
			/>
		</Column>
		<Column
			span={{
				default: 12,
				tablet: 4,
			}}
			className="is-hidden"
		>
			<NumberTile
				label="Samen"
				value={kofiCents + otherCents}
				format={formatEuros}
			/>
		</Column>
	</>
);

/**
 * IncomesPage is "Geld › Inkomsten", at /dashboard/geld/inkomsten/: what came in this year, Ko-fi apart from the rest,
 * then every income in a list. Only "Geld" reads incomes.
 *
 * Ko-fi donations come in by themselves with the donor's Ko-fi name; linking that name to a member gives them the
 * supporter rim on their card. The rest (a sponsor, the stand, a contribution) the treasurer adds.
 */
const IncomesPage = () => {
	const loadedIncomes = useQuery(incomesQuery());
	const saveIncome = useSaveIncome();
	const removeIncome = useRemoveIncome();
	const linkKofiName = useLinkKofiName();
	const [filter, setFilter] = useState<KindFilter>('all');
	const [query, setQuery] = useState('');
	const [dialog, setDialog] = useState<OpenDialog>();
	const thisYear = new Date().getFullYear();

	// Each dialog closes once its save is done and the incomes have loaded again.
	const handleSave = (income: IncomeRow | undefined, fields: IncomeFields) => saveIncome.mutate({
		id: income?.id,
		fields,
	}, {
		onSuccess: () => setDialog(undefined),
	});

	const handleRemove = (income: IncomeRow) => removeIncome.mutate(income, {
		onSuccess: () => setDialog(undefined),
	});

	const handleLink = (link: KofiLink) => linkKofiName.mutate(link, {
		onSuccess: () => setDialog(undefined),
	});

	// A Ko-fi donation opens "Ko-fi-naam koppelen"; any other income opens to be changed.
	const handleOpenIncome = (income: IncomeRow) => setDialog(income.kind === 'kofi'
		? {
			kind: 'kofi',
			income,
		}
		: {
			kind: 'income',
			income,
		});

	return (
		<div className="incomes">
			<DashboardPage
				actions={[
					{
						value: 'Inkomsten toevoegen',
						variant: 'outline',
						icon: 'plus',
						onClick: () => setDialog({ kind: 'income' }),
					},
				]}
				query={loadedIncomes}
				failedText="De inkomsten zijn niet geladen."
			>
				{(incomesData) => {
					const { incomes } = incomesData;
					const sums = sumIncomesOfYear(incomes, thisYear);
					const ofKind = incomes.filter((income) => filter === 'all' || income.kind === filter);
					const matching = ofKind.filter((income) => matchesSearch([income.source, formatIncomeSub(income, incomesData)], query));
					const kindsPresent = Object.keys(INCOME_KINDS).filter((kind) => incomes.some((income) => income.kind === kind)) as IncomeKind[];

					return (
						<>
							<Columns>
								<IncomeTiles
									year={thisYear}
									kofiCents={sums.kofiCents}
									kofiCount={sums.kofiCount}
									otherCents={sums.otherCents}
								/>
								<Column span={{ default: 12 }}>
									<Card
										variant="outline"
										title="Alle inkomsten"
									>
										<FilterBar
											filters={{
												items: [
													{
														value: 'all',
														label: 'Alles',
													},
													...kindsPresent.map((kind) => ({
														value: kind,
														label: INCOME_KINDS[kind].label,
													})),
												],
												value: filter,
												ariaLabel: 'Soort',
												onValueChange: setFilter,
											}}
											search={{
												value: query,
												placeholder: 'Zoek een naam of bron',
												ariaLabel: 'Zoek een naam of bron',
												onValueChange: setQuery,
											}}
										/>
										{matching.length > 0 && (
											<MoneyList
												key={`${filter}-${query.trim().toLowerCase()}`}
												items={matching.map((income) => toIncomeRow(income, incomesData, () => handleOpenIncome(income)))}
												isIncome
												pageSize={PAGE_SIZE}
											/>
										)}
										{matching.length === 0 && (
											<EmptyState
												icon="euro"
												text={incomes.length === 0 ? 'Nog geen inkomsten.' : 'Geen inkomsten die hierbij passen.'}
											/>
										)}
									</Card>
								</Column>
								<Column span={{ default: 12 }}>
									<Hint
										icon="heart"
										text="Ko-fi zet elke donatie hier met de Ko-fi-naam. Koppel je die aan een lid, dan krijgt dat lid de supportersrand op de kaart."
									/>
								</Column>
							</Columns>

							{dialog?.kind === 'income' && (
								<IncomeDialog
									income={dialog.income}
									events={incomesData.events}
									isPending={saveIncome.isPending}
									onClose={() => setDialog(undefined)}
									onConfirm={(fields) => handleSave(dialog.income, fields)}
									onRemove={handleRemove}
								/>
							)}

							{dialog?.kind === 'kofi' && (
								<KofiLinkDialog
									income={dialog.income}
									isPending={linkKofiName.isPending}
									onClose={() => setDialog(undefined)}
									onConfirm={(member) => handleLink({
										name: dialog.income.source,
										member,
										hasLink: incomesData.kofiLinks.has(dialog.income.source),
									})}
								/>
							)}
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default IncomesPage;

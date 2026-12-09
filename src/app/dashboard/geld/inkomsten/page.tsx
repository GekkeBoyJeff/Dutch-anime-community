'use client';

// 'use client' makes this page also run in the browser: it loads the incomes there, with your session.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { formatEuros } from '@/lib/formatEuros';
import type { IncomeKind, IncomeRow, MoneyPerson } from '@/lib/loadMoney';
import { INCOME_KINDS } from '@/lib/loadMoney';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import type { MoneyListRow } from '@/materials/dashboard/MoneyList/MoneyList';
import MoneyList from '@/materials/dashboard/MoneyList/MoneyList';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { incomesQuery } from './_data/loadIncomes';
import { useLinkKofiName } from './_data/useLinkKofiName';
import type { KofiLink } from './_data/useLinkKofiName';
import { useRemoveIncome } from './_data/useRemoveIncome';
import { useSaveIncome } from './_data/useSaveIncome';
import type { IncomeFields } from './_data/useSaveIncome';
import IncomeDialog from './_parts/IncomeDialog';
import KofiLinkDialog from './_parts/KofiLinkDialog';

import '../money.scss';
import './incomes.scss';

// "Geld › Inkomsten", at /dashboard/geld/inkomsten/: what came in this year, Ko-fi apart from the rest, then every
// income in a list. Only "Geld" reads incomes.

// The open dialog: adding or changing an income, or linking a Ko-fi name.
type OpenDialog =
	| { kind: 'income'; income?: IncomeRow }
	| { kind: 'kofi'; income: IncomeRow };

type KindFilter = 'all' | IncomeKind;

// The list shows this many incomes, and "Meer laden" this many more.
const PAGE_SIZE = 20;

// Ko-fi donations come in by themselves with the donor's Ko-fi name; linking that name to a member gives them the
// supporter rim on their card. The rest (a sponsor, the stand, a contribution) the treasurer adds.
const IncomesPage = () => {
	const loadedIncomes = useQuery(incomesQuery());
	const saveIncome = useSaveIncome();
	const removeIncome = useRemoveIncome();
	const linkKofiName = useLinkKofiName();
	const [filter, setFilter] = useState<KindFilter>('all');
	const [query, setQuery] = useState('');
	const [dialog, setDialog] = useState<OpenDialog>();
	const thisYear = new Date().getFullYear();
	const loaded = loadedIncomes.data;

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

	const incomes = loaded?.incomes ?? [];
	let kofiCents = 0;
	let kofiCount = 0;
	let otherCents = 0;

	for (const income of incomes) {
		if (new Date(income.received_on).getFullYear() !== thisYear) {
			continue;
		}

		if (income.kind === 'kofi') {
			kofiCents += income.amount_cents;
			kofiCount += 1;
		} else {
			otherCents += income.amount_cents;
		}
	}

	// The member behind a Ko-fi name, if it is linked.
	const findIncomeMember = (income: IncomeRow): MoneyPerson | undefined => {
		const memberId = loaded?.kofiLinks.get(income.source);

		return memberId === undefined ? undefined : loaded?.people.get(memberId);
	};

	// The line under an income: who a Ko-fi name belongs to, or what it was and for which event.
	const formatIncomeSub = (income: IncomeRow): string => {
		if (income.kind === 'kofi') {
			const member = findIncomeMember(income);

			if (!member) {
				return 'Nog niet gekoppeld';
			}

			return member.tier ? `Lid: ${member.name} · supporter` : `Lid: ${member.name}`;
		}

		const eventName = income.event_id === null ? undefined : loaded?.events.get(income.event_id)?.name;

		return [income.description, eventName].filter(Boolean).join(' · ');
	};

	const toRow = (income: IncomeRow): MoneyListRow => ({
		key: `income-${income.id}`,
		date: new Date(income.received_on),
		title: income.source,
		sub: formatIncomeSub(income),
		note: income.kind === 'kofi' && !findIncomeMember(income)
			? {
				text: 'Koppelen',
				tone: 'action',
			}
			: undefined,
		category: {
			value: INCOME_KINDS[income.kind].label,
			color: INCOME_KINDS[income.kind].color,
		},
		amountCents: income.amount_cents,
		onSelect: () => setDialog(income.kind === 'kofi'
			? {
				kind: 'kofi',
				income,
			}
			: {
				kind: 'income',
				income,
			}),
	});

	const search = query.trim().toLowerCase();
	const ofKind = incomes.filter((income) => filter === 'all' || income.kind === filter);
	const matching = ofKind.filter((income) => `${income.source} ${formatIncomeSub(income)}`.toLowerCase().includes(search));
	const kindsPresent = Object.keys(INCOME_KINDS).filter((kind) => incomes.some((income) => income.kind === kind)) as IncomeKind[];

	return (
		<div className="incomes">
			<DashboardPage
				actions={[
					{
						value: 'Inkomsten toevoegen',
						variant: 'outline',
						icon: 'plus',
						iconPosition: 'end',
						onClick: () => setDialog({ kind: 'income' }),
					},
				]}
				query={loadedIncomes}
				failedText="De inkomsten zijn niet geladen."
			>
				{(incomesData) => (
					<>
						<Columns>
							<Column
								span={{
									default: 6,
									tablet: 4,
								}}
							>
								<NumberTile
									label={`Ko-fi ${thisYear}`}
									value={formatEuros(kofiCents)}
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
									label={`Overig ${thisYear}`}
									value={formatEuros(otherCents)}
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
									value={formatEuros(kofiCents + otherCents)}
								/>
							</Column>
							<Column span={{ default: 12 }}>
								<Card
									variant="outline"
									title="Alle inkomsten"
								>
									<div className="money-filters">
										<SegmentedControl<KindFilter>
											items={[
												{
													value: 'all',
													label: 'Alles',
												},
												...kindsPresent.map((kind) => ({
													value: kind,
													label: INCOME_KINDS[kind].label,
												})),
											]}
											value={filter}
											ariaLabel="Soort"
											onValueChange={setFilter}
										/>
										<TextInput
											type="search"
											size="small"
											icon="search"
											placeholder="Zoek een naam of bron"
											aria-label="Zoek een naam of bron"
											value={query}
											onChange={(change) => setQuery(change.target.value)}
										/>
									</div>
									{matching.length > 0 && (
										<MoneyList
											key={`${filter}-${search}`}
											items={matching.map(toRow)}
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
				)}
			</DashboardPage>
		</div>
	);
};

export default IncomesPage;

'use client';

// 'use client' makes this page also run in the browser: it loads the incomes there, with your session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import type { IncomeKind, IncomeRow, MoneyEvent, MoneyPerson } from '@/lib/loadMoney';
import { EUROS, INCOME_KINDS, loadMoneyEvents, loadMoneyPeople } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Hint from '@/materials/dashboard/Hint/Hint';
import type { MoneyListRow } from '@/materials/dashboard/MoneyList/MoneyList';
import MoneyList from '@/materials/dashboard/MoneyList/MoneyList';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import IncomeDialog from './_parts/IncomeDialog';
import KofiLinkDialog from './_parts/KofiLinkDialog';

import '../money.scss';
import './incomes.scss';

// "Geld › Inkomsten", at /dashboard/geld/inkomsten/: what came in this year, Ko-fi apart from the rest, then every
// income in a list. Only "Geld" reads incomes.

// Everything "Inkomsten" shows.
type LoadedIncomes = {
	incomes: IncomeRow[];
	// Which member each linked Ko-fi name belongs to.
	kofiLinks: Map<string, number>;
	people: Map<number, MoneyPerson>;
	events: Map<number, MoneyEvent>;
};

// The open dialog: adding or changing an income, or linking a Ko-fi name.
type OpenDialog =
	| { kind: 'income'; income?: IncomeRow }
	| { kind: 'kofi'; income: IncomeRow };

type KindFilter = 'all' | IncomeKind;

// The list shows this many incomes, and "Meer laden" this many more.
const PAGE_SIZE = 20;

// Loads every income, newest first, with the Ko-fi names that are linked and the members they belong to.
const loadIncomes = async (): Promise<LoadedIncomes> => {
	const supabase = getSupabase();
	const [incomesResult, linksResult, events] = await Promise.all([
		supabase
			.from('incomes')
			.select('*')
			.order('received_on', { ascending: false })
			.order('id', { ascending: false }),
		supabase.from('kofi_names').select('name, member_id'),
		loadMoneyEvents(),
	]);

	if (incomesResult.error) {
		throw incomesResult.error;
	}

	if (linksResult.error) {
		throw linksResult.error;
	}

	const kofiLinks = new Map(linksResult.data.map((link) => [link.name, link.member_id]));

	return {
		incomes: incomesResult.data,
		kofiLinks,
		people: await loadMoneyPeople([...kofiLinks.values()]),
		events,
	};
};

// Ko-fi donations come in by themselves with the donor's Ko-fi name; linking that name to a member gives them the
// supporter rim on their card. The rest (a sponsor, the stand, a contribution) the treasurer adds.
const IncomesPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [loaded, setLoaded] = useState<LoadedIncomes>();
	const [hasFailed, setHasFailed] = useState(false);
	const [filter, setFilter] = useState<KindFilter>('all');
	const [query, setQuery] = useState('');
	const [dialog, setDialog] = useState<OpenDialog>();
	const thisYear = new Date().getFullYear();

	const showIncomes = useCallback(() => {
		loadIncomes()
			.then(setLoaded)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showIncomes();
	}, [showIncomes]);

	const handleSaved = () => {
		setDialog(undefined);
		showIncomes();
	};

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
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				actions={[
					{
						value: 'Inkomsten toevoegen',
						variant: 'outline',
						icon: 'plus',
						iconPosition: 'end',
						onClick: () => setDialog({ kind: 'income' }),
					},
				]}
			/>

			{hasFailed && (
				<InlineError
					text="De inkomsten zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showIncomes();
					}}
				/>
			)}

			{loaded && (
				<Columns>
					<Column
						span={{
							default: 6,
							tablet: 4,
						}}
					>
						<NumberTile
							label={`Ko-fi ${thisYear}`}
							value={EUROS.format(kofiCents / 100)}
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
							value={EUROS.format(otherCents / 100)}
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
							value={EUROS.format((kofiCents + otherCents) / 100)}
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
			)}

			{dialog?.kind === 'income' && loaded && (
				<IncomeDialog
					income={dialog.income}
					events={loaded.events}
					onClose={() => setDialog(undefined)}
					onSaved={handleSaved}
				/>
			)}

			{dialog?.kind === 'kofi' && (
				<KofiLinkDialog
					income={dialog.income}
					linkedMemberId={loaded?.kofiLinks.get(dialog.income.source)}
					onClose={() => setDialog(undefined)}
					onLinked={handleSaved}
				/>
			)}
		</div>
	);
};

export default IncomesPage;

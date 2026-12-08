'use client';

// 'use client' makes this page also run in the browser: it loads the year there, with your session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { EUROS, INCOME_KINDS, getCostGroup, loadMoneyEvents } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import PrintSheet from '@/materials/dashboard/PrintSheet/PrintSheet';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';

import '../geld.scss';
import './jaaroverzicht.scss';

// "Geld › Jaaroverzicht", at /dashboard/geld/jaaroverzicht/: the year on one A4. DAC is no foundation yet, so there is
// no annual account: costs per con, "Meetups" and "Algemeen", incomes per kind, and saldo on 1 January + received −
// paid = saldo now.

// One line of the overview: a con, "Meetups" or "Algemeen" under "Kosten"; a kind of income under "Inkomsten".
type YearOverviewLine = {
	label: string;
	cents: number;
};

// Everything the year overview shows.
type YearOverview = {
	costLines: YearOverviewLine[];
	incomeLines: YearOverviewLine[];
	paidCents: number;
	receivedCents: number;
	startBalanceCents: number;
	hasStartBalance: boolean;
	endBalanceCents: number;
	claimsToPayCents: number;
	viewerName: string;
};

const DAY = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
	timeZone: 'Europe/Amsterdam',
});

// "+ € 1.424,35" or "− € 312,00": a result says which way it went.
const formatSignedEuros = (cents: number): string => `${cents >= 0 ? '+' : '−'} ${EUROS.format(Math.abs(cents) / 100)}`;

// Adds up amounts per label, the largest first; "Algemeen" always last, as what is left over.
const groupAmountsByLabel = (amounts: { label: string; cents: number }[]): YearOverviewLine[] => {
	const totals = new Map<string, number>();

	for (const amount of amounts) {
		totals.set(amount.label, (totals.get(amount.label) ?? 0) + amount.cents);
	}

	const lines = [...totals].map(([label, cents]) => ({
		label,
		cents,
	}));
	const sorted = lines.toSorted((first, second) => second.cents - first.cents);

	return [...sorted.filter((line) => line.label !== 'Algemeen'), ...sorted.filter((line) => line.label === 'Algemeen')];
};

// Loads the year: its costs per con, "Meetups" and "Algemeen", its incomes per kind, and from year_overview() the
// balance on 1 January, the balance now and the approved claims still to pay.
const loadYear = async (year: number): Promise<YearOverview> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('Jaaroverzicht needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const [costsResult, incomesResult, overviewResult, startResult, viewerResult, events] = await Promise.all([
		supabase.from('costs').select('event_id, amount_cents').gte('spent_on', `${year}-01-01`).lte('spent_on', `${year}-12-31`),
		supabase.from('incomes').select('kind, amount_cents').gte('received_on', `${year}-01-01`).lte('received_on', `${year}-12-31`),
		supabase.rpc('year_overview', { target_year: year }).single(),
		supabase.from('money_years').select('year').eq('year', year).maybeSingle(),
		supabase.from('members').select('display_name, discord_name').eq('auth_user_id', session.user.id).single(),
		loadMoneyEvents(),
	]);

	for (const result of [costsResult, incomesResult, overviewResult, startResult, viewerResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	const overview = overviewResult.data;

	if (!overview || !viewerResult.data) {
		throw new Error('The year overview came back empty.');
	}

	return {
		costLines: groupAmountsByLabel((costsResult.data ?? []).map((cost) => ({
			label: getCostGroup(cost.event_id, events),
			cents: cost.amount_cents,
		}))),
		incomeLines: groupAmountsByLabel((incomesResult.data ?? []).map((income) => ({
			label: INCOME_KINDS[income.kind].yearLabel,
			cents: income.amount_cents,
		}))),
		paidCents: overview.paid_cents,
		receivedCents: overview.received_cents,
		startBalanceCents: overview.start_balance_cents,
		hasStartBalance: Boolean(startResult.data),
		endBalanceCents: overview.end_balance_cents,
		claimsToPayCents: overview.claims_to_pay_cents,
		viewerName: viewerResult.data.display_name ?? viewerResult.data.discord_name,
	};
};

type MoneyLinesProps = {
	// The lines, in their order.
	items: YearOverviewLine[];
	// The last, bold line ("Samen"). Defaults to none.
	total?: YearOverviewLine;
};

// The lines of one part of the overview, on screen and on paper.
const MoneyLines = ({
	items,
	total,
}: MoneyLinesProps) => (
	<dl className="money-facts">
		{items.map((line) => (
			<div
				key={line.label}
				className="money-facts-row"
			>
				<dt className="money-facts-label">{line.label}</dt>
				<dd className="money-facts-value">{EUROS.format(line.cents / 100)}</dd>
			</div>
		))}
		{total && (
			<div className="money-facts-row is-strong">
				<dt className="money-facts-label">{total.label}</dt>
				<dd className="money-facts-value">{EUROS.format(total.cents / 100)}</dd>
			</div>
		)}
	</dl>
);

// "Printen of pdf" opens the browser's print dialog with just the overview (PrintSheet).
const YearOverviewPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const thisYear = new Date().getFullYear();
	const [year, setYear] = useState(thisYear);
	const [overview, setOverview] = useState<YearOverview>();
	const [hasFailed, setHasFailed] = useState(false);
	const [isPrinting, setIsPrinting] = useState(false);
	const [startEuros, setStartEuros] = useState<number | null>();

	const showYear = useCallback((visibleYear: number) => {
		loadYear(visibleYear)
			.then(setOverview)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showYear(year);
	}, [showYear, year]);

	// Kept the same between renders (useCallback): PrintSheet listens for the end of printing in an effect that
	// depends on it, and would add its listener again on every render otherwise.
	const handlePrinted = useCallback(() => setIsPrinting(false), []);

	// Sets the balance on 1 January: a new row for a year without one, otherwise the row changes.
	const handleSaveStart = async () => {
		const cents = Math.round((startEuros ?? 0) * 100);
		const { error } = overview?.hasStartBalance
			? await getSupabase().from('money_years').update({ start_balance_cents: cents }).eq('year', year)
			: await getSupabase().from('money_years').insert({
				year,
				start_balance_cents: cents,
			});

		if (error) {
			notify({
				type: 'error',
				title: 'Niet opgeslagen. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: 'Opgeslagen.' });
		setStartEuros(undefined);
		showYear(year);
	};

	const resultCents = (overview?.receivedCents ?? 0) - (overview?.paidCents ?? 0);

	return (
		<div className="jaaroverzicht">
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				actions={[
					{
						value: 'Printen of pdf',
						variant: 'outline',
						icon: 'download',
						iconPosition: 'end',
						onClick: () => setIsPrinting(true),
					},
				]}
			/>

			{hasFailed && (
				<InlineError
					text="Het jaaroverzicht is niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showYear(year);
					}}
				/>
			)}

			<div className="money-filters">
				<SegmentedControl
					items={[thisYear, thisYear - 1].map((option) => ({
						value: String(option),
						label: String(option),
					}))}
					value={String(year)}
					ariaLabel="Jaar"
					onValueChange={(option) => setYear(Number(option))}
				/>
			</div>

			{overview && (
				<Columns>
					<Column
						span={{
							default: 12,
							tablet: 6,
						}}
					>
						<Card
							variant="outline"
							title={`Kosten ${year}`}
						>
							<MoneyLines
								items={overview.costLines}
								total={{
									label: 'Samen',
									cents: overview.paidCents,
								}}
							/>
						</Card>
					</Column>
					<Column
						span={{
							default: 12,
							tablet: 6,
						}}
					>
						<Card
							variant="outline"
							title={`Inkomsten ${year}`}
						>
							<MoneyLines
								items={overview.incomeLines}
								total={{
									label: 'Samen',
									cents: overview.receivedCents,
								}}
							/>
						</Card>
					</Column>
					<Column
						span={{ default: 12 }}
						className="jaaroverzicht-result"
					>
						<Card variant="outline">
							<dl className="money-facts">
								<div className="money-facts-row is-strong">
									<dt className="money-facts-label">{`Resultaat ${year}`}</dt>
									<dd className="money-facts-value">{formatSignedEuros(resultCents)}</dd>
								</div>
								<div className="money-facts-row">
									<dt className="money-facts-label">Declaraties nog te betalen</dt>
									<dd className="money-facts-value">{EUROS.format(overview.claimsToPayCents / 100)}</dd>
								</div>
								<div className="money-facts-row">
									<dt className="money-facts-label">Saldo op 1 januari</dt>
									<dd className="money-facts-value">{EUROS.format(overview.startBalanceCents / 100)}</dd>
								</div>
								<div className="money-facts-row is-strong">
									<dt className="money-facts-label">Saldo nu</dt>
									<dd className="money-facts-value">{EUROS.format(overview.endBalanceCents / 100)}</dd>
								</div>
							</dl>
							<div>
								<Button
									variant="outline"
									size="small"
									value="Saldo op 1 januari aanpassen"
									onClick={() => setStartEuros(overview.startBalanceCents / 100)}
								/>
							</div>
						</Card>
					</Column>
				</Columns>
			)}

			<Modal
				open={startEuros !== undefined}
				onOpenChange={(isOpen) => {
					if (!isOpen) {
						setStartEuros(undefined);
					}
				}}
				title="Saldo op 1 januari"
				text={`Wat er op 1 januari ${year} op de DAC-rekening en in de kas stond. Saldo + ontvangen − betaald = saldo nu.`}
				confirmLabel="Opslaan"
				onConfirm={handleSaveStart}
			>
				<Field label="Saldo">
					<NumberField
						isMoney
						value={startEuros ?? null}
						onValueChange={setStartEuros}
					/>
				</Field>
			</Modal>

			{isPrinting && overview && (
				<PrintSheet
					className="money-print"
					onDone={handlePrinted}
				>
					<section className="money-print-page">
						<header className="money-print-head">
							<Title
								value="Dutch Anime Community"
								size={4}
								element="p"
							/>
							<p className="body is-small">{`Jaaroverzicht ${year}`}</p>
						</header>
						<p className="money-print-label body is-caption">Kosten, per evenement</p>
						<MoneyLines
							items={overview.costLines}
							total={{
								label: 'Samen',
								cents: overview.paidCents,
							}}
						/>
						<p className="money-print-label body is-caption">Inkomsten</p>
						<MoneyLines
							items={overview.incomeLines}
							total={{
								label: 'Samen',
								cents: overview.receivedCents,
							}}
						/>
						<p className="money-print-label body is-caption">Resultaat</p>
						<dl className="money-facts">
							<div className="money-facts-row">
								<dt className="money-facts-label">Saldo op 1 januari</dt>
								<dd className="money-facts-value">{EUROS.format(overview.startBalanceCents / 100)}</dd>
							</div>
							<div className="money-facts-row is-strong">
								<dt className="money-facts-label">{`Resultaat ${year}`}</dt>
								<dd className="money-facts-value">{formatSignedEuros(resultCents)}</dd>
							</div>
							<div className="money-facts-row is-strong">
								<dt className="money-facts-label">Saldo nu</dt>
								<dd className="money-facts-value">{EUROS.format(overview.endBalanceCents / 100)}</dd>
							</div>
							<div className="money-facts-row">
								<dt className="money-facts-label">Declaraties nog te betalen</dt>
								<dd className="money-facts-value">{EUROS.format(overview.claimsToPayCents / 100)}</dd>
							</div>
						</dl>
						<p className="body is-caption">{`Gemaakt door ${overview.viewerName} · ${DAY.format(new Date())}`}</p>
					</section>
				</PrintSheet>
			)}
		</div>
	);
};

export default YearOverviewPage;

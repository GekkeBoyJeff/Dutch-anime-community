import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { MoneyEvent } from '@/data/money/moneyEvents';
import type { LoadedYearOverview } from '@/data/money/yearOverview';
import { useSaveStartBalance, yearOverviewQuery } from '@/data/money/yearOverview';
import { useDashboard } from '@/hooks/useDashboard';
import { formatDate } from '@/lib/formatDates';
import { formatEuros, formatSignedEuros } from '@/lib/formatEuros';
import { getCostGroup } from '@/lib/money/getCostGroup';
import { INCOME_KINDS } from '@/lib/money/incomeKinds';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import PrintSheet from '@/materials/dashboard/PrintSheet/PrintSheet';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';

// One year on "Geld › Jaaroverzicht", under the year switch: costs per con, "Meetups" and "Algemeen", incomes per kind,
// the result and the balances, with "Saldo op 1 januari aanpassen" and the same on paper for "Printen of pdf". It
// loads the year itself, so a year that fails to load leaves the switch on screen, with a retry under it.

type YearOverviewProps = {
	// The year chosen in the switch. Everything here shows the year that has loaded, which lags while the next one
	// loads.
	year: number;
	// The events a cost can be for, to put the costs per con, "Meetups" and "Algemeen".
	events: Map<number, MoneyEvent>;
	// Whether the page asked to print: the print sheet opens the browser's print dialog with just the overview.
	isPrinting: boolean;
	// Called when printing is done or cancelled. Keep it the same between renders (useCallback): the print sheet
	// listens for the end of printing in an effect that depends on it.
	onPrinted: () => void;
};

// One line of the overview: a con, "Meetups" or "Algemeen" under "Kosten"; a kind of income under "Inkomsten". The key
// adds up the amounts of one line; the label is what the line says.
type YearOverviewLine = {
	key: string;
	label: string;
	cents: number;
};

type MoneyLinesProps = {
	items: YearOverviewLine[];
	// The last, bold line ("Samen"). Defaults to none.
	total?: {
		label: string;
		cents: number;
	};
};

// Adds up amounts per key, the largest first; "Algemeen" always last, as what is left over.
const groupAmountsByKey = (amounts: YearOverviewLine[]): YearOverviewLine[] => {
	const lines = new Map<string, YearOverviewLine>();

	for (const amount of amounts) {
		const line = lines.get(amount.key);

		lines.set(amount.key, {
			...amount,
			cents: (line?.cents ?? 0) + amount.cents,
		});
	}

	const sorted = [...lines.values()].toSorted((first, second) => second.cents - first.cents);

	return [...sorted.filter((line) => line.key !== 'general'), ...sorted.filter((line) => line.key === 'general')];
};

// The lines of one part of the overview, on screen and on paper.
const MoneyLines = ({
	items,
	total,
}: MoneyLinesProps) => (
	<dl className="money-facts">
		{items.map((line) => (
			<div
				key={line.key}
				className="money-facts-row"
			>
				<dt className="money-facts-label">{line.label}</dt>
				<dd className="money-facts-value">{formatEuros(line.cents)}</dd>
			</div>
		))}
		{total && (
			<div className="money-facts-row is-strong">
				<dt className="money-facts-label">{total.label}</dt>
				<dd className="money-facts-value">{formatEuros(total.cents)}</dd>
			</div>
		)}
	</dl>
);


type YearFiguresProps = {
	overview: LoadedYearOverview;
	// The events a cost can be for, to put the costs per con, "Meetups" and "Algemeen".
	events: Map<number, MoneyEvent>;
	// Whether the print sheet is open.
	isPrinting: boolean;
	onPrinted: () => void;
	onEditStartBalance: () => void;
};

// The figures of one loaded year: costs, incomes, the result and the balances, on screen and on paper.
const YearFigures = ({
	overview,
	events,
	isPrinting,
	onPrinted,
	onEditStartBalance,
}: YearFiguresProps) => {
	const { own } = useDashboard();
	const costLines = groupAmountsByKey(overview.costs.map((cost) => ({
		...getCostGroup(cost.event_id, events),
		cents: cost.amount_cents,
	})));
	const incomeLines = groupAmountsByKey(overview.incomes.map((income) => ({
		key: income.kind,
		label: INCOME_KINDS[income.kind].yearLabel,
		cents: income.amount_cents,
	})));
	const resultCents = overview.receivedCents - overview.paidCents;

	return (
		<>
			<Columns>
				<Column
					span={{
						default: 12,
						tablet: 6,
					}}
				>
					<Card
						variant="outline"
						title={`Kosten ${overview.year}`}
					>
						<MoneyLines
							items={costLines}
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
						title={`Inkomsten ${overview.year}`}
					>
						<MoneyLines
							items={incomeLines}
							total={{
								label: 'Samen',
								cents: overview.receivedCents,
							}}
						/>
					</Card>
				</Column>
				<Column
					span={{ default: 12 }}
					className="is-first"
				>
					<Card variant="outline">
						<dl className="money-facts">
							<div className="money-facts-row is-strong">
								<dt className="money-facts-label">{`Resultaat ${overview.year}`}</dt>
								<dd className="money-facts-value">{formatSignedEuros(resultCents)}</dd>
							</div>
							<div className="money-facts-row">
								<dt className="money-facts-label">Declaraties nog te betalen</dt>
								<dd className="money-facts-value">{formatEuros(overview.claimsToPayCents)}</dd>
							</div>
							<div className="money-facts-row">
								<dt className="money-facts-label">Saldo op 1 januari</dt>
								<dd className="money-facts-value">{formatEuros(overview.startBalanceCents)}</dd>
							</div>
							<div className="money-facts-row is-strong">
								<dt className="money-facts-label">Saldo nu</dt>
								<dd className="money-facts-value">{formatEuros(overview.endBalanceCents)}</dd>
							</div>
						</dl>
						<div>
							<Button
								variant="outline"
								size="small"
								value="Saldo op 1 januari aanpassen"
								onClick={onEditStartBalance}
							/>
						</div>
					</Card>
				</Column>
			</Columns>

			{isPrinting && (
				<PrintSheet
					className="money-print"
					onDone={onPrinted}
				>
					<section className="money-print-page">
						<header className="money-print-head">
							<Title
								value="Dutch Anime Community"
								size={4}
								element="p"
							/>
							<p className="body is-small">{`Jaaroverzicht ${overview.year}`}</p>
						</header>
						<p className="money-print-label body is-caption">Kosten, per evenement</p>
						<MoneyLines
							items={costLines}
							total={{
								label: 'Samen',
								cents: overview.paidCents,
							}}
						/>
						<p className="money-print-label body is-caption">Inkomsten</p>
						<MoneyLines
							items={incomeLines}
							total={{
								label: 'Samen',
								cents: overview.receivedCents,
							}}
						/>
						<p className="money-print-label body is-caption">Resultaat</p>
						<dl className="money-facts">
							<div className="money-facts-row">
								<dt className="money-facts-label">Saldo op 1 januari</dt>
								<dd className="money-facts-value">{formatEuros(overview.startBalanceCents)}</dd>
							</div>
							<div className="money-facts-row is-strong">
								<dt className="money-facts-label">{`Resultaat ${overview.year}`}</dt>
								<dd className="money-facts-value">{formatSignedEuros(resultCents)}</dd>
							</div>
							<div className="money-facts-row is-strong">
								<dt className="money-facts-label">Saldo nu</dt>
								<dd className="money-facts-value">{formatEuros(overview.endBalanceCents)}</dd>
							</div>
							<div className="money-facts-row">
								<dt className="money-facts-label">Declaraties nog te betalen</dt>
								<dd className="money-facts-value">{formatEuros(overview.claimsToPayCents)}</dd>
							</div>
						</dl>
						<p className="body is-caption">{`Gemaakt door ${own.name} · ${formatDate(new Date(), 'dayWithYear')}`}</p>
					</section>
				</PrintSheet>
			)}
		</>
	);
};

const YearOverview = ({
	year,
	events,
	isPrinting,
	onPrinted,
}: YearOverviewProps) => {
	const yearOverview = useQuery(yearOverviewQuery(year));
	const saveStartBalance = useSaveStartBalance();
	// The balance being typed in "Saldo op 1 januari", or undefined while that dialog is closed.
	const [startEuros, setStartEuros] = useState<number | null>();

	const handleSaveStart = (overview: LoadedYearOverview) => saveStartBalance.mutate({
		year: overview.year,
		cents: Math.round((startEuros ?? 0) * 100),
		hasStartBalance: overview.hasStartBalance,
	}, {
		onSuccess: () => setStartEuros(undefined),
	});

	return (
		<QueryContent
			query={yearOverview}
			failedText="Het jaaroverzicht is niet geladen."
		>
			{(overview) => (
				<>
					<YearFigures
						overview={overview}
						events={events}
						isPrinting={isPrinting}
						onPrinted={onPrinted}
						onEditStartBalance={() => setStartEuros(overview.startBalanceCents / 100)}
					/>

					<Modal
						open={startEuros !== undefined}
						onClose={() => setStartEuros(undefined)}
						title="Saldo op 1 januari"
						text={`Wat er op 1 januari ${overview.year} op de DAC-rekening en in de kas stond. Saldo + ontvangen − betaald = saldo nu.`}
						confirmLabel="Opslaan"
						isConfirmDisabled={saveStartBalance.isPending}
						onConfirm={() => handleSaveStart(overview)}
					>
						<Field label="Saldo">
							<NumberField
								isMoney
								value={startEuros ?? null}
								onValueChange={setStartEuros}
							/>
						</Field>
					</Modal>
				</>
			)}
		</QueryContent>
	);
};

export default YearOverview;

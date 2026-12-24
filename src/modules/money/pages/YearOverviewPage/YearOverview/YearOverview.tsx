import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { formatDate } from '@/lib/formatDates';
import { formatEuros, formatSignedEuros } from '@/lib/formatEuros';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import Modal from '@/materials/components/Modal/Modal';
import PrintHead from '@/materials/dashboard/PrintHead/PrintHead';
import PrintSheet from '@/materials/dashboard/PrintSheet/PrintSheet';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';
import { useSaveStartBalance, yearOverviewQuery } from '@/modules/money/data/yearOverview';
import type { LoadedYearOverview } from '@/modules/money/data/yearOverview';
import { GENERAL, getCostGroup } from '@/modules/money/lib/getCostGroup';
import { INCOME_KINDS } from '@/modules/money/lib/incomeKinds';

export type YearOverviewProps = {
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

	return [...sorted.filter((line) => line.key !== GENERAL), ...sorted.filter((line) => line.key === GENERAL)];
};

// The lines of one part of the overview as facts, on screen and on paper, ending with their total ("Samen").
const buildLineFacts = (lines: YearOverviewLine[], totalCents: number): Fact[] => [
	...lines.map((line) => ({
		label: line.label,
		value: formatEuros(line.cents),
	})),
	{
		label: 'Samen',
		value: formatEuros(totalCents),
		isTotal: true,
	},
];

type YearOverviewPrintProps = {
	// The loaded year.
	overview: LoadedYearOverview;
	// The costs per con, "Meetups" and "Algemeen".
	costLines: YearOverviewLine[];
	// The incomes per kind.
	incomeLines: YearOverviewLine[];
	// The result of the year: received minus paid, in cents.
	resultCents: number;
	// Who prints it, at the bottom of the page.
	makerName: string;
	// Called when printing is done or cancelled.
	onPrinted: () => void;
};

// The year on paper, for "Printen of pdf": one A4 with the costs, the incomes and the result.
const YearOverviewPrint = ({
	overview,
	costLines,
	incomeLines,
	resultCents,
	makerName,
	onPrinted,
}: YearOverviewPrintProps) => (
	<PrintSheet
		className="year-overview-print"
		onDone={onPrinted}
	>
		<section className="year-overview-print-page">
			<PrintHead text={`Jaaroverzicht ${overview.year}`} />
			<Title
				text="Kosten, per evenement"
				size="caption-caps"
			/>
			<FactList
				variant="end-value"
				items={buildLineFacts(costLines, overview.paidCents)}
			/>
			<Title
				text="Inkomsten"
				size="caption-caps"
			/>
			<FactList
				variant="end-value"
				items={buildLineFacts(incomeLines, overview.receivedCents)}
			/>
			<Title
				text="Resultaat"
				size="caption-caps"
			/>
			<FactList
				variant="end-value"
				items={[
					{
						label: 'Saldo op 1 januari',
						value: formatEuros(overview.startBalanceCents),
					},
					{
						label: `Resultaat ${overview.year}`,
						value: formatSignedEuros(resultCents),
						isTotal: true,
					},
					{
						label: 'Saldo nu',
						value: formatEuros(overview.endBalanceCents),
						isTotal: true,
					},
					{
						label: 'Declaraties nog te betalen',
						value: formatEuros(overview.claimsToPayCents),
					},
				]}
			/>
			<p className="body is-caption">{`Gemaakt door ${makerName} · ${formatDate(new Date(), 'dayWithYear')}`}</p>
		</section>
	</PrintSheet>
);

type YearFiguresProps = {
	// The loaded year.
	overview: LoadedYearOverview;
	// The events a cost can be for, to put the costs per con, "Meetups" and "Algemeen".
	events: Map<number, MoneyEvent>;
	// Whether the print sheet is open.
	isPrinting: boolean;
	// Called when printing is done or cancelled.
	onPrinted: () => void;
	// Opens "Saldo op 1 januari".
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
			<Columns className="year-overview">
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
						<FactList
							variant="end-value"
							items={buildLineFacts(costLines, overview.paidCents)}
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
						<FactList
							variant="end-value"
							items={buildLineFacts(incomeLines, overview.receivedCents)}
						/>
					</Card>
				</Column>
				<Column
					span={{ default: 12 }}
					className="is-first"
				>
					<Card variant="outline">
						<FactList
							variant="end-value"
							items={[
								{
									label: `Resultaat ${overview.year}`,
									value: formatSignedEuros(resultCents),
									isTotal: true,
								},
								{
									label: 'Declaraties nog te betalen',
									value: formatEuros(overview.claimsToPayCents),
								},
								{
									label: 'Saldo op 1 januari',
									value: formatEuros(overview.startBalanceCents),
								},
								{
									label: 'Saldo nu',
									value: formatEuros(overview.endBalanceCents),
									isTotal: true,
								},
							]}
						/>
						<div>
							<Button
								variant="outline"
								value="Saldo op 1 januari aanpassen"
								onClick={onEditStartBalance}
							/>
						</div>
					</Card>
				</Column>
			</Columns>

			{isPrinting && (
				<YearOverviewPrint
					overview={overview}
					costLines={costLines}
					incomeLines={incomeLines}
					resultCents={resultCents}
					makerName={own.name}
					onPrinted={onPrinted}
				/>
			)}
		</>
	);
};

/**
 * YearOverview is one year on "Geld › Jaaroverzicht", under the year switch: costs per con, "Meetups" and "Algemeen",
 * incomes per kind, the result and the balances, with "Saldo op 1 januari aanpassen" and the same on paper for "Printen
 * of pdf". It loads the year itself, so a year that fails to load leaves the switch on screen, with a retry under it.
 */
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
						isConfirmPending={saveStartBalance.isPending}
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

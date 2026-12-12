// IncomeDialog is "Inkomsten toevoegen" under "Geld › Inkomsten": a sponsor, sales at the stand, a contribution at the
// door. The same dialog changes or removes one. It only asks; the page saves (useSaveIncome) or removes
// (useRemoveIncome).

import { useState } from 'react';

import type { IncomeFields, IncomeRow } from '@/data/money/incomes';
import type { MoneyEvent } from '@/data/money/moneyEvents';
import { getDutchDay } from '@/lib/formatDates';
import { GENERAL } from '@/lib/money/getCostGroup';
import { INCOME_KINDS } from '@/lib/money/incomeKinds';
import type { IncomeKind } from '@/lib/money/incomeKinds';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Pill from '@/materials/basics/Pill/Pill';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type IncomeDialogProps = {
	// The income to change. Defaults to none: the dialog adds a new one.
	income?: IncomeRow;
	// The events an income can belong to, newest first.
	events: Map<number, MoneyEvent>;
	// Shows a spinner on the confirm button while the income is saved.
	isPending: boolean;
	// Closes the dialog without saving.
	onClose: () => void;
	// Saves the income as filled in.
	onConfirm: (fields: IncomeFields) => void;
	// Removes the income ("Inkomsten weghalen"); only when changing one.
	onRemove: (income: IncomeRow) => void;
};

// The kinds the treasurer adds by hand. Ko-fi is not among them: donations come in by themselves.
const MANUAL_KINDS: Exclude<IncomeKind, 'kofi'>[] = ['sale', 'sponsor', 'contribution', 'other'];

// Ko-fi donations are not added here: the webhook stores them, and the database refuses a Ko-fi income from the
// browser. The page mounts the dialog per income, so the form starts fresh each time.
const IncomeDialog = ({
	income,
	events,
	isPending,
	onClose,
	onConfirm,
	onRemove,
}: IncomeDialogProps) => {
	const [kind, setKind] = useState<Exclude<IncomeKind, 'kofi'>>(income && income.kind !== 'kofi' ? income.kind : 'sponsor');
	const [source, setSource] = useState(income?.source ?? '');
	const [euros, setEuros] = useState<number | null>(income ? income.amount_cents / 100 : null);
	const [description, setDescription] = useState(income?.description ?? '');
	const [date, setDate] = useState(income?.received_on ?? getDutchDay(new Date()));
	const [eventId, setEventId] = useState(income?.event_id ? String(income.event_id) : GENERAL);

	const handleConfirm = () => {
		const amountCents = Math.round((euros ?? 0) * 100);

		if (!source.trim() || amountCents <= 0 || !date) {
			notify({
				type: 'error',
				title: 'Vul in van wie het kwam, het bedrag en de datum.',
			});
			return;
		}

		onConfirm({
			kind,
			source: source.trim(),
			description: description.trim() || null,
			amount_cents: amountCents,
			received_on: date,
			event_id: eventId === GENERAL ? null : Number(eventId),
		});
	};

	return (
		<Modal
			open
			onClose={onClose}
			title={income ? 'Inkomsten aanpassen' : 'Inkomsten toevoegen'}
			text="Donaties via Ko-fi komen vanzelf binnen, met de Ko-fi-naam. Dit is voor de rest."
			confirmLabel={income ? 'Opslaan' : 'Toevoegen'}
			isConfirmPending={isPending}
			onConfirm={handleConfirm}
			className="income-dialog"
		>
			<Field label="Soort">
				<div
					className="income-dialog-pills"
					role="group"
					aria-label="Soort"
				>
					{MANUAL_KINDS.map((option) => (
						<Pill
							key={option}
							value={INCOME_KINDS[option].label}
							isActive={kind === option}
							onClick={() => setKind(option)}
						/>
					))}
				</div>
			</Field>
			<div className="income-dialog-pair">
				<Field label="Van">
					<TextInput
						size="small"
						maxLength={100}
						placeholder="Name Surname"
						value={source}
						onChange={(change) => setSource(change.target.value)}
					/>
				</Field>
				<Field label="Bedrag">
					<NumberField
						isMoney
						min={0}
						value={euros}
						onValueChange={setEuros}
					/>
				</Field>
			</div>
			<Field label="Wat">
				<TextInput
					size="small"
					maxLength={200}
					placeholder="Advertentie in de DAC Krant"
					value={description}
					onChange={(change) => setDescription(change.target.value)}
				/>
			</Field>
			<div className="income-dialog-pair">
				<Field label="Datum">
					<TextInput
						type="date"
						size="small"
						icon="calendar"
						value={date}
						onChange={(change) => setDate(change.target.value)}
					/>
				</Field>
				<Field label="Bij">
					<Select
						size="small"
						items={[
							{
								value: GENERAL,
								label: 'Algemeen',
							},
							...[...events.values()].map((event) => ({
								value: String(event.id),
								label: event.name,
							})),
						]}
						value={eventId}
						onValueChange={(value) => setEventId(value ?? GENERAL)}
					/>
				</Field>
			</div>
			{income && (
				<Button
					variant="danger"
					size="small"
					icon="trash"
					value="Inkomsten weghalen"
					onClick={() => onRemove(income)}
				/>
			)}
		</Modal>
	);
};

export default IncomeDialog;

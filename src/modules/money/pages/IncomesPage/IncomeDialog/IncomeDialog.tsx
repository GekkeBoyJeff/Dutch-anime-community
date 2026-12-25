import { useState } from 'react';

import { getDutchDay } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Pill from '@/materials/basics/Pill/Pill';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { IncomeRow } from '@/modules/money/data/incomes';
import { useRemoveIncome, useSaveIncome } from '@/modules/money/data/incomes';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';
import { GENERAL, GENERAL_LABEL } from '@/modules/money/lib/describeCost';
import type { IncomeKind } from '@/modules/money/lib/incomeKinds';
import { INCOME_KINDS } from '@/modules/money/lib/incomeKinds';

export type IncomeDialogProps = {
	// The income to change. Defaults to none: the dialog adds a new one.
	income?: IncomeRow;
	// The events an income can belong to, newest first.
	events: Map<number, MoneyEvent>;
	// Closes the dialog: without saving, or once the income is saved or removed.
	onClose: () => void;
};

// The kinds the treasurer adds by hand. Ko-fi is not among them: donations come in by themselves.
const MANUAL_KINDS: Exclude<IncomeKind, 'kofi'>[] = ['sale', 'sponsor', 'contribution', 'other'];

// The form as it is typed, before it becomes the fields of an income.
type IncomeDraft = {
	kind: Exclude<IncomeKind, 'kofi'>;
	source: string;
	euros: number | null;
	description: string;
	date: string;
	eventId: string;
};

/**
 * IncomeDialog is "Inkomsten toevoegen" under "Geld › Inkomsten": a sponsor, sales at the stand, a contribution at the
 * door. The same dialog changes or removes one. It saves the income itself (useSaveIncome) or removes it
 * (useRemoveIncome), and closes once that is done.
 *
 * Ko-fi donations are not added here: the webhook stores them, and the database refuses a Ko-fi income from the
 * browser. The page mounts the dialog per income, so the form starts fresh each time.
 */
const IncomeDialog = ({
	income,
	events,
	onClose,
}: IncomeDialogProps) => {
	const saveIncome = useSaveIncome();
	const removeIncome = useRemoveIncome();
	// While its own save runs the dialog stays open: closed and opened again it would hold the values from before that
	// save, and saving those would undo it.
	const handleClose = () => {
		if (!saveIncome.isPending && !removeIncome.isPending) {
			onClose();
		}
	};
	const [draft, setDraft] = useState<IncomeDraft>(() => ({
		kind: income && income.kind !== 'kofi' ? income.kind : 'sponsor',
		source: income?.source ?? '',
		euros: income ? income.amount_cents / 100 : null,
		description: income?.description ?? '',
		date: income?.received_on ?? getDutchDay(new Date()),
		eventId: income?.event_id ? String(income.event_id) : GENERAL,
	}));

	const updateDraft = (change: Partial<IncomeDraft>) => setDraft({
		...draft,
		...change,
	});

	const handleConfirm = () => {
		const amountCents = Math.round((draft.euros ?? 0) * 100);

		if (!draft.source.trim() || amountCents <= 0 || !draft.date) {
			notify({
				type: 'error',
				title: 'Vul in van wie het kwam, het bedrag en de datum.',
			});
			return;
		}

		saveIncome.mutate({
			id: income?.id,
			fields: {
				kind: draft.kind,
				source: draft.source.trim(),
				description: draft.description.trim() || null,
				amount_cents: amountCents,
				received_on: draft.date,
				event_id: draft.eventId === GENERAL ? null : Number(draft.eventId),
			},
		}, { onSuccess: onClose });
	};

	return (
		<Modal
			open
			onClose={handleClose}
			title={income ? 'Inkomsten aanpassen' : 'Inkomsten toevoegen'}
			text="Donaties via Ko-fi komen vanzelf binnen, met de Ko-fi-naam. Dit is voor de rest."
			confirmLabel={income ? 'Opslaan' : 'Toevoegen'}
			isConfirmDisabled={removeIncome.isPending}
			isConfirmPending={saveIncome.isPending}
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
							isActive={draft.kind === option}
							onClick={() => updateDraft({ kind: option })}
						/>
					))}
				</div>
			</Field>
			<div className="income-dialog-pair">
				<Field label="Van">
					<TextInput
						maxLength={100}
						placeholder="Name Surname"
						value={draft.source}
						onValueChange={(value) => updateDraft({ source: value })}
					/>
				</Field>
				<Field label="Bedrag">
					<NumberField
						isMoney
						min={0}
						value={draft.euros}
						onValueChange={(euros) => updateDraft({ euros })}
					/>
				</Field>
			</div>
			<Field label="Wat">
				<TextInput
					maxLength={200}
					placeholder="Advertentie in de DAC Krant"
					value={draft.description}
					onValueChange={(value) => updateDraft({ description: value })}
				/>
			</Field>
			<div className="income-dialog-pair">
				<Field label="Datum">
					<TextInput
						type="date"
						icon="calendar"
						value={draft.date}
						onValueChange={(value) => updateDraft({ date: value })}
					/>
				</Field>
				<Field label="Bij">
					<Select
						items={[
							{
								value: GENERAL,
								label: GENERAL_LABEL,
							},
							...[...events.values()].map((event) => ({
								value: String(event.id),
								label: event.name,
							})),
						]}
						value={draft.eventId}
						onValueChange={(value) => updateDraft({ eventId: value ?? GENERAL })}
					/>
				</Field>
			</div>
			{income && (
				<Button
					variant="danger"
					icon="trash"
					value="Inkomsten weghalen"
					disabled={saveIncome.isPending}
					isPending={removeIncome.isPending}
					onClick={() => removeIncome.mutate(income, { onSuccess: onClose })}
				/>
			)}
		</Modal>
	);
};

export default IncomeDialog;

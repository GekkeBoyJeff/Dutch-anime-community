'use client';

// 'use client' makes this dialog also run in the browser: it keeps what is typed in state.

import { useState } from 'react';

import { INCOME_KINDS } from '@/lib/loadMoney';
import type { IncomeKind, IncomeRow, MoneyEvent } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Pill from '@/materials/basics/Pill/Pill';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

// "Inkomsten toevoegen" under "Geld › Inkomsten": a sponsor, sales at the stand, a contribution at the door. The same
// dialog changes or removes one.

type IncomeDialogProps = {
	// The income to change. Defaults to none: the dialog adds a new one.
	income?: IncomeRow;
	// The events an income can belong to, newest first.
	events: Map<number, MoneyEvent>;
	// Called when the dialog is closed without saving.
	onClose: () => void;
	// Called after a save or a removal, to load the list again.
	onSaved: () => void;
};

// The kinds the treasurer adds by hand. Ko-fi is not among them: donations come in by themselves.
const MANUAL_KINDS: Exclude<IncomeKind, 'kofi'>[] = ['sale', 'sponsor', 'contribution', 'other'];

// "Algemeen" in the select: an income for no event.
const GENERAL = 'algemeen';

// Ko-fi donations are not added here: the webhook stores them, and the database refuses a Ko-fi income from the
// browser. The page mounts the dialog per income, so the form starts fresh each time.
const IncomeDialog = ({
	income,
	events,
	onClose,
	onSaved,
}: IncomeDialogProps) => {
	const [kind, setKind] = useState<Exclude<IncomeKind, 'kofi'>>(income && income.kind !== 'kofi' ? income.kind : 'sponsor');
	const [source, setSource] = useState(income?.source ?? '');
	const [euros, setEuros] = useState<number | null>(income ? income.amount_cents / 100 : null);
	const [description, setDescription] = useState(income?.description ?? '');
	const [date, setDate] = useState(income?.received_on ?? new Date().toLocaleDateString('sv-SE'));
	const [eventId, setEventId] = useState(income?.event_id ? String(income.event_id) : GENERAL);
	const [isSaving, setIsSaving] = useState(false);

	const handleSave = async () => {
		const amountCents = Math.round((euros ?? 0) * 100);

		if (!source.trim() || amountCents <= 0 || !date) {
			notify({
				type: 'error',
				title: 'Vul in van wie het kwam, het bedrag en de datum.',
			});
			return;
		}

		setIsSaving(true);
		const row = {
			kind,
			source: source.trim(),
			description: description.trim() || null,
			amount_cents: amountCents,
			received_on: date,
			event_id: eventId === GENERAL ? null : Number(eventId),
		};
		const { error } = income
			? await getSupabase().from('incomes').update(row).eq('id', income.id)
			: await getSupabase().from('incomes').insert(row);
		setIsSaving(false);

		if (error) {
			notify({
				type: 'error',
				title: 'Niet opgeslagen. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: income ? 'Opgeslagen.' : 'Toegevoegd onder Inkomsten.' });
		onSaved();
	};

	const handleRemove = async () => {
		if (!income) {
			return;
		}

		const { error } = await getSupabase().from('incomes').delete().eq('id', income.id);

		if (error) {
			notify({
				type: 'error',
				title: 'Niet weggehaald. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: `${income.source} is weggehaald.` });
		onSaved();
	};

	return (
		<Modal
			open
			onOpenChange={(isOpen) => {
				if (!isOpen) {
					onClose();
				}
			}}
			title={income ? 'Inkomsten aanpassen' : 'Inkomsten toevoegen'}
			text="Donaties via Ko-fi komen vanzelf binnen, met de Ko-fi-naam. Dit is voor de rest."
			confirmLabel={income ? 'Opslaan' : 'Toevoegen'}
			isConfirmDisabled={isSaving}
			onConfirm={handleSave}
			className="money-form"
			content={(
				<>
					<Field label="Soort">
						<div
							className="money-form-pills"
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
					<div className="money-form-pair">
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
					<div className="money-form-pair">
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
								options={[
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
							onClick={handleRemove}
						/>
					)}
				</>
			)}
		/>
	);
};

export default IncomeDialog;

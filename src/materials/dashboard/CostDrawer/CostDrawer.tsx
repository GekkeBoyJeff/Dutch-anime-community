'use client';

// CostDrawer is the "Kosten toevoegen" panel from the right: what DAC paid itself, for an event or for "Algemeen" (the
// DAC Krant, hosting), with its invoice. The same panel changes a cost; money someone paid out of their own pocket
// comes in through a claim instead. It runs in the browser ('use client') because it holds the form while you type.

import { useState } from 'react';

import { getFileName } from '@/lib/getFileName';
import { COST_CATEGORIES } from '@/lib/loadMoney';
import type { CostCategory, CostRow, MoneyEvent } from '@/lib/loadMoney';
import Button from '@/materials/basics/Button/Button';
import Pill from '@/materials/basics/Pill/Pill';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

// The columns of a cost that the cost panel fills in.
type CostFields = {
	event_id: number | null;
	description: string;
	category: CostCategory | null;
	amount_cents: number;
	spent_on: string;
	paid_with: Database['public']['Enums']['cost_paid_with'] | null;
	// The invoice the cost has now. A new file in the save takes its place.
	receipt_path: string | null;
};

// A cost the panel hands its page to save (useSaveCost): the id of the one to change, or none for a new one, its
// fields, and a new invoice.
export type CostSave = {
	id?: number;
	fields: CostFields;
	// A new invoice, uploaded first. Defaults to none: the cost keeps the invoice it has.
	file?: File;
	// Where a new cost goes, for the toast: the name of its event, or "Algemeen".
	groupName?: string;
};

export type CostDrawerProps = {
	// Whether the panel is open.
	open: boolean;
	// The cost to change. Leave it out to add a new one.
	cost?: CostRow;
	// The events a cost can be for, newest first.
	events: Map<number, MoneyEvent>;
	// The event a new cost is for at the start, as on one event's costs. Defaults to none: "Algemeen".
	defaultEventId?: number;
	// The invoice a new cost starts with, such as one that came with a mail in "Berichten › Mail". Defaults to none.
	file?: File;
	// Books only on an event, without the choice "Algemeen": for the event team without "Geld", who may add costs to an
	// event but not to "Algemeen" (the database refuses those). Defaults to false.
	isForEventsOnly?: boolean;
	// Whether the cost is being saved or removed: "Toevoegen", "Opslaan" and "Kosten weghalen" are off then.
	isPending: boolean;
	// Called when the panel wants to close.
	onClose: () => void;
	// Called with the cost once the form is complete and confirmed; the page saves it (useSaveCost).
	onConfirm: (cost: CostSave) => void;
	// Called with the cost when "Kosten weghalen" is pressed; the page removes it (useRemoveCost).
	onRemove: (cost: CostRow) => void;
};

// The form as it is typed, before it becomes the fields of a cost.
type CostDraft = {
	euros: number | null;
	description: string;
	isForEvent: boolean;
	eventId: string;
	category?: CostCategory;
	date: string;
	paidWith: 'dac_account' | 'cash';
	file?: File;
};

// Invoices and receipts as pictures or a pdf, at most 10 MB, as the receipts bucket allows.
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

// Today as "2026-11-25", the format of a date field: the Swedish locale writes dates that way.
const getToday = (): string => new Date().toLocaleDateString('sv-SE');

// The form filled with the cost to change, or empty for a new one.
const buildCostDraft = (cost: CostRow | undefined, defaultEventId: number | undefined, file: File | undefined): CostDraft => ({
	euros: cost ? cost.amount_cents / 100 : null,
	description: cost?.description ?? '',
	isForEvent: cost ? cost.event_id !== null : defaultEventId !== undefined,
	eventId: String(cost?.event_id ?? defaultEventId ?? ''),
	category: cost?.category ?? undefined,
	date: cost?.spent_on ?? getToday(),
	paidWith: cost?.paid_with ?? 'dac_account',
	file,
});

// "Geld" opens it on "Kosten", and the event team in an event's "Kosten" tab. Only "Geld" changes a cost. For a paid
// claim only what it was for, its category and its date can change, because the money already went to someone. The
// pages give it a React `key` per cost, so the form starts fresh for each one. It only asks; the page saves.
const CostDrawer = ({
	open,
	cost,
	events,
	defaultEventId,
	file,
	isForEventsOnly = false,
	isPending,
	onClose,
	onConfirm,
	onRemove,
}: CostDrawerProps) => {
	const [draft, setDraft] = useState<CostDraft>(() => buildCostDraft(cost, defaultEventId, file));
	const isClaim = cost?.expense_claim_id !== null && cost?.expense_claim_id !== undefined;

	const updateDraft = (change: Partial<CostDraft>) => setDraft({
		...draft,
		...change,
	});

	const handleConfirm = () => {
		const amountCents = Math.round((draft.euros ?? 0) * 100);
		const eventId = draft.isForEvent && draft.eventId ? Number(draft.eventId) : null;

		if (amountCents <= 0 || !draft.description.trim() || (!draft.category && !isClaim) || !draft.date) {
			notify({
				type: 'error',
				title: 'Vul het bedrag, wat het was, de categorie en de datum in.',
			});
			return;
		}

		onConfirm({
			id: cost?.id,
			fields: {
				event_id: eventId,
				description: draft.description.trim(),
				category: draft.category ?? null,
				amount_cents: amountCents,
				spent_on: draft.date,
				// A paid claim keeps who paid it: the member, not DAC.
				paid_with: isClaim ? null : draft.paidWith,
				receipt_path: cost?.receipt_path ?? null,
			},
			file: draft.file,
			groupName: eventId ? events.get(eventId)?.name : 'Algemeen',
		});
	};

	return (
		<Modal
			isDrawer
			open={open}
			onOpenChange={(isOpen) => {
				if (!isOpen) {
					onClose();
				}
			}}
			title={cost ? 'Kosten aanpassen' : 'Kosten toevoegen'}
			text="Geld › Kosten"
			confirmLabel={cost ? 'Opslaan' : 'Toevoegen'}
			isConfirmDisabled={isPending}
			onConfirm={handleConfirm}
			className="cost-drawer"
		>
			<Field label="Bedrag">
				<NumberField
					isMoney
					min={0}
					value={draft.euros}
					onValueChange={(euros) => updateDraft({ euros })}
					readOnly={isClaim}
					size="large"
				/>
			</Field>
			<Field label="Wat">
				<TextInput
					size="small"
					maxLength={100}
					placeholder="DAC Krant, 200 stuks"
					value={draft.description}
					onChange={(change) => updateDraft({ description: change.target.value })}
				/>
			</Field>
			{!isForEventsOnly && (
				<Field label="Waarvoor">
					<div
						className="cost-drawer-pills"
						role="group"
						aria-label="Waarvoor"
					>
						<Pill
							value="Een evenement"
							isActive={draft.isForEvent}
							onClick={() => updateDraft({ isForEvent: true })}
						/>
						<Pill
							value="Algemeen"
							isActive={!draft.isForEvent}
							onClick={() => updateDraft({ isForEvent: false })}
						/>
					</div>
				</Field>
			)}
			{draft.isForEvent && (
				<Field label="Evenement">
					<Select
						size="small"
						placeholder="Kies een evenement"
						items={[...events.values()].map((event) => ({
							value: String(event.id),
							label: event.name,
						}))}
						value={draft.eventId}
						onValueChange={(eventId) => updateDraft({ eventId: eventId ?? '' })}
					/>
				</Field>
			)}
			<Field label="Categorie">
				<div
					className="cost-drawer-pills is-categories"
					role="group"
					aria-label="Categorie"
				>
					{Object.entries(COST_CATEGORIES).map(([category, { label, color }]) => (
						<Pill
							key={category}
							value={label}
							isActive={draft.category === category}
							onClick={() => updateDraft({ category: category as CostCategory })}
							className={`is-${color}`}
						/>
					))}
				</div>
			</Field>
			<div className="cost-drawer-pair">
				<Field label={isClaim ? 'Datum op de bon' : 'Datum'}>
					<TextInput
						type="date"
						size="small"
						icon="calendar"
						value={draft.date}
						onChange={(change) => updateDraft({ date: change.target.value })}
					/>
				</Field>
				{!isClaim && (
					<Field label="Betaald met">
						<Select
							size="small"
							items={[
								{
									value: 'dac_account',
									label: 'DAC-rekening',
								},
								{
									value: 'cash',
									label: 'Contant',
								},
							]}
							value={draft.paidWith}
							onValueChange={(paidWith) => updateDraft({ paidWith: paidWith === 'cash' ? 'cash' : 'dac_account' })}
						/>
					</Field>
				)}
			</div>
			{!isClaim && (
				<Field label="Factuur of bon">
					<FileUpload
						accept="image/jpeg,image/png,image/webp,application/pdf"
						maxSize={MAX_RECEIPT_BYTES}
						label={draft.file?.name ?? (cost?.receipt_path ? getFileName(cost.receipt_path) : 'Sleep een bestand hierheen')}
						description="Een foto of pdf, hooguit 10 MB"
						buttonLabel={draft.file || cost?.receipt_path ? 'Ander bestand' : 'Kies een bestand'}
						onFiles={(files) => updateDraft({ file: files[0] })}
					/>
				</Field>
			)}
			<Hint
				icon="info"
				text={isClaim
					? 'Dit is een betaalde declaratie: het bedrag en wie het voorlegde blijven zoals ze zijn.'
					: 'Legde iemand het zelf voor? Dan komt het via een declaratie.'}
			/>
			{cost && !isClaim && (
				<Button
					variant="danger"
					size="small"
					icon="trash"
					value="Kosten weghalen"
					disabled={isPending}
					onClick={() => onRemove(cost)}
				/>
			)}
		</Modal>
	);
};

export default CostDrawer;

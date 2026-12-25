import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { getDutchMoment, parseDutchDateTime } from '@/lib/formatDates';
import type { NewEditionStep } from '@/lib/urls/buildEventUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
import EventAddressFields from '@/modules/events/components/EventAddressFields/EventAddressFields';
import EventDescriptionFields from '@/modules/events/components/EventDescriptionFields/EventDescriptionFields';
import EventGoodToKnowFields from '@/modules/events/components/EventGoodToKnowFields/EventGoodToKnowFields';
import EventPreview from '@/modules/events/components/EventPreview/EventPreview';
import type { ConDraft, EditionDraft, NewEditionStart } from '@/modules/events/data/editionDraft';
import type { EventDraft } from '@/modules/events/data/eventDraft';
import type { EditionCheckPart, MissingPart } from '@/modules/events/pages/NewEditionPage/describeEdition';
import { buildEditionParts } from '@/modules/events/pages/NewEditionPage/describeEdition';

// The word on a part's button: "Kiezen" while nothing of it is filled in, "Aanvullen" while something is missing.
const getStepLabel = (problems: MissingPart[]): string => {
	if (problems.length === 0) {
		return 'Aanpassen';
	}

	return problems.some((problem) => problem.isEmpty) ? 'Kiezen' : 'Aanvullen';
};

type PartDialogProps = {
	// The edition as it is filled in so far.
	form: EditionDraft;
	// Whether it is an edition of a convention, whose place it takes over.
	hasConvention: boolean;
	// Called with the edition as it was changed, on "Klaar".
	onConfirm: (form: EditionDraft) => void;
	// Called when it closes without changing anything.
	onClose: () => void;
};

// "Teksten": what the event's page and the agenda say about the con, taken over from last time.
const TextsDialog = ({
	form,
	onConfirm,
	onClose,
}: PartDialogProps) => {
	const [draft, setDraft] = useState(form.draft);
	const changeDraft = (change: Partial<EventDraft>) => setDraft((current) => ({
		...current,
		...change,
	}));

	return (
		<Modal
			open
			title="Teksten"
			text="Wat bezoekers over de con lezen. Mag leeg blijven."
			confirmLabel="Klaar"
			onConfirm={() => onConfirm({
				...form,
				draft,
			})}
			onClose={onClose}
		>
			<EventDescriptionFields
				value={draft}
				onChange={changeDraft}
			/>
			<EventGoodToKnowFields
				value={draft}
				onChange={changeDraft}
			/>
		</Modal>
	);
};

// "Plek, stand en kaartverkoop": what comes from last time and a one-off con fills in itself: the place (a one-off con is
// asked that with its name), the address, the stand, the staff's entrance, when setting up starts, and whether a visitor
// needs a ticket of the con and where those are sold.
const PlaceDialog = ({
	form,
	hasConvention,
	onConfirm,
	onClose,
}: PartDialogProps) => {
	const [draft, setDraft] = useState(form.draft);
	const [conDraft, setConDraft] = useState(form.conDraft);
	const changeDraft = (change: Partial<EventDraft>) => setDraft((current) => ({
		...current,
		...change,
	}));
	const changeCon = (change: Partial<ConDraft>) => setConDraft((current) => ({
		...current,
		...change,
	}));

	return (
		<Modal
			open
			title="Plek, stand en kaartverkoop"
			text="Wat je nog niet weet, mag leeg blijven; het kan ook later nog."
			confirmLabel="Klaar"
			isConfirmDisabled={!draft.place.trim() && hasConvention}
			onConfirm={() => onConfirm({
				...form,
				draft,
				conDraft,
			})}
			onClose={onClose}
		>
			{hasConvention && (
				<Field
					label="Plek"
					description="Wat iedereen ziet, zoals Jaarbeurs Utrecht."
				>
					<TextInput
						icon="map-pin"
						maxLength={200}
						value={draft.place}
						onValueChange={(value) => changeDraft({ place: value })}
					/>
				</Field>
			)}
			<EventAddressFields
				value={draft}
				onChange={changeDraft}
			/>
			<FieldRow>
				<Field label="Stand">
					<TextInput
						maxLength={100}
						placeholder="F12"
						value={conDraft.stand ?? ''}
						onValueChange={(value) => changeCon({ stand: value })}
					/>
				</Field>
				<Field label="Ingang voor de staff">
					<TextInput
						maxLength={100}
						placeholder="Hal 7"
						value={conDraft.staff_entrance ?? ''}
						onValueChange={(value) => changeCon({ staff_entrance: value })}
					/>
				</Field>
			</FieldRow>
			<Field label="Opbouw begint">
				<TextInput
					type="datetime-local"
					value={conDraft.setup_at ? getDutchMoment(conDraft.setup_at) : ''}
					onValueChange={(value) => changeCon({ setup_at: value ? parseDutchDateTime(value).toISOString() : null })}
				/>
			</Field>
			<Switch
				label="Bezoekers hebben een eigen conticket nodig"
				description="Op de eventpagina staat het, met een link naar de kaartverkoop"
				checked={conDraft.needs_con_ticket}
				onCheckedChange={(isNeeded) => changeCon({ needs_con_ticket: isNeeded })}
			/>
			{conDraft.needs_con_ticket && (
				<Field label="Kaartverkoop">
					<TextInput
						type="url"
						maxLength={300}
						placeholder="https://"
						value={conDraft.ticket_url ?? ''}
						onValueChange={(value) => changeCon({ ticket_url: value })}
					/>
				</Field>
			)}
		</Modal>
	);
};

export type EditionCheckStepProps = {
	// The con as it is filled in so far.
	form: EditionDraft;
	// What the steps started from: the convention with its picture, and the newest edition.
	start: NewEditionStart;
	// Called with the con after a change.
	onFormChange: (form: EditionDraft) => void;
	// What is still missing: its part is marked and says what.
	missing: MissingPart[];
	// The address of a step, for a part's "Aanpassen".
	buildStepUrl: (step: NewEditionStep) => string;
};

/**
 * EditionCheckStep is the step "Controleren" of a con, and what a published con opens on to be changed: every part with
 * "Aanpassen", marked when it still misses something, and beside it how the con stands in the agenda. The texts and the
 * place have no step of their own, so they open in a dialog here.
 */
const EditionCheckStep = ({
	form,
	onFormChange,
	start,
	missing,
	buildStepUrl,
}: EditionCheckStepProps) => {
	const [openDialog, setOpenDialog] = useState<EditionCheckPart['dialog']>();
	const dialogProps: PartDialogProps = {
		form,
		hasConvention: start.convention !== undefined,
		onConfirm: (changed) => {
			onFormChange(changed);
			setOpenDialog(undefined);
		},
		onClose: () => setOpenDialog(undefined),
	};

	return (
		<Columns className="edition-check-step">
			<Column
				span={{ desktop: 7 }}
				className="edition-check-step-parts"
			>
				{buildEditionParts(form, start).map(({ step, dialog, title, facts }) => {
					const problems = missing.filter((part) => part.step === step && part.dialog === dialog);

					return (
						<div
							key={title}
							className={classNames('edition-check-step-part', problems.length > 0 && 'is-missing')}
						>
							<Card
								variant="filled"
								title={title}
								action={step
									? {
										value: getStepLabel(problems),
										url: buildStepUrl(step),
									}
									: {
										value: 'Aanpassen',
										onClick: () => setOpenDialog(dialog),
									}}
							>
								{problems.map((problem) => (
									<p
										key={problem.name}
										className="body is-small edition-check-step-problem"
									>
										{problem.text}
									</p>
								))}
								{problems.length === 0 && (
									<FactList
										variant="label-column"
										items={facts}
									/>
								)}
							</Card>
						</div>
					);
				})}
			</Column>
			<Column span={{ desktop: 5 }}>
				<div>
					<EventPreview
						draft={{
							...form.draft,
							photo: form.draft.photo ?? start.convention?.picture,
						}}
						conDraft={form.conDraft}
					/>
				</div>
			</Column>
			{openDialog === 'texts' && <TextsDialog {...dialogProps} />}
			{openDialog === 'place' && <PlaceDialog {...dialogProps} />}
		</Columns>
	);
};

export default EditionCheckStep;

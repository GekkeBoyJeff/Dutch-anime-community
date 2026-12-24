import { useRef, useState } from 'react';

import { formatFileSize } from '@/lib/formatFileSize';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';
import EventPreview from '@/modules/events/components/EventPreview/EventPreview';
import type { EditionDraft, NewEditionStart } from '@/modules/events/data/editionDraft';
import type { EventDraft } from '@/modules/events/data/eventDraft';
import { EVENT_PHOTO_TYPES, MAX_EVENT_PHOTO_BYTES } from '@/modules/events/data/eventPhotos';

export type EditionNameStepProps = {
	// The con as it is filled in so far.
	form: EditionDraft;
	// What the steps started from: the convention with its picture, and the newest edition.
	start: NewEditionStart;
	// Called with the con after a change.
	onFormChange: (form: EditionDraft) => void;
};

// "Afbeelding": the convention's picture, or a photo of one's own. Choosing the second opens the files; a file that is
// no photo or is too large stays out, and says so.
const PictureField = ({
	form,
	onFormChange,
	start,
}: EditionNameStepProps) => {
	const inputRef = useRef<HTMLInputElement>(null);
	const [problem, setProblem] = useState<string>();
	const { draft } = form;
	const { convention } = start;

	const changePhoto = (photo: EventDraft['photo']) => onFormChange({
		...form,
		draft: {
			...draft,
			photo,
		},
	});

	const handleFile = (file: File) => {
		if (!EVENT_PHOTO_TYPES.includes(file.type)) {
			setProblem(`${file.name} is geen foto. Kies een JPG of PNG.`);
			return;
		}

		if (file.size > MAX_EVENT_PHOTO_BYTES) {
			setProblem(`${file.name} is groter dan 5 MB. Kies een kleinere foto.`);
			return;
		}

		setProblem(undefined);
		changePhoto({
			file,
			previewUrl: URL.createObjectURL(file),
		});
	};

	let ownDescription = 'Bijvoorbeeld de poster van deze editie. JPG of PNG, liggend.';

	if (draft.photo?.file) {
		ownDescription = `${draft.photo.file.name} · ${formatFileSize(draft.photo.file.size)}`;
	} else if (draft.photo) {
		ownDescription = 'De foto die al opgeslagen is.';
	}

	return (
		<div className="edition-name-step-group">
			<p className="body is-small edition-name-step-group-title">Afbeelding</p>
			<RadioGroup
				variant="card"
				ariaLabel="Afbeelding"
				items={[
					...(convention
						? [{
							value: 'convention',
							label: `De afbeelding van ${convention.name}`,
							description: convention.logoUrl
								? 'Het logo van de conventie, op zijn kleur. Zo heeft elke editie er een.'
								: 'De beginletters van de conventie, op zijn kleur. Zo heeft elke editie er een.',
							media: { src: convention.picture.previewUrl },
						}]
						: []),
					{
						value: 'own',
						label: draft.photo ? 'Een eigen foto' : 'Een eigen foto uploaden',
						description: ownDescription,
						error: problem,
						media: draft.photo && { src: draft.photo.previewUrl },
						icon: 'upload',
					},
				]}
				value={draft.photo || !convention ? 'own' : 'convention'}
				onValueChange={(choice) => {
					if (choice === 'own') {
						inputRef.current?.click();
						return;
					}

					setProblem(undefined);
					changePhoto(undefined);
				}}
			/>
			{(draft.photo || !convention) && (
				<div>
					<Button
						variant="text"
						value={draft.photo ? 'Andere kiezen' : 'Foto kiezen'}
						onClick={() => inputRef.current?.click()}
					/>
				</div>
			)}
			{convention && (
				<p className="body is-caption edition-name-step-note">Een editie heeft altijd een afbeelding. Kies je niets, dan staat die van de conventie erbij.</p>
			)}
			<input
				ref={inputRef}
				type="file"
				accept={EVENT_PHOTO_TYPES.join(',')}
				hidden
				onChange={(change) => {
					const file = change.target.files?.[0];

					// Emptied, so the same file can be chosen again.
					change.target.value = '';

					if (file) {
						handleFile(file);
					}
				}}
			/>
		</div>
	);
};

/**
 * EditionNameStep is the step "Naam en foto" of a con: what it is called, where a one-off con is (with a convention the
 * place is its own), and its picture: the convention's, or a photo of one's own. Beside it how that stands in the
 * agenda.
 */
const EditionNameStep = ({
	form,
	onFormChange,
	start,
}: EditionNameStepProps) => {
	const { draft } = form;
	const changeDraft = (change: Partial<EventDraft>) => onFormChange({
		...form,
		draft: {
			...draft,
			...change,
		},
	});

	return (
		<Columns className="edition-name-step">
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
				className="edition-name-step-fields"
			>
				<Field
					label="Naam"
					description="Zo staat hij in de agenda en op Start."
				>
					<TextInput
						required
						maxLength={100}
						value={draft.name}
						onChange={(change) => changeDraft({ name: change.target.value })}
					/>
				</Field>
				{!start.convention && (
					<Field
						label="Plek"
						description="Wat iedereen ziet, zoals Jaarbeurs Utrecht."
					>
						<TextInput
							icon="map-pin"
							maxLength={200}
							value={draft.place}
							onChange={(change) => changeDraft({ place: change.target.value })}
						/>
					</Field>
				)}
				<PictureField
					form={form}
					onFormChange={onFormChange}
					start={start}
				/>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
				className="edition-name-step-preview"
			>
				<div>
					<EventPreview
						draft={{
							...draft,
							photo: draft.photo ?? start.convention?.picture,
						}}
						conDraft={form.conDraft}
					/>
				</div>
			</Column>
		</Columns>
	);
};

export default EditionNameStep;

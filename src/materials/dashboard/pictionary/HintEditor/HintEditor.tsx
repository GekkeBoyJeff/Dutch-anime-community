// HintEditor is the dialog in which someone at the stand writes the hints of one anime: one to three, each a kind and
// at most six words, with the words counted as they are typed. It saves once every hint has a kind and keeps the rules
// of hintShape.ts; a text written before the six-word rule shows what is too long, so saving shortens it. The parent
// mounts it again for every anime, so it starts from that anime's hints.

import { useState } from 'react';

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import type { AnimeHint, HintKind } from '@/data/pictionary/animeHints';
import { countHintWords, hasTooManyWords, HINT_KINDS, isHintKind, isHintSavable, MAX_HINT_LENGTH, MAX_HINT_WORDS, MAX_HINTS } from '@/lib/pictionary/hintShape';
import { getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import Button from '@/materials/basics/Button/Button';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type HintEditorProps = {
	// Whether the dialog is open.
	open: boolean;
	// The anime whose hints are written.
	anime: CatalogAnime;
	// The anime's own hints, or null when it has none yet.
	hints: AnimeHint[] | null;
	// Whether a save is under way: "Opslaan" shows a spinner meanwhile.
	isPending: boolean;
	// Saves the one to three hints.
	onConfirm: (hints: AnimeHint[]) => void;
	// Called when it closes.
	onClose: () => void;
};

// One hint while it is being written: a new one has no kind yet.
type HintDraft = {
	kind: HintKind | null;
	text: string;
};

const EMPTY_DRAFT: HintDraft = {
	kind: null,
	text: '',
};

// The kinds to choose from, each with its icon.
const KIND_ITEMS: SelectOption[] = Object.entries(HINT_KINDS).map(([kind, { label, icon }]) => ({
	value: kind,
	label,
	icon,
}));

// The hint a draft saves as, or null while it has no kind or breaks a rule.
const toHint = (draft: HintDraft): AnimeHint | null => {
	if (!draft.kind) {
		return null;
	}

	const hint = {
		kind: draft.kind,
		text: draft.text.trim(),
	};

	return isHintSavable(hint) ? hint : null;
};

type HintDraftFieldsProps = {
	// The hint being written.
	draft: HintDraft;
	// Its place among the hints, from 1.
	number: number;
	// Called with the hint as it changes.
	onChange: (draft: HintDraft) => void;
	// Takes the hint away; none while it is the only one.
	onRemove?: () => void;
};

// One hint: its kind, its words with how many there are, and the button that takes it away.
const HintDraftFields = ({
	draft,
	number,
	onChange,
	onRemove,
}: HintDraftFieldsProps) => {
	const countText = `${countHintWords(draft.text)} van ${MAX_HINT_WORDS} woorden`;

	return (
		<div className="hint-editor-hint">
			<Field
				label="Soort"
				className="hint-editor-kind"
			>
				<Select
					size="small"
					placeholder="Kies"
					ariaLabel={`Soort van hint ${number}`}
					items={KIND_ITEMS}
					value={draft.kind}
					onValueChange={(kind) => onChange({
						...draft,
						kind: isHintKind(kind) ? kind : null,
					})}
				/>
			</Field>
			<Field
				label={`Hint ${number}`}
				description={countText}
				error={`${countText}: maak hem korter.`}
				isInvalid={hasTooManyWords(draft.text)}
				className="hint-editor-text"
			>
				<TextInput
					size="small"
					value={draft.text}
					placeholder="Wat teken je? Hoogstens zes woorden"
					maxLength={MAX_HINT_LENGTH}
					onChange={(event) => onChange({
						...draft,
						text: event.target.value,
					})}
				/>
			</Field>
			{onRemove && (
				<Button
					variant="secondary"
					icon="trash"
					ariaLabel={`Hint ${number} weghalen`}
					onClick={onRemove}
				/>
			)}
		</div>
	);
};

const HintEditor = ({
	open,
	anime,
	hints,
	isPending,
	onConfirm,
	onClose,
}: HintEditorProps) => {
	const [drafts, setDrafts] = useState<HintDraft[]>(() => (hints && hints.length > 0 ? hints : [EMPTY_DRAFT]));
	const savedHints = drafts.flatMap((draft) => toHint(draft) ?? []);
	const canSave = savedHints.length === drafts.length;

	const changeDraft = (place: number, change: HintDraft) => setDrafts(drafts.map((draft, index) => (index === place ? change : draft)));

	return (
		<Modal
			open={open}
			title={`Hints voor ${getDisplayTitle(anime)}`}
			text="Eén tot drie dingen die naar deze anime wijzen, elk in hoogstens zes woorden. Met drie hints komt hij in de stapel."
			size="wide"
			confirmLabel="Opslaan"
			isConfirmDisabled={!canSave}
			isConfirmPending={isPending}
			className="hint-editor"
			onConfirm={() => onConfirm(savedHints)}
			onClose={onClose}
		>
			{drafts.map((draft, index) => (
				<HintDraftFields
					key={index}
					draft={draft}
					number={index + 1}
					onChange={(change) => changeDraft(index, change)}
					onRemove={drafts.length > 1 ? () => setDrafts(drafts.filter((_, place) => place !== index)) : undefined}
				/>
			))}
			{drafts.length < MAX_HINTS && (
				<Button
					variant="outline"
					value="Hint toevoegen"
					icon="plus"
					iconPosition="start"
					onClick={() => setDrafts([...drafts, EMPTY_DRAFT])}
				/>
			)}
		</Modal>
	);
};

export default HintEditor;

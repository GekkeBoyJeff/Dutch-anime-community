import { useId } from 'react';

import { moveItem, useDragOrder } from '@/hooks/useDragOrder';
import { classNames } from '@/lib/classNames';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { HintKind } from '@/modules/pictionary/data/animeHints';
import { countHintWords, hasTooManyWords, HINT_KINDS, isHintKind, MAX_HINT_LENGTH, MAX_HINT_WORDS } from '@/modules/pictionary/lib/hintShape';

// One hint while it is written: a new one has no kind and no words yet.
export type HintDraft = {
	// What sort of thing it is, or null while none is chosen.
	kind: HintKind | null;
	// What to draw, as typed.
	text: string;
};

export type HintFieldsProps = {
	// The hints, a row each, in their order.
	items: HintDraft[];
	// Called with every hint after one changed, moved or was emptied.
	onItemsChange: (items: HintDraft[]) => void;
};

// A row that waits for a hint.
export const EMPTY_HINT_DRAFT: HintDraft = {
	kind: null,
	text: '',
};

// Whether a row holds nothing yet: no kind and no words. Saving leaves such a row out.
export const isHintDraftEmpty = (draft: HintDraft): boolean => draft.kind === null && draft.text.trim() === '';

// The kinds to choose from, each with its icon.
const KIND_ITEMS: SelectOption[] = Object.entries(HINT_KINDS).map(([kind, { label, icon }]) => ({
	value: kind,
	label,
	icon,
}));

/**
 * HintFields is the hints of one anime of Anime Pictionary as rows to fill in and order: each row its number, its kind
 * with the kind's icon, and what to draw with how many words it has (at most six), dragged by its grip into another
 * order. A filled row is emptied with ×, and goes last; a text written before the six-word rule says it is too long.
 */
const HintFields = ({
	items,
	onItemsChange,
}: HintFieldsProps) => {
	const drag = useDragOrder({
		onMove: (from, to) => onItemsChange(moveItem(items, from, to)),
	});
	// The start of the id of each row's word count, which its field points at for a screen reader.
	const countId = useId();

	const changeItem = (place: number, change: HintDraft) => onItemsChange(items.with(place, change));

	const emptyItem = (place: number) => onItemsChange([...items.toSpliced(place, 1), EMPTY_HINT_DRAFT]);

	return (
		<ol className="hint-fields">
			{items.map((item, index) => {
				const number = index + 1;
				const countText = `${countHintWords(item.text)} van ${MAX_HINT_WORDS} woorden`;
				const isEmpty = isHintDraftEmpty(item);
				const hasCount = item.text.trim() !== '';

				return (
					<li
						// Hints have no id of their own; their place in the list is what the fields change.
						key={index}
						ref={drag.getRowRef(index)}
						style={drag.getRowStyle(index)}
						className={classNames('hint-fields-row', isEmpty && 'is-empty', drag.draggedIndex === index && 'is-dragging')}
					>
						<Interactive
							className="hint-fields-grip"
							icon="grip"
							ariaLabel={`Hint ${number} verplaatsen met de pijltjes`}
							{...drag.getHandleProps(index, items.length)}
						/>
						<IconMark value={number} size="s" />
						<Select
							variant="chip"
							placeholder="Soort"
							ariaLabel={`Soort van hint ${number}`}
							items={KIND_ITEMS}
							value={item.kind}
							onValueChange={(kind) => changeItem(index, {
								...item,
								kind: isHintKind(kind) ? kind : null,
							})}
						/>
						<Field
							error={`${countText}: maak hem korter.`}
							isInvalid={hasTooManyWords(item.text)}
						>
							<span className={classNames('hint-fields-input', hasCount && 'has-count')}>
								<TextInput
									size="small"
									aria-label={`Hint ${number}`}
									aria-describedby={hasCount ? `${countId}-${number}` : undefined}
									value={item.text}
									placeholder="Wat teken je? Hoogstens zes woorden"
									maxLength={MAX_HINT_LENGTH}
									onChange={(event) => changeItem(index, {
										...item,
										text: event.target.value,
									})}
								/>
								{hasCount && (
									<span
										id={`${countId}-${number}`}
										className="body is-caption hint-fields-count"
									>
										{countText}
									</span>
								)}
							</span>
						</Field>
						{!isEmpty && (
							<Interactive
								className="hint-fields-remove"
								icon="close"
								ariaLabel={`Hint ${number} weghalen`}
								onClick={() => emptyItem(index)}
							/>
						)}
					</li>
				);
			})}
		</ol>
	);
};

export default HintFields;

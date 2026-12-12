// What: reading and changing a value at a path in a block's props ("heading.title"), or in an item of one of its
// lists; and which of a block's fields and groups show for those values.
// Why: a page is stored as a list of blocks with their props (table page_versions), and every field of the editor
// stands for one path in them. The fields, the list, the preview, the list of changes and the problems all read and
// change the props through here, so they read them the same way.
// Use: const title = getTextValue(getValueAt(block.props, 'heading.title'));
// const props = copyWithValueAt(block.props, 'heading.title', title);

import type { BlockEditor, BlockField, FieldSection, LinkField, OnlyFor } from '@/lib/content/blockEditor';

// The key the words of a link are stored under (see LinkField).
export const getWordsKey = (field: LinkField): string => field.wordsKey ?? 'value';

// The value at a path in a block's props ("heading.title"), or undefined.
export const getValueAt = (props: unknown, path: string): unknown => {
	let value = props;

	for (const key of path.split('.')) {
		if (value === null || typeof value !== 'object') {
			return undefined;
		}

		value = (value as Record<string, unknown>)[key];
	}

	return value;
};

// A copy of the props with one value changed at a path. Missing objects on the way are made (a number makes a list).
// Undefined takes the value out: an emptied field is not set, so the block does what it does without it.
export const copyWithValueAt = <Value>(props: Value, path: string, newValue: unknown): Value => {
	const copy = structuredClone(props);
	const keys = path.split('.');
	let target = copy as Record<string, unknown>;

	for (let index = 0; index < keys.length - 1; index += 1) {
		const key = keys[index] ?? '';
		const isNextNumber = /^\d+$/.test(keys[index + 1] ?? '');

		if (target[key] === null || typeof target[key] !== 'object') {
			target[key] = isNextNumber ? [] : {};
		}

		target = target[key] as Record<string, unknown>;
	}

	const last = keys.at(-1) ?? '';

	if (newValue === undefined) {
		delete target[last];
	} else {
		target[last] = newValue;
	}

	return copy;
};

// A copy of a holder (the block's props, or an item of a list) with one field changed. A new or removed photo at a `src`
// also drops the width and height stored beside it: they are the size of the old file, and Media would keep the frame of
// the new one at that width.
export const copyWithFieldValue = <Holder>(holder: Holder, field: BlockField, newValue: unknown): Holder => {
	const copy = copyWithValueAt(holder, field.path, newValue);
	const keys = field.path.split('.');

	if (field.kind !== 'image' || keys.at(-1) !== 'src') {
		return copy;
	}

	const parent = keys.slice(0, -1).map((key) => `${key}.`).join('');

	return copyWithValueAt(copyWithValueAt(copy, `${parent}width`, undefined), `${parent}height`, undefined);
};

// A value as text, for a field and for the list of changes.
export const getTextValue = (value: unknown): string => (typeof value === 'string' ? value : '');

// The items of a list in a block or in an item, or none.
export const getItemsAt = (holder: unknown, path: string): unknown[] => {
	const value = getValueAt(holder, path);

	return Array.isArray(value) ? value : [];
};

// Whether a field or a group shows for this block or item: always, or only when a value of it is one of onlyFor's.
export const isShown = (onlyFor: OnlyFor | undefined, holder: unknown): boolean => {
	if (!onlyFor) {
		return true;
	}

	const value = getTextValue(getValueAt(holder, onlyFor.path)) || onlyFor.defaultValue || '';

	return onlyFor.values.includes(value);
};

// The groups of a block that show for its props: a group whose fields are all hidden goes too. A group without fields
// is a line on where the rest comes from, and stays.
export const filterVisibleSections = (definition: BlockEditor, props: unknown): FieldSection[] => definition.sections.filter((section) => {
	if (!isShown(section.onlyFor, props)) {
		return false;
	}

	return section.fields.length === 0 || section.fields.some((blockField) => isShown(blockField.onlyFor, props));
});

// What: finds the field of a block that holds what was clicked in the page preview: a photo by its address, a text by
// its words. Returns the field's path ("moments.2.text"), or undefined.
// Why: clicking a text or photo in the middle of the editor opens and focuses the field that holds it. The site may
// show words differently from the field (in capitals, with a line break), so words are compared without those.
// Use: const path = findClickedField(block, clicked);

import type { ClickedContent } from '@/modules/content/components/SitePreview/SitePreview';
import { getBlockDefinition } from '@/modules/content/lib/blockDefinitions';
import type { BlockField } from '@/modules/content/lib/blockEditor';
import { getTextValue, getValueAt } from '@/modules/content/lib/blockValues';
import type { PageBlock } from '@/modules/content/lib/pageVersion';

// A text or photo field of a block with its full path ("moments.2.text", "includes.1" for a line) and its value.
type FilledField = {
	path: string;
	isPhoto: boolean;
	value: string;
};

// Adds every text and photo of these fields to the list, with the fields of each item of a list. prefix is the path of
// the item the fields belong to ("moments.2."), empty for the block itself.
const collectFields = (fields: BlockField[], values: unknown, prefix: string, filled: FilledField[]) => {
	for (const field of fields) {
		const path = `${prefix}${field.path}`;
		const value = getValueAt(values, field.path);

		if (field.kind === 'text' || field.kind === 'textarea' || field.kind === 'image') {
			filled.push({
				path,
				isPhoto: field.kind === 'image',
				value: getTextValue(value),
			});
		}

		// A link keeps its words next to its address: { value, url }.
		if (field.kind === 'link') {
			filled.push({
				path,
				isPhoto: false,
				value: getTextValue(getValueAt(value, 'value')),
			});
		}

		if (field.kind === 'lines' && Array.isArray(value)) {
			value.forEach((line, index) => filled.push({
				path: `${path}.${index}`,
				isPhoto: false,
				value: getTextValue(line),
			}));
		}

		if (field.kind === 'list' && Array.isArray(value)) {
			value.forEach((item, index) => collectFields(field.fields, item, `${path}.${index}.`, filled));
		}
	}
};

// Words as they are compared: a line break (<br> in a title, a new line in a text) is a space, and capitals do not count.
const normalizeWords = (text: string): string => text.replaceAll('<br>', ' ').replace(/\s+/g, ' ').trim().toLowerCase();

// The path of the field that holds what was clicked, or undefined when no field does (a text that comes from somewhere
// else, such as the cons of "Hier waren we").
export const findClickedField = (block: PageBlock, clicked: ClickedContent): string | undefined => {
	const filled: FilledField[] = [];

	for (const section of getBlockDefinition(block).sections) {
		collectFields(section.fields, block.props, '', filled);
	}

	const fields = filled.filter((field) => field.value !== '');

	if (clicked.src) {
		const src = decodeURIComponent(clicked.src);

		return fields.find((field) => field.isPhoto && src.endsWith(field.value))?.path;
	}

	const words = normalizeWords(clicked.text ?? '');

	if (!words) {
		return undefined;
	}

	const texts = fields.filter((field) => !field.isPhoto);
	// The whole field first; otherwise a field the words are a part of (one paragraph of a longer text).
	const whole = texts.find((field) => normalizeWords(field.value) === words);

	if (whole) {
		return whole.path;
	}

	return texts.find((field) => normalizeWords(field.value).includes(words))?.path;
};

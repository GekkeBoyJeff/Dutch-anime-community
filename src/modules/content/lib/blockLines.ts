// What: the lines that name a block or an item of a list in the page editor: the line under a block's name in the list
// ("4 momenten", "Uit Evenementen"), the words of a block's title, and the text that names an item ("Wees aardig")
// with its second line ("Naar /agenda").
// Why: the list of blocks, the lists in a block's fields and the list of changes name a block or an item the same
// way, so a change here changes all of them.
// Use: const summary = formatBlockSummary(block); const name = getItemLine(list, item);

import { getAllFields, getBlockDefinition } from '@/modules/content/lib/blockDefinitions';
import type { BlockEditor, BlockList } from '@/modules/content/lib/blockEditor';
import { getItemsAt, getTextValue, getValueAt, isShown } from '@/modules/content/lib/blockValues';
import type { PageBlock } from '@/modules/content/lib/pageVersion';

// "4 momenten", "1 vraag".
export const formatItemCount = (items: unknown, noun: [string, string]): string => {
	const count = Array.isArray(items) ? items.length : 0;

	return `${count} ${count === 1 ? noun[0] : noun[1]}`;
};

// The text that names an item of a list ("Wees aardig"): its line path, or its first text field that has words and
// shows for it.
export const getItemLine = (list: BlockList, item: unknown): string => {
	if (list.linePath) {
		return getTextValue(getValueAt(item, list.linePath));
	}

	for (const itemField of list.fields) {
		if ((itemField.kind === 'text' || itemField.kind === 'textarea') && isShown(itemField.onlyFor, item)) {
			const text = getTextValue(getValueAt(item, itemField.path));

			if (text) {
				return text;
			}
		}
	}

	return '';
};

// The second line of an item of a list, under the text that names it: where it leads ("Naar /agenda"), or the next text
// field that has words ("Woensdag 20:30"). Empty when the item has nothing more to say.
export const getItemSubline = (list: BlockList, item: unknown): string => {
	const line = getItemLine(list, item);

	for (const itemField of list.fields) {
		if (!isShown(itemField.onlyFor, item)) {
			continue;
		}

		if (itemField.kind === 'address' || itemField.kind === 'link') {
			const url = getTextValue(getValueAt(item, itemField.kind === 'link' ? `${itemField.path}.url` : itemField.path));

			if (url) {
				return `Naar ${url}`;
			}
		}

		if (itemField.kind === 'text' || itemField.kind === 'textarea') {
			const text = getTextValue(getValueAt(item, itemField.path));

			if (text && text !== line) {
				return text;
			}
		}
	}

	return '';
};

// The words of a block's title, for the line under its name: a title may hold <br> where it breaks on the site
// ("Anime is leuker<br>met z'n allen."), which is a space here.
export const getBlockTitle = (definition: BlockEditor, props: unknown): string => {
	const textFields = getAllFields(definition).filter((blockField) => blockField.kind === 'text' || blockField.kind === 'textarea');
	const titleFirst = textFields.toSorted((one, other) => Number(other.path.endsWith('title')) - Number(one.path.endsWith('title')));

	for (const blockField of titleFirst) {
		const text = getTextValue(getValueAt(props, blockField.path)).replaceAll('<br>', ' ');

		if (text) {
			return text;
		}
	}

	return '';
};

// The list that holds what a block is about, to count for the line under its name: a list of the block itself that
// shows for its props, not its buttons.
const findMainList = (definition: BlockEditor, props: unknown): BlockList | undefined => {
	for (const blockField of getAllFields(definition)) {
		if (blockField.kind === 'list' && !blockField.path.includes('.') && blockField.path !== 'actions' && isShown(blockField.onlyFor, props)) {
			return blockField;
		}
	}

	return undefined;
};

// The line under a block's name in the list. For a block the site fills: where that comes from ("Uit Evenementen").
// Otherwise: how many items its own list has ("4 momenten"), or its title when that list is empty or it has none. A
// list that a block may leave empty, such as the facts beside a text, would otherwise say "0 feiten".
export const formatBlockSummary = (block: PageBlock): string => {
	const definition = getBlockDefinition(block);

	if (definition.dataFrom) {
		return `Uit ${definition.dataFrom}`;
	}

	const mainList = findMainList(definition, block.props);
	const items = mainList ? getItemsAt(block.props, mainList.path) : [];

	if (mainList && items.length > 0) {
		return formatItemCount(items, mainList.noun);
	}

	return getBlockTitle(definition, block.props);
};

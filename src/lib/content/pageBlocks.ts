// What: the page editor's knowledge of blocks: for every block a page can hold, its name ("Zo zijn we gegroeid"), its
// group in "Blok toevoegen" and its fields in groups ("Kop", "Vlak"); reading and changing a value at a path in a
// block's props; the line under a block in the list; the changes since the live page; and the problems that stop
// "Ter goedkeuring".
// Why: a page is stored as a list of blocks with their props (table page_versions). Each content block describes its
// fields in its own <Name>.editor.ts, listed in contentBlocks.ts; the menu bar and the footer around the blocks are
// edited with the same fields. The list, the fields, the preview and the dialogs of the editor all read the blocks through here.
// Use: const definition = getBlockDefinition(block); const problems = findProblems(blocks, settings, takenPaths);

import type { BlockEditor, BlockField, BlockList, FieldSection, LinkField, NumberField, OnlyFor } from '@/lib/content/blockEditor';
import { findPathProblem } from '@/lib/content/findPathProblem';
import { findSiteLinks } from '@/lib/content/findSiteLinks';
import type { PageBlock, PageSettings } from '@/lib/content/pageVersion';
import { getFileName } from '@/lib/getFileName';
import type { Colorset } from '@/materials/basics/Section/Section';
import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import { footerEditor } from '@/materials/structures/Footer/Footer.editor';
import { navigationEditor } from '@/materials/structures/Navigation/Navigation.editor';

// The longest a page title and its description may be ("8 / 40", "90 / 160").
export const PAGE_TITLE_MAX = 40;
export const PAGE_DESCRIPTION_MAX = 160;

// The addresses a link or a photo field may hold: a web page, a file or place on this site, or an e-mail address. The
// same rule as the database (private.has_unsafe_link): a javascript: link would run code on the site.
export const SAFE_LINK = /^(https?:\/\/|\/|#|mailto:)/i;

// What is wrong with an address, in words for the field and for "Ter goedkeuring", or nothing. Empty is fine: whether an
// address is needed is checked where it is needed.
export const findAddressProblem = (address: string): string | undefined => {
	if (!address) {
		return undefined;
	}

	if (!SAFE_LINK.test(address)) {
		return 'Begin met https://, /, # of mailto:.';
	}

	if (/\s/.test(address)) {
		return 'Een adres heeft geen spaties.';
	}

	if (/^mailto:/i.test(address) && !/^mailto:[^@]+@[^@]+\.[a-z]{2,}$/i.test(address)) {
		return 'Na mailto: komt een e-mailadres, zoals mailto:contact@dutchanimecommunity.nl.';
	}

	if (/^https?:\/\//i.test(address)) {
		// The browser's own reading of a web address; a site without a dot (https://discord) is no web address either.
		try {
			if (!new URL(address).hostname.includes('.')) {
				return 'Na https:// komt de naam van een site, zoals discord.gg.';
			}
		} catch {
			return 'Dit is geen geldig webadres.';
		}
	}

	return undefined;
};

// What is wrong with an anchor (see AnchorField), in words for the field and for "Ter goedkeuring", or nothing. It
// becomes the end of a link and the id of an element, where a space or a capital would break the jump.
export const findAnchorProblem = (anchor: string, isRequired = false): string | undefined => {
	if (!anchor) {
		return isRequired ? 'Vul een anker in: een link naar dit deel heeft er een nodig.' : undefined;
	}

	if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(anchor)) {
		return 'Alleen kleine letters, cijfers en streepjes ertussen, zoals logo-en-fotos.';
	}

	return undefined;
};

// The key the words of a link are stored under (see LinkField).
export const getWordsKey = (field: LinkField): string => field.wordsKey ?? 'value';

// The parts around the blocks of every page: the menu bar and the footer, Home's or a page's own. They are no blocks of
// the page: "Blok toevoegen" leaves them out, and they have no colour of their own.
export const SITE_PARTS: Record<string, BlockEditor> = {
	Navigation: navigationEditor,
	Footer: footerEditor,
};

// The names of the colour sets a block's section on the site can have, as the editor shows them, in their order there.
export const COLORSET_NAMES: Record<Colorset, string> = {
	white: 'Wit',
	light: 'Papier',
	secondary: 'Crème',
	primary: 'Boter',
	dark: 'Plum',
};

// The five colour sets of a block's section. Every block can take each of them.
export const SECTION_COLORSETS = Object.keys(COLORSET_NAMES) as Colorset[];

// The group "Vlak" that every block has, the same for all: the colour set of its section, one of the five. It stands
// last in every block.
const COLORSET_FIELD_SECTION: FieldSection = {
	title: 'Vlak',
	text: 'De kleur van de tegel. Twee keer dezelfde kleur naast elkaar kan niet.',
	fields: [{
		kind: 'colorset',
		path: 'colorset',
	}],
};

// "4 momenten", "1 vraag".
const formatItemCount = (items: unknown, noun: [string, string]): string => {
	const count = Array.isArray(items) ? items.length : 0;

	return `${count} ${count === 1 ? noun[0] : noun[1]}`;
};

// Everything the editor knows about each kind of block: the content blocks with the group "Vlak" last, then the parts of
// the site, which have no colour set of their own.
export const BLOCKS: Record<string, BlockEditor> = {};

for (const [name, block] of Object.entries(CONTENT_BLOCKS)) {
	BLOCKS[name] = {
		...block.editor,
		sections: [...block.editor.sections, COLORSET_FIELD_SECTION],
	};
}

for (const [name, editor] of Object.entries(SITE_PARTS)) {
	BLOCKS[name] = editor;
}

// The definition of a block, or a plain one for a block the editor does not know (it still shows in the list).
export const getBlockDefinition = (block: PageBlock): BlockEditor => BLOCKS[block.block] ?? {
	label: block.block,
	sections: [],
};

// Every field of a block, the fields of its groups one after the other.
const getAllFields = (definition: BlockEditor): BlockField[] => definition.sections.flatMap((section) => section.fields);

// Whether a number field takes whole numbers only: everything but an amount in euros, unless its step says otherwise.
const isWholeNumber = (field: NumberField): boolean => !field.isEuros && Number.isInteger(field.step ?? 1);

// What is wrong with the value of a number field, or nothing. Not set is fine.
export const findNumberProblem = (field: NumberField, value: unknown): string | undefined => {
	if (value === undefined) {
		return undefined;
	}

	if (typeof value !== 'number' || value < field.min || value > field.max) {
		return `Een getal van ${field.min} tot ${field.max}.`;
	}

	if (isWholeNumber(field) && !Number.isInteger(value)) {
		return 'Een heel getal, zonder komma.';
	}

	return undefined;
};

// The paths among these fields that must be filled in now: the description of a photo that is set and shown. "Ter
// goedkeuring" stops on the same, and the field says so at once. A field hidden by onlyFor asks nothing, as there.
export const findRequiredPaths = (fields: BlockField[], holder: unknown): string[] => {
	const paths: string[] = [];

	for (const blockField of fields) {
		if (!isShown(blockField.onlyFor, holder)) {
			continue;
		}

		if (blockField.kind === 'image' && blockField.altPath && getTextValue(getValueAt(holder, blockField.path))) {
			paths.push(blockField.altPath);
		}
	}

	return paths;
};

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
const getBlockTitle = (definition: BlockEditor, props: unknown): string => {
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

// What the editor's fields change in a block: paths that hold a plain value (text, a number, yes or no), paths that hold
// a list of text (the benefits of an amount), and lists whose items may be added, removed and changed, each item with
// the same three of its own.
type EditableSpec = {
	fields: string[];
	texts: string[];
	lists: Record<string, EditableSpec>;
};

// The editable paths of these fields (see EditableSpec). A link is two plain values: its words and its address. The
// colour set of the section is left out: every block has it, and the list of changes names it on its own.
const buildFieldsSpec = (fields: BlockField[]): EditableSpec => {
	const spec: EditableSpec = {
		fields: [],
		texts: [],
		lists: {},
	};

	for (const blockField of fields) {
		if (blockField.kind === 'colorset') {
			continue;
		}

		if (blockField.kind === 'list') {
			spec.lists[blockField.path] = buildFieldsSpec(blockField.fields);
		} else if (blockField.kind === 'lines') {
			spec.texts.push(blockField.path);
		} else if (blockField.kind === 'link') {
			spec.fields.push(`${blockField.path}.${getWordsKey(blockField)}`, `${blockField.path}.url`);
		} else {
			spec.fields.push(blockField.path);
		}
	}

	return spec;
};

// The editable paths of a block (see EditableSpec).
const buildEditableSpec = (definition: BlockEditor): EditableSpec => buildFieldsSpec(getAllFields(definition));

// One change between two versions of a page, as an editor reads it: the block it is about, what happened to it, and
// for a field what it was and what it is now. kind says what happened to the block: added, changed, hidden, shown,
// removed or moved.
export type PageChange = {
	key: string;
	// The block it is about, to group its changes and to go to it. Left out for the page's own settings.
	blockId?: string;
	// The name of the block in the editor ("Fotokaarten"), or "Pagina" for its own settings.
	blockLabel: string;
	// The title of the block on the page, so two blocks of one kind can be told apart ("Online en in het echt.").
	blockTitle?: string;
	kind: 'added' | 'changed' | 'hidden' | 'shown' | 'removed' | 'moved';
	// For a changed field or setting: its name as the editor shows it ("Kop: titel", "Vlak", "Adres").
	field?: string;
	// What it was and what it is now: a text, "Aan", the name of a choice; for a moved block its place ("plek 6"); for an
	// added block where it came ("Erbij, na Citaten"); for other changes in a block, a line that says so.
	before?: string;
	after?: string;
};

const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// A value of a field as the list of changes shows it: the words, "Aan", the name of a choice, "Help mee → /help-mee",
// the file name of a photo as its field shows it.
const formatFieldValue = (blockField: BlockField, value: unknown): string => {
	if (blockField.kind === 'image') {
		const path = getTextValue(value);

		return path ? getFileName(path) : '';
	}

	if (blockField.kind === 'number') {
		return typeof value === 'number' ? NUMBER_FORMAT.format(value) : '';
	}

	if (blockField.kind === 'toggle') {
		const isOn = value === undefined ? blockField.isOnByDefault === true : value === true;

		return isOn ? 'Aan' : 'Uit';
	}

	if (blockField.kind === 'choice') {
		const chosen = getTextValue(value) || blockField.defaultValue;

		return blockField.items.find((option) => option.value === chosen)?.label ?? getTextValue(value);
	}

	if (blockField.kind === 'colorset') {
		return COLORSET_NAMES[getTextValue(value) as Colorset] ?? '';
	}

	if (blockField.kind === 'link') {
		const words = getTextValue(getValueAt(value, getWordsKey(blockField)));
		const address = getTextValue(getValueAt(value, 'url'));

		return words || address ? `${words} → ${address}` : '';
	}

	if (blockField.kind === 'lines') {
		return Array.isArray(value) ? value.map(getTextValue).join(' · ') : '';
	}

	return getTextValue(value);
};

// What changed in one list: how many items, which are new, or that items changed.
const findListChange = (block: PageBlock, list: BlockList, field: string, before: unknown[], after: unknown[]): PageChange | undefined => {
	if (JSON.stringify(before) === JSON.stringify(after)) {
		return undefined;
	}

	const oldNames = before.map((item) => getItemLine(list, item));
	const added = after.map((item) => getItemLine(list, item)).filter((name) => name && !oldNames.includes(name));
	let note = '';

	if (added.length > 0) {
		note = ` · ${added.join(', ')} erbij`;
	} else if (before.length === after.length) {
		note = ' · veranderd';
	}

	const definition = getBlockDefinition(block);

	return {
		key: `${block.id}-${list.path}`,
		blockId: block.id,
		blockLabel: definition.label,
		blockTitle: getBlockTitle(definition, block.props) || undefined,
		kind: 'changed',
		field,
		before: formatItemCount(before, list.noun),
		after: `${formatItemCount(after, list.noun)}${note}`,
	};
};

// A copy of a value with these dotted paths taken out. An object a path leaves empty goes too: a field filled in for the
// first time makes the objects on its way ("help" for "help.title"), which are not a change of their own.
const copyWithoutPaths = (value: unknown, paths: string[]): unknown => {
	const copy = structuredClone(value);

	for (const path of paths) {
		const keys = path.split('.');

		// The value itself goes, then each object on its way that it leaves empty, from the inside out.
		for (let depth = keys.length; depth > 0; depth -= 1) {
			const holder = depth === 1 ? copy : getValueAt(copy, keys.slice(0, depth - 1).join('.'));
			const key = keys[depth - 1] ?? '';

			if (holder === null || typeof holder !== 'object') {
				break;
			}

			const child = (holder as Record<string, unknown>)[key];
			const isEmptyObject = child !== null && typeof child === 'object' && !Array.isArray(child) && Object.keys(child).length === 0;

			if (depth < keys.length && !isEmptyObject) {
				break;
			}

			delete (holder as Record<string, unknown>)[key];
		}
	}

	return copy;
};

// Whether a list changed anywhere outside its item fields: every item must be an item that was there (or a copy of
// one) apart from those fields, or hold nothing else; the same goes for the lists inside its items, against all items
// of that list that were there.
const hasOtherItemChanges = (spec: EditableSpec, oldItems: unknown[], newItems: unknown[]): boolean => {
	const outside = [...spec.fields, ...spec.texts, ...Object.keys(spec.lists), 'id'];
	const oldRests = oldItems.map((item) => JSON.stringify(copyWithoutPaths(item, outside)));

	for (const item of newItems) {
		const rest = JSON.stringify(copyWithoutPaths(item, outside));

		if (rest !== '{}' && !oldRests.includes(rest)) {
			return true;
		}
	}

	for (const [path, itemSpec] of Object.entries(spec.lists)) {
		const oldInner = oldItems.flatMap((item) => getItemsAt(item, path));

		for (const item of newItems) {
			if (hasOtherItemChanges(itemSpec, oldInner, getItemsAt(item, path))) {
				return true;
			}
		}
	}

	return false;
};

// Whether a block changed anywhere outside the editor's fields: another prop, or a list item beyond its item fields.
// The database lets an editor store any prop, so this makes sure the web developer always sees such a change in the
// list of changes, and nothing is approved unseen.
const hasOtherChanges = (old: PageBlock, block: PageBlock): boolean => {
	if (old.block !== block.block) {
		return true;
	}

	const spec = buildEditableSpec(getBlockDefinition(block));
	const outside = [...spec.fields, ...spec.texts, ...Object.keys(spec.lists), 'colorset'];

	if (JSON.stringify(copyWithoutPaths(old.props, outside)) !== JSON.stringify(copyWithoutPaths(block.props, outside))) {
		return true;
	}

	for (const [path, itemSpec] of Object.entries(spec.lists)) {
		if (hasOtherItemChanges(itemSpec, getItemsAt(old.props, path), getItemsAt(block.props, path))) {
			return true;
		}
	}

	return false;
};

// The name of a field inside its block, as the editor shows it: the group alone when the field has the group's name
// ("Vlak"), otherwise the group and the field ("Kop: titel").
const formatFieldName = (section: FieldSection, blockField: BlockField): string => {
	const label = blockField.kind === 'colorset' ? section.title : blockField.label;

	if (label === section.title) {
		return label;
	}

	return `${section.title}: ${label.toLowerCase()}`;
};

// The changes inside one block that was there before: its fields, its lists, and anything else.
const findBlockChanges = (old: PageBlock, block: PageBlock): PageChange[] => {
	const definition = getBlockDefinition(block);
	const blockTitle = getBlockTitle(definition, block.props) || undefined;
	const changes: PageChange[] = [];
	const allFields = getAllFields(definition);
	const comparedPaths = new Set<string>();

	for (const section of definition.sections) {
		for (const blockField of section.fields) {
			// Two fields can edit the same value, each for another layout (MediaText's "Foto" and "Plaatje"): the value is
			// compared once, under the name of the field the editor shows now.
			const isShownNow = isShown(blockField.onlyFor, block.props);
			const hasShownTwin = allFields.some((other) => other !== blockField && other.path === blockField.path && isShown(other.onlyFor, block.props));

			if (comparedPaths.has(blockField.path) || (!isShownNow && hasShownTwin)) {
				continue;
			}

			comparedPaths.add(blockField.path);
			const field = formatFieldName(section, blockField);

			if (blockField.kind === 'list') {
				const change = findListChange(block, blockField, field, getItemsAt(old.props, blockField.path), getItemsAt(block.props, blockField.path));

				if (change) {
					changes.push(change);
				}

				continue;
			}

			const before = getValueAt(old.props, blockField.path);
			const after = getValueAt(block.props, blockField.path);

			if (JSON.stringify(before) !== JSON.stringify(after)) {
				changes.push({
					key: `${block.id}-${blockField.path}`,
					blockId: block.id,
					blockLabel: definition.label,
					blockTitle,
					kind: 'changed',
					field,
					before: formatFieldValue(blockField, before) || undefined,
					after: formatFieldValue(blockField, after) || undefined,
				});
			}
		}
	}

	if (hasOtherChanges(old, block)) {
		changes.push({
			key: `${block.id}-other`,
			blockId: block.id,
			blockLabel: definition.label,
			blockTitle,
			kind: 'changed',
			after: 'Andere wijzigingen in dit blok',
		});
	}

	if (Boolean(old.hidden) !== Boolean(block.hidden)) {
		changes.push({
			key: `${block.id}-hidden`,
			blockId: block.id,
			blockLabel: definition.label,
			blockTitle,
			kind: block.hidden ? 'hidden' : 'shown',
		});
	}

	return changes;
};

// The blocks that were moved: of the blocks in both versions, the fewest whose moving explains the new order. They are
// the blocks outside the longest run that kept its order (a block added above others shifts them, but does not move
// them). The page has a few dozen blocks at most, so the plain way of finding that run is quick enough.
const findMovedIds = (liveOrder: string[], draftOrder: string[]): Set<string> => {
	const livePlaces = draftOrder.map((id) => liveOrder.indexOf(id));
	// For each block in the new order: the longest run that kept its order and ends with it, and the block before it.
	const runLengths: number[] = [];
	const previous: number[] = [];

	livePlaces.forEach((place, index) => {
		runLengths[index] = 1;
		previous[index] = -1;

		for (let before = 0; before < index; before += 1) {
			if ((livePlaces[before] ?? 0) < place && (runLengths[before] ?? 0) + 1 > (runLengths[index] ?? 0)) {
				runLengths[index] = (runLengths[before] ?? 0) + 1;
				previous[index] = before;
			}
		}
	});

	const kept = new Set<string>();
	let last = runLengths.indexOf(Math.max(0, ...runLengths));

	while (last >= 0) {
		kept.add(draftOrder[last] ?? '');
		last = previous[last] ?? -1;
	}

	return new Set(draftOrder.filter((id) => !kept.has(id)));
};

// Every change from the live blocks to the draft blocks: added, removed and moved blocks, changed fields, changed
// lists, hidden blocks, and a line for anything else that changed in a block.
const findPageChanges = (live: PageBlock[], draft: PageBlock[]): PageChange[] => {
	const changes: PageChange[] = [];
	const liveOrder = live.map((block) => block.id).filter((id) => draft.some((block) => block.id === id));
	const draftOrder = draft.map((block) => block.id).filter((id) => live.some((block) => block.id === id));
	const movedIds = findMovedIds(liveOrder, draftOrder);

	draft.forEach((block, index) => {
		const definition = getBlockDefinition(block);
		const blockTitle = getBlockTitle(definition, block.props) || undefined;
		const old = live.find((liveBlock) => liveBlock.id === block.id);

		if (old && movedIds.has(block.id)) {
			changes.push({
				key: `${block.id}-moved`,
				blockId: block.id,
				blockLabel: definition.label,
				blockTitle,
				kind: 'moved',
				before: `plek ${live.indexOf(old) + 1}`,
				after: `plek ${index + 1}`,
			});
		}

		if (old) {
			changes.push(...findBlockChanges(old, block));

			return;
		}

		const before = draft[index - 1];

		changes.push({
			key: block.id,
			blockId: block.id,
			blockLabel: definition.label,
			blockTitle,
			kind: 'added',
			after: before ? `Erbij, na ${getBlockDefinition(before).label}` : 'Erbij, bovenaan',
		});
	});

	for (const old of live) {
		if (!draft.some((block) => block.id === old.id)) {
			const definition = getBlockDefinition(old);

			changes.push({
				key: old.id,
				blockId: old.id,
				blockLabel: definition.label,
				blockTitle: getBlockTitle(definition, old.props) || undefined,
				kind: 'removed',
			});
		}
	}

	return changes;
};

// Something to fix or to know before sending. A red one stops sending; a grey one is a note.
export type PageProblem = {
	key: string;
	isBlocking: boolean;
	title: string;
	detail: string;
	// The block it is about, so "Ga erheen" opens it; none for the page itself.
	blockId?: string;
};

// Where an item is, for the name of a problem: "bedrag 2", or "con 1 van soort 2" for an item in an item.
type ItemPlace = {
	noun: string;
	number: number;
};

// The name of a field in a problem: "De titel van Vragen" for a field of the block, "Antwoord bij vraag 2 in Vragen"
// for a field of an item, "Naam bij con 1 van soort 2 in Waar je ons vindt" for an item in an item.
const formatProblemName = (label: string, places: ItemPlace[], blockLabel: string): string => {
	if (places.length === 0) {
		return `De ${label.toLowerCase()} van ${blockLabel}`;
	}

	// The outermost place comes last: "con 1 van soort 2".
	const innermostFirst = places.toReversed();
	const where = innermostFirst.map((place) => `${place.noun} ${place.number}`).join(' van ');

	return `${label} bij ${where} in ${blockLabel}`;
};

// What is wrong in the fields of a block, its lists and the lists in their items: text longer than it may be or a
// line left empty, a number that is not one or out of range, a button without words or without an address, an
// address that is not a web page, a place on the site or an e-mail address, and a photo without a description.
const findFieldProblems = (block: PageBlock): PageProblem[] => {
	const definition = getBlockDefinition(block);
	const problems: PageProblem[] = [];

	const add = (key: string, title: string, detail: string) => {
		problems.push({
			key,
			isBlocking: true,
			title,
			detail,
			blockId: block.id,
		});
	};

	const checkLength = (text: string, max: number | undefined, name: string, key: string) => {
		if (max && text.length > max) {
			add(key, `${name} is te lang`, `${text.length} tekens, hooguit ${max}`);
		}
	};

	const checkAddress = (address: string, name: string, key: string) => {
		const problem = findAddressProblem(address);

		if (problem) {
			add(key, `${name} gaat nergens heen`, problem);
		}
	};

	// The problems of these fields in one holder: the block's props or an item, at these places in its lists.
	const check = (fields: BlockField[], holder: unknown, places: ItemPlace[], key: string) => {
		for (const blockField of fields) {
			if (!isShown(blockField.onlyFor, holder) || blockField.kind === 'colorset') {
				continue;
			}

			const value = getValueAt(holder, blockField.path);
			const name = formatProblemName(blockField.label, places, definition.label);
			const fieldKey = `${key}-${blockField.path}`;

			if (blockField.kind === 'text' || blockField.kind === 'textarea') {
				checkLength(getTextValue(value), blockField.max, name, fieldKey);
			}

			if (blockField.kind === 'number') {
				const problem = findNumberProblem(blockField, value);

				if (problem) {
					add(fieldKey, `${name} kan zo niet`, problem);
				}
			}

			if (blockField.kind === 'address') {
				checkAddress(getTextValue(value), name, fieldKey);
			}

			if (blockField.kind === 'anchor') {
				const problem = findAnchorProblem(getTextValue(value), blockField.isRequired);

				if (problem) {
					add(fieldKey, `${name} kan zo niet`, problem);
				}
			}

			if (blockField.kind === 'event' && !getTextValue(value)) {
				add(fieldKey, `${definition.label}: nog geen evenement gekozen`, 'Kies welk evenement erin staat');
			}

			if (blockField.kind === 'link' && value !== undefined) {
				const words = getTextValue(getValueAt(value, getWordsKey(blockField)));
				const address = getTextValue(getValueAt(value, 'url'));

				checkLength(words, blockField.max, name, `${fieldKey}-value`);
				checkAddress(address, name, `${fieldKey}-url`);

				if (!words || !address) {
					add(`${fieldKey}-empty`, words ? `${name} heeft geen adres` : `${name} heeft geen tekst`, 'Vul beide in, of maak beide leeg');
				}
			}

			if (blockField.kind === 'image' && blockField.altPath && getTextValue(value) && !getTextValue(getValueAt(holder, blockField.altPath)).trim()) {
				add(`${fieldKey}-alt`, `${name} heeft geen beschrijving`, 'Moet, voor wie hem niet ziet');
			}

			if (blockField.kind === 'lines') {
				getItemsAt(holder, blockField.path).forEach((line, index) => {
					const lineName = formatProblemName(`${blockField.noun[0].charAt(0).toUpperCase()}${blockField.noun[0].slice(1)} ${index + 1} van ${blockField.label.toLowerCase()}`, places, definition.label);

					if (!getTextValue(line).trim()) {
						add(`${fieldKey}-${index}`, `${lineName} is leeg`, 'Vul hem in of haal hem weg');
					}

					checkLength(getTextValue(line), blockField.max, lineName, `${fieldKey}-${index}-long`);
				});
			}

			if (blockField.kind === 'list') {
				const items = getItemsAt(holder, blockField.path);

				if (blockField.maxItems && items.length > blockField.maxItems) {
					add(`${fieldKey}-count`, `${name} heeft te veel ${blockField.noun[1]}`, `${items.length}, hooguit ${blockField.maxItems}`);
				}

				items.forEach((item, index) => {
					const place = {
						noun: blockField.noun[0],
						number: index + 1,
					};

					check(blockField.fields, item, [...places, place], `${fieldKey}-${index}`);
				});
			}
		}
	};

	for (const section of filterVisibleSections(definition, block.props)) {
		check(section.fields, block.props, [], block.id);
	}

	return problems;
};

// Everything to fix or to know before the page is sent: fields that are too long, two sections of the same colour set
// next to each other, the page's own title, address and description, and blocks that are hidden.
export const findProblems = (blocks: PageBlock[], settings: PageSettings, takenPaths: string[]): PageProblem[] => {
	const problems: PageProblem[] = [];
	const pathProblem = findPathProblem(settings.path, takenPaths);

	if (pathProblem) {
		problems.push({
			key: 'page-path',
			isBlocking: true,
			title: 'Het adres van de pagina kan zo niet',
			detail: pathProblem,
		});
	}

	if (!settings.title.trim() || settings.title.length > PAGE_TITLE_MAX) {
		problems.push({
			key: 'page-title',
			isBlocking: true,
			title: settings.title.trim() ? 'De titel van de pagina is te lang' : 'De pagina heeft geen titel',
			detail: `${settings.title.length} tekens, hooguit ${PAGE_TITLE_MAX}`,
		});
	}

	if (settings.description.length > PAGE_DESCRIPTION_MAX) {
		problems.push({
			key: 'page-description',
			isBlocking: true,
			title: 'De beschrijving voor Google is te lang',
			detail: `${settings.description.length} tekens, hooguit ${PAGE_DESCRIPTION_MAX}`,
		});
	}

	const visibleBlocks = blocks.filter((block) => !block.hidden);

	visibleBlocks.forEach((block, index) => {
		problems.push(...findFieldProblems(block));

		const colorset = getTextValue(block.props.colorset);
		const next = visibleBlocks[index + 1];

		if (colorset && next && getTextValue(next.props.colorset) === colorset) {
			problems.push({
				key: `${block.id}-colorset`,
				isBlocking: true,
				title: `${getBlockDefinition(block).label} en ${getBlockDefinition(next).label} hebben hetzelfde vlak`,
				detail: `Twee keer ${COLORSET_NAMES[colorset as Colorset] ?? colorset} naast elkaar kan niet`,
				blockId: next.id,
			});
		}
	});

	for (const block of blocks) {
		if (block.hidden) {
			problems.push({
				key: `${block.id}-hidden`,
				isBlocking: false,
				title: `${getBlockDefinition(block).label} staat verborgen`,
				detail: 'Mag; dan staat hij niet op de site',
				blockId: block.id,
			});
		}
	}

	return problems;
};

// Grey notes on a page's own menu bar and footer (Home's are the ones every page follows): a link to an address that
// could be a page but is no page on the site (gone, off the site, never approved), so it would lead to the 404 page. An
// address where the code has a page of its own (/login, /events/…) is not a page address and is not checked.
export const findDeadSiteLinks = (blocks: PageBlock[], sitePaths: string[]): PageProblem[] => {
	const problems: PageProblem[] = [];

	for (const block of blocks) {
		for (const link of findSiteLinks([block.props])) {
			if (findPathProblem(link, []) !== undefined || sitePaths.includes(link)) {
				continue;
			}

			problems.push({
				key: `${block.id}-link-${link}`,
				isBlocking: false,
				title: `${getBlockDefinition(block).label} linkt naar ${link}`,
				detail: 'Daar staat geen pagina; een bezoeker komt op de melding dat de pagina niet bestaat',
				blockId: block.id,
			});
		}
	}

	return problems;
};

// A grey note on a page that a menu bar or a footer links to, when the draft gives it another address or takes it off
// the site: the link would then lead nowhere until it is changed there (on Home, or on a page with its own).
export const findLinkToMovedPage = (live: PageSettings, draft: PageSettings, siteLinks: string[]): PageProblem[] => {
	if (!live.isVisible || !siteLinks.includes(live.path)) {
		return [];
	}

	if (!draft.isVisible) {
		return [{
			key: 'page-linked-off',
			isBlocking: false,
			title: 'Het menu of de footer linkt naar deze pagina',
			detail: `Gaat hij van de site, haal de link naar ${live.path} dan weg uit de menubalk of footer`,
		}];
	}

	if (draft.path !== live.path) {
		return [{
			key: 'page-linked-moved',
			isBlocking: false,
			title: 'Het menu of de footer linkt naar het oude adres',
			detail: `Zet de link naar ${live.path} in de menubalk of footer op ${draft.path}`,
		}];
	}

	return [];
};

// The names of the settings in the list of changes.
const SETTING_NAMES: Record<keyof PageSettings, string> = {
	title: 'titel',
	path: 'adres',
	description: 'beschrijving',
	shareImagePath: 'deelbeeld',
	isVisible: 'op de site',
	activeMenuUrl: 'actief in het menu',
};

// A setting as text in the list of changes.
const formatSetting = (settings: PageSettings, key: keyof PageSettings): string | undefined => {
	if (key === 'isVisible') {
		return settings.isVisible ? 'Op de site' : 'Niet op de site';
	}

	if (key === 'shareImagePath') {
		return settings.shareImagePath ? getFileName(settings.shareImagePath) : undefined;
	}

	return String(settings[key]) || undefined;
};

// What changed in the settings of the page: one change per setting, as "Pagina · adres", old and new.
const findSettingChanges = (live: PageSettings, draft: PageSettings): PageChange[] => {
	const changes: PageChange[] = [];

	for (const key of Object.keys(SETTING_NAMES) as (keyof PageSettings)[]) {
		const name = SETTING_NAMES[key];

		if (live[key] === draft[key]) {
			continue;
		}

		changes.push({
			key: `page-${key}`,
			blockLabel: 'Pagina',
			kind: 'changed',
			field: `${name.charAt(0).toUpperCase()}${name.slice(1)}`,
			before: formatSetting(live, key),
			after: formatSetting(draft, key),
		});
	}

	return changes;
};

// The menu bar or the footer of a page, by the id the editor knows it by.
export type PartId = 'navigation' | 'footer';

// The menu bar or the footer as a block, for the list, the fields, the preview and the list of changes.
export const toPartBlock = (id: PartId, props: PageBlock['props']): PageBlock => ({
	id,
	block: id === 'navigation' ? 'Navigation' : 'Footer',
	props,
});

// A version of a page as it is compared and checked: its blocks, its settings, and its own menu bar and footer (none
// when it follows Home's).
export type PageContent = {
	blocks: PageBlock[];
	settings: PageSettings;
	navigation?: PageBlock['props'];
	footer?: PageBlock['props'];
};

// The blocks of a version with its own menu bar on top and its own footer below, so they are compared and checked like
// blocks: making one is "erbij".
export const getBlocksWithOwnParts = (content: PageContent): PageBlock[] => [
	...(content.navigation ? [toPartBlock('navigation', content.navigation)] : []),
	...content.blocks,
	...(content.footer ? [toPartBlock('footer', content.footer)] : []),
];

// Every change from one version of a page to another: its settings, its blocks, and its own menu bar and footer.
// "Wijzigingen", "Naar … sturen?" and every version under "Versies" show this list.
export const findVersionChanges = (before: PageContent, after: PageContent): PageChange[] => [
	...findSettingChanges(before.settings, after.settings),
	...findPageChanges(getBlocksWithOwnParts(before), getBlocksWithOwnParts(after)),
];

// The changes of one block, or of the page's own settings, under its name.
export type PageChangeGroup = {
	key: string;
	// The block, to go to it; none for the page's settings and for a block that was removed.
	blockId?: string;
	label: string;
	title?: string;
	changes: PageChange[];
};

// The changes per block, in the order the first change of each block comes: what the list of changes shows, and what
// the menu counts ("3 dingen anders dan live").
export const groupChanges = (items: PageChange[]): PageChangeGroup[] => {
	const groups = new Map<string, PageChangeGroup>();

	for (const change of items) {
		const key = change.blockId ?? 'page';
		const group = groups.get(key);

		if (group) {
			group.changes.push(change);
			continue;
		}

		groups.set(key, {
			key,
			blockId: change.kind === 'removed' ? undefined : change.blockId,
			label: change.blockLabel,
			title: change.blockTitle,
			changes: [change],
		});
	}

	return [...groups.values()];
};

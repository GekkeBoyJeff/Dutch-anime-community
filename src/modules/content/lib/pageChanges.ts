// What: the changes from one version of a page to another, as an editor reads them: its settings, added, removed,
// moved and hidden blocks, changed fields and lists, and a line for anything else that changed in a block; and those
// changes grouped per block.
// Why: "Wijzigingen", "Naar … sturen?" and every version under "Versies" show this list, and the web developer approves
// a page by it, so nothing may change unseen.
// Use: const changes = findVersionChanges(live, draft); const groups = groupChanges(changes);

import { capitalize } from '@/lib/capitalize';
import { formatCount } from '@/lib/formatCount';
import { getFileName } from '@/lib/getFileName';
import type { Colorset } from '@/materials/basics/Section/Section';
import { getAllFields, getBlockDefinition } from '@/modules/content/lib/blockDefinitions';
import { COLORSET_NAMES } from '@/modules/content/lib/blockEditor';
import type { BlockEditor, BlockField, BlockList, FieldSection } from '@/modules/content/lib/blockEditor';
import { formatItemCount, getBlockTitle, getItemLine } from '@/modules/content/lib/blockLines';
import { getItemsAt, getTextValue, getValueAt, isShown } from '@/modules/content/lib/blockValues';
import { getBlocksWithOwnParts } from '@/modules/content/lib/pageVersion';
import type { PageBlock, PageContent, PageSettings } from '@/modules/content/lib/pageVersion';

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
			spec.fields.push(`${blockField.path}.value`, `${blockField.path}.url`);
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

// A value of a field as the list of changes shows it: the words, "Aan", the name of a choice, "Help mee → /help-mee",
// the file name of a photo as its field shows it.
const formatFieldValue = (blockField: BlockField, value: unknown): string => {
	if (blockField.kind === 'image') {
		const path = getTextValue(value);

		return path ? getFileName(path) : '';
	}

	if (blockField.kind === 'number') {
		return typeof value === 'number' ? formatCount(value) : '';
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
		const words = getTextValue(getValueAt(value, 'value'));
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
			field: capitalize(name),
			before: formatSetting(live, key),
			after: formatSetting(draft, key),
		});
	}

	return changes;
};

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

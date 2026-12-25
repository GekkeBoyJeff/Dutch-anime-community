// What: the kinds of field the page editor shows for a content block (text, number, link, photo, list …), the shape of a
// block's editor file: its Dutch name, its group in "Blok toevoegen", the props a new block starts with, and its fields
// in groups; and the names of the groups and of the colour sets a block's section can have, as the editor shows them.
// Why: every content block describes its own fields in <Name>.editor.ts beside its component; the page editor reads
// them all through src/materials/contentBlocks/contentBlocks.ts and draws the fields from these types.
// Use: export const faqListEditor: BlockEditor = { label: 'Vragen', group: 'lists', startProps: {…}, sections: […] };

import type { IconName } from '@/materials/basics/Icon/Icon';
import type { Colorset } from '@/materials/basics/Section/Section';

// The groups of "Blok toevoegen", in their order there, each with its name there. A block is in the group of its form: a
// head, text beside something, cards, a list, pictures, events and posts from the database, or a form.
export const BLOCK_GROUPS = {
	heads: 'Koppen',
	text: 'Tekst',
	cards: 'Kaarten',
	lists: 'Lijsten',
	pictures: 'Beeld',
	eventsAndPosts: 'Agenda en nieuws',
	forms: 'Formulieren',
} as const;

export type BlockGroup = keyof typeof BLOCK_GROUPS;

// The names of the colour sets a block's section on the site can have, as the editor shows them, in their order there.
export const COLORSET_NAMES: Record<Colorset, string> = {
	white: 'Wit',
	light: 'Papier',
	secondary: 'Crème',
	primary: 'Boter',
	yellow: 'Geel',
	dark: 'Plum',
};

// The colour sets of a block's section. Every block can take each of them.
export const SECTION_COLORSETS = Object.keys(COLORSET_NAMES) as Colorset[];

// Everything the page editor knows about one kind of block.
export type BlockEditor = {
	// The block's name in the editor: 'Vragen'.
	label: string;
	// Its group in "Blok toevoegen". Left out for the menu bar and the footer, which are never added to a page.
	group?: BlockGroup;
	// Its icon in the editor's lists. Defaults to the icon of its group; the menu bar and the footer, which have no
	// group, name their own.
	icon?: IconName;
	// For a block the site fills from the database: where that comes from ('Evenementen'), shown as "Uit Evenementen".
	dataFrom?: string;
	// The props a new block starts with; its story's Default shows the same.
	startProps?: Record<string, unknown>;
	// The fields, in groups. The editor adds the group "Vlak" (the block's colour theme) to every content block.
	sections: FieldSection[];
	// What the group "Vlak" says for this block, when its colour means something else, as on a head that a photo can
	// fill. Defaults to what it says for every block.
	colorsetText?: string;
};

// A field that is typed: one line or a few, with the most characters it may hold ("25 / 60") and a hint under it.
type TextField = {
	kind: 'text' | 'textarea';
	path: string;
	label: string;
	max?: number;
	hint?: string;
};

// A whole number, such as how often a card was scanned, between min and max.
export type NumberField = {
	kind: 'number';
	path: string;
	label: string;
	min: number;
	max: number;
	hint?: string;
};

// A button or a text link: its words and where it leads, stored as { value, url } at path. Its look and icon stay as
// they are: the design system decides those. max is the most characters of its words.
export type LinkField = {
	kind: 'link';
	path: string;
	label: string;
	max?: number;
	hint?: string;
};

// The anchor of a block or of a part of it: the name after # in a link that jumps there ("logo-en-fotos" in
// /contact#logo-en-fotos). Lower-case letters, digits and hyphens only. isRequired for the parts of a block whose own
// list of contents links to them.
type AnchorField = {
	kind: 'anchor';
	path: string;
	label: string;
	hint?: string;
	isRequired?: boolean;
};

// One published event from Evenementen, chosen by name and date; stored as its slug ("spelletjesmiddag"). The site fills
// in everything else of the event from it.
type EventField = {
	kind: 'event';
	path: string;
	label: string;
	hint?: string;
};

// An address on its own, without words: where a card leads, or the DAC page on Ko-fi.
type AddressField = {
	kind: 'address';
	path: string;
	label: string;
	hint?: string;
};

// A photo field; see BlockField.
type ImageField = {
	kind: 'image';
	path: string;
	label: string;
	altPath?: string;
	hint?: string;
};

// A choice field; see BlockField.
type ChoiceField = {
	kind: 'choice';
	path: string;
	label: string;
	items: ChoiceOption[];
	itemsPath?: string;
	defaultValue?: string;
	isDropdown?: boolean;
};

// One option of a choice: its stored value and its name.
type ChoiceOption = {
	value: string;
	label: string;
};

// An icon of the design system, stored as its name ("arrow-right") at path; empty is no icon. startValue is the icon a
// new item of a list starts with.
type IconField = {
	kind: 'icon';
	path: string;
	label: string;
	startValue?: IconName;
	hint?: string;
};

// A few short lines of text, each typed, added, removed and dragged: what you get with an amount, what a person is
// responsible for. The word for one line and for more is in noun ("Regel toevoegen"); max is per line.
type LinesField = {
	kind: 'lines';
	path: string;
	label: string;
	noun: [string, string];
	max?: number;
	hint?: string;
};

// A list in a block, such as the questions of Vragen or the moments of Zo zijn we gegroeid. Its items have fields of
// their own, which may be a list again (the cons of a kind of con in Waar je ons vindt).
// Four agreements the editor reads from the fields of an editor file, which no setting says: an item whose first field
// is a text with a max of 12 or less shows that text in a tag before its row ("4.500+", "2019"); items with a choice at
// the path `variant` are buttons, each row a small copy of its look and its icon (at `icon`); a list at the path
// `actions` is never what the line under a block's name counts ("4 momenten"); and where that line shows the block's
// title, it is the first text field with words, those whose path ends in `title` first.
export type BlockList = {
	kind: 'list';
	path: string;
	label: string;
	// The word for one item and for more: "Moment toevoegen", "4 momenten", "Moment 2 van 4".
	noun: [string, string];
	// The fields of one item, as paths inside the item.
	fields: BlockField[];
	// The path in an item that names it in the list. Defaults to the first text field that has words: a story's quote,
	// or the title of a photo, which has no quote.
	linePath?: string;
	// The items are fixed: they are changed, never added, removed or moved. For lists whose items stand for something
	// outside the block: the three tiers of Steun DAC, the people of Het team.
	isFixed?: boolean;
	// The most items the block shows; more cannot be added ("Hooguit vier"). Without it there is no limit.
	maxItems?: number;
};

// When a field or a group shows: only when the value at path is one of values (a story's "variant" is "photo"). A
// value that is not set counts as defaultValue, what the block does then.
export type OnlyFor = {
	path: string;
	values: string[];
	defaultValue?: string;
};

// What a field is:
//   text, textarea: see TextField. number: see NumberField. link, address: see LinkField and AddressField.
//   anchor: see AnchorField. event: see EventField.
//   image: a photo from the media library, shown as its file name. With altPath, the photo needs a description for
//   whoever cannot see it; Ter goedkeuring stops on a photo without one.
//   focus: the point of a photo that stays in view when it is cropped ("50% 30%"), set by dragging a dot on the photo
//   at srcPath.
//   toggle: on or off, with a line on what it does; not set is off.
//   choice: one of a few, side by side ("Kaart groot", "Kaart klein").
//   defaultValue: what the block does when the prop is not set. isDropdown: in a list that opens (a Select) instead.
//   itemsPath: a list at that path in the same block or item whose items ({ value, label }) are added as choices after
//   `items`; a contact form's choice field picks its start choice from its own choices this way.
//   icon: see IconField.
//   colorset: the block's colour theme (Vlak), one of the colorsets.
//   lines: see LinesField. list: see BlockList.
// onlyFor shows a field only for some values of another one (see OnlyFor).
export type BlockField = (
	| TextField
	| NumberField
	| LinkField
	| AddressField
	| AnchorField
	| EventField
	| ImageField
	| { kind: 'focus'; path: string; srcPath: string; label: string; hint?: string }
	| { kind: 'toggle'; path: string; label: string; hint?: string }
	| ChoiceField
	| IconField
	| { kind: 'colorset'; path: string }
	| LinesField
	| BlockList
) & { onlyFor?: OnlyFor };

// A group of fields under a small heading, with an optional line under it. A group with only a line says where the
// rest of the block comes from ("Uit Evenementen"). onlyFor shows the group only for some values of the block.
export type FieldSection = {
	title: string;
	text?: string;
	fields: BlockField[];
	onlyFor?: OnlyFor;
};

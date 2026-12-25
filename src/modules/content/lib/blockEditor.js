// What: the kinds of field the page editor shows for a content block (text, number, link, photo, list …), the shape of a
// block's editor file: its Dutch name, its group in "Blok toevoegen", the props a new block starts with, and its fields
// in groups; and the names of the groups and of the colour sets a block's section can have, as the editor shows them.
// Why: every content block describes its own fields in <Name>.editor.js beside its component; the page editor reads
// them all through src/materials/contentBlocks/contentBlocks.js and draws each field by its kind, as listed below.
// Use: export const faqListEditor = { label: 'Vragen', group: 'lists', startProps: {…}, sections: […] };

// An editor file exports everything the page editor knows about one kind of block:
//   label: the block's name in the editor: 'Vragen'.
//   group: its group in "Blok toevoegen", a key of BLOCK_GROUPS ('lists'). Left out for the menu bar and the footer,
//     which are never added to a page.
//   icon: its icon in the editor's lists. Defaults to the icon of its group; the menu bar and the footer, which have no
//     group, name their own.
//   dataFrom: for a block the site fills from the database: where that comes from ('Evenementen'), shown as "Uit
//     Evenementen".
//   startProps: the props a new block starts with; its story's Default shows the same.
//   sections: the fields, in groups. The editor adds the group "Vlak" (the block's colour theme) to every content
//     block. A group, { title, text, fields, onlyFor }, is a group of fields under a small heading, with an optional
//     line under it. A group with only a line says where the rest of the block comes from ("Uit Evenementen"). onlyFor
//     shows the group only for some values of the block.
//   colorsetText: what the group "Vlak" says for this block, when its colour means something else, as on a head that a
//     photo can fill. Defaults to what it says for every block.
//
// onlyFor, on a group or a field, is { path, values, defaultValue }: it shows only when the value at path is one of
// values (a story's "variant" is "photo"). A value that is not set counts as defaultValue, what the block does then.
//
// A field has its kind, its path in the block's props ('heading.title') and its label; colorset has only its kind and
// path. Every kind but choice, colorset and list may have a hint under it. What a kind needs besides: min and max for
// number, srcPath for focus, items for choice, noun for lines, noun and fields for list; the rest may be left out.
//   text, textarea: a field that is typed: one line or a few, with max, the most characters it may hold ("25 / 60").
//   number: a whole number, such as how often a card was scanned, between min and max.
//   link: a button or a text link: its words and where it leads, stored as { value, url } at path. Its look and icon
//     stay as they are: the design system decides those. max is the most characters of its words.
//   address: an address on its own, without words: where a card leads, or the DAC page on Ko-fi.
//   anchor: the anchor of a block or of a part of it: the name after # in a link that jumps there ("logo-en-fotos" in
//     /contact#logo-en-fotos). Lower-case letters, digits and hyphens only. isRequired for the parts of a block whose
//     own list of contents links to them.
//   event: one published event from Evenementen, chosen by name and date; stored as its slug ("spelletjesmiddag"). The
//     site fills in everything else of the event from it.
//   image: a photo from the media library, shown as its file name. With altPath, the photo needs a description for
//     whoever cannot see it; Ter goedkeuring stops on a photo without one.
//   focus: the point of a photo that stays in view when it is cropped ("50% 30%"), set by dragging a dot on the photo
//     at srcPath.
//   toggle: on or off, with a line on what it does; not set is off.
//   choice: one of a few, side by side ("Kaart groot", "Kaart klein"). items: its options, each { value, label }: its
//     stored value and its name. defaultValue: what the block does when the prop is not set. isDropdown: in a list
//     that opens (a Select) instead. itemsPath: a list at that path in the same block or item whose items
//     ({ value, label }) are added as choices after `items`; a contact form's choice field picks its start choice from
//     its own choices this way.
//   icon: an icon of the design system, stored as its name ("arrow-right") at path; empty is no icon. startValue is the
//     icon a new item of a list starts with.
//   colorset: the block's colour theme (Vlak), one of SECTION_COLORSETS.
//   lines: a few short lines of text, each typed, added, removed and dragged: what you get with an amount, what a
//     person is responsible for. The word for one line and for more is in noun ("Regel toevoegen"); max is per line.
//   list: a list in a block, such as the questions of Vragen or the moments of Zo zijn we gegroeid. Its items have
//     fields of their own, which may be a list again (the cons of a kind of con in Waar je ons vindt).
//     noun: the word for one item and for more: "Moment toevoegen", "4 momenten", "Moment 2 van 4".
//     fields: the fields of one item, as paths inside the item.
//     linePath: the path in an item that names it in the list. Defaults to the first text field that has words: a
//       story's quote, or the title of a photo, which has no quote.
//     isFixed: the items are fixed: they are changed, never added, removed or moved. For lists whose items stand for
//       something outside the block: the three tiers of Steun DAC, the people of Het team.
//     maxItems: the most items the block shows; more cannot be added ("Hooguit vier"). Without it there is no limit.
//     Four agreements the editor reads from the fields of an editor file, which no setting says: an item whose first
//     field is a text with a max of 12 or less shows that text in a tag before its row ("4.500+", "2019"); items with a
//     choice at the path `variant` are buttons, each row a small copy of its look and its icon (at `icon`); a list at
//     the path `actions` is never what the line under a block's name counts ("4 momenten"); and where that line shows
//     the block's title, it is the first text field with words, those whose path ends in `title` first.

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
};

// The names of the colour sets a block's section on the site can have, as the editor shows them, in their order there.
export const COLORSET_NAMES = {
	white: 'Wit',
	light: 'Papier',
	secondary: 'Crème',
	primary: 'Boter',
	yellow: 'Geel',
	dark: 'Plum',
};

// The colour sets of a block's section. Every block can take each of them.
export const SECTION_COLORSETS = Object.keys(COLORSET_NAMES);

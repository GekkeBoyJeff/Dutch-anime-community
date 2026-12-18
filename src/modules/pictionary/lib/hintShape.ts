// What: the six kinds of a hint of Anime Pictionary (AnimeHint, animeHints.ts) with the word and the icon each shows,
// and the rules a hint keeps: one to three per anime, a text with something in it of at most 60 characters and at most
// six words.
// Why: the drawer reads a hint off the screen at a glance and draws it, and the kind's icon says what sort of thing it
// is. The database holds the same rules (private.are_pictionary_hints_valid for the shape and
// private.are_pictionary_hint_texts_short for the length, migration turn_pictionary_hints_into_text), so the editor
// offers only what the database takes; both tests hold the same cases. The length holds for every save; a longer text
// written before stays until its anime is saved again.
// Use: HINT_KINDS[hint.kind].label // 'Personage'
// countHintWords('Anya met haar pinda’s') // 4
// isHintSavable(hint), areHintsSavable(hints), hasTooManyWords(hint.text), isHintKind(value)

import type { IconName } from '@/materials/basics/Icon/Icon';
import type { AnimeHint, HintKind } from '@/modules/pictionary/data/animeHints';

// What each kind is called on the screen and the icon beside it, in the order the editor offers them.
export const HINT_KINDS: Record<HintKind, { label: string; icon: IconName }> = {
	character: {
		label: 'Personage',
		icon: 'user',
	},
	object: {
		label: 'Voorwerp',
		icon: 'box',
	},
	place: {
		label: 'Plek',
		icon: 'map-pin',
	},
	moment: {
		label: 'Moment',
		icon: 'clapperboard',
	},
	creature: {
		label: 'Wezen',
		icon: 'paw-print',
	},
	power: {
		label: 'Techniek of kracht',
		icon: 'zap',
	},
};

// How many hints an anime has at most; with this many it is dealt in the stack.
export const MAX_HINTS = 3;

// The most words and characters a hint's text has.
export const MAX_HINT_WORDS = 6;
export const MAX_HINT_LENGTH = 60;

// Whether a stored value is one of the kinds.
export const isHintKind = (value: unknown): value is HintKind => typeof value === 'string' && Object.hasOwn(HINT_KINDS, value);

// How many words a text has: the pieces between spaces, tabs and line breaks.
export const countHintWords = (text: string): number => text.split(/\s+/).filter((word) => word !== '').length;

// Whether a text has more words than a save allows: one written before the rule, which needs shortening.
export const hasTooManyWords = (text: string): boolean => countHintWords(text) > MAX_HINT_WORDS;

// Whether a hint can be saved: a known kind, and a text with something in it of at most MAX_HINT_LENGTH characters and
// MAX_HINT_WORDS words, after trimming.
export const isHintSavable = (hint: AnimeHint): boolean => {
	const text = hint.text.trim();

	return isHintKind(hint.kind) && text !== '' && text.length <= MAX_HINT_LENGTH && !hasTooManyWords(text);
};

// Whether an anime's hints can be saved: one to MAX_HINTS of them, as private.are_pictionary_hints_valid takes, each
// one savable.
export const areHintsSavable = (hints: AnimeHint[]): boolean => hints.length >= 1 && hints.length <= MAX_HINTS && hints.every(isHintSavable);

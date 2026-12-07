// What: the three hints of an anime in Anime Pictionary, what the drawer draws, each with a line drawing or a portrait
// of exactly what it names.
// Why: a hint must point at this anime, so the audience can guess it from the drawing: a devil fruit for One Piece, a
// grimoire for Black Clover, never "a school bag" for every school anime. They come from static data only, so every
// screen that builds them gets the same three.
// Use: const entries = findAnimeEntry(hintList.hints, hintList.aliases, anime, animeById);
// const hints = buildHints(anime, charactersFile, entries);
//
// Where they come from, in order:
// 1. The hand-picked hints of the hints file (public/apps/pictionary/anime-hints.json), also for a sequel through its
//    first season.
// 2. Without those: specific things from the anime's own AniList tags (drawableTags.ts), a volleyball for Haikyu!!, and
//    its main characters with their portrait.
// 3. Only to fill up: prompts about the cover.

import type { MediaProps } from '@/materials/basics/Media/Media';

import { findDrawableThing } from './drawableTags';
import type { DrawableThing } from './drawableTags';
import { HINT_ICONS } from './hintIcons';
import type { HintIconName } from './hintIcons';
import { getCharacters } from './loadAnimeCatalog';
import type { AnimeCharacter, AnimeCharactersFile, CatalogAnime } from './loadAnimeCatalog';
import type { AnimeHintEntry } from './loadAnimeHints';

const HINT_COUNT = 3;
// The most things that come before the main characters.
const MAX_THINGS_FIRST = 2;

// One hint: what to draw, with either a line drawing (a thing) or a picture (a character, or the cover).
export type PictionaryHint = {
	// What to draw, in Dutch: "Een volleybal", "Kakashi's masker".
	text: string;
	// The same in English, for the image searches: "A volleyball".
	search: string;
	// The line drawing that shows how to draw the thing; null for a hint with a picture.
	icon: HintIconName | null;
	// The character's portrait, or the cover for a hint about the cover, with the character's name (or "Cover") as alt;
	// null for a thing.
	media: MediaProps | null;
};

const isHintIconName = (name: string): name is HintIconName => name in HINT_ICONS;

// A hand-picked hint; its portrait is a file in the characters file's image folder.
const createEntryHint = (entry: AnimeHintEntry, imageBase: string): PictionaryHint => {
	if (entry.portrait) {
		return {
			text: entry.text,
			search: entry.search,
			icon: null,
			media: {
				src: `${imageBase}${entry.portrait.file}`,
				alt: entry.portrait.name,
			},
		};
	}

	return {
		text: entry.text,
		search: entry.search,
		icon: entry.icon && isHintIconName(entry.icon) ? entry.icon : null,
		media: null,
	};
};

// The things to draw from the anime's tags (in rank order) and genres. Two things with the same text or line drawing
// (a katana and a sword) count once: three swords make a dull round.
const findDrawableThings = (anime: CatalogAnime): DrawableThing[] => {
	const things: DrawableThing[] = [];

	for (const tag of [...anime.tags, ...anime.genres]) {
		const thing = findDrawableThing(tag);
		const isLookAlike = things.some((chosen) => chosen.text === thing?.text || chosen.icon === thing?.icon);

		if (thing && !isLookAlike) {
			things.push(thing);
		}
	}

	return things;
};

const createThingHint = (thing: DrawableThing): PictionaryHint => ({
	text: thing.text,
	search: thing.search,
	icon: thing.icon,
	media: null,
});

const createCharacterHint = (character: AnimeCharacter): PictionaryHint => ({
	text: character.name,
	search: character.name,
	icon: null,
	media: {
		src: character.portraitUrl,
		alt: character.name,
	},
});

// Plain but still right for an anime with nothing else to go on: whatever the cover shows is part of the anime.
const createCoverHints = (cover: string | null): PictionaryHint[] => {
	const media: MediaProps | null = cover
		? {
			src: cover,
			alt: 'Cover',
		}
		: null;
	const prompts = [
		{
			text: 'Iets wat op de cover staat',
			search: 'cover',
		},
		{
			text: 'Het logo van de anime',
			search: 'logo',
		},
		{
			text: 'Het hoofdpersonage',
			search: 'main character',
		},
	];

	return prompts.map((prompt) => ({
		...prompt,
		icon: null,
		media,
	}));
};

// Always three hints, with three different texts. `entries` are the anime's hand-picked hints, or null.
export const buildHints = (anime: CatalogAnime, charactersFile: AnimeCharactersFile, entries: AnimeHintEntry[] | null): PictionaryHint[] => {
	if (entries) {
		return entries.map((entry) => createEntryHint(entry, charactersFile.image_base));
	}

	const things = findDrawableThings(anime).map(createThingHint);
	const people = getCharacters(charactersFile, anime.mal_id).map(createCharacterHint);
	const candidates = [
		...things.slice(0, MAX_THINGS_FIRST),
		...people,
		...things.slice(MAX_THINGS_FIRST),
		...createCoverHints(anime.picture),
	];
	const hints: PictionaryHint[] = [];

	for (const candidate of candidates) {
		if (hints.length === HINT_COUNT) {
			break;
		}

		if (!hints.some((hint) => hint.text === candidate.text)) {
			hints.push(candidate);
		}
	}

	return hints;
};

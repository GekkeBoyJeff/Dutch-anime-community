// What: the hints of an anime in Anime Pictionary, what the drawer draws, each with a real picture of what it names;
// the words of things the anime is known for that have no picture, for the information tile; and whether an anime has
// a hand-picked hint with a picture, which decides the deck and the library's to-do list.
// Why: a hint must point at this anime, so the audience can guess it from the drawing: a devil fruit for One Piece, a
// grimoire for Black Clover, never "a school bag" for every school anime; and the drawer needs a real picture to draw
// from. They come from the loaded data alone, never from chance, so every screen that builds them gets the same.
// Use: const entries = findAnimeEntry(hintList.hints, hintList.aliases, anime, animeById);
// const { hints, words } = buildHints(anime, charactersFile, entries);
// const hasPicture = hasHintPicture(anime, hintList, animeById);
//
// Where they come from:
// 1. The hand-picked hints in the database (loadAnimeHints.ts), also for a sequel through its first season, with the
//    picture from the anime's wiki or uploaded in the library, or the portrait of the character they are about. One
//    with neither is a word.
// 2. Without those: the anime's main characters with their portrait, filled up with prompts about the cover; the
//    specific things from its AniList tags (drawableTags.ts), a volleyball for Haikyu!!, are words, and take the place
//    of the third hint.

import type { MediaProps } from '@/materials/basics/Media/Media';

import { DRAWABLE_TAGS } from './drawableTags';
import { findAnimeEntry, getCharacters } from './loadAnimeCatalog';
import type { AnimeCharacter, AnimeCharactersFile, CatalogAnime } from './loadAnimeCatalog';
import type { AnimeHintEntry, AnimeHintList } from './loadAnimeHints';

// How many hints an anime has: the hint screen has three places, and the database holds three per anime.
export const HINT_COUNT = 3;

// One hint: what to draw, with the picture to draw it from.
export type PictionaryHint = {
	// What to draw, in Dutch: "Een volleybal", "Kakashi's masker".
	text: string;
	// The same in English, for the image searches: "A volleyball".
	search: string;
	// The picture from the wiki or the library, the character's portrait, or the cover, with what it shows as alt.
	media: MediaProps;
};

// The hints of one anime, and the words that have no picture.
export type AnimeHints = {
	// At most three hints, each with a picture.
	hints: PictionaryHint[];
	// Things the anime is known for, in Dutch, that have no picture: extra information, not a hint.
	words: string[];
};

// Whether an anime has a hand-picked hint with something to draw from (its own, the one it is an alias of, or its first
// season's): a picture from the wiki or uploaded in the library, or a character's portrait. The deck only deals such
// anime, and the library lists the others to give them one.
export const hasHintPicture = (
	anime: CatalogAnime,
	hintList: AnimeHintList,
	animeById: Map<number, CatalogAnime>,
): boolean => {
	const entries = findAnimeEntry(hintList.hints, hintList.aliases, anime, animeById);

	return entries !== null && entries.some((entry) => Boolean(entry.picture || entry.portrait));
};

// A hand-picked hint with its picture (from the wiki or uploaded in the library), or its character's portrait (a file
// in the characters file's image folder); null without either.
const createEntryHint = (entry: AnimeHintEntry, imageBase: string): PictionaryHint | null => {
	if (entry.picture) {
		return {
			text: entry.text,
			search: entry.search,
			media: {
				src: entry.picture,
				alt: entry.text,
			},
		};
	}

	if (entry.portrait) {
		return {
			text: entry.text,
			search: entry.search,
			media: {
				src: `${imageBase}${entry.portrait.file}`,
				alt: entry.portrait.name,
			},
		};
	}

	return null;
};

// The things the anime is known for, from its tags (in rank order) and genres, each once.
const findThingWords = (anime: CatalogAnime): string[] => {
	const words: string[] = [];

	for (const tag of [...anime.tags, ...anime.genres]) {
		// Genres come capitalised ("Music"); the keys are lower case.
		const thing = DRAWABLE_TAGS[tag.toLowerCase()];

		if (thing && !words.includes(thing)) {
			words.push(thing);
		}
	}

	return words;
};

const createCharacterHint = (character: AnimeCharacter): PictionaryHint => ({
	text: character.name,
	search: character.name,
	media: {
		src: character.portraitUrl,
		alt: character.name,
	},
});

// Plain but still right for an anime with nothing else to go on: whatever the cover shows is part of the anime. None
// without a cover.
const createCoverHints = (cover: string | null): PictionaryHint[] => {
	if (!cover) {
		return [];
	}

	const media: MediaProps = {
		src: cover,
		alt: 'Cover',
	};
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
		media,
	}));
};

// `entries` are the anime's hand-picked hints, or null.
export const buildHints = (anime: CatalogAnime, charactersFile: AnimeCharactersFile, entries: AnimeHintEntry[] | null): AnimeHints => {
	if (entries) {
		const hints: PictionaryHint[] = [];
		const words: string[] = [];

		for (const entry of entries) {
			const hint = createEntryHint(entry, charactersFile.image_base);

			if (hint) {
				hints.push(hint);
			} else {
				words.push(entry.text);
			}
		}

		return {
			hints,
			words,
		};
	}

	const words = findThingWords(anime);
	// The hint screen has three places in a row, and the words take one of them.
	const hintCount = words.length > 0 ? HINT_COUNT - 1 : HINT_COUNT;
	const candidates = [...getCharacters(charactersFile, anime.mal_id).map(createCharacterHint), ...createCoverHints(anime.picture)];
	const hints: PictionaryHint[] = [];

	for (const candidate of candidates) {
		if (hints.length === hintCount) {
			break;
		}

		if (!hints.some((hint) => hint.text === candidate.text)) {
			hints.push(candidate);
		}
	}

	return {
		hints,
		words,
	};
};

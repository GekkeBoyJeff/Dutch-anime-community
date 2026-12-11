// What: reads an anime of Anime Pictionary's catalog the way the game shows it: its title, what its type is called, the
// facts under its title, and its characters.
// Why: every screen of the game shows an anime the same way.
// Use: getDisplayTitle(anime), getAnimeFacts(anime);
// const characters = getCharacters(charactersFile, malId); // charactersFile from animeCharactersQuery()

import type { AnimeCharactersFile, AnimeType, CatalogAnime } from '@/data/pictionary/animeCatalog';

// One character of an anime, with their portrait: its file in the characters file's image folder, and its address.
export type AnimeCharacter = {
	name: string;
	file: string;
	portraitUrl: string;
};

// The title the game shows: the English title when there is one, otherwise the main title.
export const getDisplayTitle = (anime: CatalogAnime): string => anime.title_english?.trim() || anime.title;

// What each type is called in Dutch: as a label in the facts, and in a sentence ("Your Name. is een film").
export const TYPE_NAMES: Record<AnimeType, { label: string; inSentence: string }> = {
	TV: {
		label: 'Serie',
		inSentence: 'een serie',
	},
	ONA: {
		label: 'Serie',
		inSentence: 'een serie',
	},
	MOVIE: {
		label: 'Film',
		inSentence: 'een film',
	},
	OVA: {
		label: 'OVA',
		inSentence: 'een OVA',
	},
	SPECIAL: {
		label: 'Special',
		inSentence: 'een special',
	},
};

// The facts under an anime's title: "2014 · Serie · 25 afl.", or "2016 · Film".
export const getAnimeFacts = (anime: CatalogAnime): string => {
	const episodes = anime.episodes && anime.episodes > 1 ? `${anime.episodes} afl.` : null;
	const facts = [anime.year, TYPE_NAMES[anime.type].label, episodes];

	return facts.filter(Boolean).join(' · ');
};

// An anime's characters, most relevant first; none while the file has not loaded yet.
export const getCharacters = (file: AnimeCharactersFile | null, malId: number): AnimeCharacter[] => {
	if (!file) {
		return [];
	}

	const rows = file.data[String(malId)] ?? [];

	return rows.map(([name, imageFile]) => ({
		name,
		file: imageFile,
		portraitUrl: `${file.image_base}${imageFile}`,
	}));
};

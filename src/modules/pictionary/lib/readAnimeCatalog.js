// What: reads an anime of Anime Pictionary's catalog the way the game shows it: its title, what its type is called, and
// the facts under its title; and what a screen of the game says when the catalog does not load.
// Why: every screen of the game shows an anime, and a catalog that failed to load, the same way.
// Use: getDisplayTitle(anime), getAnimeFacts(anime);
// <EmptyState {...getCatalogFailedState(catalogAndHints.refetch)} />

import type { EmptyStateProps } from '@/materials/components/EmptyState/EmptyState';
import type { AnimeTitle, AnimeType, CatalogAnime } from '@/modules/pictionary/data/animeCatalog';

// The title the game shows: the English title when there is one, otherwise the main title.
export const getDisplayTitle = (anime: AnimeTitle): string => anime.title_english?.trim() || anime.title;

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

// What tells an anime from another with almost the same title: its other title when it has one, what it is and its year
// ("Sousou no Frieren · Serie · 2023").
export const getTitleFacts = (anime: AnimeTitle): string => {
	const hasOtherTitle = getDisplayTitle(anime).toLowerCase() !== anime.title.toLowerCase();
	const facts = [hasOtherTitle && anime.title, TYPE_NAMES[anime.type].label, anime.year];

	return facts.filter(Boolean).join(' · ');
};

// What a screen of the game says when the anime do not load (the stack, the library, one anime's hints), with
// "Opnieuw", which loads them again.
export const getCatalogFailedState = (onRetry: () => void): EmptyStateProps => ({
	title: 'De animes laden niet',
	text: 'Controleer de wifi van de stand en probeer het opnieuw. Wat al geladen was, blijft bewaard.',
	icon: 'rotate',
	action: {
		value: 'Opnieuw',
		icon: 'rotate',
		onClick: onRetry,
	},
});

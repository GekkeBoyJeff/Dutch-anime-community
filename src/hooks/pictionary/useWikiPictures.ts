// What: the pictures an anime's Fandom wiki finds for a hint's English words, searched once the words have stopped
// changing for half a second; undefined while searching, null when the wiki does not answer.
// Why: the hint drawn now shows more pictures to browse, and the library picks a hint's picture from them. Both need the
// same search, and an answer for words that changed meanwhile must never show. A hook loads nothing itself, so the
// query comes in as an argument.
// Use: const pictures = useWikiPictures(wikiPicturesQuery, wiki, search); // null for either: no search

import { useQuery } from '@tanstack/react-query';

import type { wikiPicturesQuery } from '@/data/pictionary/wikiPictures';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

// How long the words must stay the same before the wiki is searched, so not every typed letter asks it.
const SEARCH_DELAY_MS = 500;

export const useWikiPictures = (
	getQuery: typeof wikiPicturesQuery,
	wiki: string | null,
	search: string | null,
): string[] | null | undefined => {
	const words = wiki && search ? `${wiki} ${search}` : null;
	const settledWords = useDebouncedValue(words, SEARCH_DELAY_MS);
	const isSettled = words !== null && settledWords === words;
	// Until the words settle, nothing is asked, so no search is made for a word half typed.
	const settledWiki = isSettled ? wiki : null;
	const settledSearch = isSettled ? search : null;
	const found = useQuery(getQuery(settledWiki, settledSearch));

	if (!isSettled) {
		return undefined;
	}

	if (found.isError) {
		return null;
	}

	return found.data;
};

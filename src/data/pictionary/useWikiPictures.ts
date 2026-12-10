// What: the pictures an anime's Fandom wiki finds for a hint's English words, searched half a second after the words
// stop changing; undefined while searching, null when the wiki does not answer.
// Why: the hint drawn now shows more pictures to browse, and the library picks a hint's picture from them. Both need the
// same search, and an answer for words that changed meanwhile must never show.
// Use: const pictures = useWikiPictures(wiki, search); // null for either: no search

import { useEffect, useState } from 'react';

import { loadWikiPictures } from '@/data/pictionary/loadWikiPictures';

// How long the words must stay the same before the wiki is searched, so not every typed letter asks it.
const SEARCH_DELAY_MS = 500;

// The answer to one search (its wiki and words): the addresses, or null when the wiki did not answer.
type WikiPicturesAnswer = {
	key: string;
	urls: string[] | null;
};

export const useWikiPictures = (wiki: string | null, search: string | null): string[] | null | undefined => {
	const [answer, setAnswer] = useState<WikiPicturesAnswer | null>(null);
	const key = wiki && search ? `${wiki} ${search}` : null;

	useEffect(() => {
		if (!wiki || !search || !key) {
			return undefined;
		}

		let isCurrent = true;
		const timer = window.setTimeout(() => {
			loadWikiPictures(wiki, search)
				.then((urls) => {
					if (isCurrent) {
						setAnswer({
							key,
							urls,
						});
					}
				})
				.catch(() => {
					if (isCurrent) {
						setAnswer({
							key,
							urls: null,
						});
					}
				});
		}, SEARCH_DELAY_MS);

		return () => {
			isCurrent = false;
			window.clearTimeout(timer);
		};
	}, [wiki, search, key]);

	return answer && answer.key === key ? answer.urls : undefined;
};

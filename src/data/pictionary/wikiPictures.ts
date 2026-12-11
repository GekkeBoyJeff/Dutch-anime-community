// Real pictures of a hint of Anime Pictionary on the anime's own Fandom wiki: the main picture of each page its search
// finds for the hint's English words. One picture is not always clear enough to draw from, so a round shows more of the
// hint drawn now, and the library picks a hint's picture from them. The wiki holds pictures from the anime itself, and
// Fandom's MediaWiki API is free and answers the browser directly, so no server or key is needed.

import { queryOptions, skipToken } from '@tanstack/react-query';

// The pages of one search, and the width of the pictures asked for.
const PAGE_COUNT = 10;
const PICTURE_WIDTH = 800;

// "A devil fruit" searches better as "devil fruit".
const LEADING_ARTICLE = /^(a|an|the)\s+/i;

// The part of the API's answer that holds the pages found, each with its place in the results and its main picture.
type WikiSearchAnswer = {
	query?: {
		pages?: Record<string, {
			index: number;
			thumbnail?: {
				source: string;
			};
		}>;
	};
};

const searchWiki = async (wiki: string, search: string): Promise<string[]> => {
	const params = new URLSearchParams({
		action: 'query',
		generator: 'search',
		gsrsearch: search.replace(LEADING_ARTICLE, ''),
		gsrlimit: String(PAGE_COUNT),
		gsrnamespace: '0',
		prop: 'pageimages',
		piprop: 'thumbnail',
		pithumbsize: String(PICTURE_WIDTH),
		format: 'json',
		// Asks the wiki for the header that lets this site read the answer.
		origin: '*',
	});
	const response = await fetch(`https://${wiki}/api.php?${params.toString()}`);

	if (!response.ok) {
		throw new Error(`The wiki ${wiki} answered HTTP ${response.status}`);
	}

	const answer = (await response.json()) as WikiSearchAnswer;
	const pages = Object.values(answer.query?.pages ?? {});
	const bestFirst = pages.toSorted((first, second) => first.index - second.index);
	const urls = bestFirst.flatMap((page) => page.thumbnail?.source ?? []);

	// Several pages can have the same main picture (a crew's flag on the crew, its ship and its captain), so each shows once.
	return [...new Set(urls)];
};

// The pictures a wiki ("onepiece.fandom.com") finds for a hint's English words ("A devil fruit"), best match first,
// each once; null for either loads nothing. useWikiPictures asks for it once the words stop changing.
export const wikiPicturesQuery = (wiki: string | null, search: string | null) => queryOptions({
	queryKey: ['pictionary', 'wiki-pictures', wiki, search],
	queryFn: wiki && search ? () => searchWiki(wiki, search) : skipToken,
	// A search answers the same for the rest of the visit, so going back to a hint does not ask the wiki again, also
	// after a while (gcTime).
	staleTime: 'static',
	gcTime: Infinity,
	// Also tried without a network, so a failing wifi shows at once that the wiki gave no answer.
	networkMode: 'offlineFirst',
});

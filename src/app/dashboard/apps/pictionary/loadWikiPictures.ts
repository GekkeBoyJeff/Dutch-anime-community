// What: finds real pictures of a hint on the anime's own Fandom wiki: the main picture of each page its search finds
// for the hint's English words, best match first, each once.
// Why: one picture is not always clear enough to draw from, and the library picks a hint's picture from these. The wiki
// holds pictures from the anime itself, and Fandom's MediaWiki API is free and answers the browser directly, so no
// server or key is needed.
// Use: const urls = await loadWikiPictures('onepiece.fandom.com', 'A devil fruit');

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

// One search per wiki and words for as long as the tab is open: going back to a hint does not ask again. A failed
// search is forgotten, so the next try asks again.
const searches = new Map<string, Promise<string[]>>();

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

export const loadWikiPictures = (wiki: string, search: string): Promise<string[]> => {
	const key = `${wiki} ${search}`;
	const known = searches.get(key);

	if (known) {
		return known;
	}

	const request = searchWiki(wiki, search).catch((error: unknown) => {
		searches.delete(key);
		throw error;
	});

	searches.set(key, request);

	return request;
};

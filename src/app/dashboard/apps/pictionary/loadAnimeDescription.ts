// What: the short English description of an anime from AniList, as plain text: the first paragraph, without its markup
// or source note. It is kept on the device, and the copy answers first the next time.
// Why: the hint screen shows what the anime is about under its title, so a player who does not know it still has
// something to go on. It loads only once an anime is chosen, so the catalog file stays small. A description hardly ever
// changes, so a copy on the device shows at once, also when the wifi at a convention fails, and spares AniList's limit
// on requests.
// Use: const description = await loadAnimeDescription(anime.mal_id); // '' when AniList has none

const ANILIST_URL = 'https://graphql.anilist.co';
const STORAGE_KEY = 'dac-pictionary:descriptions';

// How long AniList may take for an anime without a copy; the hint screen shows its loading lines meanwhile.
const TIMEOUT_MS = 8000;

const DESCRIPTION_QUERY = 'query ($idMal: Int) { Media(idMal: $idMal, type: ANIME) { description(asHtml: false) } }';

// AniList ends a paragraph with <br>, and hides a spoiler between ~! and !~.
const PARAGRAPH_BREAK = /<br\s*\/?>/i;
const SPOILER = /~!.*?!~/g;

// The part of AniList's answer that holds the description.
type AniListDescriptionAnswer = {
	data?: {
		Media?: {
			description?: string | null;
		} | null;
	};
};

const readCopies = (): Record<string, string> => {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, string>;
	} catch {
		return {};
	}
};

const keepCopy = (malId: number, description: string): void => {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify({
			...readCopies(),
			[malId]: description,
		}));
	} catch {
		// A private window can refuse storage; the description then needs the network again next time.
	}
};

// The first paragraph as plain text. DOMParser reads the markup without running anything in it, and decodes entities
// such as &amp;.
const toPlainText = (description: string): string => {
	const firstParagraph = description.replace(SPOILER, '').split(PARAGRAPH_BREAK)[0] ?? '';
	const text = new DOMParser().parseFromString(firstParagraph, 'text/html').body.textContent ?? '';

	return text.replace(/\s+/g, ' ').trim();
};

// The copy on the device, or else the description from AniList, which is then kept; without either it fails.
export const loadAnimeDescription = async (malId: number): Promise<string> => {
	const copy = readCopies()[malId];

	if (copy !== undefined) {
		return copy;
	}

	const response = await fetch(ANILIST_URL, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
		body: JSON.stringify({
			query: DESCRIPTION_QUERY,
			variables: { idMal: malId },
		}),
		signal: AbortSignal.timeout(TIMEOUT_MS),
	});

	if (!response.ok) {
		throw new Error(`AniList answered HTTP ${response.status}`);
	}

	const answer = (await response.json()) as AniListDescriptionAnswer;
	const description = toPlainText(answer.data?.Media?.description ?? '');

	keepCopy(malId, description);

	return description;
};

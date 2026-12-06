// What: loads Anime Pictionary's three data files once per tab: the anime catalog, their characters, and the hand-picked
// hints with each anime's Fandom wiki; and gives an anime's title, facts and characters.
// Why: every screen of the game reads them. They are static files in public/apps/pictionary/; the service worker keeps
// a copy on the device (src/sw.ts), so a failing network at a convention still serves them.
// Use: const catalog = await loadAnimeCatalog(setProgress); getDisplayTitle(anime), getAnimeFacts(anime);
// const characters = getCharacters(await loadAnimeCharacters(), malId); const hintsFile = await loadAnimeHints();
// const wiki = findAnimeEntry(hintsFile.wikis, hintsFile.aliases, anime, animeById);
//
// The catalog and the characters come from `npm run pictionary` (scripts/buildPictionaryCatalog.mjs). The hints file is
// written by hand: per MAL id three hints, `aliases` for a sequel that shares the hints of another entry, and `wikis`
// with the host of the anime's Fandom wiki, where the real pictures of a hint come from.

const CATALOG_URL = '/apps/pictionary/anime-catalog.json';
const CHARACTERS_URL = '/apps/pictionary/anime-characters.json';
const HINTS_URL = '/apps/pictionary/anime-hints.json';

// Every anime in the catalog has this key once. Counting it in the text that has come in, against the file's `total`,
// says how far the download is; the size in bytes cannot, because the server sends the file compressed and the browser
// only counts the bytes after unpacking them.
const CATALOG_ITEM_KEY = '"title_english"';
const CATALOG_TOTAL = /"total":(\d+)/;

// Called while a file comes in with the share of it that has, from 0 to 1.
type LoadProgress = (fraction: number) => void;

// TV and ONA are series, MOVIE a film; OVA and SPECIAL are extras.
export type AnimeType = 'TV' | 'ONA' | 'MOVIE' | 'OVA' | 'SPECIAL';

export type AnimeStatus = 'FINISHED' | 'ONGOING' | 'UPCOMING' | 'UNKNOWN';

// UNDEFINED is the catalog's marker for an anime whose season is not known yet.
export type AnimeSeasonName = 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL' | 'UNDEFINED';

// The anime an entry continues, with its number of AniList users.
type AnimePrequel = {
	mal_id: number;
	popularity: number;
};

// One anime in the catalog, as the file holds it.
export type CatalogAnime = {
	// The MyAnimeList id, the key of an anime everywhere in the game.
	mal_id: number;
	// The main title, usually romaji ("Shingeki no Kyojin").
	title: string;
	// AniList's English title ("Attack on Titan"), or null.
	title_english: string | null;
	// Other titles in Latin script, shortest first ("AoT").
	synonyms: string[];
	type: AnimeType;
	episodes: number | null;
	status: AnimeStatus;
	year: number | null;
	season: AnimeSeasonName | null;
	// The cover picture's address.
	picture: string | null;
	// The cover's main colour, to show while the cover loads.
	color: string | null;
	// AniList's genres, in English ("Action").
	genres: string[];
	// AniList's tags that have a drawable thing (drawableTags.ts), in rank order.
	tags: string[];
	// How many AniList users track the anime.
	popularity: number | null;
	prequel: AnimePrequel | null;
};

export type AnimeCatalog = {
	generated_at: string;
	release: string;
	total: number;
	data: CatalogAnime[];
};

// The characters file: per MAL id the most relevant characters as [name, image file], with the image folder once.
export type AnimeCharactersFile = {
	generated_at: string;
	image_base: string;
	total: number;
	data: Record<string, [string, string][]>;
};

// One hand-picked hint, as the hints file holds it, with either a line drawing (`icon`, a name in hintIcons.ts) or the
// portrait of the character it belongs to (`portrait`, a file in the characters file's image folder).
export type AnimeHintEntry = {
	// What to draw, in Dutch: "Een duivelsvrucht".
	text: string;
	// The same in English, for the image searches: "A devil fruit".
	search: string;
	icon?: string;
	portrait?: {
		name: string;
		file: string;
	};
};

export type AnimeHintsFile = {
	// Per MAL id its three hints.
	hints: Record<string, AnimeHintEntry[]>;
	// Per MAL id of a sequel or film, the MAL id whose hints it shares.
	aliases: Record<string, number>;
	// Per MAL id, the host of its Fandom wiki: "onepiece.fandom.com".
	wikis: Record<string, string>;
};

// One character of an anime, with the address of their portrait.
export type AnimeCharacter = {
	name: string;
	portraitUrl: string;
};

const fetchFile = async (url: string): Promise<Response> => {
	const response = await fetch(url);

	if (!response.ok) {
		throw new Error(`Could not load ${url}: HTTP ${response.status}`);
	}

	return response;
};

// The text of a response. With onProgress it reports, as the text comes in, how many of the catalog's anime have.
const readText = async (response: Response, onProgress?: LoadProgress): Promise<string> => {
	if (!onProgress || !response.body) {
		return response.text();
	}

	const reader = response.body.getReader();

	const decoder = new TextDecoder();
	let text = '';
	let total = 0;
	let itemCount = 0;
	let searchFrom = 0;

	for (;;) {
		const { done, value } = await reader.read();

		if (done) {
			return text + decoder.decode();
		}

		text += decoder.decode(value, { stream: true });
		total ||= Number(CATALOG_TOTAL.exec(text)?.[1] ?? 0);
		let found = text.indexOf(CATALOG_ITEM_KEY, searchFrom);

		while (found !== -1) {
			itemCount += 1;
			searchFrom = found + CATALOG_ITEM_KEY.length;
			found = text.indexOf(CATALOG_ITEM_KEY, searchFrom);
		}

		// A key cut in two by the end of this piece is found whole in the next one, and counted once.
		searchFrom = Math.max(searchFrom, text.length - CATALOG_ITEM_KEY.length + 1);

		if (total > 0) {
			onProgress(Math.min(1, itemCount / total));
		}
	}
};

const loadJsonFile = async <T>(url: string, onProgress?: LoadProgress): Promise<T> => {
	const response = await fetchFile(url);
	const text = await readText(response, onProgress);

	return JSON.parse(text) as T;
};

// A loader that every call in this tab shares: the first call loads, and reports its progress; later calls get the same
// promise. A failed load is forgotten, so the next call tries again instead of failing for the rest of the visit.
const createTabLoader = <T>(url: string): ((onProgress?: LoadProgress) => Promise<T>) => {
	let promise: Promise<T> | null = null;

	return (onProgress) => {
		if (promise) {
			return promise;
		}

		promise = loadJsonFile<T>(url, onProgress).catch((error: unknown) => {
			promise = null;
			throw error;
		});

		return promise;
	};
};

export const loadAnimeCatalog = createTabLoader<AnimeCatalog>(CATALOG_URL);

export const loadAnimeCharacters = createTabLoader<AnimeCharactersFile>(CHARACTERS_URL);

export const loadAnimeHints = createTabLoader<AnimeHintsFile>(HINTS_URL);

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

// How far back a sequel's line of prequels is followed to find its entry; a long franchise has fewer entries than this.
const MAX_PREQUEL_STEPS = 12;

// The entry of an anime in one of the hints file's lists (its hints or its wiki): its own, the one of the entry it is
// an alias of, or the first one along its line of prequels. A sequel gets the hints of its first season.
export const findAnimeEntry = <T>(
	entries: Record<string, T>,
	aliases: Record<string, number>,
	anime: CatalogAnime,
	animeById: Map<number, CatalogAnime>,
): T | null => {
	let current: CatalogAnime | undefined = anime;

	for (let step = 0; current && step < MAX_PREQUEL_STEPS; step += 1) {
		const ownEntry = entries[String(current.mal_id)];
		const aliasId = aliases[String(current.mal_id)];
		const aliasEntry = aliasId === undefined ? undefined : entries[String(aliasId)];

		if (ownEntry ?? aliasEntry) {
			return ownEntry ?? aliasEntry ?? null;
		}

		current = current.prequel ? animeById.get(current.prequel.mal_id) : undefined;
	}

	return null;
};

// An anime's characters, most relevant first; none while the file has not loaded yet.
export const getCharacters = (file: AnimeCharactersFile | null, malId: number): AnimeCharacter[] => {
	if (!file) {
		return [];
	}

	const rows = file.data[String(malId)] ?? [];

	return rows.map(([name, imageFile]) => ({
		name,
		portraitUrl: `${file.image_base}${imageFile}`,
	}));
};

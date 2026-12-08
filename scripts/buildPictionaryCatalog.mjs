// What: builds the anime catalogue of Anime Pictionary ("Apps › Anime Pictionary") ahead of time:
// public/apps/pictionary/anime-catalog.json (every searchable anime: titles, popularity, genres, drawable tags, cover,
// prequel) and public/apps/pictionary/anime-characters.json (the top characters with portraits of every anime that at
// least ~1000 AniList users know). It downloads manami-project's anime-offline-database (the titles, seasons and MAL
// ids), enriches every entry from AniList (50 ids per GraphQL call; adult titles never enter), and fetches characters.
// Why: a round must not wait on a third-party API while a player stands on stage, the hints must be the same on every
// visit, and a convention's wifi shares one IP for every device. So the app reads static files, and this script makes
// the catalog and the characters; the hand-picked hints live in the database, by the same MAL id.
// Use: npm run pictionary. AniList allows ~30 requests a minute, so a full run takes ~30 minutes; its answers are kept
// in scripts/.anilist-*.json (not in git), so an interrupted run goes on where it stopped and a second run is nearly
// instant. Delete those files before a con to refresh popularity and pick up new shows. If AniList blocks the IP,
// Kitsu's REST API has the same fields.

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { DRAWABLE_TAGS } from '../src/app/dashboard/apps/pictionary/_data/drawableTags.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));

const RELEASE_API =
	'https://api.github.com/repos/manami-project/anime-offline-database/releases/latest';
const ASSET_NAME = 'anime-offline-database-minified.json';
const CATALOG_PATH = resolve(__dirname, '..', 'public', 'apps', 'pictionary', 'anime-catalog.json');
const CHARACTERS_PATH = resolve(__dirname, '..', 'public', 'apps', 'pictionary', 'anime-characters.json');
const MEDIA_CACHE_PATH = resolve(__dirname, '.anilist-cache.json');
const CHARACTER_CACHE_PATH = resolve(__dirname, '.anilist-characters-cache.json');

const ANILIST_ENDPOINT = 'https://graphql.anilist.co/';
const ANILIST_BATCH_SIZE = 50;
// AniList allows about 30 requests a minute; 2.1 s between requests stays under that, and the 429 handler in
// fetchAniListBatch honours Retry-After.
const ANILIST_DELAY_MS = 2100;
// How often one batch is asked before it counts as failed.
const MAX_ATTEMPTS = 5;
// The wait after a 429 without a Retry-After header.
const RETRY_AFTER_FALLBACK_SECONDS = 30;
// The wait before the next attempt grows with each attempt: by BACKOFF_MS after an error answer, by
// NETWORK_BACKOFF_MS when the request itself failed.
const BACKOFF_MS = 2000;
const NETWORK_BACKOFF_MS = 3000;

const KEEP_TYPES = new Set(['TV', 'MOVIE', 'ONA', 'OVA', 'SPECIAL']);

// Formats that count as "the same story told again" for sequel detection. OVAs and specials are side material, so a
// TV show whose only prequel is an OVA (Attack on Titan, Tokyo Ghoul) is still treated as a franchise root.
const STORY_FORMATS = new Set(['TV', 'TV_SHORT', 'ONA', 'MOVIE']);

const MAX_SYNONYMS = 8;
// A longer synonym is a sentence, not a title.
const MAX_SYNONYM_LENGTH = 60;

// Tags below this AniList rank do not describe the show well enough.
const MIN_TAG_RANK = 60;
const MAX_TAGS = 8;

// Characters are fetched for shows at least this well known (~10k shows). Below that nobody in a convention audience
// would guess the drawing anyway.
const CHARACTER_MIN_POPULARITY = 1000;
// Three hints plus one spare for when a portrait is missing.
const CHARACTERS_PER_SHOW = 4;
// A few extra are asked, because some have AniList's default picture instead of a portrait.
const CHARACTERS_ASKED = CHARACTERS_PER_SHOW + 2;
// Every AniList character portrait lives under this prefix; storing only the file name keeps anime-characters.json
// about 60% smaller.
const CHARACTER_IMAGE_BASE = 'https://s4.anilist.co/file/anilistcdn/character/large/';

// Latin script only: synonyms in Thai, Cyrillic or Hanzi never help a Dutch convention crowd and match the wrong
// anime.
const LATIN_ONLY = /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}\p{S}]+$/u;

const sleep = (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms));

const extractMalId = (anime) => {
	const malUrl = (anime.sources ?? []).find((sourceUrl) =>
		sourceUrl.startsWith('https://myanimelist.net/anime/')
	);
	const match = malUrl?.match(/\/anime\/(\d+)/);
	return match ? Number.parseInt(match[1], 10) : null;
};

const MEDIA_QUERY = `
	query ($ids: [Int]) {
		Page(page: 1, perPage: ${ANILIST_BATCH_SIZE}) {
			media(idMal_in: $ids, type: ANIME) {
				idMal
				isAdult
				popularity
				genres
				synonyms
				tags { name rank isMediaSpoiler isAdult }
				title { english romaji }
				coverImage { extraLarge color }
				relations {
					edges {
						relationType(version: 2)
						node { idMal type format popularity }
					}
				}
			}
		}
	}
`;

const CHARACTER_QUERY = `
	query ($ids: [Int]) {
		Page(page: 1, perPage: ${ANILIST_BATCH_SIZE}) {
			media(idMal_in: $ids, type: ANIME) {
				idMal
				characters(sort: [ROLE, RELEVANCE, ID], perPage: ${CHARACTERS_ASKED}) {
					edges {
						node {
							name { full userPreferred }
							image { large }
						}
					}
				}
			}
		}
	}
`;

// Returns AniList's media for one batch of MAL ids: [] when AniList knows none of them, null when every attempt
// failed, so the caller can tell "no data for these ids" from "could not ask".
const fetchAniListBatch = async (query, malIds) => {
	for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
		try {
			const response = await fetch(ANILIST_ENDPOINT, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Accept: 'application/json',
					'User-Agent': 'anime-pictionary-catalog-build',
				},
				body: JSON.stringify({
					query,
					variables: { ids: malIds },
				}),
			});

			if (response.status === 429) {
				const retryAfter = Number.parseInt(response.headers.get('retry-after') ?? '', 10);
				await sleep((Number.isFinite(retryAfter) ? retryAfter : RETRY_AFTER_FALLBACK_SECONDS) * 1000);
				continue;
			}
			if (!response.ok) {
				await sleep(BACKOFF_MS * (attempt + 1));
				continue;
			}

			const json = await response.json();
			if (json?.errors) {
				await sleep(BACKOFF_MS * (attempt + 1));
				continue;
			}
			return json?.data?.Page?.media ?? [];
		} catch {
			await sleep(NETWORK_BACKOFF_MS * (attempt + 1));
		}
	}
	return null;
};

const loadCache = async (path) => {
	try {
		return JSON.parse(await readFile(path, 'utf-8'));
	} catch {
		return {};
	}
};

const saveCache = (path, cache) => writeFile(path, JSON.stringify(cache), 'utf-8');

// Each show keeps its most popular prequel or parent in a story format, as { mal_id, popularity }: the deck leaves out
// a sequel less popular than the show it continues, and a sequel uses its first season's hints.
const pickPrequel = (media) => {
	const candidates = (media.relations?.edges ?? [])
		.filter(
			(edge) =>
				(edge.relationType === 'PREQUEL' || edge.relationType === 'PARENT') &&
				edge.node?.type === 'ANIME' &&
				edge.node?.idMal &&
				STORY_FORMATS.has(edge.node.format)
		)
		.sort((a, b) => (b.node.popularity ?? 0) - (a.node.popularity ?? 0));
	const prequel = candidates[0]?.node;
	if (!prequel) return null;
	return {
		mal_id: prequel.idMal,
		popularity: prequel.popularity ?? 0,
	};
};

// Keeps only what the catalogue needs, so the cache file stays small.
const compactMedia = (media) => {
	const usableTags = (media.tags ?? []).filter(
		(tag) => !tag.isMediaSpoiler && !tag.isAdult && tag.rank >= MIN_TAG_RANK
	);
	const bestTags = usableTags.sort((a, b) => b.rank - a.rank).slice(0, MAX_TAGS);
	return {
		isAdult: Boolean(media.isAdult),
		popularity: media.popularity ?? null,
		genres: media.genres ?? [],
		tags: bestTags.map((tag) => tag.name.toLowerCase()),
		synonyms: media.synonyms ?? [],
		title_english: media.title?.english ?? null,
		cover: media.coverImage?.extraLarge ?? null,
		color: media.coverImage?.color ?? null,
		prequel: pickPrequel(media),
	};
};

// [name, image file] pairs for the show's first characters with a real portrait (not AniList's default.jpg).
const compactCharacters = (media) => {
	const characters = (media.characters?.edges ?? []).map((edge) => ({
		name: edge?.node?.name?.userPreferred ?? edge?.node?.name?.full,
		image: edge?.node?.image?.large ?? '',
	}));
	const charactersWithPortrait = characters.filter(
		(character) =>
			character.name &&
			character.image.startsWith(CHARACTER_IMAGE_BASE) &&
			!character.image.endsWith('/default.jpg')
	);
	return charactersWithPortrait
		.slice(0, CHARACTERS_PER_SHOW)
		.map((character) => [character.name, character.image.slice(CHARACTER_IMAGE_BASE.length)]);
};

const cleanSynonyms = (...synonymLists) => {
	const seenKeys = new Set();
	const synonyms = [];
	for (const synonym of synonymLists.flat()) {
		const trimmed = synonym?.trim();
		if (!trimmed || trimmed.length > MAX_SYNONYM_LENGTH || !LATIN_ONLY.test(trimmed)) continue;
		const key = trimmed.toLowerCase();
		if (seenKeys.has(key)) continue;
		seenKeys.add(key);
		synonyms.push(trimmed);
	}
	// Short synonyms first: abbreviations like "AoT" are the ones players type.
	return synonyms.sort((a, b) => a.length - b.length).slice(0, MAX_SYNONYMS);
};

const resolveRelease = async () => {
	const response = await fetch(RELEASE_API, { headers: { Accept: 'application/vnd.github+json' } });
	if (!response.ok) throw new Error(`Release lookup failed: HTTP ${response.status}`);
	const release = await response.json();
	const asset = (release.assets ?? []).find((releaseAsset) => releaseAsset.name === ASSET_NAME);
	if (!asset) throw new Error(`Asset ${ASSET_NAME} not found in ${release.tag_name}`);
	return {
		tag: release.tag_name,
		url: asset.browser_download_url,
	};
};

// Asks AniList, with one query, for every id the cache does not hold yet, and returns how many batches failed. An id
// AniList does not know is stored as false, so the next run does not ask for it again.
const fillCache = async ({ label, query, malIds, cache, cachePath, compact }) => {
	const missingIds = malIds.filter((id) => !(id in cache));
	console.log(`→ ${label}: ${malIds.length - missingIds.length} cached, ${missingIds.length} to fetch`);

	let failedBatches = 0;
	for (let batchStart = 0; batchStart < missingIds.length; batchStart += ANILIST_BATCH_SIZE) {
		const batchIds = missingIds.slice(batchStart, batchStart + ANILIST_BATCH_SIZE);
		const batchMedia = await fetchAniListBatch(query, batchIds);

		if (batchMedia === null) {
			// Leave these ids out of the cache so the next run retries them.
			failedBatches++;
		} else {
			const mediaById = new Map(batchMedia.map((media) => [media.idMal, media]));
			for (const id of batchIds) {
				const media = mediaById.get(id);
				cache[id] = media ? compact(media) : false;
			}
		}

		const doneCount = Math.min(batchStart + ANILIST_BATCH_SIZE, missingIds.length);
		process.stdout.write(`\r   ${doneCount}/${missingIds.length} · failed batches ${failedBatches}`);

		// Persist every 20 batches so an interrupted run loses little work.
		if ((batchStart / ANILIST_BATCH_SIZE) % 20 === 19) await saveCache(cachePath, cache);
		if (doneCount < missingIds.length) await sleep(ANILIST_DELAY_MS);
	}
	if (missingIds.length > 0) process.stdout.write('\n');
	await saveCache(cachePath, cache);
	return failedBatches;
};

const buildCatalogEntry = (anime, malId, aniListMedia) => ({
	mal_id: malId,
	title: anime.title,
	title_english: aniListMedia.title_english,
	synonyms: cleanSynonyms(aniListMedia.synonyms, anime.synonyms ?? []),
	type: anime.type,
	episodes: anime.episodes ?? null,
	status: anime.status ?? null,
	year: anime.animeSeason?.year ?? null,
	season: anime.animeSeason?.season ?? null,
	picture: aniListMedia.cover ?? anime.picture ?? null,
	color: aniListMedia.color,
	genres: aniListMedia.genres,
	// Only tags that map to something drawable; rank order is kept, so the most characteristic thing comes first.
	tags: (aniListMedia.tags ?? []).filter((tag) => tag in DRAWABLE_TAGS),
	popularity: aniListMedia.popularity,
	prequel: aniListMedia.prequel,
});

const writeJson = async (path, value) => {
	const json = JSON.stringify(value);
	await writeFile(path, json, 'utf-8');
	console.log(`✓ Wrote ${path} (${(json.length / 1024 / 1024).toFixed(2)} MB)`);
};

// manami-project's catalog: the titles, seasons and MAL ids of every anime, one entry per source cluster.
const downloadManamiEntries = async (release) => {
	console.log('→ Downloading manami-project catalog…');
	const response = await fetch(release.url);
	if (!response.ok) throw new Error(`Download failed: HTTP ${response.status}`);
	const entries = (await response.json())?.data ?? [];
	console.log(`   ${entries.length.toLocaleString('en-US')} entries`);
	return entries;
};

// manami lists one entry per source cluster; keep the first per MAL id.
const pickAnimeByMalId = (entries) => {
	const animeByMalId = new Map();
	for (const anime of entries) {
		if (!anime?.title || !KEEP_TYPES.has(anime.type)) continue;
		const malId = extractMalId(anime);
		if (malId && !animeByMalId.has(malId)) animeByMalId.set(malId, anime);
	}
	console.log(`   ${animeByMalId.size.toLocaleString('en-US')} pass the type + MAL-id filter`);
	return animeByMalId;
};

// The catalog entries, best known first: every anime AniList knows, adult titles left out.
const buildCatalog = (animeByMalId, mediaCache) => {
	const catalog = [];
	let adultCount = 0;
	let unknownCount = 0;
	for (const [malId, anime] of animeByMalId) {
		const aniListMedia = mediaCache[malId];
		if (!aniListMedia) {
			unknownCount++;
			continue;
		}
		if (aniListMedia.isAdult || aniListMedia.genres.includes('Hentai')) {
			adultCount++;
			continue;
		}
		catalog.push(buildCatalogEntry(anime, malId, aniListMedia));
	}
	catalog.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
	const keptCount = catalog.length.toLocaleString('en-US');
	console.log(`   kept ${keptCount} · dropped ${adultCount} adult · ${unknownCount} unknown to AniList`);
	return catalog;
};

// The characters per MAL id, for the shows that have any.
const pickCharacters = (characterIds, characterCache) => {
	const characters = {};
	for (const id of characterIds) {
		if (characterCache[id]?.length) characters[id] = characterCache[id];
	}
	return characters;
};

const main = async () => {
	console.log('→ Resolving latest manami release…');
	const release = await resolveRelease();
	console.log(`   tag: ${release.tag}`);

	const animeByMalId = pickAnimeByMalId(await downloadManamiEntries(release));

	const mediaCache = await loadCache(MEDIA_CACHE_PATH);
	const mediaFailures = await fillCache({
		label: 'AniList media',
		query: MEDIA_QUERY,
		malIds: Array.from(animeByMalId.keys()),
		cache: mediaCache,
		cachePath: MEDIA_CACHE_PATH,
		compact: compactMedia,
	});
	if (mediaFailures > 0) {
		// Refuse to write a half-enriched catalog: it would silently drop popular titles from search. Re-running
		// resumes from the cache.
		throw new Error(`${mediaFailures} AniList batches failed — run again to resume`);
	}

	const catalog = buildCatalog(animeByMalId, mediaCache);
	const characterIds = catalog
		.filter((entry) => (entry.popularity ?? 0) >= CHARACTER_MIN_POPULARITY)
		.map((entry) => entry.mal_id);
	const characterCache = await loadCache(CHARACTER_CACHE_PATH);
	const characterFailures = await fillCache({
		label: 'AniList characters',
		query: CHARACTER_QUERY,
		malIds: characterIds,
		cache: characterCache,
		cachePath: CHARACTER_CACHE_PATH,
		compact: compactCharacters,
	});
	if (characterFailures > 0) {
		throw new Error(`${characterFailures} character batches failed — run again to resume`);
	}

	const characters = pickCharacters(characterIds, characterCache);
	const generatedAt = new Date().toISOString();
	await writeJson(CATALOG_PATH, {
		generated_at: generatedAt,
		source: release.url,
		release: release.tag,
		total: catalog.length,
		data: catalog,
	});
	await writeJson(CHARACTERS_PATH, {
		generated_at: generatedAt,
		image_base: CHARACTER_IMAGE_BASE,
		total: Object.keys(characters).length,
		data: characters,
	});
};

main().catch((error) => {
	console.error('✗ Catalog build failed:', error.message ?? error);
	process.exit(1);
});

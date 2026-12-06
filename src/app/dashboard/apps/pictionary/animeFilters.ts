// What: the choices next to Anime Pictionary's search box: the kind of anime (series, films or all), the seasons and
// the genres in the catalog, with their Dutch labels.
// Why: the pickers offer them, and the stack and the search filter on them, so they all use the same lists and the same
// test.
// Use: const seasons = getAvailableSeasons(catalog); formatSeason(seasons[0]); getGenreLabel('Action') gives 'Actie';
// pool.filter((anime) => matchesAnimeFilters(anime, filters)).

import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SelectOption } from '@/materials/forms/Select/Select';

import type { AnimeCatalog, AnimeSeasonName, AnimeType, CatalogAnime } from './loadAnimeCatalog';

// The choice in the kind picker.
export type AnimeTypeBucket = 'series' | 'film' | 'all';

// A season the search can filter on, such as autumn 2026.
export type AnimeSeason = {
	year: number;
	season: AnimeSeasonName;
};

// Films, and series spin-off films such as "Demon Slayer: Mugen Train", crowd the results of someone looking for the
// series, so the search and the deck start on "Series" and the rest stays one choice away.
export const TYPE_BUCKETS: Record<AnimeTypeBucket, { label: string; types: AnimeType[] }> = {
	series: {
		label: 'Series',
		types: ['TV', 'ONA'],
	},
	film: {
		label: 'Films',
		types: ['MOVIE'],
	},
	all: {
		label: 'Alles',
		types: ['TV', 'ONA', 'MOVIE', 'OVA', 'SPECIAL'],
	},
};

const DEFAULT_TYPE_BUCKET: AnimeTypeBucket = 'series';

// The kinds as the choices of a picker: "Series", "Films", "Alles".
export const TYPE_BUCKET_ITEMS: SegmentedControlItem<AnimeTypeBucket>[] = [
	{
		value: 'series',
		label: TYPE_BUCKETS.series.label,
	},
	{
		value: 'film',
		label: TYPE_BUCKETS.film.label,
	},
	{
		value: 'all',
		label: TYPE_BUCKETS.all.label,
	},
];

// What a player filters the stack and the search on: the kind, one season or none, and genres an anime must all have.
export type AnimeFilters = {
	typeBucket: AnimeTypeBucket;
	season: AnimeSeason | null;
	genres: string[];
};

export const DEFAULT_ANIME_FILTERS: AnimeFilters = {
	typeBucket: DEFAULT_TYPE_BUCKET,
	season: null,
	genres: [],
};

export const matchesAnimeFilters = (anime: CatalogAnime, filters: AnimeFilters): boolean => {
	if (!TYPE_BUCKETS[filters.typeBucket].types.includes(anime.type)) {
		return false;
	}

	const { season } = filters;

	if (season && (anime.year !== season.year || anime.season !== season.season)) {
		return false;
	}

	return filters.genres.every((genre) => anime.genres.includes(genre));
};

// How many filters differ from the start: a kind other than "Series", a season, and each genre.
export const countActiveFilters = (filters: AnimeFilters): number => {
	const kindCount = filters.typeBucket === DEFAULT_TYPE_BUCKET ? 0 : 1;
	const seasonCount = filters.season ? 1 : 0;

	return kindCount + seasonCount + filters.genres.length;
};

// How many seasons the season picker offers, and how many genres a card shows.
const SEASON_COUNT = 8;
const GENRE_COUNT = 3;

// The seasons of a year in order; UNDEFINED is not one of them.
const SEASONS: AnimeSeasonName[] = ['WINTER', 'SPRING', 'SUMMER', 'FALL'];
const SEASON_ORDER = new Map(SEASONS.map((season, index) => [season, index]));

const SEASON_LABELS: Record<string, string> = {
	WINTER: 'Winter',
	SPRING: 'Lente',
	SUMMER: 'Zomer',
	FALL: 'Herfst',
};

// AniList's genres in English, as the catalog holds them, in Dutch. A genre AniList adds later shows in English rather
// than blank.
const GENRE_LABELS: Record<string, string> = {
	'Action': 'Actie',
	'Adventure': 'Avontuur',
	'Comedy': 'Komedie',
	'Drama': 'Drama',
	'Ecchi': 'Ecchi',
	'Fantasy': 'Fantasy',
	'Horror': 'Horror',
	'Mahou Shoujo': 'Magical girl',
	'Mecha': 'Mecha',
	'Music': 'Muziek',
	'Mystery': 'Mysterie',
	'Psychological': 'Psychologisch',
	'Romance': 'Romantiek',
	'Sci-Fi': 'Sci-fi',
	'Slice of Life': 'Slice of life',
	'Sports': 'Sport',
	'Supernatural': 'Bovennatuurlijk',
	'Thriller': 'Thriller',
};

const getSeasonForDate = (date: Date): AnimeSeasonName => {
	const month = date.getMonth();

	if (month <= 2) {
		return 'WINTER';
	}

	if (month <= 5) {
		return 'SPRING';
	}

	if (month <= 8) {
		return 'SUMMER';
	}

	return 'FALL';
};

const getSeasonIndex = (season: AnimeSeasonName): number => SEASON_ORDER.get(season) ?? 0;

const isFutureSeason = (season: AnimeSeason, now: AnimeSeason): boolean => {
	if (season.year !== now.year) {
		return season.year > now.year;
	}

	return getSeasonIndex(season.season) > getSeasonIndex(now.season);
};

// The seasons in the catalog, newest first, up to SEASON_COUNT. Left out: anime without a year or season, the UNDEFINED
// season, and every season still to come, because nobody draws an anime that has not aired.
export const getAvailableSeasons = (catalog: AnimeCatalog): AnimeSeason[] => {
	const today = new Date();
	const now: AnimeSeason = {
		year: today.getFullYear(),
		season: getSeasonForDate(today),
	};
	const seasonsByKey = new Map<string, AnimeSeason>();

	for (const anime of catalog.data) {
		if (!anime.year || !anime.season || !SEASON_ORDER.has(anime.season)) {
			continue;
		}

		const season: AnimeSeason = {
			year: anime.year,
			season: anime.season,
		};

		if (isFutureSeason(season, now)) {
			continue;
		}

		const key = `${season.year}-${season.season}`;

		if (!seasonsByKey.has(key)) {
			seasonsByKey.set(key, season);
		}
	}

	const newestFirst = Array.from(seasonsByKey.values()).sort((a, b) => {
		if (b.year !== a.year) {
			return b.year - a.year;
		}

		return getSeasonIndex(b.season) - getSeasonIndex(a.season);
	});

	return newestFirst.slice(0, SEASON_COUNT);
};

// Every genre in the catalog, most common first. Genres rather than tags: someone who picks "Romantiek" wants the genre,
// not a choice between "romance", "romantic comedy" and "romantic subtext".
export const getAllGenres = (catalog: AnimeCatalog): string[] => {
	const counts = new Map<string, number>();

	for (const anime of catalog.data) {
		for (const genre of anime.genres) {
			counts.set(genre, (counts.get(genre) ?? 0) + 1);
		}
	}

	counts.delete('Hentai');

	const mostCommonFirst = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);

	return mostCommonFirst.map(([genre]) => genre);
};

// A season in Dutch, such as "Herfst 2026".
export const formatSeason = ({ season, year }: AnimeSeason): string => `${SEASON_LABELS[season] ?? season} ${year}`;

// The value of "Alle seizoenen" in the season picker.
export const ALL_SEASONS = 'all';

const getSeasonKey = ({ season, year }: AnimeSeason): string => `${year}-${season}`;

// The choices of the season picker: "Alle seizoenen", then the seasons.
export const getSeasonItems = (seasons: AnimeSeason[]): SelectOption[] => [
	{
		value: ALL_SEASONS,
		label: 'Alle seizoenen',
	},
	...seasons.map((season) => ({
		value: getSeasonKey(season),
		label: formatSeason(season),
	})),
];

// The picker's value for a season, and the season for a value; null for "Alle seizoenen".
export const getSeasonValue = (season: AnimeSeason | null): string => (season ? getSeasonKey(season) : ALL_SEASONS);

export const findSeason = (seasons: AnimeSeason[], value: string | null): AnimeSeason | null => {
	const season = seasons.find((item) => getSeasonKey(item) === value);

	return season ?? null;
};

export const getGenreLabel = (genre: string): string => GENRE_LABELS[genre] ?? genre;

// The first GENRE_COUNT genres of an anime, in Dutch.
export const getGenreLabels = (anime: CatalogAnime): string[] => anime.genres.slice(0, GENRE_COUNT).map(getGenreLabel);

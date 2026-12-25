// What: the choices next to Anime Pictionary's search box: the kind of anime (series, films or all), and the seasons and
// genres of the anime the stack can show, with their Dutch labels.
// Why: the pickers offer them, and the stack and the search filter on them, so they all use the same lists and the same
// test.
// Use: const seasons = getAvailableSeasons(pool); const genres = getAllGenres(pool);
// getGenreLabel('Action') gives 'Actie'; pool.filter((anime) => matchesAnimeFilters(anime, filters)).

// The choices of the kind picker, each with the types of anime it keeps. Films, and series spin-off films such as
// "Demon Slayer: Mugen Train", crowd the results of someone looking for the series, so the search and the deck start
// on "Series" and the rest stays one choice away.
export const TYPE_BUCKETS = {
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

const DEFAULT_TYPE_BUCKET = 'series';

// The kinds as the choices of a picker, in the order of TYPE_BUCKETS: "Series", "Films", "Alles".
export const TYPE_BUCKET_ITEMS = Object.keys(TYPE_BUCKETS)
	.map((value) => ({
		value,
		label: TYPE_BUCKETS[value].label,
	}));

// What a player filters the stack and the search on: the kind, one season or none, and genres an anime must all have.
export const DEFAULT_ANIME_FILTERS = {
	typeBucket: DEFAULT_TYPE_BUCKET,
	season: null,
	genres: [],
};

// filters.typeBucket: A key of TYPE_BUCKETS.
// filters.season: A season the search can filter on, such as autumn 2026.
export const matchesAnimeFilters = (anime, filters) => {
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
export const countActiveFilters = (filters) => {
	const kindCount = filters.typeBucket === DEFAULT_TYPE_BUCKET ? 0 : 1;
	const seasonCount = filters.season ? 1 : 0;

	return kindCount + seasonCount + filters.genres.length;
};

// How many seasons the season picker offers, and how many genres a card shows.
const SEASON_COUNT = 8;
const GENRE_COUNT = 3;

// The seasons of a year in order; UNDEFINED is not one of them.
const SEASONS = ['WINTER', 'SPRING', 'SUMMER', 'FALL'];

const SEASON_LABELS = {
	WINTER: 'Winter',
	SPRING: 'Lente',
	SUMMER: 'Zomer',
	FALL: 'Herfst',
};

// AniList's genres in English, as the catalog holds them, in Dutch. A genre AniList adds later shows in English rather
// than blank.
const GENRE_LABELS = {
	'Action': 'Actie',
	'Adventure': 'Avontuur',
	'Comedy': 'Comedy',
	'Drama': 'Drama',
	'Ecchi': 'Ecchi',
	'Fantasy': 'Fantasy',
	'Horror': 'Horror',
	'Mahou Shoujo': 'Magical girl',
	'Mecha': 'Mecha',
	'Music': 'Muziek',
	'Mystery': 'Mysterie',
	'Psychological': 'Psychologisch',
	'Romance': 'Romance',
	'Sci-Fi': 'Sci-fi',
	'Slice of Life': 'Slice of life',
	'Sports': 'Sport',
	'Supernatural': 'Bovennatuurlijk',
	'Thriller': 'Thriller',
};

const getSeasonForDate = (date) => {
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

// season, now: A season as { year, season }, its season one of SEASONS.
const isFutureSeason = (season, now) => {
	if (season.year !== now.year) {
		return season.year > now.year;
	}

	return SEASONS.indexOf(season.season) > SEASONS.indexOf(now.season);
};

const getSeasonKey = ({ season, year }) => `${year}-${season}`;

// The seasons of these anime, newest first, up to SEASON_COUNT: of the anime the stack can show, so a season that would
// leave the stack empty is never offered. Left out: anime without a year or season, the UNDEFINED season, and every
// season still to come, because nobody draws an anime that has not aired.
export const getAvailableSeasons = (animeList) => {
	const today = new Date();
	const now = {
		year: today.getFullYear(),
		season: getSeasonForDate(today),
	};
	const seasonsByKey = new Map();

	for (const anime of animeList) {
		if (!anime.year || !anime.season || !SEASONS.includes(anime.season)) {
			continue;
		}

		const season = {
			year: anime.year,
			season: anime.season,
		};

		if (isFutureSeason(season, now)) {
			continue;
		}

		seasonsByKey.set(getSeasonKey(season), season);
	}

	const newestFirst = Array.from(seasonsByKey.values()).sort((a, b) => {
		if (b.year !== a.year) {
			return b.year - a.year;
		}

		return SEASONS.indexOf(b.season) - SEASONS.indexOf(a.season);
	});

	return newestFirst.slice(0, SEASON_COUNT);
};

// Every genre of these anime, most common first: of the anime the stack can show, so a genre that would leave the stack
// empty (Ecchi, which never enters it) is never offered. Genres rather than tags: someone who picks "Romance" wants the
// genre, not a choice between "romance", "romantic comedy" and "romantic subtext".
export const getAllGenres = (animeList) => {
	const counts = new Map();

	for (const anime of animeList) {
		for (const genre of anime.genres) {
			counts.set(genre, (counts.get(genre) ?? 0) + 1);
		}
	}

	const mostCommonFirst = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);

	return mostCommonFirst.map(([genre]) => genre);
};

// A season in Dutch, such as "Herfst 2026".
const formatSeason = ({ season, year }) => `${SEASON_LABELS[season] ?? season} ${year}`;

// The value of "Elk seizoen" in the season picker.
const ALL_SEASONS = 'all';

// The choices of the season picker: "Elk seizoen", then the seasons.
export const getSeasonItems = (seasons) => [
	{
		value: ALL_SEASONS,
		label: 'Elk seizoen',
	},
	...seasons.map((season) => ({
		value: getSeasonKey(season),
		label: formatSeason(season),
	})),
];

// The picker's value for a season, and the season for a value; null for "Elk seizoen".
export const getSeasonValue = (season) => (season ? getSeasonKey(season) : ALL_SEASONS);

export const findSeason = (seasons, value) => {
	const season = seasons.find((item) => getSeasonKey(item) === value);

	return season ?? null;
};

export const getGenreLabel = (genre) => GENRE_LABELS[genre] ?? genre;

// The first GENRE_COUNT genres of an anime, in Dutch.
export const getGenreLabels = (anime) => anime.genres.slice(0, GENRE_COUNT).map(getGenreLabel);

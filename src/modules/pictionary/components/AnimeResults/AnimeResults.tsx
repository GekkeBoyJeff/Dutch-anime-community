import { formatCount } from '@/lib/formatCount';
import Button from '@/materials/basics/Button/Button';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import AnimePoster from '@/modules/pictionary/components/AnimePoster/AnimePoster';
import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import { TYPE_BUCKETS } from '@/modules/pictionary/lib/animeFilters';
import type { AnimeTypeBucket } from '@/modules/pictionary/lib/animeFilters';
import { canDrawAnime } from '@/modules/pictionary/lib/findAnimeHints';
import { getHintTag } from '@/modules/pictionary/lib/getHintTag';
import { TYPE_NAMES, getAnimeFacts, getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';
import { SEARCH_TIP } from '@/modules/pictionary/lib/searchAnime';

// One anime the search found, with how many hand-written hints it has.
export type FoundAnime = {
	anime: CatalogAnime;
	hintCount: number;
};

export type AnimeResultsProps = {
	// What was typed.
	text: string;
	// The anime found in the chosen kind, best first.
	items: FoundAnime[];
	// The best match of another kind, when the chosen kind has few; null when there is none.
	otherKindAnime: CatalogAnime | null;
	// The kind searched in.
	typeBucket: AnimeTypeBucket;
	// How many anime the search looks through, for "Zoeken in 19.214 anime".
	catalogCount: number;
	// Whether the first search still runs, with nothing found yet to show: the grid then holds empty covers. Defaults to
	// false.
	isSearching?: boolean;
	// Called with the anime the player picks.
	onChoose: (anime: CatalogAnime) => void;
	// Searches the same text in another kind.
	onKindChange: (typeBucket: AnimeTypeBucket) => void;
	// Empties the search, back to the stack.
	onClear: () => void;
	// Starts a round without a card, of an anime the player chooses themselves ("Of bedenk zelf iets om te tekenen").
	onOwnIdea: () => void;
};

// How many empty covers stand in the grid while the search runs: one row on a computer.
const WAITING_COUNT = 5;

// The kind to look in for an anime of another kind: the first narrow kind that holds its type, otherwise "Alles".
const getTypeBucket = (anime: CatalogAnime): AnimeTypeBucket => {
	const narrowKinds: AnimeTypeBucket[] = ['series', 'film'];
	const kind = narrowKinds.find((typeBucket) => TYPE_BUCKETS[typeBucket].types.includes(anime.type));

	return kind ?? 'all';
};

// The button that looks there: "Toon films", or "Zoek in alles".
const getKindAction = (typeBucket: AnimeTypeBucket): string => {
	if (typeBucket === 'all') {
		return 'Zoek in alles';
	}

	return `Toon ${TYPE_BUCKETS[typeBucket].label.toLowerCase()}`;
};

// That the anime someone means is of another kind than the one searched: "Your Name. is een film. Je zoekt nu in Series."
const getOtherKindText = (anime: CatalogAnime, typeBucket: AnimeTypeBucket): string => (
	`${getDisplayTitle(anime)} is ${TYPE_NAMES[anime.type].inSentence}. Je zoekt nu in ${TYPE_BUCKETS[typeBucket].label}.`
);

// What to try when nothing is found: every kind, in which the other kinds count too, or another way to write the title.
const getEmptyText = (typeBucket: AnimeTypeBucket): string => {
	if (typeBucket === 'series') {
		return 'Zoek in alles, dan tellen films en OVA’s ook mee. Of kies een anime uit de stapel.';
	}

	if (typeBucket === 'film') {
		return 'Zoek in alles, dan tellen series en OVA’s ook mee. Of kies een anime uit de stapel.';
	}

	return `${SEARCH_TIP} Of kies een anime uit de stapel.`;
};

type AnimeResultsHeadProps = {
	// What the head says: what the search looks through, or how many it found.
	text: string;
	// Empties the search, back to the stack.
	onClear: () => void;
};

// The line over the grid, with the way back to the stack at its end.
const AnimeResultsHead = ({ text, onClear }: AnimeResultsHeadProps) => (
	<div className="anime-results-head">
		<Title
			text={text}
			size="card"
			element="h2"
		/>
		<Button
			variant="text"
			value="Terug naar de stapel"
			icon="arrow-left"
			iconPosition="start"
			onClick={onClear}
		/>
	</div>
);

/**
 * AnimeResults is what a search for an anime found, best first, as a card with a grid of covers that each say how many
 * hints the anime has: only one with all three can be drawn. While the first search runs it holds empty covers; when
 * the anime someone means is of another kind ("Your Name. is een film"), it says so with a button to look there; and
 * when nothing is found it offers to search in every kind, to go back to the stack, or to draw an idea of one's own.
 */
const AnimeResults = ({
	text,
	items,
	otherKindAnime,
	typeBucket,
	catalogCount,
	isSearching = false,
	onChoose,
	onKindChange,
	onClear,
	onOwnIdea,
}: AnimeResultsProps) => {
	if (isSearching) {
		const searchingText = `Zoeken in ${formatCount(catalogCount)} anime`;

		return (
			<Card
				ariaLabel={searchingText}
				className="anime-results"
			>
				<AnimeResultsHead
					text={searchingText}
					onClear={onClear}
				/>
				<ul className="anime-results-list">
					{Array.from({ length: WAITING_COUNT }, (_, index) => (
						<li
							key={index}
							className="anime-results-waiting"
						>
							<span className="anime-results-cover">
								<Skeleton height="100%" />
							</span>
							<Skeleton
								width="80%"
								height="0.875rem"
							/>
							<Skeleton
								width="50%"
								height="0.875rem"
							/>
						</li>
					))}
				</ul>
			</Card>
		);
	}

	const otherTypeBucket = otherKindAnime ? getTypeBucket(otherKindAnime) : null;

	if (items.length === 0) {
		const kindWord = typeBucket === 'all' ? 'anime' : TYPE_BUCKETS[typeBucket].label.toLowerCase();
		const emptyTitle = `Geen ${kindWord} gevonden voor ‘${text}’`;

		return (
			<Card
				ariaLabel={emptyTitle}
				className="anime-results"
			>
				<div className="anime-results-empty">
					<IconMark
						icon="search"
						size="xl"
						tone="muted"
					/>
					<Title
						text={emptyTitle}
						size={3}
						element="h2"
					/>
					<p className="body anime-results-tip">
						{otherKindAnime ? getOtherKindText(otherKindAnime, typeBucket) : getEmptyText(typeBucket)}
					</p>
					<div className="anime-results-actions">
						{otherTypeBucket && (
							<Button
								value={getKindAction(otherTypeBucket)}
								icon="search"
								iconPosition="start"
								onClick={() => onKindChange(otherTypeBucket)}
							/>
						)}
						{!otherTypeBucket && typeBucket !== 'all' && (
							<Button
								value="Zoek in alles"
								icon="search"
								iconPosition="start"
								onClick={() => onKindChange('all')}
							/>
						)}
						<Button
							variant="outline"
							value="Terug naar de stapel"
							icon="arrow-left"
							iconPosition="start"
							onClick={onClear}
						/>
					</div>
					<Button
						variant="text"
						value="Of bedenk zelf iets om te tekenen"
						icon="edit"
						iconPosition="start"
						onClick={onOwnIdea}
					/>
				</div>
			</Card>
		);
	}

	const hasAnimeWithoutHints = items.some((item) => !canDrawAnime(item.hintCount));
	const foundText = items.length === 1 ? '1 anime gevonden' : `${items.length} anime gevonden`;

	return (
		<Card
			ariaLabel={foundText}
			className="anime-results"
		>
			{otherKindAnime && otherTypeBucket && (
				<div className="anime-results-other">
					<p className="body">{getOtherKindText(otherKindAnime, typeBucket)}</p>
					<Button
						value={getKindAction(otherTypeBucket)}
						onClick={() => onKindChange(otherTypeBucket)}
					/>
				</div>
			)}
			<AnimeResultsHead
				text={foundText}
				onClear={onClear}
			/>
			<ul className="anime-results-list">
				{items.map((item) => (
					<li key={item.anime.mal_id}>
						<AnimePoster
							anime={item.anime}
							tag={getHintTag(item.hintCount)}
							text={getAnimeFacts(item.anime)}
							disabled={!canDrawAnime(item.hintCount)}
							onClick={() => onChoose(item.anime)}
						/>
					</li>
				))}
			</ul>
			{hasAnimeWithoutHints && (
				<p className="body is-small anime-results-note">
					Een anime zonder hints kun je nog niet tekenen. Hints maken doe je in de bibliotheek.
				</p>
			)}
		</Card>
	);
};

export default AnimeResults;

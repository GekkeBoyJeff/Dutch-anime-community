import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

import { TYPE_BUCKETS } from './animeFilters';
import type { AnimeTypeBucket } from './animeFilters';
import { getAnimeFacts, getDisplayTitle, TYPE_NAMES } from './loadAnimeCatalog';
import type { CatalogAnime } from './loadAnimeCatalog';

// The anime found for what a player typed, best first, a row each with its cover; Enter opens the first. When the
// anime they mean is of another kind ("Your Name. is een film"), a line above says so with a button to look there, and
// when nothing is found it says what to try.

export type AnimeResultsProps = {
	// What was typed.
	text: string;
	// The anime found in the chosen kind.
	items: CatalogAnime[];
	// The best match of another kind, when the chosen kind has few; null when there is none.
	otherKind: CatalogAnime | null;
	// The kind searched in.
	typeBucket: AnimeTypeBucket;
	onChoose: (anime: CatalogAnime) => void;
	// Searches the same text in another kind.
	onKindChange: (typeBucket: AnimeTypeBucket) => void;
	// Empties the search, back to the stack.
	onClear: () => void;
};

// The width of a cover in a row.
const COVER_SIZE = 60;

// The kind to look in for an anime of another kind: the first narrow kind that holds its type, otherwise "Alles".
const getKindOf = (anime: CatalogAnime): AnimeTypeBucket => {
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

const AnimeResults = ({
	text,
	items,
	otherKind,
	typeBucket,
	onChoose,
	onKindChange,
	onClear,
}: AnimeResultsProps) => {
	const kindLabel = TYPE_BUCKETS[typeBucket].label;

	if (items.length === 0 && !otherKind) {
		return (
			<div className="anime-results is-empty">
				<Title
					text={`Niets gevonden voor “${text}”`}
					size={3}
				/>
				<p className="body anime-results-tip">
					Probeer de Engelse of de Japanse titel, of een afkorting zoals aot of jjk. Je zoekt nu in {kindLabel}.
				</p>
				<div className="anime-results-actions">
					{typeBucket !== 'all' && (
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
						onClick={onClear}
					/>
				</div>
			</div>
		);
	}

	return (
		<div className="anime-results">
			{otherKind && (
				<div className="anime-results-other">
					<p className="body">
						{getDisplayTitle(otherKind)} is {TYPE_NAMES[otherKind.type].inSentence}. Je zoekt nu in {kindLabel}.
					</p>
					<Button
						size="small"
						value={getKindAction(getKindOf(otherKind))}
						onClick={() => onKindChange(getKindOf(otherKind))}
					/>
				</div>
			)}
			<div className="anime-results-head">
				<p className="body is-small">
					{items.length > 0 && (
						<>
							<strong>{items.length} anime</strong> voor “{text}”
						</>
					)}
				</p>
				<Button
					variant="text"
					size="small"
					value="Terug naar de stapel"
					icon="arrow-left"
					iconPosition="start"
					onClick={onClear}
				/>
			</div>
			<ul className="anime-results-list">
				{items.map((anime, index) => (
					<li
						key={anime.mal_id}
						className={classNames('anime-results-row', index === 0 && 'is-first')}
					>
						<Interactive onClick={() => onChoose(anime)}>
							{anime.picture ? (
								<Media
									src={anime.picture}
									alt=""
									ratio="2by3"
									size={COVER_SIZE}
								/>
							) : (
								<PhotoPlaceholder
									ratio="2by3"
									size={COVER_SIZE}
								/>
							)}
							<span className="anime-results-text">
								<Title
									text={getDisplayTitle(anime)}
									size={4}
									element="span"
								/>
								<span className="body is-small anime-results-facts">{getAnimeFacts(anime)}</span>
							</span>
							{index === 0 ? <Shortcut value="Enter" /> : <Icon name="chevron-right" />}
						</Interactive>
					</li>
				))}
			</ul>
		</div>
	);
};

export default AnimeResults;

import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import { getGenreLabels } from '@/modules/pictionary/lib/animeFilters';
import { getAnimeFacts, getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';

export type AnimeCardProps = {
	// The anime the card shows.
	anime: CatalogAnime;
};

// The widest the card is drawn: the stack sets its width, smaller on a short or narrow screen.
const CARD_SIZE: MediaSize = {
	default: 440,
	desktop: 300,
};

/**
 * AnimeCard is one anime in the stack: its cover, and over the bottom of it a white panel with the title, the year,
 * kind and episodes, and from a tablet up three genres. A stack can fade the panel out with --anime-card-text-opacity
 * (0 to 1) for a card that lies behind another, which then shows only its cover; not set, it shows.
 */
const AnimeCard = ({
	anime,
}: AnimeCardProps) => (
	<article className="anime-card">
		{anime.picture && (
			<Media
				src={anime.picture}
				alt=""
				ratio="2by3"
				size={CARD_SIZE}
				isEager
			/>
		)}
		<div className="anime-card-text">
			<Title
				text={getDisplayTitle(anime)}
				size={3}
				element="h2"
			/>
			<span className="body is-small anime-card-facts">{getAnimeFacts(anime)}</span>
			<div className="anime-card-genres">
				{getGenreLabels(anime).map((genre) => (
					<Tag
						key={genre}
						value={genre}
						isPill
					/>
				))}
			</div>
		</div>
	</article>
);

export default AnimeCard;

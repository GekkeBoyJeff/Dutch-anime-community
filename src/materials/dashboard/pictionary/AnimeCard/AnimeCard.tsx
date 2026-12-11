// AnimeCard is one anime in the stack: its cover, and over the bottom of it the year, kind and episodes, the title and
// three genres. A stack can fade the words out with --anime-card-text-opacity (0 to 1) for a card that lies behind
// another; not set, they show.

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { getGenreLabels } from '@/lib/pictionary/animeFilters';
import { getAnimeFacts, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

export type AnimeCardProps = {
	// The anime the card shows.
	anime: CatalogAnime;
};

// The widest the card is drawn: the stack sets its width, smaller on a short or narrow screen.
const CARD_SIZE: MediaSize = {
	default: 440,
	desktop: 380,
};

const AnimeCard = ({
	anime,
}: AnimeCardProps) => (
	<article
		className="anime-card"
		data-colorset="dark"
	>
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
			<span className="body is-small anime-card-facts">{getAnimeFacts(anime)}</span>
			<Title
				text={getDisplayTitle(anime)}
				size={2}
				element="h2"
			/>
			<div className="anime-card-genres">
				{getGenreLabels(anime).map((genre) => (
					<Tag
						key={genre}
						value={genre}
						tone="glass"
						isPill
					/>
				))}
			</div>
		</div>
	</article>
);

export default AnimeCard;

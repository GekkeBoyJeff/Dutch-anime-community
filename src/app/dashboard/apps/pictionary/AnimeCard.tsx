import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

import { getGenreLabels } from './animeFilters';
import { getAnimeFacts, getDisplayTitle } from './loadAnimeCatalog';
import type { CatalogAnime } from './loadAnimeCatalog';

// One anime in the stack: its cover, and over the bottom of it the year, kind and episodes, the title and three
// genres. The first card of a visit says in the middle how to get another.
// A stack can fade the words out with --anime-card-text-opacity (0 to 1) for a card that lies behind another;
// not set, they show.

export type AnimeCardProps = {
	anime: CatalogAnime;
	// A line in the middle of the card: "Veeg voor een andere". Defaults to none.
	note?: string;
};

// The widest the card is drawn: the stack sets its width, smaller on a short screen.
const CARD_SIZE: MediaSize = {
	default: 316,
	tablet: 440,
	desktop: 380,
};

const AnimeCard = ({
	anime,
	note,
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
		{note && (
			<span className="anime-card-note">
				<Icon name="arrow-left-right" />
				{note}
			</span>
		)}
	</article>
);

export default AnimeCard;

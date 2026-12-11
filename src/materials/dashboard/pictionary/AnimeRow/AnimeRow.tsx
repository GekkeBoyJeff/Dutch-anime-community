// AnimeRow is one anime in a list to choose from, in the search results or the library: its cover, its title and facts,
// and an arrow. The row that Enter opens stands out and shows the Enter key instead of the arrow.

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { classNames } from '@/lib/classNames';
import { getAnimeFacts, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

export type AnimeRowProps = {
	// The anime the row shows.
	anime: CatalogAnime;
	// Whether Enter opens this row. Defaults to false.
	isEnterTarget?: boolean;
	// Called with the anime when the row is pressed.
	onChoose: (anime: CatalogAnime) => void;
};

// The width of a cover in a row: small, so a search shows many anime at once.
const COVER_SIZE = 40;

const AnimeRow = ({
	anime,
	isEnterTarget = false,
	onChoose,
}: AnimeRowProps) => (
	<li className={classNames('anime-row', isEnterTarget && 'is-enter-target')}>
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
			<span className="anime-row-text">
				<Title
					text={getDisplayTitle(anime)}
					size={4}
					element="span"
				/>
				<span className="body is-small anime-row-facts">{getAnimeFacts(anime)}</span>
			</span>
			{isEnterTarget ? <Shortcut value="Enter" /> : <Icon name="chevron-right" />}
		</Interactive>
	</li>
);

export default AnimeRow;

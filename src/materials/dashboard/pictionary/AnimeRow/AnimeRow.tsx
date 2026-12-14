// AnimeRow is one anime in the library's list: its cover, its title and facts, its labels (how far its hints are), and
// an arrow; pressing it opens the anime.

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { getAnimeFacts, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

export type AnimeRowProps = {
	// The anime the row shows.
	anime: CatalogAnime;
	// The labels beside its title: under the facts on a phone, at the end of the row from a tablet. Defaults to none.
	tags?: TagProps[];
	// Called with the anime when the row is pressed.
	onChoose: (anime: CatalogAnime) => void;
	// Whether it cannot be pressed, for whoever may only look. Defaults to false.
	disabled?: boolean;
};

// The width of a cover in a row: small, so the list shows many anime at once.
const COVER_SIZE = 40;

const AnimeRow = ({
	anime,
	tags = [],
	onChoose,
	disabled = false,
}: AnimeRowProps) => (
	<li className="anime-row">
		<Interactive
			disabled={disabled}
			onClick={() => onChoose(anime)}
		>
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
			{tags.length > 0 && (
				<span className="anime-row-tags">
					{tags.map((tag) => (
						<Tag
							key={tag.value}
							{...tag}
						/>
					))}
				</span>
			)}
			<Icon name="chevron-right" />
		</Interactive>
	</li>
);

export default AnimeRow;

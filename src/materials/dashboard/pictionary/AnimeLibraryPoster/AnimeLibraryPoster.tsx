// AnimeLibraryPoster is one anime in the library's grid: its cover with its place on AniList, its title, three dots
// that count its own hints, and its labels; pressing it opens the anime to write its hints.

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { classNames } from '@/lib/classNames';
import { MAX_HINTS } from '@/lib/pictionary/hintShape';
import { getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

export type AnimeLibraryPosterProps = {
	// The anime the poster shows.
	anime: CatalogAnime;
	// Its place among the best known anime on AniList, from 1: "#14" on the cover.
	rank: number;
	// How many of its own hand-written hints it has, from 0 to 3.
	hintCount: number;
	// The labels under the dots. Defaults to none.
	tags?: TagProps[];
	// Called with the anime when the poster is pressed.
	onChoose: (anime: CatalogAnime) => void;
	// Whether it cannot be pressed, for whoever may only look. Defaults to false.
	disabled?: boolean;
};

// The widest a cover is drawn: two in a row on a phone, four on a tablet, seven on a computer.
const COVER_SIZE: MediaSize = {
	default: 180,
	tablet: 200,
	desktop: 200,
};

const RANK_FORMAT = new Intl.NumberFormat('nl-NL');

const AnimeLibraryPoster = ({
	anime,
	rank,
	hintCount,
	tags = [],
	onChoose,
	disabled = false,
}: AnimeLibraryPosterProps) => (
	<Interactive
		className="anime-library-poster"
		disabled={disabled}
		onClick={() => onChoose(anime)}
	>
		<span className="anime-library-poster-cover">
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
			<Tag
				value={`#${RANK_FORMAT.format(rank)}`}
				tone="glass"
				isPill
			/>
		</span>
		<Title
			text={getDisplayTitle(anime)}
			size="card"
			element="span"
		/>
		<span className="anime-library-poster-hints">
			{Array.from({ length: MAX_HINTS }, (_, index) => (
				<span
					key={index}
					className={classNames('anime-library-poster-dot', index < hintCount && 'is-filled')}
				/>
			))}
			<span className="body is-small anime-library-poster-count">{`${hintCount} van ${MAX_HINTS} hints`}</span>
		</span>
		{tags.map((tag) => (
			<Tag
				key={tag.value}
				{...tag}
			/>
		))}
	</Interactive>
);

export default AnimeLibraryPoster;

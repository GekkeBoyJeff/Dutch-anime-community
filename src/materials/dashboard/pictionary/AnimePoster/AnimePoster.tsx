// AnimePoster is one anime to choose in a grid of covers, such as what a search found: its cover with how many of its
// three hints it has, and under it its title and facts. Without all three hints it is grey and cannot be chosen, as a
// round needs them.

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { MAX_HINTS } from '@/lib/pictionary/hintShape';
import { getAnimeFacts, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

export type AnimePosterProps = {
	// The anime the poster shows.
	anime: CatalogAnime;
	// How many hand-written hints it has, from 0 to 3; only with all three can it be chosen.
	hintCount: number;
	// Called with the anime when the poster is pressed.
	onChoose: (anime: CatalogAnime) => void;
};

// Whether an anime with this many hand-written hints can be drawn: a round needs all three. The poster, the search's
// line about the library and Enter in the search all go by it.
export const canDrawAnime = (hintCount: number): boolean => hintCount >= MAX_HINTS;

// The widest a cover is drawn: two in a row on a phone, three on a tablet, five on a computer.
const COVER_SIZE: MediaSize = {
	default: 180,
	tablet: 240,
	desktop: 260,
};

// The label on the cover: "✓ 3 hints" in green once it can be drawn, otherwise how far its hints are, in grey.
const getHintTag = (hintCount: number): TagProps => {
	if (canDrawAnime(hintCount)) {
		return {
			value: `${MAX_HINTS} hints`,
			tone: 'good',
			icon: 'check',
		};
	}

	return {
		value: hintCount === 0 ? 'Nog geen hints' : `${hintCount} van ${MAX_HINTS} hints`,
		tone: 'expired',
	};
};

const AnimePoster = ({
	anime,
	hintCount,
	onChoose,
}: AnimePosterProps) => (
	<Interactive
		className="anime-poster"
		disabled={!canDrawAnime(hintCount)}
		onClick={() => onChoose(anime)}
	>
		<span className="anime-poster-cover">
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
				{...getHintTag(hintCount)}
				isPill
			/>
		</span>
		<Title
			text={getDisplayTitle(anime)}
			size="card"
			element="span"
		/>
		<span className="body is-small anime-poster-facts">{getAnimeFacts(anime)}</span>
	</Interactive>
);

export default AnimePoster;

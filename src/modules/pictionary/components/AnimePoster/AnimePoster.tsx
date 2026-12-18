// AnimePoster is one anime in a grid of covers, such as the library or what a search found: its cover with a label on
// it, its title, and under it its facts, how many of its hints are written, or labels. With a url or onClick the whole
// poster can be pressed.

import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import HintCount from '@/modules/pictionary/components/HintCount/HintCount';
import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import { getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';

export type AnimePosterProps = {
	// The anime the poster shows.
	anime: CatalogAnime;
	// The label on the cover: its place on AniList, or how many hints it has.
	tag: TagProps;
	// The line under the title, such as its year and kind. Defaults to none.
	text?: string;
	// How many of its own hand-written hints it has, from 0 to 3, as dots under the title. Defaults to none: no dots.
	hintCount?: number;
	// Labels under the dots. Defaults to none.
	tags?: TagProps[];
	// Where the poster goes. Defaults to none.
	url?: string;
	// What pressing the poster does, when it goes nowhere. Defaults to none.
	onClick?: () => void;
	// Shows it in grey, for an anime that cannot be chosen yet. Defaults to false.
	disabled?: boolean;
};

// The widest a cover is drawn: two in a row on a phone, three on a tablet, five on a computer.
const COVER_SIZE: MediaSize = {
	default: 180,
	tablet: 240,
	desktop: 260,
};

// The cover, the title and what stands under it; the same whether the poster can be pressed or not.
const AnimePosterContent = ({
	anime,
	tag,
	text,
	hintCount,
	tags = [],
}: AnimePosterProps) => (
	<>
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
				{...tag}
				isPill
			/>
		</span>
		<Title
			text={getDisplayTitle(anime)}
			size="card"
			element="span"
		/>
		{text && <span className="body is-small anime-poster-text">{text}</span>}
		{hintCount !== undefined && <HintCount value={hintCount} />}
		{tags.map((item) => (
			<Tag
				key={item.value}
				{...item}
			/>
		))}
	</>
);

const AnimePoster = ({
	url,
	onClick,
	disabled = false,
	...content
}: AnimePosterProps) => {
	if (url || onClick) {
		return (
			<Interactive
				url={url}
				onClick={onClick}
				disabled={disabled}
				className="anime-poster"
			>
				<AnimePosterContent {...content} />
			</Interactive>
		);
	}

	return (
		<div className="anime-poster">
			<AnimePosterContent {...content} />
		</div>
	);
};

export default AnimePoster;

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import { getAnimeFacts, getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';

// The width of a cover in a row: small, so the list shows many anime at once.
const COVER_SIZE = 40;

/**
 * AnimeRow is one anime in a list to choose from, in the library or under the field that names an anime: its cover, its
 * title and facts, its labels (how far its hints are), and an arrow; pressing it opens the anime's page (a link) or
 * chooses the anime (a button). The row that Enter chooses stands out and shows the Enter key instead of the arrow.
 */
const AnimeRow = ({
	// The anime the row shows.
	anime,
	// The labels beside its title: under the facts on a phone, at the end of the row from a tablet.
	tags = [],
	// Whether Enter chooses this row. Defaults to false.
	isEnterTarget = false,
	// Where pressing the row goes, which makes it a link: in the library, the page of the anime's hints. Defaults to
	// none: the row is a button that calls onChoose.
	url,
	// Called with the anime when the row is pressed, under the field that names an anime. Defaults to none: the row is a
	// link to url.
	onChoose,
	// Whether it cannot be pressed, for whoever may only look. Defaults to false.
	disabled = false,
}) => (
	<li className={classNames('anime-row', isEnterTarget && 'is-enter-target')}>
		<Interactive
			url={url}
			disabled={disabled}
			onClick={onChoose ? () => onChoose(anime) : undefined}
		>
			<PhotoPlaceholder
				media={anime.picture ? { src: anime.picture } : undefined}
				ratio="2by3"
				size={COVER_SIZE}
			/>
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
			{isEnterTarget ? <Shortcut value="Enter" /> : <Icon name="chevron-right" />}
		</Interactive>
	</li>
);

export default AnimeRow;

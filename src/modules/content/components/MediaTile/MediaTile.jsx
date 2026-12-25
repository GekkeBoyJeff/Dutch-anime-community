import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';

/**
 * MediaTile is one photo of the media library: the picture with its file name, and where that helps what it belongs to.
 * "Inhoud › Media" opens it, and the window that chooses a photo for a page marks it.
 */
const MediaTile = ({
	// The photo.
	media,
	// Its file name.
	name,
	// The line under it: its event and when it was uploaded.
	sub,
	// Whether it is the photo that is chosen, with a line around it. Leave it out where a press opens the photo.
	isChosen,
	// Opens or chooses the photo.
	onClick,
}) => (
	<Interactive
		className="media-tile"
		ariaPressed={isChosen}
		onClick={onClick}
	>
		<Media
			{...media}
			ratio="4by3"
			size={{
				default: 180,
				tablet: 250,
				desktop: 300,
			}}
		/>
		<span className="body is-small media-tile-name">{name}</span>
		{sub && <span className="body is-caption media-tile-sub">{sub}</span>}
	</Interactive>
);

export default MediaTile;

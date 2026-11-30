// Avatar is a member's round photo. A member without one, or who keeps theirs hidden, shows Amelia, the DAC mascot, so
// every face of a member is a face, in the dashboard and on the site, and no page has to decide it. A ring in the colour
// of the surface around it keeps the edge clean on every background, also where avatars overlap.

import { classNames } from '@/lib/classNames';
import Media from '@/materials/basics/Media/Media';

// The face of a member without a photo of their own: Amelia. The member card shows her too.
export const AMELIA_PHOTO = '/media/amelia-portret.webp';

// The diameters an avatar comes in, in pixels: 24 in a dashboard row or table, 32 in a row of faces or a person
// chip, 40 in a list item or the user chip, 48 beside a name (who wrote a post), 64 on a profile.
export type AvatarSize = 24 | 32 | 40 | 48 | 64;

export type AvatarProps = {
	// The member's photo: in the dashboard their Discord photo, on the site the photo on their card. Defaults to none:
	// Amelia shows.
	src?: string;
	// What the photo shows, for screen readers. Usually empty, because the name stands next to it. Defaults to ''.
	alt?: string;
	// The diameter in pixels. Defaults to 40.
	size?: AvatarSize;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Avatar = ({
	src,
	alt = '',
	size = 40,
	className,
}: AvatarProps) => {
	return (
		<span className={classNames('avatar', `is-${size}`, className)}>
			<Media
				variant="plain"
				src={src || AMELIA_PHOTO}
				alt={alt}
				size={size}
				ratio="1by1"
				className="avatar-image"
			/>
		</span>
	);
};

export default Avatar;

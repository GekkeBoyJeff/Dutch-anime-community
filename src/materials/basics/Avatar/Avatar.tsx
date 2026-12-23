// Avatar is a member's round photo. Without a photo it shows the first letters of their name when it is given, and
// otherwise Amelia, the DAC mascot, so every member has a face in the dashboard and on the site, and no page has to
// decide it. A ring in the colour of the surface around it keeps the edge clean on every background, also where avatars
// overlap; a consumer that paints a card of its own colour under it sets that colour with --avatar-ring-color. A
// consumer sets the colour behind a drawn face, such as Amelia's, or behind the letters with --avatar-fill
// (not set, the tag colour), and the colour of the letters with --avatar-color (not set, the text colour).

import { classNames } from '@/lib/classNames';
import Media from '@/materials/basics/Media/Media';

// The face of a member without a photo of their own: Amelia. The member card shows her too.
export const AMELIA_PHOTO = '/media/amelia-portret.webp';

// The diameters an avatar comes in, in pixels: 24 in a dashboard row or table, 32 in a row of faces or a person
// chip, 40 in a list item or the user chip, 48 beside a name (who wrote a post), 64 on a profile.
export type AvatarSize = 24 | 32 | 40 | 48 | 64;

export type AvatarProps = {
	// The member's photo: in the dashboard their Discord photo, on the site the photo on their card. Defaults to none:
	// the letters of the name show, or Amelia without a name.
	src?: string;
	// The member's name, for the letters shown without a photo: 'Name Surname' shows "NS". Defaults to none.
	name?: string;
	// What the photo shows, for screen readers. Usually empty, because the name stands next to it. Defaults to ''.
	alt?: string;
	// The diameter in pixels. Defaults to 40.
	size?: AvatarSize;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The first letter of each word that starts with a capital, at most two: 'Lotte van Dijk' gives "LD". A name without
// capitals, such as a Discord name 'yuki_chan', gives its first letter: "Y". Exported for a text that names the letters
// an avatar shows, such as the hint under a partner's logo.
export const getInitials = (name: string): string => {
	const words = name.trim().split(/\s+/);
	let initials = '';

	for (const word of words) {
		const letter = word.charAt(0);

		if (letter !== letter.toLowerCase()) {
			initials += letter;
		}
	}

	if (!initials) {
		return name.trim().charAt(0).toUpperCase();
	}

	return initials.slice(0, 2);
};

const Avatar = ({
	src,
	name,
	alt = '',
	size = 40,
	className,
}: AvatarProps) => {
	// Without a photo, a name gives its letters and no name gives Amelia. The letters are hidden from screen readers: the
	// name they come from stands beside the avatar.
	return (
		<span className={classNames('avatar', `is-${size}`, className)}>
			{!src && name ? (
				<span
					className="avatar-letters"
					aria-hidden="true"
				>
					{getInitials(name)}
				</span>
			) : (
				<Media
					variant="plain"
					src={src || AMELIA_PHOTO}
					alt={alt}
					size={size}
					ratio="1by1"
					isInstant
				/>
			)}
		</span>
	);
};

export default Avatar;

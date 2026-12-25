import { classNames } from '@/lib/classNames';
import { buildResponsiveClasses, getBreakpointValues } from '@/lib/responsive';
import type { Responsive } from '@/lib/responsive';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';

// Which picture stands in for the photo: a TV on lilac for something online, Amelia (the DAC mascot) waving on lilac for
// something creative, and on the site Amelia in a pose of her own on a soft colour (dusk, clay, butter or sage), so an
// agenda of events without photos is not one picture over and over.
export type PhotoPlaceholderName = 'online' | 'creative' | 'dusk' | 'clay' | 'butter' | 'sage';

export type PhotoPlaceholderProps = {
	// The photo (see MediaProps), shown at the size and ratio below instead of the placeholder when it has an address.
	// Defaults to none: the placeholder shows.
	media?: MediaProps;
	// Which picture shows (see PhotoPlaceholderName). Without one only the grey frame shows.
	name?: PhotoPlaceholderName;
	// The frame's largest width per screen width, as on the Media it stands in for; the drawing of Amelia is loaded at
	// the width that fits it. Defaults to none: the drawing as it is.
	size?: MediaSize;
	// The frame's shape, as on Media: one for every screen width, or one per screen. Defaults to '16by10'.
	ratio?: Responsive<MediaRatio>;
};

// The drawing of Amelia for each name that has one; 'online' shows the TV icon instead.
const AMELIA_PICTURES: Record<PhotoPlaceholderName, string | undefined> = {
	online: undefined,
	creative: '/media/amelia-zwaait.webp',
	dusk: '/media/amelia-knuffel.webp',
	clay: '/media/amelia-portret.webp',
	butter: '/media/amelia-gluurt.webp',
	sage: '/media/amelia-zwaait.webp',
};

// Amelia stands 90% as high as the frame (PhotoPlaceholder.scss), and her drawing is square, so that is her width too.
const AMELIA_SHARE = 0.9;

// The width of the drawing of Amelia per screen width: 90% of the frame's height, which follows from its width and
// shape ('16by10' is 10/16 as high as it is wide).
const getAmeliaSize = (size: MediaSize, ratio: Responsive<MediaRatio>): MediaSize => {
	const sizes = getBreakpointValues(size, typeof size === 'number' ? size : size.default);
	const ratios = getBreakpointValues(ratio, '16by10');

	const getAmeliaWidth = (width: number, frameRatio: MediaRatio): number => {
		// Every ratio is two numbers around 'by', so both are there.
		const [ratioWidth, ratioHeight] = frameRatio.split('by').map(Number) as [number, number];

		return Math.round(((width * ratioHeight) / ratioWidth) * AMELIA_SHARE);
	};

	return {
		default: getAmeliaWidth(sizes.default, ratios.default),
		tablet: getAmeliaWidth(sizes.tablet, ratios.tablet),
		desktop: getAmeliaWidth(sizes.desktop, ratios.desktop),
	};
};

/**
 * PhotoPlaceholder is a photo, or what shows where it is missing: a TV on lilac for something online, Amelia (the DAC
 * mascot) on a soft colour otherwise. With a photo it draws that photo as a Media; without one it stands where the
 * Media would, so it has the same frame, takes the same size and ratio, and reads the same --media-radius and
 * --media-block-size: a consumer styles the photo and its placeholder in one rule. A consumer that wants Amelia smaller
 * sets --photo-placeholder-amelia-size (her height in the frame; not set, 90%).
 */
const PhotoPlaceholder = ({
	media,
	name,
	size,
	ratio = '16by10',
}: PhotoPlaceholderProps) => {
	// A photo an editor took out is stored without an address (Media draws nothing then): the placeholder shows.
	if (media?.src) {
		return (
			<Media
				{...media}
				size={size}
				ratio={ratio}
			/>
		);
	}

	const amelia = name ? AMELIA_PICTURES[name] : undefined;

	return (
		<div className={classNames('photo-placeholder', name && `is-${name}`)}>
			<div className={classNames('photo-placeholder-frame', buildResponsiveClasses('is', ratio))}>
				{name === 'online' && (
					<Icon name="tv" />
				)}
				{amelia && (
					<Media
						variant="plain"
						src={amelia}
						alt=""
						size={size && getAmeliaSize(size, ratio)}
						ratio="1by1"
					/>
				)}
			</div>
		</div>
	);
};

export default PhotoPlaceholder;

'use client';

// Logo is one organisation's logo, drawn as heavy as the logos beside it whatever its shape: a wide logo comes out lower
// and a round one smaller, so a row of logos looks even instead of the widest one shouting.

// 'use client' makes this component also run in the browser: it measures the shape of the picture once it has loaded.
import { classNames } from '@/lib/classNames';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';

export type LogoProps = {
	// The logo: its address, and for screen readers the organisation's name. Without an address nothing shows.
	media: MediaProps;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// Every logo covers the area of a square of --logo-size, so a logo twice as wide as high is √2 times as wide as that
// square and √2 times as low. Only the loaded picture knows its shape, so this sets the square root of its width divided
// by its height as --logo-width-factor, and Logo.scss multiplies the size with it. React calls this with the logo when
// it appears, and the function it returns when the logo goes.
const measureLogo = (logo: HTMLDivElement | null) => {
	const image = logo?.querySelector('img');

	if (!logo || !image) {
		return undefined;
	}

	const setWidthFactor = () => {
		if (image.naturalWidth > 0 && image.naturalHeight > 0) {
			logo.style.setProperty('--logo-width-factor', String(Math.sqrt(image.naturalWidth / image.naturalHeight)));
		}
	};

	// A picture from the browser's cache has loaded before React gets here, and fires no load event any more.
	if (image.complete) {
		setWidthFactor();
	}

	image.addEventListener('load', setWidthFactor);

	return () => image.removeEventListener('load', setWidthFactor);
};

const Logo = ({
	media,
	className,
}: LogoProps) => {
	if (!media.src) {
		return null;
	}

	return (
		<div
			ref={measureLogo}
			className={classNames('logo', className)}
		>
			<Media
				variant="plain"
				src={media.src}
				alt={media.alt}
				className="logo-image"
			/>
		</div>
	);
};

export default Logo;

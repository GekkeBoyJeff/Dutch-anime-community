import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';

// The banner as a picture's props, for a field that draws it itself (RichTextField's media). Media has no ratio of
// this picture's shape, 349 by 80: its class gives it that shape, and fit shows all of it.
export const MAIL_BANNER: MediaProps = {
	variant: 'plain',
	src: '/media/mail-banner.png',
	alt: 'Dutch Anime Community',
	size: 349,
	ratio: '3by1',
	mode: 'fit',
	className: 'mail-banner',
};

/**
 * MailBanner is the picture with DAC's leaves and name on yellow that mail-sync puts under every closing, at its size
 * in the mail or smaller where the space is narrower.
 */
const MailBanner = () => (
	<Media
		variant={MAIL_BANNER.variant}
		src={MAIL_BANNER.src}
		alt={MAIL_BANNER.alt}
		size={MAIL_BANNER.size}
		ratio={MAIL_BANNER.ratio}
		mode={MAIL_BANNER.mode}
		className={MAIL_BANNER.className}
	/>
);

export default MailBanner;

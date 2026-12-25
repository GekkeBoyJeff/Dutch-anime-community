import { classNames } from '@/lib/classNames';
import Media from '@/materials/basics/Media/Media';

/**
 * LetterMark is the rounded square that stands for something with a name, such as a con, beside its full name: its
 * logo, shown whole on white, or without one its short name ('DCC') in its colour.
 */
const LetterMark = ({
	value,
	tone,
	src,
	size = 40,
}) => (
	<span
		className={classNames('letter-mark', src ? 'is-logo' : `is-${tone}`, `is-${size}`)}
		// The full name stands beside it, so a screen reader would only read the name twice.
		aria-hidden="true"
	>
		{src && (
			<Media
				variant="plain"
				src={src}
				alt=""
				size={size}
				ratio="1by1"
				mode="fit"
				isInstant
			/>
		)}
		{!src && value}
	</span>
);

export default LetterMark;

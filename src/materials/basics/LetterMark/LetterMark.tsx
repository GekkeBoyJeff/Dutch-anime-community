import { classNames } from '@/lib/classNames';
import Media from '@/materials/basics/Media/Media';

// The widths a letter mark comes in, in pixels: 32 in a row of search results, 40 in a table row, 48 in a preview and a
// card of a list, 52 beside a text field, as high as that field, and 56 in a page's header.
export type LetterMarkSize = 32 | 40 | 48 | 52 | 56;

// The colours a letter mark comes in: the tints of the design system by name, in the order a choice of them shows. Its
// square takes the tint's dark shade, with light text on it.
export const LETTER_MARK_TONES = ['plum', 'purple', 'blue', 'teal', 'green', 'yellow', 'orange', 'red'] as const;

export type LetterMarkTone = (typeof LETTER_MARK_TONES)[number];

export type LetterMarkProps = {
	// The short name: 'DCC'. A longer one makes the square wider.
	value: string;
	// The colour of the square (see LETTER_MARK_TONES).
	tone: LetterMarkTone;
	// The address of its logo, which stands in place of the letters. Defaults to none: the letters show.
	src?: string;
	// The width and height in pixels. Defaults to 40.
	size?: LetterMarkSize;
};

/**
 * LetterMark is the rounded square that stands for something with a name, such as a con, beside its full name: its
 * logo, shown whole on white, or without one its short name ('DCC') in its colour.
 */
const LetterMark = ({
	value,
	tone,
	src,
	size = 40,
}: LetterMarkProps) => (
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

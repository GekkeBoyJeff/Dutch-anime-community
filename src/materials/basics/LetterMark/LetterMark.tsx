// LetterMark is the short name of something that has no picture, such as a con ('DCC'), in a rounded square of its
// colour beside its full name.

import { classNames } from '@/lib/classNames';

// The widths a letter mark comes in, in pixels: 32 in a row of search results, 40 in a table row, 48 in a preview and
// a page's header.
export type LetterMarkSize = 32 | 40 | 48;

// The colours a letter mark comes in: the tints of the design system by name, in the order a choice of them shows. Its
// square takes the tint's dark shade, with light text on it.
export const LETTER_MARK_TONES = ['plum', 'purple', 'blue', 'teal', 'green', 'yellow', 'orange', 'red'] as const;

export type LetterMarkTone = (typeof LETTER_MARK_TONES)[number];

export type LetterMarkProps = {
	// The short name: 'DCC'. A longer one makes the square wider.
	value: string;
	// The colour of the square (see LETTER_MARK_TONES).
	tone: LetterMarkTone;
	// The width and height in pixels. Defaults to 40.
	size?: LetterMarkSize;
};

const LetterMark = ({
	value,
	tone,
	size = 40,
}: LetterMarkProps) => (
	<span
		className={classNames('letter-mark', `is-${tone}`, `is-${size}`)}
		// The full name stands beside it, so a screen reader would only read the name twice.
		aria-hidden="true"
	>
		{value}
	</span>
);

export default LetterMark;

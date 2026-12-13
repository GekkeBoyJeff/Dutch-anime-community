// LetterMark is the short name of something that has no picture, such as a con ('DCC'), in a dark rounded square beside
// its full name.

import { classNames } from '@/lib/classNames';

// The widths a letter mark comes in, in pixels: 32 in a row of search results, 40 in a table row, 48 in a preview and
// a page's header.
export type LetterMarkSize = 32 | 40 | 48;

export type LetterMarkProps = {
	// The short name: 'DCC'. A longer one makes the square wider.
	value: string;
	// The width and height in pixels. Defaults to 40.
	size?: LetterMarkSize;
};

const LetterMark = ({
	value,
	size = 40,
}: LetterMarkProps) => (
	<span
		className={classNames('letter-mark', `is-${size}`)}
		// The full name stands beside it, so a screen reader would only read the name twice.
		aria-hidden="true"
	>
		{value}
	</span>
);

export default LetterMark;

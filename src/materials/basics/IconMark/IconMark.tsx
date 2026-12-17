// IconMark is one icon on a tint of its own, in a circle or a rounded square, beside or above the words it stands for,
// such as a fact in a row, a kind beside its name, or an empty space that waits for a choice. A consumer that puts the
// default tint on a surface of the same colour sets another with --icon-mark-background (not set, the tag colour).

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

// How large the mark is: 's' 30 pixels on a phone and 36 from the tablet width, beside a fact in a row; 'm' 40, beside
// a line of text; 'l' 48, beside a heading; 'xl' 64, above a large text in an empty space.
export type IconMarkSize = 's' | 'm' | 'l' | 'xl';

// The tints a mark comes in, each with the colour of the icon on it:
// default: the surface's tag colour, the icon in the colour of the text.
// muted: the tag colour, the icon in the grey of secondary text, for what is not there yet (an empty search).
// yellow: the yellow tint, the icon in the colour of the text, for what is chosen or counted.
// green: the green tint with its green icon, for what went well.
// orange: the orange tint with its orange icon, for what did not.
// red: the red tint with its red icon, for what removes something for good ("Verwijderen").
export const ICON_MARK_TONES = ['default', 'muted', 'yellow', 'green', 'orange', 'red'] as const;

export type IconMarkTone = (typeof ICON_MARK_TONES)[number];

// The outline of the tint: a circle, or a square with rounded corners.
export type IconMarkShape = 'circle' | 'square';

export type IconMarkProps = {
	// The icon on the tint.
	icon: IconName;
	// How large the mark is (see IconMarkSize). Defaults to 'm'.
	size?: IconMarkSize;
	// The tint and the icon's colour (see ICON_MARK_TONES). Defaults to 'default'.
	tone?: IconMarkTone;
	// The outline (see IconMarkShape). Defaults to 'circle'.
	shape?: IconMarkShape;
};

const IconMark = ({
	icon,
	size = 'm',
	tone = 'default',
	shape = 'circle',
}: IconMarkProps) => (
	<span className={classNames('icon-mark', `is-${size}`, `is-${tone}`, `is-${shape}`)}>
		<Icon name={icon} />
	</span>
);

export default IconMark;

// Tag is a small label for a fact, a kind or a status. Tags are labels, never buttons: they have no hover or focus. For
// something you can click, use Pill or Button.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

// How a tag looks:
// default: a fact such as a price, a tier or a date, or a kind ("Meetup") or rank ("Lid"), on the surface's tag colour.
// purple: a kind or rank that stands out, such as "Con" or "Stand-staff".
// butter: a kind that stands out beside a purple one, such as "Stand" beside "Events", or the topic "Partners".
// glass, dark: a tag on top of a photo, light or dark.
// good, yellow, red, expired: a status, with a dot, or with its icon in the dot's place: all in order (or live), a
// yellow warning (or something to check), a red warning or a ban, and something that is over or not open (also a
// draft).
// good-text: the green of good as words only, without a surface or a dot, at the end of a row or a heading: "Staff ziet
// dit" on what the staff reads.
// count: a small number, such as how many things wait behind a tab.
// ink: in the colour of the text, with the surface's colour on it: "Bot" beside a name in a chat.
export type TagTone =
	| 'default'
	| 'purple'
	| 'butter'
	| 'glass'
	| 'dark'
	| 'good'
	| 'good-text'
	| 'yellow'
	| 'red'
	| 'expired'
	| 'count'
	| 'ink';

// How large a tag is: default (30 high), or small (as high as its caption text, in capitals) beside a name.
export type TagSize = 'default' | 'small';

export type TagProps = {
	// The visible text: a word or two, never a sentence.
	value: string;
	// How the tag looks (see TagTone). Defaults to default.
	tone?: TagTone;
	// An icon before the text, such as an eye before "Alleen lezen". Defaults to none.
	icon?: IconName;
	// How large the tag is (see TagSize). Defaults to default.
	size?: TagSize;
	// Draws the tag as a lower, fully rounded pill: the status and kind pills in the dashboard's rows and the kind
	// above a post. Defaults to false.
	isPill?: boolean;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The tones that are a status, and so get a dot before the text when they have no icon.
const STATUS_TONES: TagTone[] = ['good', 'yellow', 'red', 'expired'];

const Tag = ({
	value,
	tone = 'default',
	icon,
	size = 'default',
	isPill = false,
	className,
}: TagProps) => {
	return (
		<span className={classNames('tag', `is-${tone}`, size !== 'default' && `is-${size}`, isPill && 'is-pill', className)}>
			{STATUS_TONES.includes(tone) && !icon && (
				<span
					className="tag-dot"
					aria-hidden="true"
				/>
			)}
			{icon && <Icon name={icon} />}
			{value}
		</span>
	);
};

export default Tag;

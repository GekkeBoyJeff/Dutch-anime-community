// Stamp is a round stamp, such as the badge of a con where a member's card was scanned: a short name in a circle with
// two rings in its colour, with what it stands for under it; the circle is dashed for a stamp that is still to come, and
// empty for a place where a stamp can come.

import { classNames } from '@/lib/classNames';
import type { LetterMarkTone } from '@/materials/basics/LetterMark/LetterMark';

// The stamp's size: 's' in a row of small stamps (46 px), 'm' in a card (78 px), 'l' on a page of its own (72 px on a
// phone, 112 px from the tablet up).
type StampSize = 's' | 'm' | 'l';

export type StampProps = {
	// The short name in the circle: 'DCC'. Leave it out for an empty circle, a place where a stamp can come. Defaults to
	// none.
	value?: string;
	// A short line in the circle under the name: 'Winter ’25', '2026', '21 nov', or '’25' on a small stamp. Defaults to
	// none.
	text?: string;
	// A word in the circle above the name: 'Volgende'. Defaults to none.
	label?: string;
	// What the stamp stands for, under the circle: 'DCC winter'. Defaults to none.
	title?: string;
	// One line under the title, usually when: '14 dec 2025'. Defaults to none.
	sub?: string;
	// The colour of the stamp, one of the colours of a letter mark, so a con's mark and its badges match: its rings and
	// name in the tint's dark shade, its inside in the light one; a stamp still to come takes it only for its dashed
	// ring. Defaults to none, for the empty circle.
	tone?: LetterMarkTone;
	// Draws the circle dashed and empty, for a stamp that is still to come. Defaults to false.
	isUpcoming?: boolean;
	// How large the stamp is (see StampSize). Defaults to 'l'.
	size?: StampSize;
};

const Stamp = ({
	value,
	text,
	label,
	title,
	sub,
	tone,
	isUpcoming = false,
	size = 'l',
}: StampProps) => (
	<div
		className={classNames(
			'stamp',
			`is-${size}`,
			tone && `is-${tone}`,
			isUpcoming && 'is-upcoming',
			!value && 'is-empty',
		)}
	>
		<span className="stamp-circle">
			{label && <span className="stamp-label">{label}</span>}
			{value && <span className="stamp-value">{value}</span>}
			{text && <span className="stamp-text">{text}</span>}
		</span>

		{(title || sub) && (
			<span className="stamp-caption">
				{title && <span className="stamp-title">{title}</span>}
				{sub && <span className="stamp-sub">{sub}</span>}
			</span>
		)}
	</div>
);

export default Stamp;

// Stamp is a round stamp, such as the badge of a con where a member's card was scanned: a short name in a circle, with
// what it stands for under it; the circle is dashed for a stamp that is still to come.
// A consumer can set --stamp-size on the stamp for another width of a large circle; not set, it is 6rem.

import { classNames } from '@/lib/classNames';

// The stamp's size: 's' in a row of small stamps, 'l' everywhere else.
type StampSize = 's' | 'l';

export type StampProps = {
	// The short name in the circle: 'DCC', or 'DCC’25' on a small stamp.
	value: string;
	// A short line in the circle under the name: 'Winter ’25', '2026' or '21 nov'. Defaults to none.
	text?: string;
	// A word in the circle above the name: 'Volgende'. Defaults to none.
	label?: string;
	// What the stamp stands for, under the circle: 'DCC winter'. Defaults to none.
	title?: string;
	// One line under the title, usually when: '14 dec 2025'. Defaults to none.
	sub?: string;
	// Draws the circle dashed and empty, for a stamp that is still to come. Defaults to false.
	isUpcoming?: boolean;
	// How large the stamp is: 's' in a row of small stamps with only the name in each, 'l' with the lines in and under
	// it. Defaults to 'l'.
	size?: StampSize;
};

const Stamp = ({
	value,
	text,
	label,
	title,
	sub,
	isUpcoming = false,
	size = 'l',
}: StampProps) => (
	<div className={classNames('stamp', `is-${size}`, isUpcoming && 'is-upcoming')}>
		<span className="stamp-circle">
			{label && <span className="stamp-label">{label}</span>}
			<span className="stamp-value">{value}</span>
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

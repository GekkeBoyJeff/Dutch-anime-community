import { classNames } from '@/lib/classNames';

/**
 * Stamp is a round stamp, such as the badge of a con where a member's card was scanned: a short name in a circle with
 * two rings in its colour, with what it stands for under it; the circle is dashed in grey for a stamp that is still to
 * come, and empty for a place where a stamp can come.
 */
const Stamp = ({
	value,
	text,
	label,
	title,
	sub,
	tone,
	isUpcoming = false,
	size = 'l',
}) => (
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

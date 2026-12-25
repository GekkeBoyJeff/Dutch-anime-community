import Progress from '@/materials/basics/Progress/Progress';

/**
 * CountBar is a count out of a total with a bar under it: a label beside "9 / 12", and the bar filled that far, as
 * for the spots taken of an event or the blocks of a con with enough people.
 *
 * The bar never runs past its end, and a total of 0 still draws an empty bar.
 */
const CountBar = ({
	label,
	value,
	max,
	ariaLabel,
}) => {
	return (
		<div className="count-bar">
			<p className="count-bar-count">
				<span className="body is-small">{label}</span>
				<span>
					<strong
						// A new count is a new element, so it enters with the tick in the stylesheet.
						key={value}
						className="count-bar-value"
					>
						{value}
					</strong>
					{` / ${max}`}
				</span>
			</p>
			<Progress
				value={Math.min(value, max)}
				max={Math.max(max, 1)}
				ariaLabel={ariaLabel}
			/>
		</div>
	);
};

export default CountBar;

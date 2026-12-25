import { classNames } from '@/lib/classNames';
import CountUp from '@/materials/basics/CountUp/CountUp';
import Progress from '@/materials/basics/Progress/Progress';

/**
 * NumberTile is one number that answers part of a page's question: at the top of an overview page ("Start", "Geld ›
 * Kosten") with a label above it, and a change in a pill or one line of context; without a label it is the small white
 * tile of a con day, where the context says what the number counts. Three or four stand in a row; alone in a Column, a
 * tile fills the column's height, so tiles side by side end level.
 *
 * There is no sparkline on purpose: a line without axes answers nothing. A value too long for the tile is cut off with
 * "…".
 */
const NumberTile = ({
	label,
	value,
	format,
	change,
	context,
	progress,
}) => (
	<section className={classNames('number-tile', label !== undefined && 'has-label')}>
		{label && <p className="number-tile-label">{label}</p>}
		<p className="number-tile-row">
			<span className="number-tile-value">
				{typeof value === 'number' ? (
					<CountUp
						value={value}
						format={format}
					/>
				) : value}
			</span>
			{change && (
				<span className={classNames('number-tile-change', `is-${change.tone ?? 'neutral'}`)}>{change.value}</span>
			)}
		</p>
		{context && <p className="number-tile-context">{context}</p>}
		{progress && <Progress {...progress} />}
	</section>
);

export default NumberTile;

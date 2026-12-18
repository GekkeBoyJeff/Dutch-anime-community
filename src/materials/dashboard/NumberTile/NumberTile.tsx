// NumberTile is one number that answers part of a page's question: at the top of an overview page ("Start", "Geld ›
// Kosten") with a label above it, and a change in a pill or one line of context; without a label it is the small white
// tile of a con day, where the context says what the number counts. Three or four stand in a row; alone in a Column, a
// tile fills the column's height, so tiles side by side end level.

import { classNames } from '@/lib/classNames';
import CountUp from '@/materials/basics/CountUp/CountUp';
import type { CountUpProps } from '@/materials/basics/CountUp/CountUp';
import Progress from '@/materials/basics/Progress/Progress';
import type { ProgressProps } from '@/materials/basics/Progress/Progress';

// Whether a change is good news, bad news or neither: green, red or quiet.
export type NumberTileTone = 'good' | 'bad' | 'neutral';

// How the number changed, in a pill beside it ("+86 deze maand").
export type NumberTileChange = {
	// The change as written ("+86 deze maand", "103%").
	value: string;
	// Whether it is good news, bad news or neither (see NumberTileTone). Defaults to 'neutral'.
	tone?: NumberTileTone;
};

export type NumberTileProps = {
	// What the number counts ("Leden"), above it. Defaults to none: the small white tile, which says it in `context`.
	label?: string;
	// The number, which counts up as CountUp does, written by `format`; or a text that is no single number ("4 van 6",
	// "za 12 dec").
	value: number | string;
	// Writes the number, such as formatEuros for cents (see CountUp). Defaults to a plain count.
	format?: CountUpProps['format'];
	// How the number changed, in a pill beside it. Defaults to none.
	change?: NumberTileChange;
	// One line under the number that says more ("Samen € 97,75"), or without a label what it counts ("kaarten
	// gescand"). Defaults to none.
	context?: string;
	// A bar under the context for how far along it is, such as the day of a con. Defaults to none.
	progress?: ProgressProps;
};

// There is no sparkline on purpose: a line without axes answers nothing. A value too long for the tile is cut off with
// "…".
const NumberTile = ({
	label,
	value,
	format,
	change,
	context,
	progress,
}: NumberTileProps) => (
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

// NumberTile is one number at the top of an overview page ("Start", "Geld › Kosten") that answers part of the page's
// question: a label, the number, and a change in a pill or one line of context. Three or four stand in a row; alone in
// a Column, a tile fills the column's height, so tiles side by side end level.

import { classNames } from '@/lib/classNames';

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
	// What the number counts ("Leden").
	label: string;
	// The number as written, with a euro sign and decimals where it is money ("4.512", "€ 1.320,00").
	value: string;
	// How the number changed, in a pill beside it. Defaults to none.
	change?: NumberTileChange;
	// One line under the number that says more ("Samen € 97,75"). Defaults to none.
	context?: string;
	// Extra classes on the root element.
	className?: string;
};

// There is no sparkline on purpose: a line without axes answers nothing. A value too long for the tile is cut off with
// "…".
const NumberTile = ({
	label,
	value,
	change,
	context,
	className,
}: NumberTileProps) => {
	return (
		<section className={classNames('number-tile', className)}>
			<p className="number-tile-label">{label}</p>
			<p className="number-tile-row">
				<span
					// A new value is a new element, so it enters with the tick in the stylesheet.
					key={value}
					className="number-tile-value"
				>
					{value}
				</span>
				{change && (
					<span className={classNames('number-tile-change', `is-${change.tone ?? 'neutral'}`)}>{change.value}</span>
				)}
			</p>
			{context && (
				<p className="number-tile-context">{context}</p>
			)}
		</section>
	);
};

export default NumberTile;

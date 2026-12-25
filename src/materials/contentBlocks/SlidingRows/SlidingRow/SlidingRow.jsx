import { classNames } from '@/lib/classNames';
import Content from '@/materials/basics/Content/Content';
import Logo from '@/materials/basics/Logo/Logo';

// Each pass of the row holds at least this many items, so a few short items still fill a wide screen without wide
// gaps between them.
const MIN_ITEMS_PER_TRACK = 6;

// One item: its logo, or its text.
const SlidingRowItem = ({
	// The item to show.
	item,
	// Whether a screen reader skips it: every copy after the first.
	isHidden,
}) => {
	return (
		<div
			className="sliding-row-item"
			aria-hidden={isHidden || undefined}
		>
			{item.media?.src ? (
				<Logo
					media={{
						src: item.media.src,
						alt: item.media.alt || item.value,
					}}
				/>
			) : (
				<Content
					element="span"
					value={item.value}
				/>
			)}
		</div>
	);
};

/**
 * SlidingRow is a row of logos or short texts that slides sideways without end, fading out at both ends. The motion
 * is pure CSS. It stops under the pointer, where the item under it grows and the rest fade; it stops when the
 * consumer's pause button says so; and it stands still for visitors who ask for reduced motion.
 */
const SlidingRow = ({
	items,
	direction = 'left',
	isPaused = false,
	className,
}) => {
	if (items.length === 0) {
		return null;
	}

	// The items repeat until one pass holds enough of them.
	const repeats = Math.ceil(MIN_ITEMS_PER_TRACK / items.length);
	const track = Array.from({ length: repeats }, () => items).flat();
	// A pass takes longer the more items it holds, so every row moves at the same pace. CSS cannot count the items in
	// every browser yet, so their number goes to SlidingRow.scss as --sliding-row-items, which works out the time of a
	// pass.
	const style = {
		'--sliding-row-items': track.length,
	};

	// The track is drawn twice, one copy right after the other, so the loop never shows a gap or a jump. Each copy is
	// at least as wide as the row on its own, so the pair covers the row. A screen reader hears every item once: the
	// repeats and the second copy are hidden from it.
	return (
		<div
			className={classNames(
				'sliding-row',
				direction === 'right' && 'is-right',
				isPaused && 'is-paused',
				className,
			)}
			style={style}
		>
			<div className="sliding-row-viewport">
				<div className="sliding-row-track">
					{track.map((item, index) => (
						<SlidingRowItem
							// The same item can be in the track more than once, and the track never changes order.
							key={index}
							item={item}
							isHidden={index >= items.length}
						/>
					))}
				</div>
				<div
					className="sliding-row-track"
					aria-hidden="true"
				>
					{track.map((item, index) => (
						<SlidingRowItem
							key={index}
							item={item}
							isHidden={false}
						/>
					))}
				</div>
			</div>
		</div>
	);
};

export default SlidingRow;

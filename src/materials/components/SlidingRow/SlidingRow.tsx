// SlidingRow is a row of logos or short texts that slides sideways without end, fading out at both ends. The motion
// is pure CSS. It stops under the pointer, where the item under it grows and the rest fade; it stops when the consumer's
// pause button says so; and it stands still for visitors who ask for reduced motion.

import type { CSSProperties } from 'react';

import { classNames } from '@/lib/classNames';
import Content from '@/materials/basics/Content/Content';
import Logo from '@/materials/basics/Logo/Logo';
import type { MediaProps } from '@/materials/basics/Media/Media';

// One item in the row.
export type SlidingItem = {
	// The text, or for a logo the name of whose logo it is. The text shows while there is no logo.
	value: string;
	// A logo shown instead of the text, as heavy as the logos beside it. Defaults to none: the text.
	media?: MediaProps;
};

export type SlidingRowProps = {
	// The items that scroll past, in order. They move at the same pace however many there are.
	items: SlidingItem[];
	// Which way the items move. Defaults to 'left'.
	direction?: 'left' | 'right';
	// Whether the row stands still. Something that moves by itself for longer than five seconds needs a way to stop it,
	// also without a mouse (WCAG 2.2.2), so the consumer shows a pause button and passes its state here. Defaults to
	// false.
	isPaused?: boolean;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

type SlidingRowItemProps = {
	// The item to show.
	item: SlidingItem;
	// Whether a screen reader skips it: every copy after the first.
	isHidden: boolean;
};

// Each pass of the row holds at least this many items, so a few short items still fill a wide screen without wide
// gaps between them.
const MIN_ITEMS_PER_TRACK = 6;

// One item: its logo, or its text.
const SlidingRowItem = ({
	item,
	isHidden,
}: SlidingRowItemProps) => {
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
					className="sliding-row-logo"
				/>
			) : (
				<Content
					element="span"
					className="sliding-row-label"
					value={item.value}
				/>
			)}
		</div>
	);
};

const SlidingRow = ({
	items,
	direction = 'left',
	isPaused = false,
	className,
}: SlidingRowProps) => {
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
	} as CSSProperties;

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

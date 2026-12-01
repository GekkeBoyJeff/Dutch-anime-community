// MarqueeTicker is a strip of short texts or logos that scrolls sideways without end, for announcements, highlights or
// the organisations behind them. The motion is pure CSS. It stops under the pointer, where the item under it grows and
// the rest fade; it stops when the consumer's pause button says so; and it stands still for visitors who ask for reduced
// motion.

import type { CSSProperties } from 'react';

import { classNames } from '@/lib/classNames';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Logo from '@/materials/basics/Logo/Logo';
import type { MediaProps } from '@/materials/basics/Media/Media';

// One item in the strip.
export type MarqueeItem = {
	// The text, or for a logo the name of whose logo it is. The text shows while there is no logo.
	value: string;
	// An optional icon before the text.
	icon?: IconName;
	// A logo shown instead of the text, as heavy as the logos beside it. Defaults to none: the text.
	media?: MediaProps;
};

export type MarqueeTickerProps = {
	// The items that scroll past, in order. They move at the same pace however many there are.
	items: MarqueeItem[];
	// Which way the items move. Defaults to 'left'.
	direction?: 'left' | 'right';
	// The look of the strip: a band of colour ('primary', 'dark', 'light'), or 'plain' on the section's own colour, with
	// large text and logos that fade out at both ends. Defaults to 'primary'.
	variant?: 'primary' | 'dark' | 'light' | 'plain';
	// Whether the strip stands still. Something that moves by itself for longer than five seconds needs a way to stop it,
	// also without a mouse (WCAG 2.2.2), so the consumer shows a pause button and passes its state here. Defaults to
	// false.
	isPaused?: boolean;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

type MarqueeTickerItemProps = {
	// The item to show.
	item: MarqueeItem;
	// Whether a screen reader skips it: every copy after the first.
	isHidden: boolean;
};

// Each pass of the strip holds at least this many items, so a few short items still fill a wide screen without wide
// gaps between them.
const MIN_ITEMS_PER_TRACK = 6;

// One item: its logo, or its text with an optional icon.
const MarqueeTickerItem = ({
	item,
	isHidden,
}: MarqueeTickerItemProps) => {
	return (
		<div
			className="marquee-ticker-item"
			aria-hidden={isHidden || undefined}
		>
			{item.media?.src ? (
				<Logo
					media={{
						src: item.media.src,
						alt: item.media.alt || item.value,
					}}
					className="marquee-ticker-logo"
				/>
			) : (
				<>
					{item.icon && <Icon name={item.icon} className="marquee-ticker-icon" />}
					<Content
						element="span"
						className="marquee-ticker-label"
						value={item.value}
					/>
				</>
			)}
		</div>
	);
};

const MarqueeTicker = ({
	items,
	direction = 'left',
	variant = 'primary',
	isPaused = false,
	className,
}: MarqueeTickerProps) => {
	if (items.length === 0) {
		return null;
	}

	// The items repeat until one pass holds enough of them.
	const repeats = Math.ceil(MIN_ITEMS_PER_TRACK / items.length);
	const track = Array.from({ length: repeats }, () => items).flat();
	// A pass takes longer the more items it holds, so every strip moves at the same pace. CSS cannot count the items in
	// every browser yet, so their number goes to MarqueeTicker.scss as --marquee-items, which works out the time of a pass.
	const style = {
		'--marquee-items': track.length,
	} as CSSProperties;

	// The track is drawn twice, one copy right after the other, so the loop never shows a gap or a jump. Each copy is
	// at least as wide as the strip on its own, so the pair covers the strip. A screen reader hears every item once: the
	// repeats and the second copy are hidden from it.
	return (
		<div
			className={classNames(
				'marquee-ticker',
				`is-${variant}`,
				direction === 'right' && 'is-right',
				isPaused && 'is-paused',
				className,
			)}
			style={style}
		>
			<div className="marquee-ticker-viewport">
				<div className="marquee-ticker-track">
					{track.map((item, index) => (
						<MarqueeTickerItem
							// The same item can be in the track more than once, and the track never changes order.
							key={index}
							item={item}
							isHidden={index >= items.length}
						/>
					))}
				</div>
				<div
					className="marquee-ticker-track"
					aria-hidden="true"
				>
					{track.map((item, index) => (
						<MarqueeTickerItem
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

export default MarqueeTicker;

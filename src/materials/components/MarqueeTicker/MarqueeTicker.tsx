// MarqueeTicker is a strip of short texts that scrolls sideways without end, for announcements or highlights. The motion
// is pure CSS; it pauses on hover and for visitors who ask for reduced motion.

import type { CSSProperties } from 'react';

import { classNames } from '@/lib/classNames';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

// One item in the strip.
export type MarqueeItem = {
	// The text.
	label: string;
	// An optional icon before the text.
	icon?: IconName;
};

export type MarqueeTickerProps = {
	// The items that scroll past, in order.
	items: MarqueeItem[];
	// Seconds for one full loop; lower is faster. Defaults to 30.
	speed?: number;
	// Which way the items move. Defaults to 'left'.
	direction?: 'left' | 'right';
	// The colour of the strip. Defaults to 'primary'.
	variant?: 'primary' | 'dark' | 'light';
	// The name a screen reader reads for the whole strip. Defaults to 'Scrolling announcements'.
	ariaLabel?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const MarqueeTicker = ({
	items,
	speed = 30,
	direction = 'left',
	variant = 'primary',
	ariaLabel = 'Scrolling announcements',
	className,
}: MarqueeTickerProps) => {
	const style = {
		'--marquee-speed': `${speed}s`,
		'--marquee-direction': direction === 'right' ? 'reverse' : 'normal',
	} as CSSProperties;

	// The items are rendered twice, one copy right after the other, so the loop never shows a gap or a jump. Each copy
	// is at least as wide as the strip on its own, so the pair covers the strip however few items there are. The second
	// copy is hidden from screen readers, so they hear every item once.
	return (
		<div
			className={classNames('marquee-ticker', `is-${variant}`, className)}
			style={style}
			aria-label={ariaLabel}
		>
			<div className="marquee-ticker-viewport">
				<div className="marquee-ticker-track">
					{items.map((item) => (
						<span className="marquee-ticker-item" key={item.label}>
							{item.icon && <Icon name={item.icon} className="marquee-ticker-icon" />}
							<Content
								element="span"
								className="marquee-ticker-label"
								value={item.label}
							/>
						</span>
					))}
				</div>
				<div className="marquee-ticker-track" aria-hidden="true">
					{items.map((item) => (
						<span className="marquee-ticker-item" key={item.label}>
							{item.icon && <Icon name={item.icon} className="marquee-ticker-icon" />}
							<Content
								element="span"
								className="marquee-ticker-label"
								value={item.label}
							/>
						</span>
					))}
				</div>
			</div>
		</div>
	);
};

export default MarqueeTicker;

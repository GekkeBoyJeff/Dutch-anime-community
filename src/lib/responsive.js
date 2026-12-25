// What: the function that turns a prop that can change with the screen width, such as a column's span or a photo's
// shape, into CSS classes, and the one that fills in every screen width.
// Why: Column, MemberCard, UserChip and Media all take such a prop, and their stylesheets read the classes in the same
// order as `bp()` in _tokens.scss, so every component writes them the same way.
// Use: className={buildResponsiveClasses('is', span)} with span = { tablet: 6, desktop: 4 } → 'is-6-tablet is-4-desktop'
//      const ratios = getBreakpointValues(ratio, '16by10'); ratios.tablet

import type { Responsive } from '@/types/shapes';

// The screen widths a responsive value can name, from the phone up.
export type Breakpoint = 'default' | 'tablet' | 'desktop';

// A responsive value with every screen width filled in.
export type BreakpointValues<Value> = Record<Breakpoint, Value>;

// Turns a responsive value into its CSS classes: ('is', 6) becomes 'is-6', and ('is', { default: 6, desktop: 4 })
// becomes 'is-6 is-4-desktop'.
export const buildResponsiveClasses = (prefix: string, value: Responsive<string | number> | undefined): string => {
	if (value === undefined) {
		return '';
	}

	if (typeof value !== 'object') {
		return `${prefix}-${value}`;
	}

	return Object.entries(value)
		.map(([breakpoint, item]) => (breakpoint === 'default' ? `${prefix}-${item}` : `${prefix}-${item}-${breakpoint}`))
		.join(' ');
};

// The value at every screen width, the way the classes read it: a width that is not set keeps the value of the narrower
// one. ({ default: '1by1', desktop: '16by9' }, '16by10') gives { default: '1by1', tablet: '1by1', desktop: '16by9' }.
// The phone falls back to `fallback` when the value does not name it.
export const getBreakpointValues = <Value extends string | number>(
	value: Responsive<Value>,
	fallback: Value,
): BreakpointValues<Value> => {
	if (typeof value !== 'object') {
		return {
			default: value,
			tablet: value,
			desktop: value,
		};
	}

	const phone = value.default ?? fallback;
	const tablet = value.tablet ?? phone;

	return {
		default: phone,
		tablet,
		desktop: value.desktop ?? tablet,
	};
};

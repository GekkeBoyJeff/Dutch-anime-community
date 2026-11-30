'use client';

// CountUp is a number that counts up from 0 to `value` once it scrolls into view, such as "4.500+ leden".

// 'use client' makes this component also run in the browser: it waits until it is on screen and counts in React state.

import { useEffect, useRef, useState } from 'react';

export type CountUpProps = {
	// The number to count up to.
	value: number;
	// Text before the number, e.g. '€'. Defaults to none.
	prefix?: string;
	// Text after the number, e.g. '+'. Defaults to none.
	suffix?: string;
	// How many decimals to show, 0 to 2. Defaults to 0.
	decimals?: number;
	// How long the count takes, in milliseconds. Defaults to 1800.
	duration?: number;
};

// Writes a number the Dutch way (1.250.000 and 4,8), with the prefix and suffix around it.
const formatValue = (value: number, decimals: number, prefix: string, suffix: string): string => {
	const number = value.toLocaleString('nl-NL', {
		minimumFractionDigits: decimals,
		maximumFractionDigits: decimals,
	});

	return `${prefix}${number}${suffix}`;
};

// Starts fast and slows down towards the end: t runs from 0 to 1, and so does the result.
const easeOutExpo = (t: number): number => {
	if (t >= 1) {
		return 1;
	}

	return 1 - Math.pow(2, -10 * t);
};

const CountUp = ({
	value,
	prefix = '',
	suffix = '',
	decimals = 0,
	duration = 1800,
}: CountUpProps) => {
	const ref = useRef<HTMLSpanElement | null>(null);
	// It starts at the final number on purpose: that is what the build writes into the page, so search engines and
	// visitors without JavaScript see the real number. Only the browser resets it to 0 to animate.
	const [display, setDisplay] = useState(() => formatValue(value, decimals, prefix, suffix));

	// useEffect runs only in the browser, after React has put the span on the page, so `window` and the span exist.
	useEffect(() => {
		const element = ref.current;
		const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		if (!element || isReducedMotion) {
			return;
		}

		setDisplay(formatValue(0, decimals, prefix, suffix));

		let frame = 0;

		const animate = () => {
			const start = performance.now();

			const tick = (now: number) => {
				const progress = Math.min((now - start) / duration, 1);
				const precision = 10 ** decimals;
				const current = Math.round(value * easeOutExpo(progress) * precision) / precision;

				setDisplay(formatValue(current, decimals, prefix, suffix));

				if (progress < 1) {
					frame = requestAnimationFrame(tick);
				}
			};

			frame = requestAnimationFrame(tick);
		};

		// Waits until 40% of the number is on screen, then counts once.
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry?.isIntersecting) {
					return;
				}

				observer.disconnect();
				animate();
			},
			{ threshold: 0.4 },
		);

		observer.observe(element);

		// React calls this cleanup when the component leaves the page or a prop changes, so no watcher or animation
		// keeps running for a number that is gone.
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
		};
	}, [value, decimals, prefix, suffix, duration]);

	return (
		<span
			ref={ref}
			className="count-up"
		>
			{display}
		</span>
	);
};

export default CountUp;

'use client';

// 'use client' makes this component also run in the browser: it waits until it is on screen and counts in React state.

import { useEffect, useRef, useState } from 'react';

import { formatCount } from '@/lib/formatCount';

export type CountUpProps = {
	// The number to count up to, whole: an amount in cents, a share in percents.
	value: number;
	// Writes the number, such as formatEuros for cents or formatPercent. Defaults to formatCount: "4.512".
	format?: (value: number) => string;
	// How long the count takes, in milliseconds. Defaults to 1200.
	duration?: number;
};

// Starts fast and slows down towards the end: t runs from 0 to 1, and so does the result.
const easeOutExpo = (t: number): number => {
	if (t >= 1) {
		return 1;
	}

	return 1 - Math.pow(2, -10 * t);
};

/**
 * CountUp is a number that stands by itself, such as the one in a NumberTile: it counts up from 0 once it scrolls into
 * view, and from the number it showed to the next one when it changes. The final number keeps its place from the start,
 * so nothing beside it moves. Without JavaScript, or when less motion is asked for, it shows the final number at once.
 */
const CountUp = ({
	value,
	format = formatCount,
	duration = 1200,
}: CountUpProps) => {
	const ref = useRef<HTMLSpanElement | null>(null);
	// It starts at the final number on purpose: that is what the build writes into the page, so search engines and
	// visitors without JavaScript see the real number. Only the browser resets it to count.
	const [shown, setShown] = useState(value);
	// Where the count starts: 0 the first time, then the number it counted to last.
	const startRef = useRef(0);

	// useEffect runs only in the browser, after React has put the span on the page, so `window` and the span exist.
	useEffect(() => {
		const element = ref.current;
		const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const start = startRef.current;

		if (!element || isReducedMotion || start === value) {
			setShown(value);
			return;
		}

		setShown(start);

		let frame = 0;

		const animate = () => {
			const startedAt = performance.now();

			const tick = (now: number) => {
				const progress = Math.min((now - startedAt) / duration, 1);

				setShown(Math.round(start + (value - start) * easeOutExpo(progress)));

				if (progress < 1) {
					frame = requestAnimationFrame(tick);
					return;
				}

				startRef.current = value;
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
	}, [value, duration]);

	return (
		<span
			ref={ref}
			className="count-up"
			data-value={format(value)}
		>
			<span className="count-up-number">{format(shown)}</span>
		</span>
	);
};

export default CountUp;

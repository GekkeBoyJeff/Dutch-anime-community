// ThankYou is the names of everyone who gave to DAC or helped, scattered around one big word. A dot before each name
// shows what they did: the metal of their supporter tier, or a ring for a helper. Higher tiers are written larger.

import type { CSSProperties } from 'react';

import { classNames } from '@/lib/classNames';
import Title from '@/materials/basics/Title/Title';
import type { MemberCardTier } from '@/materials/components/MemberCard/MemberCard';

// What someone did for DAC: gave (and so reached a supporter tier), or helped at the stand or a meetup.
export type ThankYouKind = MemberCardTier | 'helper';

// One name around the big word.
export type ThankYouPerson = {
	// The name as the member chose to show it.
	name: string;
	// Whether they gave (their tier) or helped (see ThankYouKind).
	kind: ThankYouKind;
};

// One line of the legend under the field: a kind and its name on screen.
export type ThankYouLegendItem = {
	// Which kind this line explains; its dot looks like the dots of that kind.
	kind: ThankYouKind;
	// The name: 'Kyoudai', or 'Helpt mee' for a helper.
	name: string;
};

export type ThankYouProps = {
	// A word above the field, the word from the menu: 'Supporters'.
	label?: string;
	// The big word in the middle: 'Thank you'.
	title: string;
	// Everyone who gave or helped and chose to show their name. Members turn their name on or off themselves, under
	// "Jij"; minors are always left out. Defaults to none.
	items?: ThankYouPerson[];
	// The legend under the field, what each dot means, from the highest tier down and then the helpers. Defaults to
	// none.
	legend?: ThankYouLegendItem[];
	// The line under the legend: who is on it, how many stay anonymous, and where you turn your own name on or off.
	note?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The three screen widths the names are laid out for, each with a typical width of the field at that screen width
// (in px), its height as a share of that width, and the font size (in px) of the big word and of the names of each
// kind, as the type steps set them at that width (_tokens.scss). The layout is worked out in those units and then turned into
// percentages, so it stretches with the field.
type FieldLayout = {
	width: number;
	ratio: number;
	titleSize: number;
	nameSizes: Record<ThankYouKind, number>;
};

// Where one name goes, as percentages of the field.
type Spot = {
	x: number;
	y: number;
};

// A rectangle in the field, in px from its top left corner.
type Box = {
	left: number;
	top: number;
	right: number;
	bottom: number;
};

const FIELDS: Record<'phone' | 'tablet' | 'desktop', FieldLayout> = {
	phone: {
		width: 342,
		ratio: 9 / 20,
		titleSize: 72,
		nameSizes: {
			kyoudai: 22,
			kaikei: 17,
			shatei: 17,
			helper: 17,
		},
	},
	tablet: {
		width: 746,
		ratio: 11 / 10,
		titleSize: 132,
		nameSizes: {
			kyoudai: 26,
			kaikei: 19,
			shatei: 19,
			helper: 19,
		},
	},
	desktop: {
		width: 1280,
		ratio: 2,
		titleSize: 184,
		nameSizes: {
			kyoudai: 40,
			kaikei: 26,
			shatei: 19,
			helper: 19,
		},
	},
};

// How often a name tries a new spot before it settles for one that touches another name.
const ATTEMPTS = 120;

// The space kept free around every name, in px.
const MARGIN = 8;

// A small random number generator that always gives the same row of numbers for the same seed, so the names land
// in the same spots on every build and every visit (mulberry32).
const createSeededRandom = (seed: number): (() => number) => {
	let state = seed;

	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let value = Math.imul(state ^ (state >>> 15), 1 | state);
		value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;

		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
};

// How much of two rectangles lies on top of each other, in square px; 0 when they do not touch.
const measureOverlap = (a: Box, b: Box): number => {
	const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
	const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);

	return width > 0 && height > 0 ? width * height : 0;
};

// Scatters the names over one field: each tries random spots until it touches neither the big word nor a name
// placed before it, and in a full field takes the spot where it covers the least. The largest names go first, while
// there is still room. The spots are seeded with the width of the field, so each screen width has its own layout that
// never changes.
const scatterNames = (people: ThankYouPerson[], field: FieldLayout, title: string): Spot[] => {
	const random = createSeededRandom(field.width);
	const height = field.width / field.ratio;
	// The big word, roughly: Geist light is about half as wide as it is high per letter.
	const titleWidth = title.length * field.titleSize * 0.5;
	const titleHeight = field.titleSize;
	const taken: Box[] = [
		{
			left: (field.width - titleWidth) / 2 - MARGIN,
			top: (height - titleHeight) / 2 - MARGIN,
			right: (field.width + titleWidth) / 2 + MARGIN,
			bottom: (height + titleHeight) / 2 + MARGIN,
		},
	];
	const spots: Spot[] = [];
	const order = people
		.map((person, index) => ({
			index,
			size: field.nameSizes[person.kind],
		}))
		.sort((a, b) => b.size - a.size);

	for (const { index, size } of order) {
		const person = people[index];

		if (!person) {
			continue;
		}

		// The name plus its dot and the space after the dot.
		const width = (person.name.length * 0.55 + 1) * size + MARGIN;
		const boxHeight = size * 1.2 + MARGIN;
		let best: Box | undefined;
		let bestOverlap = Infinity;

		for (let attempt = 0; attempt < ATTEMPTS && bestOverlap > 0; attempt += 1) {
			const left = random() * Math.max(field.width - width, 0);
			const top = random() * Math.max(height - boxHeight, 0);
			const box = {
				left,
				top,
				right: left + width,
				bottom: top + boxHeight,
			};
			const covered = taken.reduce((sum, other) => sum + measureOverlap(box, other), 0);

			if (covered < bestOverlap) {
				best = box;
				bestOverlap = covered;
			}
		}

		if (!best) {
			continue;
		}

		taken.push(best);
		spots[index] = {
			x: ((best.left + best.right) / 2 / field.width) * 100,
			y: ((best.top + best.bottom) / 2 / height) * 100,
		};
	}

	return spots;
};

// The position of one name at each width, as the custom properties the stylesheet reads.
const buildSpotStyle = (index: number, layouts: Record<keyof typeof FIELDS, Spot[]>): CSSProperties => {
	const style: Record<string, string> = {};

	for (const [width, spots] of Object.entries(layouts)) {
		const spot = spots[index];

		if (spot) {
			style[`--${width}-x`] = `${spot.x.toFixed(2)}%`;
			style[`--${width}-y`] = `${spot.y.toFixed(2)}%`;
		}
	}

	return style;
};

// The names fall in fixed spots per screen width, worked out from a seed, so the field looks the same on every visit
// and no name lands on the word or on another name while there is room.
const ThankYou = ({
	label,
	title,
	items = [],
	legend = [],
	note,
	className,
}: ThankYouProps) => {
	const layouts = {
		phone: scatterNames(items, FIELDS.phone, title),
		tablet: scatterNames(items, FIELDS.tablet, title),
		desktop: scatterNames(items, FIELDS.desktop, title),
	};

	return (
		<div className={classNames('thank-you', className)}>
			{label && (
				<p className="thank-you-label">{label}</p>
			)}

			<div className="thank-you-field">
				<Title
					value={title}
					size="jumbo"
					element="h2"
					className="thank-you-title"
				/>
				<ul className="thank-you-names">
					{items.map((person, index) => (
						<li
							// Two people may show the same name, and the list never changes order.
							key={index}
							className={classNames('thank-you-name', `is-${person.kind}`)}
							style={buildSpotStyle(index, layouts)}
						>
							<span
								className="thank-you-dot"
								aria-hidden="true"
							/>
							{person.name}
						</li>
					))}
				</ul>
			</div>

			<div className="thank-you-footer">
				<ul className="thank-you-legend">
					{legend.map((item) => (
						<li
							key={item.kind}
							className={classNames('thank-you-legend-item', `is-${item.kind}`)}
						>
							<span
								className="thank-you-dot"
								aria-hidden="true"
							/>
							{item.name}
						</li>
					))}
				</ul>
				{note && (
					<p className="thank-you-note">{note}</p>
				)}
			</div>
		</div>
	);
};

export default ThankYou;

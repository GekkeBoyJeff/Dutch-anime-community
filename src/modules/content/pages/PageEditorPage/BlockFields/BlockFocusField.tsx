import type { KeyboardEvent, PointerEvent } from 'react';

import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Field from '@/materials/forms/Field/Field';

type BlockFocusFieldProps = {
	// The name above the field.
	label: string;
	// The line under the field that helps to fill it in.
	hint?: string;
	// The photo the point is on; without a photo the field shows nothing.
	src: string;
	// The point as a CSS object-position, "50% 30%"; empty is the middle.
	value: string;
	// Whether the point is locked, for someone who may only read.
	disabled: boolean;
	// Called with the new point, as "50% 30%".
	onValueChange: (value: string) => void;
};

// How far an arrow key moves the point, in percent.
const FOCUS_STEP = 5;

// Where each arrow key moves the point: in percent to the right and down.
const FOCUS_MOVES: Record<string, [number, number]> = {
	ArrowLeft: [-FOCUS_STEP, 0],
	ArrowRight: [FOCUS_STEP, 0],
	ArrowUp: [0, -FOCUS_STEP],
	ArrowDown: [0, FOCUS_STEP],
};

// The point of a stored object-position ("50% 30%"), in percent from the left and from the top; the middle when it is
// empty.
const parseFocusPoint = (value: string): [number, number] => {
	const numbers = value.split(' ').map((part) => Number.parseFloat(part));
	const [x = 50, y = 50] = numbers.filter(Number.isFinite);

	return [x, y];
};

// A percentage between 0 and 100, rounded.
const clampPercent = (number: number): number => Math.round(Math.min(100, Math.max(0, number)));

/**
 * The point of a photo that stays in view when the site crops it: the photo with a dot on it. Drag or tap the dot to
 * where it must stay, or move it with the arrow keys. It is the photo's object-position on the site.
 */
const BlockFocusField = ({
	label,
	hint,
	src,
	value,
	disabled,
	onValueChange,
}: BlockFocusFieldProps) => {
	if (!src) {
		return null;
	}

	const [x, y] = parseFocusPoint(value);

	const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
		if (disabled || (event.type === 'pointermove' && event.buttons === 0)) {
			return;
		}

		const box = event.currentTarget.getBoundingClientRect();

		onValueChange(`${clampPercent(((event.clientX - box.left) / box.width) * 100)}% ${clampPercent(((event.clientY - box.top) / box.height) * 100)}%`);
	};

	const handleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
		const move = FOCUS_MOVES[event.key];

		if (!move) {
			return;
		}

		event.preventDefault();
		onValueChange(`${clampPercent(x + move[0])}% ${clampPercent(y + move[1])}%`);
	};
	return (
		<Field
			label={label}
			description={hint}
		>
			<div
				className="block-fields-focus"
				onPointerDown={handlePointer}
				onPointerMove={handlePointer}
			>
				<Media
					src={src}
					alt=""
					ratio="16by10"
					crop="50% 50%"
				/>
				<Interactive
					ariaLabel={`Wat in beeld blijft: ${x}% van links, ${y}% van boven. Verplaats met de pijltjes.`}
					disabled={disabled}
					onKeyDown={handleKey}
					// The place of the dot is the value itself; no class can know it.
					style={{
						insetInlineStart: `${x}%`,
						insetBlockStart: `${y}%`,
					}}
				/>
			</div>
		</Field>
	);
};

export default BlockFocusField;

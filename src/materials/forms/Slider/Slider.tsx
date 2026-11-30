'use client';

// Slider is a handle you drag along a track to pick a number, or two handles to pick a range (such as a price
// from–to). It works with the arrow, Page Up/Down, Home and End keys.

// 'use client' makes this component also run in the browser: Base UI's slider follows the pointer with React hooks,
// which Next.js allows only there.
import { Slider as BaseSlider } from '@base-ui/react/slider';
import type { Ref } from 'react';

import { classNames } from '@/lib/classNames';

export type SliderProps = {
	// The value, when the parent keeps the state: a number for one handle, two numbers for a range.
	value?: number | number[];
	// The value at the start, when the slider keeps its own state.
	defaultValue?: number | number[];
	// Called while dragging with the new value.
	onValueChange?: (value: number | number[]) => void;
	// Called once, when the user lets go of the handle or the key.
	onValueCommitted?: (value: number | number[]) => void;
	// The smallest value; defaults to 0.
	min?: number;
	// The largest value; defaults to 100.
	max?: number;
	// The values snap to multiples of this; defaults to 1.
	step?: number;
	// Blocks interaction and dims the control; defaults to false.
	disabled?: boolean;
	// The direction of the track; defaults to 'horizontal'.
	orientation?: 'horizontal' | 'vertical';
	// The key the value is submitted under in a form.
	name?: string;
	// Accessible name; a slider has none of its own, so pass this or aria-labelledby.
	ariaLabel?: string;
	// The id of a visible element that names the slider; use this or ariaLabel.
	'aria-labelledby'?: string;
	// Shows the current value beside the track; defaults to false.
	isValueShown?: boolean;
	// Extra classes on the root element.
	className?: string;
	// Ref to the root element. In React 19 a ref is a plain prop, so no forwardRef is needed.
	ref?: Ref<HTMLDivElement>;
};

// A range has one handle per number; a single value has one handle.
const countThumbs = (value: number | number[] | undefined, defaultValue: number | number[] | undefined) => {
	if (Array.isArray(value)) {
		return value.length;
	}
	if (Array.isArray(defaultValue)) {
		return defaultValue.length;
	}
	return 1;
};

const Slider = ({
	value,
	defaultValue,
	onValueChange,
	onValueCommitted,
	min = 0,
	max = 100,
	step = 1,
	disabled,
	orientation = 'horizontal',
	name,
	ariaLabel,
	'aria-labelledby': ariaLabelledBy,
	isValueShown = false,
	className,
	ref,
}: SliderProps) => {
	const thumbCount = countThumbs(value, defaultValue);

	return (
		<BaseSlider.Root
			ref={ref}
			className={classNames('slider', className)}
			value={value}
			defaultValue={defaultValue}
			onValueChange={onValueChange}
			onValueCommitted={onValueCommitted}
			min={min}
			max={max}
			step={step}
			disabled={disabled}
			orientation={orientation}
			name={name}
			aria-label={ariaLabel}
			aria-labelledby={ariaLabelledBy}
		>
			{isValueShown && <BaseSlider.Value className="slider-value" />}
			<BaseSlider.Control className="slider-control">
				<BaseSlider.Track className="slider-track">
					<BaseSlider.Indicator className="slider-indicator" />
					{Array.from({ length: thumbCount }, (_, index) => (
						<BaseSlider.Thumb
							key={index}
							className="slider-thumb"
							index={index}
						/>
					))}
				</BaseSlider.Track>
			</BaseSlider.Control>
		</BaseSlider.Root>
	);
};

export default Slider;

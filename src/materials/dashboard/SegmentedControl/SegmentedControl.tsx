// SegmentedControl is one track with a few choices, the chosen one white on it ("Alles 6 · Help mee 1 · Partners 1"). It
// is the dashboard's one control for filtering a list, for switching between days and for one choice out of a few, so
// such a choice always looks the same.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

// One choice in the control.
export type SegmentedControlItem<Value extends string> = {
	// What the parent knows the choice by ('all', 'help_mee', 'Zaterdag').
	value: Value;
	// The visible word ("Alles").
	label: string;
	// How many things the choice shows, after the word ("Alles 6"). Defaults to none: no count.
	count?: number;
	// A short line under the word, such as the amount a supporter tier starts at ("€ 5,00"). Defaults to none.
	sub?: string;
	// An icon before the word. Defaults to none.
	icon?: IconName;
};

export type SegmentedControlProps<Value extends string> = {
	// The choices, left to right.
	items: SegmentedControlItem<Value>[];
	// The value of the chosen item.
	value: Value;
	// The name a screen reader reads for the group ("Welke formulieren", "Dag").
	ariaLabel: string;
	// Called with the value of the item that was pressed.
	onValueChange: (value: Value) => void;
	// How big the control is (see SegmentedControlSize). Defaults to default.
	size?: SegmentedControlSize;
	// Locks every choice, for someone who may only look. Defaults to false.
	disabled?: boolean;
};

// How big the control is: default (a round track that scrolls sideways when it has no room) or compact (small type and
// square corners, the full width, and choices that go on to a second line instead of scrolling: for a narrow panel full
// of fields, such as the page editor's).
export type SegmentedControlSize = 'default' | 'compact';

const COUNT_FORMAT = new Intl.NumberFormat('nl-NL');

// Each choice is a toggle button (ariaPressed), so a screen reader hears which one is on. On a phone that has no room
// for all choices the track scrolls sideways.
const SegmentedControl = <Value extends string>({
	items,
	value,
	ariaLabel,
	onValueChange,
	size = 'default',
	disabled = false,
}: SegmentedControlProps<Value>) => {
	// The fill of the chosen choice is one marker that slides to the choice that is pressed, in a browser that can place
	// it on that choice (CSS anchor positioning); elsewhere the chosen choice paints its own fill. The compact size keeps
	// its own fill, because its choices wrap onto a second line, and so does a locked control, whose choice cannot
	// change: there the fill fades with its choice, as every choice does. The track is the marker's containing block, so
	// the marker finds the chosen choice of its own control, also with several controls on one page; it comes first, so
	// the choices are drawn over it.
	const hasMarker = size === 'default' && !disabled;

	return (
		<div
			className={classNames('segmented-control', size !== 'default' && `is-${size}`)}
			role="group"
			aria-label={ariaLabel}
		>
			{hasMarker && <span className="segmented-control-marker" />}
			{items.map((item) => {
				const isChosen = item.value === value;

				return (
					<Interactive
						key={item.value}
						ariaPressed={isChosen}
						disabled={disabled}
						onClick={() => onValueChange(item.value)}
					>
						{item.icon && <Icon name={item.icon} />}
						{item.label}
						{typeof item.count === 'number' && (
							<span
								// A new count is a new element, so it enters with the tick in the stylesheet.
								key={item.count}
								className="segmented-control-count"
							>
								{COUNT_FORMAT.format(item.count)}
							</span>
						)}
						{item.sub && <span className="segmented-control-sub">{item.sub}</span>}
					</Interactive>
				);
			})}
		</div>
	);
};

export default SegmentedControl;

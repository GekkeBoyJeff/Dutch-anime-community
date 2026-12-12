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
	return (
		<div
			className={classNames('segmented-control', size !== 'default' && `is-${size}`)}
			role="group"
			aria-label={ariaLabel}
		>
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
							<span className="segmented-control-count">{COUNT_FORMAT.format(item.count)}</span>
						)}
					</Interactive>
				);
			})}
		</div>
	);
};

export default SegmentedControl;

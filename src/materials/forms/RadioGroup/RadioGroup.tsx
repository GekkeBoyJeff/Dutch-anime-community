'use client';

// RadioGroup is a set of choices of which exactly one can be chosen, such as a time slot or the kind of event. The
// group is one stop for the Tab key and the arrow keys move between choices. Each choice is a label with the dot in it,
// so the whole row or card can be clicked.

// 'use client' makes this component also run in the browser: Base UI's radio group and useHaptics use React hooks,
// which Next.js allows only there.
import { Radio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { SelectOption } from '@/materials/forms/Select/Select';

// How the choices look:
// default: a dot with its label beside it.
// card: an option card, one choice from a few with a line under it ("Zondag 14:00 – 16:00", "Eén blok"). The whole
// card can be tapped. With `columns` the cards stand side by side, with the dot in the corner and an optional icon on
// top, as when choosing what kind of event to make.
// box: a row of boxes of equal width with only the choice's words in them and no dot, the chosen one in ink with light
// text: a score from 1 to 5 or 10, or two answers such as Ja and Nee. Below the tablet width at most five stand in a
// row, so ten scores wrap into two rows of five.
// list: the rows of one list with a line between them, each with a line under its label ("Die van DAC", "Mijn eigen"):
// from the tablet up in one box with the dot first and the chosen row filled, below it flat with the dot at the end, as
// a phone's settings.
export type RadioGroupVariant = 'default' | 'card' | 'box' | 'list';

// One choice in the group.
export type RadioGroupOption = SelectOption & {
	// The text beside the dot (may contain HTML).
	label: string;
	// A line under the label. Defaults to none.
	description?: string;
	// An icon above the title of a card, for a choice between kinds (online, meetup, con). Defaults to none.
	icon?: IconName;
};

export type RadioGroupProps = {
	// The choices to show.
	items: RadioGroupOption[];
	// The value of the chosen option; an empty string when none is chosen yet.
	value: string;
	// Called with the newly chosen value.
	onValueChange: (value: string) => void;
	// Lays plain choices out in a row instead of a column; defaults to false.
	isHorizontal?: boolean;
	// The look of every choice (see RadioGroupVariant); defaults to default.
	variant?: RadioGroupVariant;
	// Puts cards side by side, this many per row from a tablet up; on a phone three stand under each other and four two by
	// two. Defaults to one card per row.
	columns?: 2 | 3 | 4;
	// Disables every choice in the group; defaults to false.
	disabled?: boolean;
	// Accessible name for the group; use this or aria-labelledby. The group needs one of the two.
	ariaLabel?: string;
	// The id of a visible heading that names the group; use this or ariaLabel.
	'aria-labelledby'?: string;
	// Extra classes on the root element.
	className?: string;
};

// How many of the twelve grid columns one card spans, per number of cards in a row. On a phone three or four cards side
// by side leave a word of the label less room than it needs beside the dot in the corner, so there they wrap.
const COLUMN_SPAN = {
	2: 6,
	3: {
		default: 12,
		tablet: 4,
	},
	4: {
		default: 6,
		tablet: 3,
	},
} as const;

const RadioGroup = ({
	items,
	value,
	onValueChange,
	isHorizontal = false,
	variant = 'default',
	columns,
	disabled,
	ariaLabel,
	'aria-labelledby': ariaLabelledBy,
	className,
}: RadioGroupProps) => {
	// playHaptic() gives a short vibration on a phone, the same feedback every control gives when it is used.
	const { playHaptic } = useHaptics();

	// A radio group has no name of its own; without one a screen reader announces just "radio group".
	if (process.env.NODE_ENV !== 'production' && !ariaLabel && !ariaLabelledBy) {
		console.warn('RadioGroup: provide an accessible name via ariaLabel or aria-labelledby.');
	}

	const handleValueChange = (next: unknown) => {
		playHaptic();
		onValueChange(String(next));
	};

	const renderOption = (option: RadioGroupOption) => (
		<label
			key={option.value}
			className={classNames('radio-field', `is-${variant}`)}
		>
			<Radio.Root
				value={option.value}
				disabled={option.disabled}
				className="radio"
			/>
			{variant === 'card' && option.icon && (
				<Icon name={option.icon} />
			)}
			<span className="radio-text">
				<Content
					element="span"
					value={option.label}
				/>
				{option.description && (
					<span className="radio-description">{option.description}</span>
				)}
			</span>
		</label>
	);

	return (
		<BaseRadioGroup
			className={classNames('radio-group', `is-${variant}`, isHorizontal && 'is-horizontal', columns && 'is-grid', className)}
			value={value}
			onValueChange={handleValueChange}
			disabled={disabled}
			aria-label={ariaLabel}
			aria-labelledby={ariaLabelledBy}
		>
			{columns && (
				<Columns>
					{items.map((option) => (
						<Column
							key={option.value}
							span={COLUMN_SPAN[columns]}
						>
							{renderOption(option)}
						</Column>
					))}
				</Columns>
			)}
			{!columns && items.map(renderOption)}
		</BaseRadioGroup>
	);
};

export default RadioGroup;

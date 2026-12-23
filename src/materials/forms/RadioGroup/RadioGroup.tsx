'use client';

// RadioGroup is a set of choices of which exactly one can be chosen, such as a time slot or the kind of event. The
// group is one stop for the Tab key and the arrow keys move between choices. Each choice is a label with the dot in it,
// so the whole row or card can be clicked.

// 'use client' makes this component also run in the browser: Base UI's radio group and useHaptics use React hooks,
// which Next.js allows only there.
import { Radio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import type { CSSProperties } from 'react';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import LetterMark from '@/materials/basics/LetterMark/LetterMark';
import type { LetterMarkProps } from '@/materials/basics/LetterMark/LetterMark';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';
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
// face: round pictures with the choice's word under each, at most four in a row, the chosen one in a dark ring with a
// check: whose face or which drawing it is. Their groups stand side by side, and all shrink together with little room.
// tile: an icon over its word, four in a row, the chosen one in a dark ring: which icon stands before something.
export type RadioGroupVariant = 'default' | 'card' | 'box' | 'list' | 'face' | 'tile';

// One choice in the group.
export type RadioGroupOption = SelectOption & {
	// The text beside the dot (may contain HTML).
	label: string;
	// A line under the label. Defaults to none.
	description?: string;
	// The icon of a tile, or above the title of a card, for a choice between kinds (online, meetup, con); beside cards
	// with a picture it stands in the place of one, for a picture still to choose. Defaults to none.
	icon?: IconName;
	// A picture before the text of a card, such as the one an event gets, or the picture of a face. Defaults to none.
	media?: MediaProps;
	// A small heading above a face where a new group starts ("Discord", "Amelia"); a line parts it from the group before
	// it. Defaults to none.
	heading?: string;
	// The logo or the letters of a con before the text of a card. Defaults to none.
	letterMark?: LetterMarkProps;
	// What is wrong with the choice, in red in the place of its description, such as a file that is no photo. Defaults to
	// none.
	error?: string;
};

// On which side of its text the dot of a card stands: before it, or at the end of the card, where a logo comes first.
export type RadioDotPosition = 'start' | 'end';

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
	// On which side of its text the dot of a card stands (see RadioDotPosition). Defaults to start.
	dotPosition?: RadioDotPosition;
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

// How many faces stand in a row at most.
const FACES_PER_ROW = 4;

// Faces that stand together, under the heading of the first.
type FaceGroup = {
	heading?: string;
	items: RadioGroupOption[];
};

// The faces in their groups: a heading starts a new one.
const groupFaces = (items: RadioGroupOption[]): FaceGroup[] => {
	const groups: FaceGroup[] = [];

	for (const option of items) {
		const group = groups.at(-1);

		if (group && !option.heading) {
			group.items.push(option);
		} else {
			groups.push({
				heading: option.heading,
				items: [option],
			});
		}
	}

	return groups;
};

const RadioGroup = ({
	items,
	value,
	onValueChange,
	isHorizontal = false,
	variant = 'default',
	columns,
	dotPosition = 'start',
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

	// Beside a card with a picture, the others keep the place of one, so their texts line up.
	const hasMedia = variant === 'card' && items.some((option) => option.media);

	const renderFace = (option: RadioGroupOption) => (
		<label
			key={option.value}
			className="radio-field is-face"
		>
			<span className="radio-face">
				{option.media && (
					<Media
						alt=""
						variant="plain"
						ratio="1by1"
						size={80}
						{...option.media}
					/>
				)}
				<Radio.Root
					value={option.value}
					disabled={option.disabled}
					className="radio"
				>
					<Icon name="check" />
				</Radio.Root>
			</span>
			<span className="radio-word">{option.label}</span>
		</label>
	);

	const renderOption = (option: RadioGroupOption) => (
		<label
			key={option.value}
			className={classNames(
				'radio-field',
				`is-${variant}`,
				dotPosition === 'end' && 'is-dot-end',
				option.icon && !option.media && 'has-icon',
			)}
		>
			<Radio.Root
				value={option.value}
				disabled={option.disabled}
				className="radio"
			/>
			{hasMedia && (
				<span className="radio-media">
					{option.media && (
						<Media
							alt=""
							ratio="16by10"
							{...option.media}
						/>
					)}
					{!option.media && option.icon && <Icon name={option.icon} />}
				</span>
			)}
			{variant === 'card' && !hasMedia && option.icon && (
				<Icon name={option.icon} />
			)}
			{variant === 'tile' && option.icon && (
				<IconMark
					icon={option.icon}
					shape="square"
				/>
			)}
			{option.letterMark && <LetterMark {...option.letterMark} />}
			<span className="radio-text">
				<Content
					element="span"
					value={option.label}
				/>
				{option.error && (
					<span
						className="radio-error"
						role="alert"
					>
						{option.error}
					</span>
				)}
				{!option.error && option.description && (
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
			{variant === 'face' && groupFaces(items).map((group) => (
				<div
					key={group.heading}
					className="radio-faces"
					style={{ '--radio-faces': Math.min(group.items.length, FACES_PER_ROW) } as CSSProperties}
				>
					{group.heading && <span className="radio-heading">{group.heading}</span>}
					{group.items.map(renderFace)}
				</div>
			))}
			{!columns && variant !== 'face' && items.map(renderOption)}
		</BaseRadioGroup>
	);
};

export default RadioGroup;

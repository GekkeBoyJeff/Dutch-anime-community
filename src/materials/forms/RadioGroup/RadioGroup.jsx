'use client';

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
import IconMark from '@/materials/basics/IconMark/IconMark';
import LetterMark from '@/materials/basics/LetterMark/LetterMark';
import Media from '@/materials/basics/Media/Media';

// How many of the twelve grid columns one card spans, per number of cards in a row. On a phone three cards side by side
// leave a word of the label less room than it needs beside the dot in the corner, so there they wrap.
const COLUMN_SPAN = {
	2: 6,
	3: { tablet: 4 },
};

// How many faces stand in a row at most.
const FACES_PER_ROW = 4;

// The faces in their groups: a heading starts a new one. Each group is faces that stand together, under the heading of
// the first.
const groupFaces = (items) => {
	const groups = [];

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

/**
 * RadioGroup is a set of choices of which exactly one can be chosen, such as a time slot or the kind of event. The
 * group is one stop for the Tab key and the arrow keys move between choices. Each choice is a label with the dot in it,
 * so the whole row or card can be clicked.
 */
const RadioGroup = ({
	items,
	value,
	onValueChange,
	variant = 'default',
	columns,
	controlPosition = 'start',
	ariaLabel,
	'aria-labelledby': ariaLabelledBy,
}) => {
	// playHaptic() gives a short vibration on a phone, the same feedback every control gives when it is used.
	const { playHaptic } = useHaptics();

	// A radio group has no name of its own; without one a screen reader announces just "radio group".
	if (process.env.NODE_ENV !== 'production' && !ariaLabel && !ariaLabelledBy) {
		console.warn('RadioGroup: provide an accessible name via ariaLabel or aria-labelledby.');
	}

	const handleValueChange = (next) => {
		playHaptic();
		onValueChange(String(next));
	};

	// Beside a card with a picture, the others keep the place of one, so their texts line up.
	const hasMedia = variant === 'card' && items.some((option) => option.media);

	const renderFace = (option) => (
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

	const renderOption = (option) => (
		<label
			key={option.value}
			className={classNames(
				'radio-field',
				`is-${variant}`,
				controlPosition === 'end' && 'is-control-end',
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
			className={classNames('radio-group', `is-${variant}`, columns && 'is-grid')}
			value={value}
			onValueChange={handleValueChange}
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
					style={{ '--radio-faces': Math.min(group.items.length, FACES_PER_ROW) }}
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

// HintTile is one of an anime's three hints: its number, its kind with the kind's icon, and the words to draw. Closed,
// it shows only its number on stripes, so the audience cannot read it from the screen.

import type { AnimeHint } from '@/data/pictionary/animeHints';
import { classNames } from '@/lib/classNames';
import { HINT_KINDS } from '@/lib/pictionary/hintShape';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

// Where a hint is shown: 'choice' among the three to pick from, 'current' large as the hint drawn now, 'extra' beside
// it as one to draw as well, and 'row' as a compact row beside the canvas when the player draws on the screen.
type HintTileVariant = 'choice' | 'current' | 'extra' | 'row';

export type HintTileProps = {
	// The hint, or null while the hints are closed or hidden.
	hint: AnimeHint | null;
	// Its place among the three, from 1.
	number: number;
	// Where the hint is shown: among the three to pick from, as the hint drawn now, beside it, or as a row by the canvas.
	variant: HintTileVariant;
	// Whether the player picked it: a check and a dark rim. Defaults to false.
	isChosen?: boolean;
	// For a choice: called when it is tapped. Defaults to none.
	onSelect?: () => void;
	// For an extra: the button that draws it as well ("Teken erbij"). Defaults to none.
	action?: ButtonProps;
	// For an extra that was drawn before: the word beside it ("Getekend"). Defaults to none.
	status?: string;
};

// The size of the hint's words in each variant: small in the tiles to choose from, which stand two or three side by side,
// large on the hint drawn now.
const TITLE_SIZES: Record<HintTileVariant, 2 | 3 | 4> = {
	choice: 4,
	current: 2,
	extra: 3,
	row: 3,
};

const HintTileContent = ({
	hint,
	number,
	variant,
	isChosen = false,
	action,
	status,
}: HintTileProps) => (
	<>
		<span className="hint-tile-kind">
			<span className="hint-tile-number">{number}</span>
			<Icon name={hint ? HINT_KINDS[hint.kind].icon : 'eye-off'} />
			{(variant === 'choice' || variant === 'current') && hint && (
				<span className="hint-tile-check">
					{isChosen && <Icon name="check" />}
				</span>
			)}
		</span>
		{hint ? (
			<span className="hint-tile-text">
				<span className="body is-small hint-tile-label">{HINT_KINDS[hint.kind].label}</span>
				<Title
					text={hint.text}
					size={TITLE_SIZES[variant]}
					element="span"
				/>
			</span>
		) : (
			<span className="hint-tile-lines">
				<Skeleton />
				<Skeleton width="55%" />
			</span>
		)}
		{hint && action && variant !== 'row' && (
			<Button
				variant="secondary"
				icon="plus"
				iconPosition="start"
				className="hint-tile-add is-hidden"
				{...action}
			/>
		)}
		{hint && action && (
			<Button
				variant="secondary"
				icon="plus"
				ariaLabel={action.value}
				className={classNames('hint-tile-add-icon', variant !== 'row' && 'is-hidden')}
				onClick={action.onClick}
			/>
		)}
		{hint && status && (
			<Tag
				value={status}
				icon="check"
				tone="good"
				isPill
			/>
		)}
	</>
);

const HintTile = ({
	onSelect,
	...props
}: HintTileProps) => {
	const className = classNames('hint-tile', `is-${props.variant}`, props.isChosen && 'is-chosen', !props.hint && 'is-closed');

	if (onSelect && props.hint) {
		return (
			<Interactive
				className={className}
				ariaPressed={props.isChosen}
				onClick={onSelect}
			>
				<HintTileContent {...props} />
			</Interactive>
		);
	}

	return (
		<div className={className}>
			<HintTileContent {...props} />
		</div>
	);
};

export default HintTile;

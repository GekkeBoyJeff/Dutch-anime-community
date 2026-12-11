// HintTile is one of an anime's three hints: its number, a picture of what to draw, and the words. Closed, it shows only
// its number on stripes, so the audience cannot read it from the screen. The hint drawn now also shows more pictures
// from the anime's wiki, to browse when its own picture is not clear.

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import HintPictures from '@/materials/dashboard/pictionary/HintPictures/HintPictures';

// One hint: what to draw, with the picture to draw it from (buildHints.ts makes them).
export type PictionaryHint = {
	// What to draw, in Dutch: "Een volleybal", "Kakashi's masker".
	text: string;
	// The same in English, for the image searches: "A volleyball".
	search: string;
	// The picture from Danbooru, the wiki or the library, the character's portrait, or the cover, with what it shows as alt.
	media: MediaProps;
};

// Where a hint is shown: 'choice' among the three to pick from, 'current' large as the hint drawn now, 'extra' beside
// it as one to draw as well, and 'row' as a compact row beside the canvas when the player draws on the screen.
type HintTileVariant = 'choice' | 'current' | 'extra' | 'row';

export type HintTileProps = {
	// The hint, or null while the hints are closed or hidden.
	hint: PictionaryHint | null;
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
	// More pictures of the hint from the anime's wiki, to browse with ‹ › after its own. Defaults to none: only its own.
	pictures?: string[];
};

// The widest a picture is drawn in each variant.
const PICTURE_SIZES: Record<HintTileVariant, MediaSize> = {
	choice: {
		default: 149,
		tablet: 241,
	},
	current: {
		default: 326,
		tablet: 730,
		desktop: 710,
	},
	extra: {
		default: 64,
		desktop: 150,
	},
	row: 80,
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
	pictures = [],
}: HintTileProps) => (
	<>
		<span className="hint-tile-picture">
			<span className="hint-tile-number">{number}</span>
			{hint ? (
				<HintPictures
					key={hint.search}
					items={[hint.media.src, ...pictures.filter((url) => url !== hint.media.src)]}
					alt={hint.media.alt ?? hint.text}
					size={PICTURE_SIZES[variant]}
				/>
			) : <Icon name="eye-off" />}
			{(variant === 'choice' || variant === 'current') && hint && (
				<span className="hint-tile-check">
					{isChosen && <Icon name="check" />}
				</span>
			)}
		</span>
		{hint ? (
			<Title
				text={hint.text}
				size={TITLE_SIZES[variant]}
				element="span"
			/>
		) : (
			<span className="hint-tile-lines">
				<Skeleton />
				<Skeleton width="55%" />
			</span>
		)}
		{hint && action && variant !== 'row' && (
			<Button
				variant="secondary"
				size="small"
				icon="plus"
				iconPosition="start"
				className="hint-tile-add is-hidden"
				{...action}
			/>
		)}
		{hint && action && (
			<Button
				variant="secondary"
				size="small"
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

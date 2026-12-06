import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

import type { PictionaryHint } from './buildHints';
import { HINT_ICONS } from './hintIcons';
import WikiPictures from './WikiPictures';

// One of an anime's three hints: its number, a line drawing or a picture of what to draw, and the words. Closed, it
// shows only its number on stripes, so the audience cannot read it from the screen. The hint drawn now also shows real
// pictures from the anime's wiki, to browse when the drawing is not clear.

// Where a hint is shown: 'choice' among the three to pick from, 'current' large as the hint drawn now, 'extra' beside
// it as one to draw as well, and 'row' as a compact row beside the canvas when the player draws on the screen.
type HintTileVariant = 'choice' | 'current' | 'extra' | 'row';

export type HintTileProps = {
	// The hint, or null while the hints are closed or hidden.
	hint: PictionaryHint | null;
	// Its place among the three, from 1.
	number: number;
	variant: HintTileVariant;
	// Whether the player picked it: a check and a dark rim. Defaults to false.
	isChosen?: boolean;
	// For a choice: called when it is tapped. Defaults to none.
	onSelect?: () => void;
	// For an extra: the button that draws it as well ("Teken erbij"). Defaults to none.
	action?: ButtonProps;
	// For an extra that was drawn before: the word beside it ("Getekend"). Defaults to none.
	status?: string;
	// Real pictures of the hint, from the anime's wiki, shown instead of its drawing with ‹ › to browse. Defaults to
	// none: the drawing.
	pictures?: string[];
};

// The widest a picture is drawn in each variant.
const PICTURE_SIZES: Record<HintTileVariant, MediaSize> = {
	choice: {
		default: 104,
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

type HintPictureProps = {
	hint: PictionaryHint | null;
	variant: HintTileVariant;
};

const HintPicture = ({
	hint,
	variant,
}: HintPictureProps) => {
	if (!hint) {
		return <Icon name="eye-off" />;
	}

	// A portrait is upright and a hint's frame is wide: the whole portrait shows, so no face is cut to its eyes.
	if (hint.media) {
		return (
			<Media
				{...hint.media}
				size={PICTURE_SIZES[variant]}
				mode="fit"
			/>
		);
	}

	if (!hint.icon) {
		return null;
	}

	const HintIcon = HINT_ICONS[hint.icon];

	return (
		<HintIcon
			className="hint-tile-icon"
			aria-hidden
		/>
	);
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
			{hint && pictures.length > 0 ? (
				<WikiPictures
					key={hint.search}
					items={pictures}
					alt={hint.text}
					size={PICTURE_SIZES[variant]}
				/>
			) : (
				<HintPicture
					hint={hint}
					variant={variant}
				/>
			)}
			{(variant === 'choice' || variant === 'current') && hint && (
				<span className="hint-tile-check">
					{isChosen && <Icon name="check" />}
				</span>
			)}
		</span>
		{hint ? (
			<Title
				text={hint.text}
				size={variant === 'current' ? 2 : 3}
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
				className={classNames('hint-tile-add-round', variant !== 'row' && 'is-hidden')}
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

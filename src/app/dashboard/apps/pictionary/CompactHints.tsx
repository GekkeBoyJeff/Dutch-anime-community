import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';

import type { PictionaryHint } from './buildHints';

// The hints over the canvas on a tablet or a phone, where there is no room for tiles: the hint drawn now as a card with
// its picture and words, and the others below it as small buttons to draw as well, a drawn one with a check. Hidden,
// the card shows only its number on stripes and the others stay away, so the audience cannot read them.

export type CompactHintsProps = {
	hints: PictionaryHint[];
	// The places of the hints drawn so far, the one drawn now last.
	drawnHints: number[];
	// Whether the words and pictures show; false while the hints are hidden.
	isShown: boolean;
	// Draws a hint as well.
	onDrawAlso: (hintIndex: number) => void;
	// The buttons beside the card: the eye that hides the hints, more pictures on Google.
	children?: ReactNode;
};

// The width of the picture on the card, and on a small button.
const CARD_PICTURE_SIZE = 48;
const BUTTON_PICTURE_SIZE = 24;

const CompactHints = ({
	hints,
	drawnHints,
	isShown,
	onDrawAlso,
	children,
}: CompactHintsProps) => {
	const currentIndex = drawnHints.at(-1);
	const current = currentIndex === undefined ? undefined : hints[currentIndex];
	const others = hints.flatMap((hint, index) => (index === currentIndex ? [] : [{
		hint,
		index,
		isDrawn: drawnHints.includes(index),
	}]));

	return (
		<div className="compact-hints">
			<div className="compact-hints-row">
				{current && currentIndex !== undefined && (
					<div className={classNames('compact-hints-current', !isShown && 'is-closed')}>
						<span className="compact-hints-number">{currentIndex + 1}</span>
						{isShown && (
							<Media
								src={current.media.src}
								alt=""
								ratio="1by1"
								size={CARD_PICTURE_SIZE}
							/>
						)}
						{isShown && <span className="body is-small compact-hints-text">{current.text}</span>}
					</div>
				)}
				{!current && <p className="body is-small compact-hints-own">Je tekent iets wat je zelf kent</p>}
				<div className="compact-hints-actions">
					{children}
				</div>
			</div>
			{isShown && others.length > 0 && (
				<div className="compact-hints-others">
					<span className="body is-small compact-hints-label">Erbij tekenen</span>
					{others.map(({ hint, index, isDrawn }) => (isDrawn ? (
						<span
							key={hint.text}
							className="compact-hints-other is-drawn"
							aria-label={`Getekend: ${hint.text}`}
						>
							<span className="compact-hints-number">{index + 1}</span>
							<Media
								src={hint.media.src}
								alt=""
								ratio="1by1"
								size={BUTTON_PICTURE_SIZE}
							/>
							<Icon name="check" />
						</span>
					) : (
						<Interactive
							key={hint.text}
							className="compact-hints-other"
							ariaLabel={`Teken erbij: ${hint.text}`}
							onClick={() => onDrawAlso(index)}
						>
							<span className="compact-hints-number">{index + 1}</span>
							<Media
								src={hint.media.src}
								alt=""
								ratio="1by1"
								size={BUTTON_PICTURE_SIZE}
							/>
							<Icon name="plus" />
						</Interactive>
					)))}
				</div>
			)}
		</div>
	);
};

export default CompactHints;

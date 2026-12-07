import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';

import type { PictionaryHint } from './buildHints';

// The hints as one row of chips over the canvas on a tablet or a phone, where there is no room for tiles, each with a
// small picture; the row slides sideways when they do not fit, so the canvas keeps its height. The hint drawn now is
// dark, one drawn before has a check, the others a + to draw as well. Hidden, only their numbers show.

export type HintChipsProps = {
	hints: PictionaryHint[];
	// The places of the hints drawn so far, the one drawn now last.
	drawnHints: number[];
	// Whether the words show; false while the hints are hidden.
	isShown: boolean;
	// Draws a hint as well.
	onDrawAlso: (hintIndex: number) => void;
};

// The width of the picture in a chip.
const PICTURE_SIZE = 28;

const HintChips = ({
	hints,
	drawnHints,
	isShown,
	onDrawAlso,
}: HintChipsProps) => {
	const currentHint = drawnHints.at(-1);

	return (
		<div className="hint-chips">
			{hints.map((hint, index) => {
				const isCurrent = index === currentHint;
				const isDrawn = drawnHints.includes(index) && !isCurrent;

				if (!isShown) {
					return (
						<span
							key={hint.text}
							className="hint-chips-chip is-closed"
						>
							<span className="hint-chips-number">{index + 1}</span>
						</span>
					);
				}

				if (isCurrent || isDrawn) {
					return (
						<span
							key={hint.text}
							className={classNames('hint-chips-chip', isCurrent && 'is-current')}
						>
							<span className="hint-chips-number">{index + 1}</span>
							<Media
								src={hint.media.src}
								ratio="1by1"
								size={PICTURE_SIZE}
							/>
							{hint.text}
							{isDrawn && <Icon name="check" />}
						</span>
					);
				}

				return (
					<Interactive
						key={hint.text}
						onClick={() => onDrawAlso(index)}
					>
						<span className="hint-chips-number">{index + 1}</span>
						<Media
							src={hint.media.src}
							ratio="1by1"
							size={PICTURE_SIZE}
						/>
						{hint.text}
						<Icon name="plus" />
					</Interactive>
				);
			})}
		</div>
	);
};

export default HintChips;

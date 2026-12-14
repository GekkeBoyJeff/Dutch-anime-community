// CompactHints is the hints over the canvas on a tablet or a phone, in the little room there is: the hint drawn now as
// a card with its kind and words, beside the button to hide the hints, and the others below it as small buttons with
// their kind's icon to draw as well, a drawn one with a check. Hidden, the card shows only its number on stripes and the
// others stay away, so the audience cannot read them.

import type { AnimeHint } from '@/data/pictionary/animeHints';
import { classNames } from '@/lib/classNames';
import { HINT_KINDS } from '@/lib/pictionary/hintShape';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

export type CompactHintsProps = {
	// The hints, each a kind and its words.
	hints: AnimeHint[];
	// The places of the hints drawn so far, the one drawn now last.
	drawnHints: number[];
	// Whether the kinds and words show; false while the hints are hidden.
	isShowingHints: boolean;
	// Hides every hint at once, or shows them again.
	onHintsToggle: () => void;
	// Draws a hint as well.
	onDrawAlso: (hintIndex: number) => void;
};

type CompactHintsOthersProps = {
	// The hints, each a kind and its words.
	hints: AnimeHint[];
	// The places of the hints drawn so far, the one drawn now last.
	drawnHints: number[];
	// The place of the hint drawn now, or undefined while the player draws something they know themselves.
	currentHintIndex: number | undefined;
	// Draws a hint as well.
	onDrawAlso: (hintIndex: number) => void;
};

// The hints beside the one drawn now, as small buttons to draw as well; one drawn before has a check instead.
const CompactHintsOthers = ({
	hints,
	drawnHints,
	currentHintIndex,
	onDrawAlso,
}: CompactHintsOthersProps) => (
	<div className="compact-hints-others">
		<span className="body is-small compact-hints-label">Erbij tekenen</span>
		{hints.map((hint, index) => {
			if (index === currentHintIndex) {
				return null;
			}

			if (drawnHints.includes(index)) {
				return (
					<span
						key={hint.text}
						className="compact-hints-drawn"
					>
						<span className="compact-hints-number">{index + 1}</span>
						<Icon name={HINT_KINDS[hint.kind].icon} />
						<Icon name="check" />
						<VisuallyHidden value={`Getekend: ${hint.text}`} />
					</span>
				);
			}

			return (
				<Interactive
					key={hint.text}
					ariaLabel={`Teken erbij: ${hint.text}`}
					onClick={() => onDrawAlso(index)}
				>
					<span className="compact-hints-number">{index + 1}</span>
					<Icon name={HINT_KINDS[hint.kind].icon} />
					<Icon name="plus" />
				</Interactive>
			);
		})}
	</div>
);

const CompactHints = ({
	hints,
	drawnHints,
	isShowingHints,
	onHintsToggle,
	onDrawAlso,
}: CompactHintsProps) => {
	const currentHintIndex = drawnHints.at(-1);
	const current = currentHintIndex === undefined ? undefined : hints[currentHintIndex];

	return (
		<div className="compact-hints">
			<div className="compact-hints-row">
				{current && currentHintIndex !== undefined && (
					<div className={classNames('compact-hints-current', !isShowingHints && 'is-closed')}>
						<span className="compact-hints-number">{currentHintIndex + 1}</span>
						{isShowingHints && <Icon name={HINT_KINDS[current.kind].icon} />}
						{isShowingHints && (
							<span className="compact-hints-text">
								<span className="body is-small compact-hints-kind">{HINT_KINDS[current.kind].label}</span>
								<span className="body is-small compact-hints-words">{current.text}</span>
							</span>
						)}
					</div>
				)}
				{!current && <p className="body is-small compact-hints-own">Je tekent iets wat je zelf kent</p>}
				<div className="compact-hints-actions">
					<Button
						variant="secondary"
						icon={isShowingHints ? 'eye-off' : 'eye'}
						ariaLabel={isShowingHints ? 'Verberg de hints' : 'Toon de hints'}
						onClick={onHintsToggle}
					/>
				</div>
			</div>
			{isShowingHints && hints.length > 1 && (
				<CompactHintsOthers
					hints={hints}
					drawnHints={drawnHints}
					currentHintIndex={currentHintIndex}
					onDrawAlso={onDrawAlso}
				/>
			)}
		</div>
	);
};

export default CompactHints;

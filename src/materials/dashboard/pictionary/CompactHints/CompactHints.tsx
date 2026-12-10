import { classNames } from '@/lib/classNames';
import type { PictionaryHint } from '@/lib/pictionary/buildHints';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// The hints over the canvas on a tablet or a phone, where there is no room for tiles: the hint drawn now as a card with
// its picture and words, beside the buttons to more pictures on Google and to hide the hints, and the others below it
// as small buttons to draw as well, a drawn one with a check. Hidden, the card shows only its number on stripes and the
// others stay away, so the audience cannot read them.

export type CompactHintsProps = {
	// The hints, each with a picture.
	hints: PictionaryHint[];
	// The places of the hints drawn so far, the one drawn now last.
	drawnHints: number[];
	// Whether the words and pictures show; false while the hints are hidden.
	isShowingHints: boolean;
	// Google Images for the hint drawn now, or null while there is none or the hints are hidden.
	url: string | null;
	// Hides every hint at once, or shows them again.
	onHintsToggle: () => void;
	// Draws a hint as well.
	onDrawAlso: (hintIndex: number) => void;
};

// The width of the picture on the card, and on a small button.
const CARD_PICTURE_SIZE = 48;
const BUTTON_PICTURE_SIZE = 24;

const CompactHints = ({
	hints,
	drawnHints,
	isShowingHints,
	url,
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
						{isShowingHints && (
							<Media
								src={current.media.src}
								alt=""
								ratio="1by1"
								size={CARD_PICTURE_SIZE}
							/>
						)}
						{isShowingHints && <span className="body is-small compact-hints-text">{current.text}</span>}
					</div>
				)}
				{!current && <p className="body is-small compact-hints-own">Je tekent iets wat je zelf kent</p>}
				<div className="compact-hints-actions">
					{url && (
						<Button
							variant="secondary"
							size="small"
							icon="search"
							ariaLabel="Meer plaatjes op Google"
							url={url}
							target="_blank"
						/>
					)}
					<Button
						variant="secondary"
						size="small"
						icon={isShowingHints ? 'eye-off' : 'eye'}
						ariaLabel={isShowingHints ? 'Verberg de hints' : 'Toon de hints'}
						onClick={onHintsToggle}
					/>
				</div>
			</div>
			{isShowingHints && hints.length > 1 && (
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
									<Media
										src={hint.media.src}
										alt=""
										ratio="1by1"
										size={BUTTON_PICTURE_SIZE}
									/>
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
								<Media
									src={hint.media.src}
									alt=""
									ratio="1by1"
									size={BUTTON_PICTURE_SIZE}
								/>
								<Icon name="plus" />
							</Interactive>
						);
					})}
				</div>
			)}
		</div>
	);
};

export default CompactHints;

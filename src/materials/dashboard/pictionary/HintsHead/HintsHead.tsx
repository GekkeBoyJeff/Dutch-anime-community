// HintsHead is the head above the hints, at the start of a round and during it: what the hints are for, with the button
// that hides every hint at once and shows them again, so the audience cannot read them from the screen.

import Button from '@/materials/basics/Button/Button';

export type HintsHeadProps = {
	// The words before the button: "Je tekent", "Kies de hint die je tekent".
	value: string;
	// Whether the hints show now.
	isShowingHints: boolean;
	// Hides every hint at once, or shows them again.
	onHintsToggle: () => void;
};

const HintsHead = ({
	value,
	isShowingHints,
	onHintsToggle,
}: HintsHeadProps) => (
	<div className="hints-head">
		<p className="body is-small hints-head-value">{value}</p>
		<Button
			variant="secondary"
			size="small"
			value={isShowingHints ? 'Verberg' : 'Toon hints'}
			icon={isShowingHints ? 'eye-off' : 'eye'}
			iconPosition="start"
			onClick={onHintsToggle}
		/>
	</div>
);

export default HintsHead;

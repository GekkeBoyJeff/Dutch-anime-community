import Button from '@/materials/basics/Button/Button';

// The head above the hints, at the start of a round and during it: what the hints are for, with the button that hides
// every hint at once and shows them again, so the audience cannot read them from the screen.

export type HintsHeadProps = {
	// The words before the button: "Je tekent", "Kies de hint die je tekent".
	value: string;
	// Whether the hints show now.
	areHintsShown: boolean;
	onToggle: () => void;
};

const HintsHead = ({
	value,
	areHintsShown,
	onToggle,
}: HintsHeadProps) => (
	<div className="hints-head">
		<p className="body is-small hints-head-value">{value}</p>
		<Button
			variant="secondary"
			size="small"
			value={areHintsShown ? 'Verberg' : 'Toon hints'}
			icon={areHintsShown ? 'eye-off' : 'eye'}
			iconPosition="start"
			onClick={onToggle}
		/>
	</div>
);

export default HintsHead;

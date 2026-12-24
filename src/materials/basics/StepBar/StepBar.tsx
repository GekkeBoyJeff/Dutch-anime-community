import { classNames } from '@/lib/classNames';

export type StepBarProps = {
	// How many steps are filled: the one on screen counts too.
	value: number;
	// How many steps there are.
	count: number;
};

/**
 * StepBar is a bar in as many parts as a task has steps, the steps done so far filled: how far you are, at a glance.
 * The words beside it ("Stap 2 van 7", "Nog 2 stappen") say the same, so a screen reader skips the bar. For a task
 * whose steps stand there by name, use Steps; for one without steps, such as an upload, Progress.
 */
const StepBar = ({
	value,
	count,
}: StepBarProps) => (
	<div
		className="step-bar"
		aria-hidden="true"
	>
		{Array.from({ length: count }, (_, index) => (
			<span
				key={index}
				className={classNames('step-bar-part', index < value && 'is-done')}
			/>
		))}
	</div>
);

export default StepBar;

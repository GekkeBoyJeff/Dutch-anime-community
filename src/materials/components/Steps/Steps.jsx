import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// One step of the row.
export type StepsItem = {
	// The step's name, e.g. "Bestand" or "Pagina 2".
	value: string;
	// Whether the task skips this step, so it is neither done nor still to come. Defaults to false.
	isSkipped?: boolean;
};

export type StepsProps = {
	// The steps in order.
	items: StepsItem[];
	// The index (from 0) of the step you are on; the steps before it that are not skipped are done. Defaults to none,
	// before the first step.
	current?: number;
	// What these steps are, read out by a screen reader, e.g. "Stappen van het uploaden".
	ariaLabel: string;
};

/**
 * Steps is a row that shows where you are in a task of a few steps: the step you are on stands out, the steps before
 * it have a check, and a step the task skips is struck through. The steps are not links; the task itself moves you on.
 */
const Steps = ({
	items,
	current,
	ariaLabel,
}: StepsProps) => {
	return (
		<ol
			className="steps"
			aria-label={ariaLabel}
		>
			{items.map((item, index) => {
				const isDone = current !== undefined && index < current && !item.isSkipped;
				const isCurrent = index === current;

				// aria-current="step" makes a screen reader say which step you are on, not only the look; a skipped step is
				// said in words, not only struck through.
				return (
					<li
						key={item.value}
						className={classNames('steps-step', isDone && 'is-done', isCurrent && 'is-current', item.isSkipped && 'is-skipped')}
						aria-current={isCurrent ? 'step' : undefined}
					>
						{isDone && <Icon name="check" />}
						{item.value}
						{item.isSkipped && <VisuallyHidden value=" (overgeslagen)" />}
					</li>
				);
			})}
		</ol>
	);
};

export default Steps;

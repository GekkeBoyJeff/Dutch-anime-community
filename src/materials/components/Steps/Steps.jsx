import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

/**
 * Steps is a row that shows where you are in a task of a few steps: the step you are on stands out, the steps before
 * it have a check, and a step the task skips is struck through. The steps are not links; the task itself moves you on.
 */
const Steps = ({
	items,
	current,
	ariaLabel,
}) => {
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

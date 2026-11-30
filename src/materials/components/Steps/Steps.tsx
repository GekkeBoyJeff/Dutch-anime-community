// Steps is a row that shows where you are in a task of a few steps: the current step is underlined and the steps before
// it have a check. The steps are not links; the task itself moves you on.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';

export type StepsProps = {
	// The steps in order, e.g. "Bestand", "Controle", "Opgeslagen". Each gets a number.
	items: string[];
	// The index (from 0) of the step you are on. The steps before it are done.
	current: number;
	// What these steps are, read out by a screen reader, e.g. "Stappen van het uploaden".
	ariaLabel: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Steps = ({
	items,
	current,
	ariaLabel,
	className,
}: StepsProps) => {
	return (
		<ol
			className={classNames('steps', className)}
			aria-label={ariaLabel}
		>
			{items.map((label, index) => {
				const isDone = index < current;
				const isCurrent = index === current;

				// aria-current="step" makes a screen reader say which step you are on, not only the underline.
				return (
					<li
						key={label}
						className={classNames('steps-step', isDone && 'is-done', isCurrent && 'is-current')}
						aria-current={isCurrent ? 'step' : undefined}
					>
						{isDone && <Icon name="check" />}
						{index + 1} · {label}
					</li>
				);
			})}
		</ol>
	);
};

export default Steps;

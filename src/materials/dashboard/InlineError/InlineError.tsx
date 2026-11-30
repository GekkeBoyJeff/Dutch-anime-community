// InlineError is a failed load, shown small and in place where the data should have been, with a way to try again. It
// never covers the page, so the rest of the page keeps working.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

export type InlineErrorProps = {
	// What did not load and what that means
	// ("Ruilen en voorstellen zijn niet geladen. De aantallen kunnen te laag zijn.").
	text: string;
	// Called by the retry. Without it there is no retry.
	onRetry?: () => void;
	// Extra classes on the root element.
	className?: string;
};

const InlineError = ({
	text,
	onRetry,
	className,
}: InlineErrorProps) => {
	return (
		<div
			className={classNames('inline-error', className)}
			// role="alert" makes a screen reader read the error out as soon as it appears.
			role="alert"
		>
			<Icon name="warning" />
			<p className="inline-error-text">{text}</p>
			{onRetry && (
				<Interactive
					className="inline-error-retry"
					onClick={onRetry}
				>
					Opnieuw proberen
				</Interactive>
			)}
		</div>
	);
};

export default InlineError;

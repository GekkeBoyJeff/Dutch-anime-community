import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

export type InlineErrorProps = {
	// What did not load and what that means
	// ("Ruilen en voorstellen zijn niet geladen. De aantallen kunnen te laag zijn.").
	text: string;
	// Called by the retry. Without it there is no retry.
	onRetry?: () => void;
};

/**
 * InlineError is a failed load, shown small and in place where the data should have been, with a way to try again. It
 * never covers the page, so the rest of the page keeps working.
 */
const InlineError = ({
	text,
	onRetry,
}: InlineErrorProps) => {
	return (
		<div
			className="inline-error"
			// role="alert" makes a screen reader read the error out as soon as it appears.
			role="alert"
		>
			<Icon name="warning" />
			<p className="inline-error-text">{text}</p>
			{onRetry && (
				<Interactive
					value="Opnieuw proberen"
					onClick={onRetry}
				/>
			)}
		</div>
	);
};

export default InlineError;

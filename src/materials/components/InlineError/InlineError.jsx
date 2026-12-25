import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

/**
 * InlineError is a failed load, shown small and in place where the data should have been, with a way to try again. It
 * never covers the page, so the rest of the page keeps working.
 */
const InlineError = ({
	text,
	onRetry,
}) => {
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

import Button from '@/materials/basics/Button/Button';

/**
 * FieldWithButton is a one-line field with its one button inside it, at the end, such as a line of what was agreed and
 * "Opslaan". The page keeps what is typed and saves it when the button is pressed.
 */
const FieldWithButton = ({
	children,
	action,
}) => (
	<div className="field-with-button">
		{children}
		<Button
			{...action}
			variant="outline"
			size="compact"
		/>
	</div>
);

export default FieldWithButton;

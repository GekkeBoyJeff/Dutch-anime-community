import type { ReactNode } from 'react';

import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';

export type FieldWithButtonProps = {
	// The field: a TextInput of the small size, with a button of one short word inside it.
	children: ReactNode;
	// The button inside the field: its word, whether it is off while nothing is typed, its spinner while it saves, and
	// what it does. Drawn as a compact outline button.
	action: ButtonProps;
};

/**
 * FieldWithButton is a one-line field with its one button inside it, at the end, such as a line of what was agreed and
 * "Opslaan". The page keeps what is typed and saves it when the button is pressed.
 */
const FieldWithButton = ({
	children,
	action,
}: FieldWithButtonProps) => (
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

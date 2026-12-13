// FieldWithButton is a field with its one button beside it, at the end, such as an answer and "Versturen"; on a phone
// the button goes under it. The page keeps what is typed and saves it when the button is pressed.

import type { ReactNode } from 'react';

import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';

export type FieldWithButtonProps = {
	// The field: a TextArea.
	children: ReactNode;
	// The button beside it: its word and icon, whether it is off while nothing is typed, its spinner while it saves, and
	// what it does.
	action: ButtonProps;
};

const FieldWithButton = ({
	children,
	action,
}: FieldWithButtonProps) => (
	<div className="field-with-button">
		{children}
		<Button {...action} />
	</div>
);

export default FieldWithButton;

import type { ReactNode } from 'react';

export type FieldRowProps = {
	// The Fields that stand side by side.
	children: ReactNode;
};

/**
 * FieldRow is a few form fields side by side, such as a start and an end time. The fields share the width, and one
 * that would get narrower than 8rem moves to the next line.
 */
const FieldRow = ({ children }: FieldRowProps) => <div className="field-row">{children}</div>;

export default FieldRow;

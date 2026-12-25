import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';

export type StackProps = {
	// The components to stack, in order from top to bottom.
	children?: ReactNode;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * Stack is a column of components, one under the other, with the gap of the grid between them: the same space
 * Columns keeps between its cells, so a stack of cards in a Column keeps the rhythm of the grid around it. Alone in
 * a Column, it fills the column's height, so a lone card in it can too.
 */
const Stack = ({
	children,
	className,
}: StackProps) => (
	<div className={classNames('stack', className)}>
		{children}
	</div>
);

export default Stack;

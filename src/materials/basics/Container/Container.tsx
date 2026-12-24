import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';

export type ContainerProps = {
	// The content to centre.
	children?: ReactNode;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * Container is the content of a section, centred. The section gives the space on both sides; Container keeps the
 * content as wide as it is on a 1440 screen when the screen is wider, so a line of cards never stretches further.
 */
const Container = ({
	children,
	className,
}: ContainerProps) => {
	return (
		<div className={classNames('container', className)}>
			{children}
		</div>
	);
};

export default Container;

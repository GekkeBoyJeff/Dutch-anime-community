// Skeleton is the shape of what is coming: a pale block that holds the place of a line of text or a picture while it
// loads. It is never endless; after a few seconds the screen shows an error with a retry.

import { classNames } from '@/lib/classNames';

export type SkeletonProps = {
	// The width, as any CSS length. Defaults to the full width.
	width?: string;
	// The height, as any CSS length. Defaults to one line of text.
	height?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Skeleton = ({
	width,
	height,
	className,
}: SkeletonProps) => {
	return (
		// Screen readers skip the block (aria-hidden), so the area around it should say that it is loading.
		<span
			aria-hidden="true"
			className={classNames('skeleton', className)}
			style={{
				inlineSize: width,
				blockSize: height,
			}}
		/>
	);
};

export default Skeleton;

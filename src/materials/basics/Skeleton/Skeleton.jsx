export type SkeletonProps = {
	// The width, as any CSS length. Defaults to the full width.
	width?: string;
	// The height, as any CSS length. Defaults to one line of text.
	height?: string;
};

/**
 * Skeleton is the shape of what is coming: a pale block that holds the place of a line of text or a picture while it
 * loads. It is never endless; after a few seconds the screen shows an error with a retry.
 */
const Skeleton = ({
	width,
	height,
}: SkeletonProps) => {
	return (
		// Screen readers skip the block (aria-hidden), so the area around it should say that it is loading.
		<span
			aria-hidden="true"
			className="skeleton"
			style={{
				inlineSize: width,
				blockSize: height,
			}}
		/>
	);
};

export default Skeleton;

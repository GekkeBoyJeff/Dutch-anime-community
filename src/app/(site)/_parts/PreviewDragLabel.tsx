// The name of a block that follows the pointer while the block is dragged in the page editor's preview. It moves over
// the whole page, outside the blocks, so it is drawn at the end of <body>.

import { createPortal } from 'react-dom';

type PreviewDragLabelProps = {
	// The name of the dragged block ("Vragen").
	value: string;
	// Where the pointer is, in pixels from the left of the window.
	x: number;
	// Where the pointer is, in pixels from the top of the window.
	y: number;
};

const PreviewDragLabel = ({
	value,
	x,
	y,
}: PreviewDragLabelProps) => createPortal((
	<div
		className="drag-label"
		// It follows the pointer; no class can know where that is.
		style={{
			insetInlineStart: x,
			insetBlockStart: y,
		}}
	>
		<span className="drag-label-chip">{value}</span>
	</div>
), document.body);

export default PreviewDragLabel;

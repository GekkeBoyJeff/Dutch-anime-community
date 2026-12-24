import { createPortal } from 'react-dom';

export type PreviewDragLabelProps = {
	// The name of the dragged block ("Vragen").
	value: string;
	// Where the pointer is, in pixels from the left of the window.
	x: number;
	// Where the pointer is, in pixels from the top of the window.
	y: number;
};

/**
 * PreviewDragLabel is the name of a dragged block beside the pointer in the page editor's preview. It moves over the
 * whole page, outside the blocks, so it is drawn at the end of `<body>`.
 */
const PreviewDragLabel = ({
	value,
	x,
	y,
}: PreviewDragLabelProps) => createPortal((
	<div
		className="preview-drag-label"
		// It follows the pointer; no class can know where that is.
		style={{
			insetInlineStart: x,
			insetBlockStart: y,
		}}
	>
		<span className="preview-drag-label-chip">{value}</span>
	</div>
), document.body);

export default PreviewDragLabel;

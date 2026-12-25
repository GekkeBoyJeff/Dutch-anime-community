import { createPortal } from 'react-dom';

/**
 * PreviewDragLabel is the name of a dragged block beside the pointer in the page editor's preview. It moves over the
 * whole page, outside the blocks, so it is drawn at the end of `<body>`.
 */
const PreviewDragLabel = ({
	// The name of the dragged block ("Vragen").
	value,
	// Where the pointer is, in pixels from the left of the window.
	x,
	// Where the pointer is, in pixels from the top of the window.
	y,
}) => createPortal((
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

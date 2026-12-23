// SitePreview is the site inside the dashboard, as it will be: the real preview page in an iframe, so it has the real
// menu, footer and styles, and nothing in the dashboard can leak into it. The page editor, "Blok toevoegen" and
// "Voorbeeld" show it; a consumer can set --site-preview-frame-radius and --site-preview-frame-shadow for the corners
// and the shadow of the page in it (not set: square corners and no shadow).

import { useEffect, useRef, useState } from 'react';

import type { FramePage } from '@/modules/content/data/pageFrame';
import type { PageBlock } from '@/modules/content/lib/pageVersion';
import type { EditorMessage, FrameMessage } from '@/modules/content/lib/previewMessages';

// The screen the preview lays the page out for.
export type PreviewDevice = 'computer' | 'tablet' | 'phone';

// What was clicked inside a block of the frame: the words of the element, or the address of the photo.
export type ClickedContent = {
	text?: string;
	src?: string;
};

// A key pressed while the frame had the focus: the key's name ("d", "ArrowUp"), and whether ⌘ or Ctrl, ⌥ or Alt and
// Shift were held.
export type PressedKey = {
	key: string;
	isMod: boolean;
	isAlt: boolean;
	isShift: boolean;
};

export type SitePreviewProps = {
	// The preview page of the site: /voorbeeld/?pagina=<id> or ?post=<id>.
	src: string;
	// The blocks as they are in the editor right now, sent to the frame while someone types. Leave it out to show what
	// the preview page loads itself (a post, or a page that is not being edited).
	blocks?: PageBlock[];
	// What the page holds for the frame around its blocks (its address, its own menu bar and footer, its current menu
	// item), sent with the blocks; the preview page draws the frame from it the way the site does. Defaults to none: no
	// menu bar and footer (one block on its own in "Blok toevoegen").
	frame?: FramePage;
	// The chosen block in the editor: the frame scrolls to it and marks it with a dark line. Defaults to none.
	selectedId?: string;
	// The chosen block's name, shown on its dark line. Defaults to none.
	selectedLabel?: string;
	// The block under the pointer, here or on its row in the list: marked with a light line. Defaults to none.
	hoveredId?: string;
	// The name of the block under the pointer, shown on its light line. Defaults to none.
	hoveredLabel?: string;
	// While a block is dragged: the gap it would land in (0 above the first block), shown as a yellow line. Defaults to
	// none.
	dropIndex?: number;
	// The dragged block's name on the yellow line ("Vragen komt hier"). Defaults to none.
	dropLabel?: string;
	// The width the page is laid out at: a computer (1440), a tablet (834) or a phone (390); or 'screen', the width of the
	// space the frame has, for the editor on a tablet or a phone: the page at its real size, in the layout of that width,
	// filling the height and scrolling like a page. A frame shrunk to fit is hard to read there, and Safari on an iPhone
	// does not scroll it well. Defaults to computer.
	device?: PreviewDevice | 'screen';
	// What a screen reader calls the frame ("Voorbeeld van Over DAC").
	title: string;
	// Makes the site in the frame do nothing at all when clicked, tapped, typed or tabbed into: no link leads away, no
	// button, menu or form responds. For the preview in the middle of the editor, where a click is meant for choosing a
	// block. Leave it out where the page should work as on the site ("Voorbeeld", the editor's eye): menus and buttons
	// respond, but a link or a form never leaves the page. Defaults to false.
	isInert?: boolean;
	// Called when the pointer goes over a block in the frame, or off all of them. With the four onBlock props (and
	// isInert) blocks can be chosen in the frame; leave them out for a preview that only shows. Defaults to none.
	onBlockHover?: (blockId?: string) => void;
	// Called when a block in the frame is clicked, with the words or the photo that was clicked in it. Defaults to none.
	onBlockClick?: (blockId: string, clicked: ClickedContent) => void;
	// Called by a click beside the blocks: in the page between them, or in the space around the page. Defaults to none.
	onDeselect?: () => void;
	// Called on a right-click on a block in the frame, with the point in the window's pixels, to open a menu there. Leave
	// it out and a right-click shows the browser's own menu.
	onBlockMenu?: (blockId: string, x: number, y: number) => void;
	// Called when a block is dragged in the frame and let go above another (beforeId) or below the last. Leave it out and
	// the blocks cannot be dragged there.
	onBlockMove?: (blockId: string, beforeId?: string) => void;
	// Called with one of the editor's keys (⌘D, Delete, ⌥↑…) pressed while the frame had the focus. Defaults to none.
	onKey?: (key: PressedKey) => void;
};

// The width of a screen, and its height where the frame shows the whole screen.
type PreviewDeviceSize = {
	width: number;
	height?: number;
};

// The size of a computer, a tablet and a phone screen. The frame is laid out at this width, so the site's own
// breakpoints apply (a phone preview gets the phone layout), and then shrunk with CSS zoom to fit the space it has. A
// tablet and a phone also have their height, so they show as much of the page as the real screen and fit whole in the
// space; a computer fills the height there is.
export const DEVICE_SIZES: Record<PreviewDevice, PreviewDeviceSize> = {
	computer: {
		width: 1440,
	},
	tablet: {
		width: 834,
		height: 1194,
	},
	phone: {
		width: 390,
		height: 844,
	},
};

// How far the page is shrunk to fit the space the frame has: never larger than it is, and for a screen with a height of
// its own (a tablet, a phone) small enough to fit whole.
const getPreviewZoom = (size: PreviewDeviceSize, space: { width: number; height: number }): number => {
	let zoom = space.width > 0 ? Math.min(1, space.width / size.width) : 1;

	if (size.height !== undefined && space.height > 0) {
		zoom = Math.min(zoom, space.height / size.height);
	}

	return zoom;
};

// While someone edits a page, its blocks and the editor's marks go to the frame through postMessage, so the frame
// follows every keystroke; the frame tells back what happens to its blocks (the pointer, a click, a right-click, a
// drag, a key). Both sides only read messages from this same site, and this side only from its own frame, so no other
// page can send the editor a fake click.
const SitePreview = ({
	src,
	blocks,
	frame,
	selectedId,
	selectedLabel,
	hoveredId,
	hoveredLabel,
	dropIndex,
	dropLabel,
	device = 'computer',
	title,
	isInert = false,
	onBlockHover,
	onBlockClick,
	onDeselect,
	onBlockMenu,
	onBlockMove,
	onKey,
}: SitePreviewProps) => {
	// Blocks can be chosen only in a frame where nothing of the site responds, so a click there means one thing.
	const canChoose = isInert && onBlockClick !== undefined;
	const holderRef = useRef<HTMLDivElement>(null);
	const frameRef = useRef<HTMLIFrameElement>(null);
	const [space, setSpace] = useState({
		width: 0,
		height: 0,
	});
	// 'screen' takes the width of the space itself, so it is never shrunk.
	const size: PreviewDeviceSize = device === 'screen' ? { width: space.width } : DEVICE_SIZES[device];
	const { width, height } = size;
	const zoom = getPreviewZoom(size, space);
	// The page loads once the frame has its size: laid out without a width, it takes the smallest file of every picture,
	// and Safari loads no larger one when the frame grows.
	const frameSrc = space.width > 0 ? src : undefined;

	// Measures the space the frame has, so it can be zoomed to fit it, also when the window or a panel changes size. A
	// hidden holder (the editor's preview on a phone until a block is opened) measures nothing; the frame keeps its last
	// size, so the page in it is never laid out without a width.
	useEffect(() => {
		const holder = holderRef.current;

		if (!holder) {
			return undefined;
		}

		const observer = new ResizeObserver(([entry]) => {
			if (!entry || entry.contentRect.width === 0) {
				return;
			}

			setSpace({
				width: entry.contentRect.width,
				height: entry.contentRect.height,
			});
		});

		observer.observe(holder);

		return () => observer.disconnect();
	}, []);

	// The chosen block and its place the frame last scrolled to, so it scrolls only when another block is chosen or the
	// chosen one moved, not on every key. Another block comes to the top of the frame; a block that moved comes into view
	// only when it is out of it, and not at all after a drag in the frame itself, where the pointer put it.
	const scrolledRef = useRef<string>(undefined);
	const isMovedInFrameRef = useRef(false);
	const makePlaceKey = (blockId?: string) => `${blockId}@${blocks?.findIndex((block) => block.id === blockId)}`;

	const sendBlocks = () => {
		if (!blocks) {
			return;
		}

		const place = makePlaceKey(selectedId);
		const isNewPlace = selectedId !== undefined && place !== scrolledRef.current;
		const isNewChoice = selectedId !== undefined && !scrolledRef.current?.startsWith(`${selectedId}@`);
		const isMovedInFrame = isMovedInFrameRef.current;

		scrolledRef.current = place;
		isMovedInFrameRef.current = false;
		const message: EditorMessage = {
			kind: 'dac-preview',
			blocks,
			frame,
			marks: {
				selectedId,
				selectedLabel,
				hoveredId,
				hoveredLabel,
				dropIndex,
				dropLabel,
				zoom,
				isInert,
				isEditing: canChoose,
				hasMenu: onBlockMenu !== undefined,
				canMove: onBlockMove !== undefined,
			},
			scrollTo: isNewPlace && (isNewChoice || !isMovedInFrame) ? selectedId : undefined,
			scrollBlock: isNewChoice ? 'start' : 'nearest',
		};

		frameRef.current?.contentWindow?.postMessage(message, window.location.origin);
	};

	// Sends the blocks after every render (a change in a field, another block chosen): an effect without a list of
	// dependencies runs after each one.
	useEffect(sendBlocks);

	// Listens to the frame. Subscribed again after every render, so it always calls the editor's current functions.
	useEffect(() => {
		const handleMessage = (event: MessageEvent<FrameMessage>) => {
			if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) {
				return;
			}

			const message = event.data;

			// A frame that just (re)loaded starts at the top, so it scrolls to the chosen block again.
			if (message.kind === 'dac-preview-ready') {
				scrolledRef.current = undefined;
				sendBlocks();
			}

			if (message.kind === 'dac-preview-hover') {
				onBlockHover?.(message.blockId);
			}

			// A press in the frame stays in the frame, so an open menu of the editor (⋯ or right-click) would not notice
			// it and stay open. The same press, made on the frame itself, closes it like a press anywhere outside it.
			if (message.kind === 'dac-preview-press') {
				frameRef.current?.dispatchEvent(new PointerEvent('pointerdown', {
					bubbles: true,
					pointerType: 'mouse',
				}));
			}

			// A block clicked in the frame is in view already: choosing it does not scroll.
			if (message.kind === 'dac-preview-select') {
				scrolledRef.current = makePlaceKey(message.blockId);
				onBlockClick?.(message.blockId, {
					text: message.text,
					src: message.src,
				});
			}

			if (message.kind === 'dac-preview-deselect') {
				onDeselect?.();
			}

			// The point is in the frame's own pixels; the frame sits somewhere in the window, shrunk by zoom.
			if (message.kind === 'dac-preview-menu' && frameRef.current) {
				const box = frameRef.current.getBoundingClientRect();

				onBlockMenu?.(message.blockId, box.left + message.x * zoom, box.top + message.y * zoom);
			}

			if (message.kind === 'dac-preview-move') {
				isMovedInFrameRef.current = true;
				onBlockMove?.(message.blockId, message.beforeId);
			}

			if (message.kind === 'dac-preview-key') {
				onKey?.({
					key: message.key,
					isMod: message.isMod,
					isAlt: message.isAlt,
					isShift: message.isShift,
				});
			}
		};

		window.addEventListener('message', handleMessage);

		return () => window.removeEventListener('message', handleMessage);
	});

	return (
		// A click on the holder itself, around the frame, is a click beside the page. The keyboard has Escape for the same.
		<div
			ref={holderRef}
			className={`site-preview is-${device}`}
			onClick={(event) => {
				if (canChoose && event.target === event.currentTarget) {
					onDeselect?.();
				}
			}}
		>
			<iframe
				ref={frameRef}
				src={frameSrc}
				title={title}
				className="site-preview-frame"
				// Width, height and zoom follow the space the frame has; no class can know them.
				style={{
					inlineSize: width,
					blockSize: height ?? space.height / zoom,
					zoom,
				}}
			/>
		</div>
	);
};

export default SitePreview;

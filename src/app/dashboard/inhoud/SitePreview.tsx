'use client';

// 'use client' makes this component also run in the browser: it measures its space and talks with the frame there.

import { useEffect, useRef, useState } from 'react';

import { classNames } from '@/lib/classNames';
import type { PageBlock } from '@/lib/pageVersion';

// The site inside the dashboard, as it will be: the real preview page in an iframe, so it has the real menu, footer
// and styles, and nothing in the dashboard can leak into it. The page editor, "Blok toevoegen" and "Voorbeeld" show it.

// The screen the preview lays the page out for.
export type PreviewDevice = 'computer' | 'tablet' | 'phone';

// What the page in the editor holds for the frame around its blocks: its address, its own menu bar and footer as stored
// (none: it follows Home), and the address of its current menu item (none: only the address decides). The preview page
// draws the frame from it the way the site does (src/app/(site)/buildPageFrame.ts).
export type PreviewFrame = {
	path: string;
	navigation?: PageBlock['props'];
	footer?: PageBlock['props'];
	activeMenuUrl?: string;
};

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
	altKey: boolean;
	shiftKey: boolean;
};

type SitePreviewProps = {
	// The preview page of the site: /voorbeeld/?pagina=<id> or ?post=<id>.
	src: string;
	// The blocks as they are in the editor right now, sent to the frame while someone types. Leave it out to show what
	// the preview page loads itself (a post, or a page that is not being edited).
	blocks?: PageBlock[];
	// What the page holds for the frame, sent with the blocks. Defaults to none: no menu bar and footer (one block on its
	// own in "Blok toevoegen").
	frame?: PreviewFrame;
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
	// screen the editor itself is used on (a tablet or a phone), so the page looks as it does there and fills the height
	// of the space. Defaults to computer.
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
	// An extra class on the outer element, for the screen that holds the preview. Defaults to none.
	className?: string;
};

// What the frame tells this side: see src/app/(site)/voorbeeld/Preview.tsx, which sends these messages.
type FrameMessage =
	| { kind: 'dac-preview-ready' }
	| { kind: 'dac-preview-hover'; blockId?: string }
	| { kind: 'dac-preview-press' }
	| { kind: 'dac-preview-select'; blockId: string; text?: string; src?: string }
	| { kind: 'dac-preview-deselect' }
	| { kind: 'dac-preview-menu'; blockId: string; x: number; y: number }
	| { kind: 'dac-preview-move'; blockId: string; beforeId?: string }
	| ({ kind: 'dac-preview-key' } & PressedKey);

// The width of a screen, and its height where the frame shows the whole screen.
type DeviceSize = {
	width: number;
	height?: number;
};

// The size of a computer, a tablet and a phone screen. The frame is laid out at this width, so the site's own
// breakpoints apply (a phone preview gets the phone layout), and then shrunk with CSS zoom to fit the space it has. A
// tablet and a phone also have their height, so they show as much of the page as the real screen and fit whole in the
// space; a computer fills the height there is.
export const DEVICE_SIZES: Record<PreviewDevice, DeviceSize> = {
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
	className,
}: SitePreviewProps) => {
	// Blocks can be chosen only in a frame where nothing of the site responds, so a click there means one thing.
	const canChoose = isInert && onBlockClick !== undefined;
	const holderRef = useRef<HTMLDivElement>(null);
	const frameRef = useRef<HTMLIFrameElement>(null);
	const [space, setSpace] = useState({
		width: 0,
		height: 0,
	});
	// The width of the window, which 'screen' lays the page out at. Measured in the browser: the static export has none.
	const [windowWidth, setWindowWidth] = useState(0);
	const size: DeviceSize = device === 'screen' ? { width: windowWidth } : DEVICE_SIZES[device];
	const { width, height } = size;
	let zoom = space.width > 0 ? Math.min(1, space.width / width) : 1;

	if (height !== undefined && space.height > 0) {
		zoom = Math.min(zoom, space.height / height);
	}

	// Measures the space the frame has, so it can be zoomed to fit it, also when the window or a panel changes size; and
	// the width of the window, which 'screen' lays the page out at.
	useEffect(() => {
		const holder = holderRef.current;

		if (!holder) {
			return undefined;
		}

		const observer = new ResizeObserver(([entry]) => {
			if (!entry) {
				return;
			}

			setSpace({
				width: entry.contentRect.width,
				height: entry.contentRect.height,
			});
			setWindowWidth(window.innerWidth);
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
		frameRef.current?.contentWindow?.postMessage({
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
		}, window.location.origin);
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
					altKey: message.altKey,
					shiftKey: message.shiftKey,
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
			className={classNames('site-preview', `is-${device}`, className)}
			onClick={(event) => {
				if (canChoose && event.target === event.currentTarget) {
					onDeselect?.();
				}
			}}
		>
			<iframe
				ref={frameRef}
				src={src}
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

'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import type { FillBlock, PageBlock } from '@/lib/pageVersion';
import { getSupabase } from '@/lib/supabase';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import Article from '@/materials/structures/Article/Article';
import type { ArticlePost } from '@/materials/structures/Article/Article';
import type { FooterProps } from '@/materials/structures/Footer/Footer';

import type { SiteNavigation } from '../buildNavigation';
import { buildPageFrame, loadFramePages, type FramePage, type PageFrame } from '../buildPageFrame';
import { loadTeamFaces } from '../loadTeamFaces';
import PageBlocks from '../PageBlocks';
import SiteFrame from '../SiteFrame';

import './Preview.scss';

// The preview of a page or a post as the site will show it, for the editors in the dashboard. It loads the version that
// is not live yet; inside the page editor's frame it follows the blocks the editor sends while someone types, marks the
// chosen block, and passes clicks, keys and drags back. 'use client': all of this happens in the browser.

// What the preview shows: still loading, a page's blocks with what it holds for its frame (its address, its own menu
// bar and footer, its current item), a post, or nothing (no such row, or not allowed to see it).
type PreviewContent =
	| { kind: 'loading' }
	| { kind: 'page'; blocks: PageBlock[]; frame?: FramePage }
	| { kind: 'post'; post: ArticlePost }
	| { kind: 'nothing' };

// The marks of the editor on the page: the chosen block and the block under the pointer, each with its name; the gap a
// dragged block would land in (0 above the first block) with the dragged block's name; how far the frame is shrunk in
// the editor, so the marks keep their size on the screen; whether the frame is in the editor, where nothing of the site
// may respond (isInert); whether blocks can be chosen in it (then it passes on what happens to them); whether it may
// open the editor's menu on a right-click (only with edit access); and whether blocks can be dragged to another place
// in it (canMove).
type EditorMarks = {
	selectedId?: string;
	selectedLabel?: string;
	hoveredId?: string;
	hoveredLabel?: string;
	dropIndex?: number;
	dropLabel?: string;
	zoom?: number;
	isInert?: boolean;
	isEditing?: boolean;
	hasMenu?: boolean;
	canMove?: boolean;
};

// What the editor in the dashboard sends while someone edits: the blocks as they are now, what the page holds for its
// frame (none for one block on its own), its marks, and the block to scroll to: to the top of the frame when another was
// chosen ('start'), into view when the chosen one moved ('nearest').
type EditorMessage = {
	kind: 'dac-preview';
	blocks: PageBlock[];
	frame?: FramePage;
	marks: EditorMarks;
	scrollTo?: string;
	scrollBlock?: ScrollLogicalPosition;
};

// What the frame tells the editor around it: it is ready for the blocks; the pointer went over a block (or off all of
// them); the pointer was pressed somewhere in the frame; a block was clicked, with the words or the photo that was
// clicked in it; the page was clicked beside the blocks; a block was right-clicked, at a point in the frame; a block was dragged and let go above another one
// (or below the last); or one of the editor's keys was pressed while the frame had the focus.
type FrameMessage =
	| { kind: 'dac-preview-ready' }
	| { kind: 'dac-preview-hover'; blockId?: string }
	| { kind: 'dac-preview-press' }
	| { kind: 'dac-preview-select'; blockId: string; text?: string; src?: string }
	| { kind: 'dac-preview-deselect' }
	| { kind: 'dac-preview-menu'; blockId: string; x: number; y: number }
	| { kind: 'dac-preview-move'; blockId: string; beforeId?: string }
	| { kind: 'dac-preview-key'; key: string; isMod: boolean; altKey: boolean; shiftKey: boolean };

// A block dragged in the page: which, its name, where the pointer is, and the gap among the sections it would land in
// (0 above the first).
type FrameDrag = {
	blockId: string;
	label: string;
	x: number;
	y: number;
	gap: number;
};

// The menu bar and the footer around the blocks, by the id the editor knows them by and where they are in the frame.
const FRAME_PARTS = [
	{
		id: 'navigation',
		selector: '.page-frame > .navigation',
	},
	{
		id: 'footer',
		selector: '.page-frame-scroll > .footer',
	},
];

// A post lives under /nieuws/, so its preview gets the frame of a post: that of the page above it (buildPageFrame).
const POST_PATH = '/nieuws/post';

// The data attributes of the marks, taken off every section before the new marks go on.
const MARK_ATTRIBUTES = ['data-editor-block', 'data-editor-label', 'data-editor-hidden', 'data-editor-hover', 'data-editor-drop', 'data-editor-drop-label', 'data-editor-moving'];

// How many pixels the pointer moves before a press on a block is a drag.
const DRAG_DISTANCE = 6;

// How close to the top or the bottom of the frame, in pixels, the page scrolls along with a dragged block.
const SCROLL_EDGE = 96;

// True just after a dragged block was let go: the click that follows does not choose the block it landed on.
let isAfterDrag = false;

// The events the site in the frame never hears while it is in the editor: presses, clicks and touches; the pointer
// moving over things (a menu that opens on hover, the member card that turns along); keys; a form being sent or a field
// changed; dragging; and the focus. Scrolling is not among them.
const STOPPED_EVENTS = [
	'click',
	'dblclick',
	'auxclick',
	'contextmenu',
	'pointerdown',
	'pointerup',
	'pointermove',
	'pointerover',
	'pointerout',
	'pointerenter',
	'pointerleave',
	'mousedown',
	'mouseup',
	'mousemove',
	'mouseover',
	'mouseout',
	'mouseenter',
	'mouseleave',
	'touchstart',
	'touchmove',
	'touchend',
	'keydown',
	'keyup',
	'keypress',
	'submit',
	'input',
	'change',
	'dragstart',
	'focusin',
];

// Of those, the ones whose own action the browser leaves out as well: a click follows a link, sends a form, ticks a box
// or opens a details; Enter sends a form; a photo can be dragged out.
const CANCELLED_EVENTS = ['click', 'dblclick', 'auxclick', 'submit', 'dragstart'];

// The events by which the site in the frame would leave its page: a link followed (the middle button opens it in a new
// tab) and a form sent.
const LEAVING_EVENTS = ['click', 'auxclick', 'submit'];

const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
});
const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', { month: 'short' });

// The address of a photo: a file of the site itself ("/media/…") or a file in the public media bucket.
const getPhotoUrl = (path: string): string => (path.startsWith('/')
	? path
	: getSupabase().storage.from('media').getPublicUrl(path).data.publicUrl);

// The open version of a page (a draft, or waiting for approval) for Inhoud, otherwise the live version, with what it
// holds for its frame. RLS gives a concept only to Inhoud, so anyone else sees the page as it is live.
const loadPageVersion = async (pageId: number): Promise<PreviewContent> => {
	const { data, error } = await getSupabase()
		.from('page_versions')
		.select('blocks, status, path, navigation, footer, active_menu_url')
		.eq('page_id', pageId)
		.in('status', ['draft', 'waiting', 'returned', 'live']);

	if (error) {
		throw error;
	}

	const open = data.find((version) => version.status !== 'live') ?? data[0];

	if (!open) {
		return { kind: 'nothing' };
	}

	return {
		kind: 'page',
		blocks: open.blocks as PageBlock[],
		frame: {
			path: open.path ?? '/',
			// Stored as the props of Navigation and Footer (JSON); null means the page follows Home.
			navigation: (open.navigation ?? undefined) as SiteNavigation | undefined,
			footer: (open.footer ?? undefined) as FooterProps | undefined,
			activeMenuUrl: open.active_menu_url ?? undefined,
		},
	};
};

// A post with what sits beside it, in the shape of the site's article.
const loadPost = async (postId: number): Promise<ArticlePost | undefined> => {
	const supabase = getSupabase();
	const { data: post, error } = await supabase
		.from('posts')
		.select('*, post_partnerships (post_id), events (name, slug, starts_at, place)')
		.eq('id', postId)
		.maybeSingle();

	if (error) {
		throw error;
	}

	if (!post) {
		return undefined;
	}

	const authorId = post.published_by ?? post.created_by;
	const people = authorId === null
		? { data: [] }
		: await supabase.rpc('content_people', { member_ids: [authorId] });
	const author = people.data?.[0];
	const isPaid = post.post_partnerships !== null;
	const event = post.events;
	let aside: ArticlePost['aside'];

	if (post.is_with_partner && post.partner_name) {
		aside = {
			label: 'Over de partner',
			title: post.partner_name,
			text: post.partner_line ?? undefined,
			// The partner's letters when there is no logo: the first letter of each word, at most three ("DCC").
			logoUrl: post.partner_logo_path ? getPhotoUrl(post.partner_logo_path) : undefined,
			action: post.partner_button && post.partner_url
				? {
					value: post.partner_button,
					url: post.partner_url,
					target: '_blank',
					variant: 'outline',
				}
				: undefined,
		};
	} else if (event) {
		const startsAt = new Date(event.starts_at);

		aside = {
			label: 'Over dit evenement',
			title: event.name,
			detail: [DATE_FORMAT.format(startsAt), event.place].filter(Boolean).join(' · '),
			date: {
				day: String(startsAt.getDate()),
				month: MONTH_FORMAT.format(startsAt).replace('.', ''),
			},
			link: {
				value: 'Bekijk in de agenda',
				url: `/events/${event.slug}`,
			},
		};
	}

	const isThankYou = post.kind === 'thank_you';
	let kind: ArticlePost['kind'] = 'news';

	if (isThankYou) {
		kind = 'thankYou';
	} else if (isPaid) {
		kind = 'partnership';
	}

	// A thank-you post's figures, photos and staff, each only when the editor left it on.
	let thanks: ArticlePost['thanks'];

	if (isThankYou) {
		thanks = {
			figures: post.show_figures ? (post.figures as { value: string; label: string }[]) : [],
			photos: post.show_photos ? post.photo_paths.map((path) => ({ src: getPhotoUrl(path), alt: '' })) : [],
			staff: post.show_thanks ? post.thanks_names : [],
		};
	}

	return {
		slug: post.slug ?? 'voorbeeld',
		kind,
		date: DATE_FORMAT.format(new Date(post.published_at ?? Date.now())),
		title: post.title,
		intro: post.intro,
		media: post.photo_path
			? {
				src: getPhotoUrl(post.photo_path),
				alt: '',
			}
			: undefined,
		author: {
			name: author?.name ?? 'Verwijderd lid',
			role: 'Redacteur',
		},
		paidBy: isPaid ? post.partner_name ?? undefined : undefined,
		text: post.body || undefined,
		aside,
		thanks,
	};
};

// Tells the editor around the frame what happened. postMessage with this site as the target, so no other site that
// might hold the frame can read it.
const tellEditor = (message: FrameMessage) => {
	window.parent.postMessage(message, window.location.origin);
};

// The block an event happened in: the section of <main> it is in, by the id the marks put on each section.
const findBlockId = (target: EventTarget | null): string | undefined => {
	if (!(target instanceof Element)) {
		return undefined;
	}

	return target.closest('[data-editor-block]')?.getAttribute('data-editor-block') ?? undefined;
};

// Whether a key is one the editor acts on: ⌘/Ctrl+D, Z and Y, ⌥/Alt with an arrow up or down, Delete, Backspace and
// Escape. Pressed in the frame, these go to the editor instead of the browser (⌘D would make a bookmark).
const isEditorKey = (event: KeyboardEvent): boolean => {
	const key = event.key.toLowerCase();

	if (event.metaKey || event.ctrlKey) {
		return ['d', 'z', 'y'].includes(key);
	}

	if (event.altKey) {
		return key === 'arrowup' || key === 'arrowdown';
	}

	return ['delete', 'backspace', 'escape'].includes(key);
};

// Keeps the site in the frame from doing anything, so nothing in the editor's preview is clicked by mistake. The event
// is stopped at the window, before the page hears it (React and the site's own listeners sit further down); the
// browser's own action is left out where it has one; and the focus is taken away again, so the keyboard cannot reach a
// link or a button either.
const stopSiteEvent = (event: Event) => {
	event.stopPropagation();

	if (CANCELLED_EVENTS.includes(event.type)) {
		event.preventDefault();
	}

	if (event.type === 'focusin' && event.target instanceof HTMLElement) {
		event.target.blur();
	}
};

// Keeps the frame on its page while the site responds: a click on a link leaves out the browser's action, so the link
// goes nowhere (Next's Link checks for that too) while a menu still hears the click; a form is stopped before the page
// hears it, because its own handler would send it.
const keepOnPage = (event: Event) => {
	if (event.type === 'submit') {
		event.stopPropagation();
		event.preventDefault();

		return;
	}

	if (event.target instanceof Element && event.target.closest('a[href]')) {
		event.preventDefault();
	}
};

// A click while editing: the editor hears which block was clicked, with the words or the photo that was clicked in it,
// or that the click was beside the blocks, which lets go of the chosen one.
const passOnClick = (event: MouseEvent) => {
	const target = event.target instanceof Element ? event.target : null;
	const blockId = findBlockId(target);

	if (!target || isAfterDrag) {
		return;
	}

	if (!blockId) {
		tellEditor({ kind: 'dac-preview-deselect' });

		return;
	}

	// The words of what was clicked, unless that is the whole block (a click beside the text).
	const isText = target instanceof HTMLElement && !target.hasAttribute('data-editor-block');

	tellEditor({
		kind: 'dac-preview-select',
		blockId,
		text: isText ? target.innerText : undefined,
		src: target.closest('img')?.currentSrc,
	});
};

// A right-click on a block opens the editor's menu there instead of the browser's.
const passOnRightClick = (event: MouseEvent) => {
	const blockId = findBlockId(event.target);

	if (!blockId) {
		return;
	}

	event.preventDefault();
	tellEditor({
		kind: 'dac-preview-menu',
		blockId,
		x: event.clientX,
		y: event.clientY,
	});
};

// One of the editor's keys goes to the editor. No field of the page can have the focus here, so every key is the
// editor's.
const passOnKey = (event: KeyboardEvent) => {
	if (!isEditorKey(event)) {
		return;
	}

	event.preventDefault();
	tellEditor({
		kind: 'dac-preview-key',
		key: event.key,
		isMod: event.metaKey || event.ctrlKey,
		altKey: event.altKey,
		shiftKey: event.shiftKey,
	});
};

// While the frame is inert, nothing of the site responds (stopSiteEvent), and when blocks can be chosen it passes on
// what happens to them: the pointer over a block, a press, a click, a right-click (only when the editor has a menu for
// it) and the editor's keys. Otherwise the site responds, but never leaves its page (keepOnPage). Every listener sits on
// the window in the capture phase, so it runs before the event reaches the page; stopping it there does not keep the
// other listeners on the window from running.
const useEditorEvents = (isInert: boolean, isEditing: boolean, hasMenu: boolean) => {
	useEffect(() => {
		if (!isInert) {
			for (const type of LEAVING_EVENTS) {
				window.addEventListener(type, keepOnPage, true);
			}

			return () => {
				for (const type of LEAVING_EVENTS) {
					window.removeEventListener(type, keepOnPage, true);
				}
			};
		}

		// The block under the pointer, so the editor hears only when it changes.
		let hoveredId: string | undefined;

		const handlePointerOver = (event: PointerEvent) => {
			const blockId = findBlockId(event.target);

			if (blockId !== hoveredId) {
				hoveredId = blockId;
				tellEditor({
					kind: 'dac-preview-hover',
					blockId,
				});
			}
		};

		// Without a next element the pointer left the frame altogether.
		const handlePointerOut = (event: PointerEvent) => {
			if (event.relatedTarget === null && hoveredId !== undefined) {
				hoveredId = undefined;
				tellEditor({ kind: 'dac-preview-hover' });
			}
		};

		// A press here never reaches the editor's own page, where an open menu waits for a press outside it to close.
		const handlePointerDown = () => tellEditor({ kind: 'dac-preview-press' });

		for (const type of STOPPED_EVENTS) {
			window.addEventListener(type, stopSiteEvent, true);
		}

		if (isEditing) {
			window.addEventListener('pointerover', handlePointerOver, true);
			window.addEventListener('pointerout', handlePointerOut, true);
			window.addEventListener('pointerdown', handlePointerDown, true);
			window.addEventListener('click', passOnClick, true);
			window.addEventListener('keydown', passOnKey, true);
		}

		if (isEditing && hasMenu) {
			window.addEventListener('contextmenu', passOnRightClick, true);
		}

		return () => {
			for (const type of STOPPED_EVENTS) {
				window.removeEventListener(type, stopSiteEvent, true);
			}

			window.removeEventListener('pointerover', handlePointerOver, true);
			window.removeEventListener('pointerout', handlePointerOut, true);
			window.removeEventListener('pointerdown', handlePointerDown, true);
			window.removeEventListener('click', passOnClick, true);
			window.removeEventListener('keydown', passOnKey, true);
			window.removeEventListener('contextmenu', passOnRightClick, true);
		};
	}, [isInert, isEditing, hasMenu]);
};

// Marks where a dragged block lands: a line above the section at the gap, or below the last one, with "Vragen komt
// hier". The page does not scroll to it: in the list the rows themselves show the place, and in the page the pointer is
// at the line.
const markDrop = (sections: Element[], gap: number, label?: string) => {
	const isAbove = gap < sections.length;
	const target = isAbove ? sections[gap] : sections.at(-1);

	if (!target) {
		return;
	}

	target.setAttribute('data-editor-drop', isAbove ? 'above' : 'below');

	if (label) {
		target.setAttribute('data-editor-drop-label', `${label} komt hier`);
	}
};

// The gap under a point among the sections of <main>: the number of sections whose middle is above it.
const findSectionGapAt = (y: number): number => {
	let gap = 0;

	for (const section of document.querySelector('main')?.children ?? []) {
		const box = section.getBoundingClientRect();

		if (y > box.top + box.height / 2) {
			gap += 1;
		}
	}

	return gap;
};

// The step the page scrolls by in one frame while a block is dragged near its top or bottom: faster the closer the
// pointer is to the edge, nothing in between.
const calculateScrollStep = (y: number): number => {
	const fromBottom = window.innerHeight - y;

	if (y < SCROLL_EDGE) {
		return -(SCROLL_EDGE - y) / 4;
	}

	if (fromBottom < SCROLL_EDGE) {
		return (SCROLL_EDGE - fromBottom) / 4;
	}

	return 0;
};

// Dragging a block in the page to another place. A press on a block becomes a drag once the pointer has moved a few
// pixels; the page scrolls along near the top and the bottom of the frame; let go, onDrop hears the block and the gap,
// Escape stops it. getBlockLabel and onDrop are read when they are needed, so a new render (the editor sends its marks
// while the pointer moves) does not break off the drag.
const useBlockDrag = (
	isActive: boolean,
	getBlockLabel: (blockId: string) => string,
	onDrop: (blockId: string, gap: number) => void,
): FrameDrag | undefined => {
	const [drag, setDrag] = useState<FrameDrag>();
	const latest = useRef({
		getBlockLabel,
		onDrop,
	});

	useEffect(() => {
		latest.current = {
			getBlockLabel,
			onDrop,
		};
	});

	useEffect(() => {
		if (!isActive) {
			return undefined;
		}

		const root = document.documentElement;
		const scroller = document.querySelector('.page-frame-scroll');
		let press: { blockId: string; x: number; y: number } | undefined;
		let current: FrameDrag | undefined;
		let frame = 0;

		const scrollAlong = () => {
			if (!current) {
				return;
			}

			const step = calculateScrollStep(current.y);

			if (step !== 0) {
				scroller?.scrollBy({
					top: step,
					behavior: 'instant',
				});
				current = {
					...current,
					gap: findSectionGapAt(current.y),
				};
				setDrag(current);
			}

			frame = requestAnimationFrame(scrollAlong);
		};

		const stop = () => {
			press = undefined;
			current = undefined;
			cancelAnimationFrame(frame);
			root.removeAttribute('data-editor-dragging');
			setDrag(undefined);
		};

		const handlePointerDown = (event: PointerEvent) => {
			// Only the blocks in <main> can be dragged, not the menu bar or the footer around them.
			const section = event.target instanceof Element ? event.target.closest('main > [data-editor-block]') : null;
			const blockId = section?.getAttribute('data-editor-block') ?? undefined;

			press = event.button === 0 && blockId
				? {
					blockId,
					x: event.clientX,
					y: event.clientY,
				}
				: undefined;
		};

		const handlePointerMove = (event: PointerEvent) => {
			if (current) {
				current = {
					...current,
					x: event.clientX,
					y: event.clientY,
					gap: findSectionGapAt(event.clientY),
				};
				setDrag(current);

				return;
			}

			if (!press || Math.hypot(event.clientX - press.x, event.clientY - press.y) < DRAG_DISTANCE) {
				return;
			}

			// Every move of this pointer comes here from now on, also over the edge of the frame.
			if (event.target instanceof Element) {
				event.target.setPointerCapture(event.pointerId);
			}

			root.setAttribute('data-editor-dragging', '');
			current = {
				blockId: press.blockId,
				label: latest.current.getBlockLabel(press.blockId),
				x: event.clientX,
				y: event.clientY,
				gap: findSectionGapAt(event.clientY),
			};
			setDrag(current);
			frame = requestAnimationFrame(scrollAlong);
		};

		const handlePointerUp = () => {
			const dropped = current;

			stop();

			if (!dropped) {
				return;
			}

			isAfterDrag = true;
			window.setTimeout(() => {
				isAfterDrag = false;
			});
			latest.current.onDrop(dropped.blockId, dropped.gap);
		};

		const handleKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape' && current) {
				stop();
			}
		};

		window.addEventListener('pointerdown', handlePointerDown, true);
		window.addEventListener('pointermove', handlePointerMove, true);
		window.addEventListener('pointerup', handlePointerUp, true);
		window.addEventListener('pointercancel', stop, true);
		window.addEventListener('keydown', handleKey, true);

		return () => {
			stop();
			window.removeEventListener('pointerdown', handlePointerDown, true);
			window.removeEventListener('pointermove', handlePointerMove, true);
			window.removeEventListener('pointerup', handlePointerUp, true);
			window.removeEventListener('pointercancel', stop, true);
			window.removeEventListener('keydown', handleKey, true);
		};
	}, [isActive]);

	return drag;
};

// How long the preview waits after a kind of block was added or removed before it reads the data again, so a few quick
// changes in the editor lead to one read.
const DATA_DELAY_MS = 300;

// Reads, for each kind of block among these names that has a loader (its `load` in contentBlocks.ts), what it shows,
// with the signed-in client, and gives how to fill each block of that kind.
const loadPageFills = async (blockNames: string[]): Promise<Record<string, FillBlock>> => {
	const fills: Record<string, FillBlock> = {};

	await Promise.all(blockNames.map(async (kind) => {
		const load = CONTENT_BLOCKS[kind]?.load;

		if (load) {
			fills[kind] = await load(getSupabase());
		}
	}));

	return fills;
};

// What the blocks show from other modules (events, posts, the team, the supporters), read as the site's build reads it,
// so the preview shows what the site will show. It is read once for the kinds of block on the page, and again only when
// a kind is added or removed: typing changes the blocks' own props, which are filled at once with what is already read.
// Until the first read is done, the blocks show what is stored in them.
const usePageFills = (blocks: PageBlock[]): Record<string, FillBlock> | undefined => {
	const [pageFills, setPageFills] = useState<Record<string, FillBlock>>();
	const names = new Set(blocks.map((block) => block.block));
	const blockNames = [...names].toSorted().join(' ');

	useEffect(() => {
		if (!blockNames) {
			return undefined;
		}

		// A read that a newer one replaced may not finish last and win.
		let isCurrent = true;
		const timer = window.setTimeout(() => {
			loadPageFills(blockNames.split(' '))
				.then((loaded) => {
					if (isCurrent) {
						setPageFills(loaded);
					}
				})
				// Without the data the blocks keep showing what is stored in them.
				.catch(() => undefined);
		}, DATA_DELAY_MS);

		return () => {
			isCurrent = false;
			window.clearTimeout(timer);
		};
	}, [blockNames]);

	return pageFills;
};

// The blocks with what was read laid over their stored props. A block whose fill gives nothing keeps what is stored,
// so an EventDetail block without a chosen event still asks to choose one; the built site (loadPage.ts) leaves such a
// block out instead.
const fillPreviewBlocks = (blocks: PageBlock[], pageFills: Record<string, FillBlock>): PageBlock[] => blocks.map((block) => {
	const data = pageFills[block.block]?.(block.props);

	if (!data) {
		return block;
	}

	return {
		...block,
		// The stored props are JSON; what a loader gives is the block's own props, which are JSON as well.
		props: {
			...block.props,
			...data,
		} as PageBlock['props'],
	};
});

// The preview itself. It loads the row named in the address, then follows the editor: while someone types in the
// dashboard, the editor sends the blocks as they are through postMessage, so the frame changes at once, before the
// draft is saved. Only messages from this same site, from the window around the frame, are read.
const Preview = () => {
	const searchParams = useSearchParams();
	const pageId = Number(searchParams.get('pagina'));
	const postId = Number(searchParams.get('post'));
	// ?blok: one block on its own, without the menu bar and footer around it ("Blok toevoegen" shows the chosen block so).
	// Its block comes from the editor only.
	const isBlockOnly = searchParams.has('blok');
	const [content, setContent] = useState<PreviewContent>({ kind: 'loading' });
	// What every page on the site holds for the frame, and the team's faces, read once: the frame of a page (its own menu
	// bar and footer, or Home's) is drawn from these the way the build draws it (buildPageFrame).
	const [frameData, setFrameData] = useState<{ pages: FramePage[]; teamFaces: AvatarProps[] }>();
	// Whether the editor sent the blocks: then they are newer than what the database had, and the load must not replace
	// them when it finishes later.
	const isFollowingEditor = useRef(false);

	useEffect(() => {
		if (isBlockOnly) {
			return;
		}

		const load = async (): Promise<PreviewContent> => {
			if (pageId) {
				return loadPageVersion(pageId);
			}

			if (postId) {
				const post = await loadPost(postId);

				return post
					? {
						kind: 'post',
						post,
					}
					: { kind: 'nothing' };
			}

			return { kind: 'nothing' };
		};

		load()
			.then((loaded) => {
				if (!isFollowingEditor.current) {
					setContent(loaded);
				}
			})
			.catch(() => setContent({ kind: 'nothing' }));
	}, [pageId, postId, isBlockOnly]);

	useEffect(() => {
		if (isBlockOnly) {
			return;
		}

		Promise.all([
			loadFramePages(getSupabase()),
			loadTeamFaces(getSupabase()),
		])
			.then(([pages, teamFaces]) => setFrameData({
				pages,
				teamFaces,
			}))
			// Without them the page shows without its menu bar and footer.
			.catch(() => setFrameData(undefined));
	}, [isBlockOnly]);

	const [marks, setMarks] = useState<EditorMarks>({});
	// The block the editor asked to scroll to and how, until it is marked and scrolled to.
	const scrollRequest = useRef<{ blockId: string; block: ScrollLogicalPosition }>(undefined);
	// The first scroll jumps (the frame just opened); after that the page glides to the chosen block.
	const hasScrolled = useRef(false);
	// The blocks that are on the page: not hidden, and known to the site. A hidden block is shown only while it is chosen
	// to be edited, dimmed, so its fields can still be filled in while it is off the site. Each is one section of <main>,
	// in this order.
	const isChosenHidden = (block: PageBlock) => marks.isEditing === true && block.id === marks.selectedId;
	const onPage = content.kind === 'page'
		? content.blocks.filter((block) => (!block.hidden || isChosenHidden(block)) && CONTENT_BLOCKS[block.block])
		: [];

	useEditorEvents(marks.isInert === true, marks.isEditing === true, marks.hasMenu === true);

	// The name on the label that follows a dragged block. The editor names the block under the pointer, which is the one
	// pressed, and the chosen one.
	const getBlockLabel = (blockId: string): string => {
		if (blockId === marks.hoveredId && marks.hoveredLabel) {
			return marks.hoveredLabel;
		}

		if (blockId === marks.selectedId && marks.selectedLabel) {
			return marks.selectedLabel;
		}

		return 'Blok';
	};

	// Blocks can be dragged in the page only while they can be chosen (an inert frame) and the editor may move them.
	const canMove = marks.isEditing === true && marks.canMove === true;
	// A block let go in a gap lands above the block that is there, or below the last one.
	const frameDrag = useBlockDrag(
		canMove,
		getBlockLabel,
		(blockId, gap) => tellEditor({
			kind: 'dac-preview-move',
			blockId,
			beforeId: onPage[gap]?.id,
		}),
	);

	const pageFills = usePageFills(content.kind === 'page' ? content.blocks : []);

	useEffect(() => {
		const handleMessage = (event: MessageEvent<EditorMessage>) => {
			if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.kind !== 'dac-preview') {
				return;
			}

			isFollowingEditor.current = true;
			setContent({
				kind: 'page',
				blocks: event.data.blocks,
				frame: event.data.frame,
			});
			setMarks(event.data.marks);
			scrollRequest.current = event.data.scrollTo
				? {
					blockId: event.data.scrollTo,
					block: event.data.scrollBlock ?? 'start',
				}
				: undefined;
		};

		window.addEventListener('message', handleMessage);

		// The editor sends the blocks when it hears this: a message sent before this listener was there would be lost.
		if (window.parent !== window) {
			tellEditor({ kind: 'dac-preview-ready' });
		}

		return () => window.removeEventListener('message', handleMessage);
	}, []);

	// The editor's marks go on the sections themselves as data attributes (Preview.scss draws them): a wrapper around a
	// block would break the page's styles, which apply to the sections directly in <main>. Each section also gets the id
	// of its block, so a click or the pointer can be traced back to it.
	useEffect(() => {
		const root = document.documentElement;
		const sections = [...(document.querySelector('main')?.children ?? [])];

		// In the editor nothing of the site looks clickable either (Preview.scss).
		root.toggleAttribute('data-inert', marks.isInert === true);
		// One block on its own ("Blok toevoegen") stands in the middle of the frame, on the colour of the dialog around
		// it, instead of at the top of a white page (Preview.scss).
		root.toggleAttribute('data-preview-block', isBlockOnly);
		// Blocks that can be dragged show the grab hand (Preview.scss).
		root.toggleAttribute('data-can-move', canMove);
		// How far the editor shrinks the frame: Preview.scss draws the marks that much larger, so they keep their size.
		root.style.setProperty('--editor-zoom', String(marks.zoom ?? 1));

		// The menu bar and the footer are marked and chosen like a block (the editor shows their fields).
		const frameParts = FRAME_PARTS.map((part) => ({
			id: part.id,
			element: document.querySelector(part.selector),
		}));

		for (const element of [...sections, ...frameParts.map((part) => part.element)]) {
			for (const name of MARK_ATTRIBUTES) {
				element?.removeAttribute(name);
			}
		}

		if (!marks.isEditing) {
			return;
		}

		onPage.forEach((block, index) => sections[index]?.setAttribute('data-editor-block', block.id));

		for (const part of frameParts) {
			part.element?.setAttribute('data-editor-block', part.id);
		}

		// The element of a block, or of the menu bar or the footer, by the id the editor knows it by.
		const findMarked = (blockId?: string): Element | undefined => sections[onPage.findIndex((block) => block.id === blockId)]
			?? frameParts.find((part) => part.id === blockId)?.element
			?? undefined;

		// While a block is dragged in the page, it is dimmed and only where it lands is marked; not where it already is.
		if (frameDrag) {
			const from = onPage.findIndex((block) => block.id === frameDrag.blockId);

			sections[from]?.setAttribute('data-editor-moving', '');

			if (frameDrag.gap !== from && frameDrag.gap !== from + 1) {
				markDrop(sections, frameDrag.gap, frameDrag.label);
			}

			return;
		}

		// While a block is dragged in the editor's list, only where it lands is marked.
		if (marks.dropIndex !== undefined && content.kind === 'page') {
			// The gap among all blocks, counted among the blocks that are on the page.
			const gap = content.blocks.slice(0, marks.dropIndex).filter((block) => onPage.includes(block)).length;

			markDrop(sections, gap, marks.dropLabel);

			return;
		}

		const hovered = findMarked(marks.hoveredId);

		if (hovered && marks.hoveredId !== marks.selectedId && marks.hoveredLabel) {
			hovered.setAttribute('data-editor-hover', marks.hoveredLabel);
		}

		const selected = findMarked(marks.selectedId);

		if (!selected || !marks.selectedLabel) {
			return;
		}

		if (onPage.find((block) => block.id === marks.selectedId)?.hidden) {
			selected.setAttribute('data-editor-hidden', '');
			selected.setAttribute('data-editor-label', `${marks.selectedLabel} · verborgen`);
		} else {
			selected.setAttribute('data-editor-label', marks.selectedLabel);
		}

		// Scrolled here, after the mark is on the section: before React has drawn the new marks there is nothing to
		// scroll to yet. 'auto' follows the page's scroll-behavior (Preview.scss): a glide, or a jump for whoever asked
		// their computer for less motion.
		const request = scrollRequest.current;

		if (request && request.blockId === marks.selectedId) {
			selected.scrollIntoView({
				block: request.block,
				behavior: hasScrolled.current ? 'auto' : 'instant',
			});
			scrollRequest.current = undefined;
			hasScrolled.current = true;
		}
	});

	// The menu bar and the footer around a page or a post, as the site will draw them. For a page the editor's draft takes
	// the place of its live version, so a change to its own menu bar or footer, or to its current item, shows at once.
	let frame: PageFrame | undefined;

	if (frameData && content.kind === 'page' && content.frame) {
		const draftFrame = content.frame;
		const otherPages = frameData.pages.filter((page) => page.path !== draftFrame.path);

		frame = buildPageFrame([...otherPages, draftFrame], draftFrame.path, frameData.teamFaces);
	}

	if (frameData && content.kind === 'post') {
		frame = buildPageFrame(frameData.pages, POST_PATH, frameData.teamFaces);
	}

	if (content.kind === 'page') {
		return (
			<SiteFrame
				navigation={frame?.navigation}
				footer={frame?.footer}
			>
				<PageBlocks items={pageFills ? fillPreviewBlocks(onPage, pageFills) : onPage} />
				{/* The label follows the pointer above everything, outside <main>, whose sections are the blocks. */}
				{frameDrag && createPortal((
					<div
						className="preview-drag"
						// It follows the pointer; no class can know where that is.
						style={{
							insetInlineStart: frameDrag.x,
							insetBlockStart: frameDrag.y,
						}}
					>
						<span className="preview-drag-chip">{frameDrag.label}</span>
					</div>
				), document.body)}
			</SiteFrame>
		);
	}

	if (content.kind === 'post') {
		return (
			<SiteFrame
				navigation={frame?.navigation}
				footer={frame?.footer}
			>
				<Article
					post={content.post}
					morePosts={[]}
				/>
			</SiteFrame>
		);
	}

	return (
		<SiteFrame>
			<Section size="s">
				<Container>
					<p className="body">{content.kind === 'loading' ? 'Laden…' : 'Hier is niets om te laten zien.'}</p>
				</Container>
			</Section>
		</SiteFrame>
	);
};

export default Preview;

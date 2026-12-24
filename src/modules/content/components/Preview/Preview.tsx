'use client';

// 'use client': all of this happens in the browser.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { SignedInContext } from '@/hooks/useIsSignedIn';
import { buildPostSitePath } from '@/lib/urls/buildContentUrls';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import PageBlocks from '@/materials/contentBlocks/PageBlocks/PageBlocks';
import SiteFrame from '@/materials/structures/SiteFrame/SiteFrame';
import Article from '@/modules/content/components/Article/Article';
import PreviewDragLabel from '@/modules/content/components/PreviewDragLabel/PreviewDragLabel';
import { buildPageFrame, type PageFrame } from '@/modules/content/data/pageFrame';
import { fillPreviewBlocks, pageFillsQuery, previewFrameQuery, previewQuery } from '@/modules/content/data/preview';
import type { PreviewContent } from '@/modules/content/data/preview';
import { useBlockDrag } from '@/modules/content/hooks/useBlockDrag';
import { useEditorEvents } from '@/modules/content/hooks/useEditorEvents';
import { useEditorMarks, type ScrollRequest } from '@/modules/content/hooks/useEditorMarks';
import type { PageBlock } from '@/modules/content/lib/pageVersion';
import { tellEditor, type EditorMarks, type EditorMessage } from '@/modules/content/lib/previewMessages';

// A post lives under /nieuws/, so its preview gets the frame of a post: that of the page above it (buildPageFrame).
const POST_PATH = buildPostSitePath('post');

// How long the preview waits after a kind of block was added or removed before it reads the data again, so a few quick
// changes in the editor lead to one read.
const DATA_DELAY_MS = 300;

/**
 * Preview is a page or a post of the site as it will look before it is live, for the editors. It loads the version that
 * is not live yet; inside the page editor's frame it follows the blocks the editor sends while someone types, and its
 * hooks keep the site from responding, put the editor's marks on the page, and pass clicks, keys and drags back.
 *
 * The preview itself. It loads the row named in the address, then follows the editor: while someone types in the
 * dashboard, the editor sends the blocks as they are through postMessage, so the frame changes at once, before the
 * draft is saved. Only messages from this same site, from the window around the frame, are read.
 */
const Preview = () => {
	const searchParams = useSearchParams();
	const pageId = Number(searchParams.get('pagina'));
	const postId = Number(searchParams.get('post'));
	// ?blok: one block on its own, without the menu bar and footer around it ("Blok toevoegen" shows the chosen block so).
	// Its block comes from the editor only.
	const isBlockOnly = searchParams.has('blok');
	const loaded = useQuery({
		...previewQuery(pageId, postId),
		enabled: !isBlockOnly,
	});
	// The blocks the editor sent: they are newer than what the database had, so once they arrived they win over the load,
	// also when it finishes later.
	const [sentContent, setSentContent] = useState<PreviewContent>();
	const content = sentContent ?? loaded.data;
	const frameData = useQuery({
		...previewFrameQuery(),
		enabled: !isBlockOnly,
	}).data;

	const [marks, setMarks] = useState<EditorMarks>({});
	// The block the editor asked to scroll to with its last message, and how.
	const [scrollRequest, setScrollRequest] = useState<ScrollRequest>();
	// Every block of a page in its order; none for a post.
	const pageBlocks = content?.kind === 'page' ? content.blocks : [];
	// The blocks that are on the page: not hidden, and known to the site. A hidden block is shown only while it is chosen
	// to be edited, dimmed, so its fields can still be filled in while it is off the site. Each is one section of <main>,
	// in this order.
	const isChosenHidden = (block: PageBlock) => marks.isEditing === true && block.id === marks.selectedId;
	const visibleBlocks = pageBlocks.filter((block) => (!block.hidden || isChosenHidden(block)) && CONTENT_BLOCKS[block.block]);

	useEditorEvents(marks);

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
			beforeId: visibleBlocks[gap]?.id,
		}),
	);

	// The kinds of block on the page, sorted, in one string: what the blocks show from other modules is read again only
	// when a kind is added or removed, a moment after the last change.
	const blockKinds = new Set(pageBlocks.map((block) => block.block));
	const blockNames = [...blockKinds].toSorted().join(' ');
	const fillNames = useDebouncedValue(blockNames, DATA_DELAY_MS);
	const pageFills = useQuery(pageFillsQuery(fillNames)).data;

	useEffect(() => {
		const handleMessage = (event: MessageEvent<EditorMessage>) => {
			if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.kind !== 'dac-preview') {
				return;
			}

			setSentContent({
				kind: 'page',
				blocks: event.data.blocks,
				frame: event.data.frame,
			});
			setMarks(event.data.marks);
			setScrollRequest(event.data.scrollTo
				? {
					blockId: event.data.scrollTo,
					block: event.data.scrollBlock ?? 'start',
				}
				: undefined);
		};

		window.addEventListener('message', handleMessage);

		// The editor sends the blocks when it hears this: a message sent before this listener was there would be lost.
		if (window.parent !== window) {
			tellEditor({ kind: 'dac-preview-ready' });
		}

		return () => window.removeEventListener('message', handleMessage);
	}, []);

	useEditorMarks({
		marks,
		blocks: pageBlocks,
		visibleBlocks,
		drag: frameDrag,
		isBlockOnly,
		canMove,
		scrollRequest,
	});

	// The menu bar and the footer around a page or a post, as the site will draw them. For a page the editor's draft takes
	// the place of its live version, so a change to its own menu bar or footer, or to its current item, shows at once.
	let frame: PageFrame | undefined;

	if (frameData && content?.kind === 'page' && content.frame) {
		const draftFrame = content.frame;
		const otherPages = frameData.pages.filter((page) => page.path !== draftFrame.path);

		frame = buildPageFrame([...otherPages, draftFrame], draftFrame.path, frameData.fills);
	}

	if (frameData && content?.kind === 'post') {
		frame = buildPageFrame(frameData.pages, POST_PATH, frameData.fills);
	}

	// The editor is signed in, but the preview shows the menu bar as a visitor who is not sees it: with "Inloggen", so
	// a change to it shows here.
	if (content?.kind === 'page') {
		return (
			<SignedInContext.Provider value={false}>
				<SiteFrame
					navigation={frame?.navigation}
					footer={frame?.footer}
				>
					<PageBlocks items={pageFills ? fillPreviewBlocks(visibleBlocks, pageFills) : visibleBlocks} />
					{frameDrag && (
						<PreviewDragLabel
							value={frameDrag.label}
							x={frameDrag.x}
							y={frameDrag.y}
						/>
					)}
				</SiteFrame>
			</SignedInContext.Provider>
		);
	}

	if (content?.kind === 'post') {
		return (
			<SignedInContext.Provider value={false}>
				<SiteFrame
					navigation={frame?.navigation}
					footer={frame?.footer}
				>
					<Article
						post={content.post}
						morePosts={[]}
					/>
				</SiteFrame>
			</SignedInContext.Provider>
		);
	}

	// Nothing to show yet: still loading, or with ?blok waiting for the editor; a failed load has nothing to show.
	const isLoading = content === undefined && !loaded.isError;

	return (
		<SiteFrame>
			<Section size="s">
				<Container>
					<p className="body">{isLoading ? 'Laden…' : 'Hier is niets om te laten zien.'}</p>
				</Container>
			</Section>
		</SiteFrame>
	);
};

export default Preview;

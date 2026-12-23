// The click in the page in the middle, and the field it asks the right side to bring into view.

import { useState } from 'react';

import type { BlockFieldFocusRequest } from '@/modules/content/components/BlockFields/BlockFields';
import type { ClickedContent } from '@/modules/content/components/SitePreview/SitePreview';
import type { PageEditorPanelKey } from '@/modules/content/hooks/usePageEditorChoice';
import { findClickedField } from '@/modules/content/lib/findClickedField';
import type { PageBlock } from '@/modules/content/lib/pageVersion';
import { isPartId } from '@/modules/content/lib/pageVersion';

type PreviewClickOptions = {
	// The blocks of the draft, in their order.
	blocks: PageBlock[];
	// The page's own menu bar and footer as blocks (not Home's).
	ownParts: PageBlock[];
	// The chosen block, menu bar or footer, if any.
	selectedId?: string;
	// The panel the right side shows.
	panel: PageEditorPanelKey;
	// Chooses a block, the menu bar or the footer and shows its fields.
	onSelect: (id: string) => void;
};

export const usePreviewClick = ({
	blocks,
	ownParts,
	selectedId,
	panel,
	onSelect,
}: PreviewClickOptions) => {
	// The field the fields on the right bring into view and focus, after a click on its text or photo in the page.
	const [focusRequest, setFocusRequest] = useState<BlockFieldFocusRequest>();

	// A click on a block in the page chooses it; a click on a text or a photo of the chosen block brings its field into
	// view on the right and focuses it. Words that are in no field (they come from somewhere else) do nothing.
	const handleBlockClick = (blockId: string, clicked: ClickedContent) => {
		const block = [...blocks, ...ownParts].find((other) => other.id === blockId);

		// A menu bar or footer that follows Home has no fields here: it is chosen, which shows how to make it its own.
		if (!block) {
			if (isPartId(blockId)) {
				onSelect(blockId);
			}

			return;
		}

		if (blockId !== selectedId || panel !== 'block') {
			onSelect(blockId);

			return;
		}

		const path = findClickedField(block, clicked);

		if (path) {
			setFocusRequest((current) => ({
				path,
				count: (current?.count ?? 0) + 1,
			}));
		}
	};

	return {
		focusRequest,
		handleBlockClick,
	};
};

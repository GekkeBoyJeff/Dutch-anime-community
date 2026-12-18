// The draft of the page with its undo history ("Ongedaan maken"), starting from the page as it was opened
// (getOpenedDraft), and the changes the editor makes to its blocks, to one block's fields, to its own menu bar or footer,
// and to its settings.

import { useEditHistory } from '@/hooks/useEditHistory';
import type { PartProps } from '@/modules/content/data/sitePages';
import type { PageBlock, PageContent, PageSettings, PartId } from '@/modules/content/lib/pageVersion';

export const usePageDraft = (opened: PageContent) => {
	const history = useEditHistory<PageContent>(opened);

	// A change to the blocks, as one step for "Ongedaan maken"; typing in one field (group) is one step. It gets the
	// blocks as they are at that moment, so a toast's "Ongedaan maken" that runs after more changes keeps them.
	const changeBlocks = (update: (current: PageBlock[]) => PageBlock[], group?: string) => {
		history.change((draft) => ({
			...draft,
			blocks: update(draft.blocks),
		}), group);
	};

	// A change to the page's own menu bar or footer, or undefined to follow Home again, as one step for "Ongedaan maken".
	const changePart = (id: PartId, props: PartProps | undefined, group?: string) => {
		history.change((draft) => ({
			...draft,
			navigation: id === 'navigation' ? props : draft.navigation,
			footer: id === 'footer' ? props : draft.footer,
		}), group);
	};

	// A change in the fields of one block; typing in one field is one step.
	const changeBlockProps = (blockId: string, props: PageBlock['props'], fieldPath: string) => {
		changeBlocks((current) => current.map((block) => (block.id === blockId
			? {
				...block,
				props,
			}
			: block)), `${blockId}:${fieldPath}`);
	};

	// A change in the page's own settings (the gear); typing in one field is one step.
	const changeSettings = (next: PageSettings, field: string) => {
		history.change((draft) => ({
			...draft,
			settings: next,
		}), `page:${field}`);
	};

	return {
		history,
		changeBlocks,
		changePart,
		changeBlockProps,
		changeSettings,
	};
};

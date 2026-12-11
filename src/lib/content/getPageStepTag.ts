// What: the tag of a page's step that waits for the web developer, was sent back, or is live: its words and its colour.
// Why: "Inhoud › Pagina's" and the bar of the page editor say these steps the same way, so a change to one changes
// both. A draft reads differently in each (a tag in the list, the time it was saved in the editor), so each screen
// writes its own.
// Use: const tag = getPageStepTag('waiting', isWebDeveloper, webDeveloperName);

import type { TagProps } from '@/materials/basics/Tag/Tag';

// The steps of a version (page_version_status) that every screen says the same way.
type PageStep = 'waiting' | 'returned' | 'live';

export const getPageStepTag = (step: PageStep, isWebDeveloper: boolean, developerName: string): TagProps => {
	if (step === 'waiting') {
		return {
			value: isWebDeveloper ? 'Wacht op jou' : `Wacht op ${developerName}`,
			tone: 'yellow',
		};
	}

	if (step === 'returned') {
		return {
			value: 'Teruggestuurd',
			tone: 'red',
		};
	}

	return {
		value: 'Live',
		tone: 'good',
	};
};

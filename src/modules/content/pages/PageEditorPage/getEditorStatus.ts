// Where the version stands, for the bar: a failed save in red, waiting or sent back as everywhere, a draft as quiet text
// with the time it was saved, and otherwise "Live".

import { formatDate } from '@/lib/formatDates';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { LoadedPage } from '@/modules/content/data/sitePages';
import { getPageStepTag } from '@/modules/content/lib/getPageStepTag';
import type { Tables } from '@/types/database.types';

// Whether the loaded page waits for the one who opened it: a version sent to the web developer, opened by them. They read
// what changed, can still change it, and approve it.
export const isWaitingForViewer = (page: LoadedPage, isWebDeveloper: boolean): boolean => page.open?.status === 'waiting' && isWebDeveloper;

// What the editor's bar says about the version.
type EditorStatusSource = {
	hasSaveFailed: boolean;
	openStatus?: Tables<'page_versions'>['status'];
	isWebDeveloper: boolean;
	developerName: string;
	openVersionId?: number;
	savedAt?: string;
};

export const getEditorStatus = ({
	hasSaveFailed,
	openStatus,
	isWebDeveloper,
	developerName,
	openVersionId,
	savedAt,
}: EditorStatusSource): TagProps => {
	if (hasSaveFailed) {
		return {
			value: 'Niet opgeslagen',
			tone: 'red',
		};
	}

	if (openStatus === 'waiting' || openStatus === 'returned') {
		return getPageStepTag(openStatus, isWebDeveloper, developerName);
	}

	if (openVersionId !== undefined) {
		return { value: savedAt ? `Concept · opgeslagen ${formatDate(savedAt, 'time')}` : 'Concept' };
	}

	return getPageStepTag('live', isWebDeveloper, developerName);
};

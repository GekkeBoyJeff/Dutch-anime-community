// Where the version stands, for the bar: a failed save in red, waiting or sent back as everywhere, a draft as quiet text
// with the time it was saved, and otherwise "Live".

import { formatDate } from '@/lib/formatDates';
import { getPageStepTag } from '@/modules/content/lib/getPageStepTag';

// Whether the loaded page waits for the one who opened it: a version sent to the web developer, opened by them. They read
// what changed, can still change it, and approve it.
export const isWaitingForViewer = (page, isWebDeveloper) => page.open?.status === 'waiting' && isWebDeveloper;

// What the editor's bar says about the version.
export const getEditorStatus = ({
	hasSaveFailed,
	openStatus,
	isWebDeveloper,
	developerName,
	openVersionId,
	savedAt,
}) => {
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

// What: the header of a page that changes a published event: its name, as a step ("Aanpassen") under the event's own page.
// Why: a meetup is changed in the plan form and a con in the steps it was made in, and both stand under the event's page.
// Use: <DashboardPage {...getChangeEventHeader(event)} …>

import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { Tables } from '@/types/database.types';

export const getChangeEventHeader = ({ id, name }: Pick<Tables<'events'>, 'id' | 'name'>): DashboardPageHeader => {
	const eventUrl = buildEventPageUrl(id);

	return {
		currentPath: eventUrl,
		title: name,
		parent: {
			value: name,
			url: eventUrl,
		},
		crumb: 'Aanpassen',
		tag: {
			value: 'Live',
			tone: 'good',
		},
	};
};

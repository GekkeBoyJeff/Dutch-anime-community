// What: the kinds of results the viewer can find with the search of the dashboard.
// Why: the search offers a scope ("Leden", "Cons") only to whoever has access to it. It is the same access the loader looks
// with (data/search.ts), so no scope stays empty for a member.
// Use: <DashboardSearch kinds={getSearchKinds(map)} … />

import type { ViewerMap } from '@/lib/dashboardModules';
import type { SearchKind } from '@/modules/dashboard/components/DashboardSearch/DashboardSearch';

export const getSearchKinds = (map: ViewerMap): SearchKind[] => {
	const membersAccess = map.access.members;
	const eventsAccess = map.access.events;
	const kinds: SearchKind[] = ['page'];

	if (membersAccess !== 'none') {
		kinds.push('member');
	}

	if (eventsAccess !== 'none') {
		kinds.push('event');
	}

	if (map.access.cons !== 'none') {
		kinds.push('convention', 'contact', 'document');
	}

	if (membersAccess === 'edit' || eventsAccess === 'edit') {
		kinds.push('action');
	}

	return kinds;
};

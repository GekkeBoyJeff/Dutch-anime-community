// What: the kinds of results the viewer can find with the search of the dashboard.
// Why: the search offers a scope ("Leden", "Cons") only to whoever has access to it. It is the same access the loader looks
// with (data/search.ts), so no scope stays empty for a member.
// Use: <DashboardSearch kinds={getSearchKinds(map)} … />

import { getModuleAccess } from '@/lib/dashboardModules';
import type { ViewerMap } from '@/lib/dashboardModules';
import type { SearchKind } from '@/modules/dashboard/components/DashboardSearch/DashboardSearch';

export const getSearchKinds = (map: ViewerMap): SearchKind[] => {
	const membersAccess = getModuleAccess(map.modules, 'members');
	const eventsAccess = getModuleAccess(map.modules, 'events');
	const kinds: SearchKind[] = ['page'];

	if (membersAccess !== 'none') {
		kinds.push('member');
	}

	if (eventsAccess !== 'none') {
		kinds.push('event');
	}

	if (getModuleAccess(map.modules, 'cons') !== 'none') {
		kinds.push('convention', 'contact', 'document');
	}

	if (membersAccess === 'edit' || eventsAccess === 'edit') {
		kinds.push('action');
	}

	return kinds;
};

'use client';

// 'use client' makes this page also run in the browser: it reads the signed-in member's menu from useDashboard().

import { useDashboard } from '@/hooks/useDashboard';
import { filterModulesByKeys } from '@/lib/dashboardModules';
import PlaceholderPage from '@/materials/dashboard/PlaceholderPage/PlaceholderPage';

// "Beheer › Koppelingen": in the menu, but its screen is not built yet, so it says "Binnenkort".

const MemberLinksPage = () => {
	const dashboard = useDashboard();
	const [manageModule] = filterModulesByKeys(dashboard, ['manage']);

	return (
		<PlaceholderPage module={manageModule} />
	);
};

export default MemberLinksPage;

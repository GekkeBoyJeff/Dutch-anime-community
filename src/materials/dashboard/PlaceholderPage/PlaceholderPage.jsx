'use client';

import { usePathname } from 'next/navigation';

import { findHelpLink } from '@/lib/dashboardModules';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

/**
 * PlaceholderPage is a dashboard page whose screen is not built yet: in DashboardPage like every page, so the menu and
 * the header already say where you are, with an empty state under the header. It has no data, so it passes the frame
 * no query, and its route file only re-exports it.
 *
 * Pages in the menu that have no screen yet ("Koppelingen", "Help", "Handboek") show it, and it says "Binnenkort.". A
 * page of a module takes its name from the module's pages; Help and the handbook, outside the modules, from their link
 * in the menu.
 */
const PlaceholderPage = () => {
	const pathname = usePathname();

	return (
		<DashboardPage title={findHelpLink(pathname)?.label}>
			<EmptyState
				amelia="peeking"
				text="Binnenkort."
			/>
		</DashboardPage>
	);
};

export default PlaceholderPage;

'use client';

// PlaceholderPage is a dashboard page whose screen is not built yet: the same header as every page, so the menu and the
// header already say where you are, and an empty state under it. Like DashboardPage it reads the modules from the
// layout and its place from the address, so its route file only re-exports it.

import { usePathname } from 'next/navigation';

import { useDashboard } from '@/hooks/useDashboard';
import { findHelpLink } from '@/lib/dashboardModules';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';

// Pages in the menu that have no screen yet ("Koppelingen", "Help", "Handboek") show it, and it says "Binnenkort.". A
// page of a module takes its name from the module's pages; Help and the handbook, outside the modules, from their link
// in the menu.
const PlaceholderPage = () => {
	const pathname = usePathname();
	const { modules } = useDashboard();

	return (
		<>
			<DashboardHeader
				modules={modules}
				currentPath={pathname}
				title={findHelpLink(pathname)?.label}
			/>
			<EmptyState
				amelia="peeking"
				text="Binnenkort."
			/>
		</>
	);
};

export default PlaceholderPage;

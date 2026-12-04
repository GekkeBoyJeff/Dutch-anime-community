'use client';

// PlaceholderPage is a dashboard page whose screen is not built yet: the same header as every page, so the menu and the
// header already say where you are, and an empty state under it. It runs in the browser ('use client') because it reads
// the current address with usePathname, which only exists there in a static export.

import { usePathname } from 'next/navigation';

import type { DashboardModule } from '@/lib/dashboardModules';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';

export type PlaceholderPageProps = {
	// The module the page belongs to, for the breadcrumb and the tabs of its pages ("Beheer" for "Koppelingen"). Leave
	// it out for a page outside the modules ("Help", "Handboek").
	module?: DashboardModule;
	// The title, for a page outside the modules ("Help", "Handboek"). A page of a module takes its name from
	// dashboardModules.
	title?: string;
};

// Pages in the menu that have no screen yet ("Koppelingen", "Help", "Handboek") show it, and it says "Binnenkort.".
const PlaceholderPage = ({
	module,
	title,
}: PlaceholderPageProps) => {
	const pathname = usePathname();

	return (
		<>
			<DashboardHeader
				modules={module ? [module] : []}
				currentPath={pathname}
				title={title}
			/>
			<EmptyState
				amelia="peeking"
				text="Binnenkort."
			/>
		</>
	);
};

export default PlaceholderPage;

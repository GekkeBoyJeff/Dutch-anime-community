// What: the round "Filter" button beside the title of "Formulieren" and "Mail" on a phone, which opens the Filter of
// the inbox as a sheet.
// Why: on a phone the Filter stands beside the page's title instead of above the list, on both pages the same.
// Use: actions={[buildFilterHeaderAction(() => setIsFilterOpen(true))]}

import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';

export const buildFilterHeaderAction = (onOpen: () => void): HeaderAction => ({
	ariaLabel: 'Filter',
	icon: 'list-filter',
	variant: 'outline',
	mobilePlace: 'title',
	onClick: onOpen,
});

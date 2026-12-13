// What: the button "Afsluiting" in the header of "Berichten › Formulieren" and "Berichten › Mail", below the desktop
// width, in the tab bar.
// Why: below the desktop width Formulieren and Mail are the module's tabs and "Afsluiting" is in the menu only, so both
// pages open it with the same button.
// Use: <DashboardPage actions={openedFromUrl ? undefined : [CLOSING_HEADER_ACTION]} …>

import { CLOSING_URL } from '@/lib/messages/buildMessageUrls';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';

export const CLOSING_HEADER_ACTION: HeaderAction = {
	value: 'Afsluiting',
	icon: 'edit',
	url: CLOSING_URL,
	variant: 'secondary',
	isMobileOnly: true,
};

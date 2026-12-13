// What: the header of every page of "Jij": the signed-in member's name, Discord name and rank, as DashboardPage takes
// them. Below the desktop width Jij's pages show as tabs under it by themselves, except on "Overzicht", whose name
// stands large on the page colour without tabs (its own header adds the look 'hero').
// Why: every page of "Jij" has the same header, and the member comes from the dashboard's layout, so the header shows
// at once while the page loads its own data.
// Use: <DashboardPage {...getMeHeader(own)} actions={…} query={…} failedText="…">

import type { OwnMember } from '@/data/me/viewer';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';

export const getMeHeader = (own: OwnMember): DashboardPageHeader => ({
	title: own.name,
	facts: [
		{ text: own.handle },
		{ text: own.rankLabel },
	],
});

// What: the header of every page of "Jij": the signed-in member's name, photo, Discord name and rank, as DashboardPage
// takes them; Jij's pages show as tabs by themselves.
// Why: every page of "Jij" has the same header, and the member comes from the dashboard's layout, so the header shows
// at once while the page loads its own data.
// Use: <DashboardPage {...getMeHeader(own)} actions={…} query={…} failedText="…">

import type { OwnMember } from '@/hooks/useDashboard';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';

export const getMeHeader = (own: OwnMember): DashboardPageHeader => ({
	title: own.name,
	avatar: { src: own.avatarUrl },
	facts: [
		{ text: own.handle },
		{ text: own.rankLabel },
	],
});

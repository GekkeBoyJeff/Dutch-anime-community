// DashboardPanel is the white panel in the dashboard's frame that a page stands in, or the frame's own message when the
// page cannot be shown. In the frame (DashboardShell) it fills the rest of the height, so a short page still stands on
// white down to the foot of the screen; a page's header that stands on the page colour (DashboardHeader's 'hero') stands
// above it. It sets --dashboard-panel-padding-inline to the room at its sides at each width, for a part that runs to its
// edges (the chat of an open conversation in "Berichten" on a phone).

import type { ReactNode } from 'react';

export type DashboardPanelProps = {
	// What stands in the panel: the page (DashboardPage), or the frame's message.
	children: ReactNode;
};

const DashboardPanel = ({ children }: DashboardPanelProps) => (
	<div
		className="dashboard-panel"
		data-colorset="white"
	>
		{children}
	</div>
);

export default DashboardPanel;

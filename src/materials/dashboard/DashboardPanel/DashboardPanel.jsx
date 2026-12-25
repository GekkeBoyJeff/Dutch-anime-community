import type { ReactNode } from 'react';

export type DashboardPanelProps = {
	// What stands in the panel: the page (DashboardPage), or the frame's message.
	children: ReactNode;
};

/**
 * DashboardPanel is the white panel in the dashboard's frame that a page stands in, or the frame's own message when the
 * page cannot be shown. In the frame (DashboardShell) it fills the rest of the height, so a short page still stands on
 * white down to the foot of the screen, or below the desktop width to just above the tab bar; the page's header stands
 * above it on the page colour. Nothing in it gets a
 * line around it: it marks itself data-cards="flat", so a card in it draws no surface of its own (Card), and a table
 * in it has no line around it (DataTable's --data-table-frame). It sets
 * --dashboard-panel-padding-inline to the room at its sides at each width, for a part that runs to its edges (the chat
 * of an open conversation in "Berichten" on a phone).
 */
const DashboardPanel = ({ children }: DashboardPanelProps) => (
	<div
		className="dashboard-panel"
		data-colorset="white"
		data-cards="flat"
	>
		{children}
	</div>
);

export default DashboardPanel;

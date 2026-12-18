'use client';

// DashboardShell is the frame around every page of the dashboard: the menu with the modules you may open, and beside it
// the place of the open page, under a banner without a network, or "Deze pagina bestaat niet" for a page closed to you.
// What stands in that place has the site's panel's measures (SiteFrame): the same page margin from the top and the
// sides of the screen, on a desktop from its foot too, and the same width in the same place. On a desktop the menu stands right beside it on its
// left, a page margin away; on a screen too narrow for both, the place moves right and then narrows, and the menu stays
// at the screen's edge. base.scss works out where the menu starts (--dashboard-menu-start), so the bell's panel opens
// beside it too. With no bar above it, the place runs from the top. The page brings its own white panel (DashboardPage
// draws a DashboardPanel), so a page's header can stand on the page colour above it; the frame's own messages stand in
// one too. The place itself has the colorset of the page colour (Crème), so what stands on it beside the white panel
// (that header, the offline banner) reads its roles. The frame stands still and only that place scrolls, at every
// width, so the menu on a desktop and the top bar and the tab bar at the bottom on a phone and a tablet stay in place;
// the place runs to the screen's sides, with the page margin inside it, so the wheel or a finger on the margin beside
// the panel scrolls the page too. Below the desktop width it ends a little above the tab bar, also when the page's
// buttons make that bar a row taller (--tab-bar-room in base.scss): the white panel shows there with round corners
// wherever the page is scrolled, and reaches that far on a short page. It hands the open page's
// header the place at the top of the tab bar for its buttons (useTabBarSlot). Behind the top of that place, on the page
// colour, stand a field of gold dots and DAC's logo, faint, at the right, fading out downwards: they belong to the frame,
// not to a page, so they stay where they are while one page gives way to the next. Until the dashboard knows who
// you are, the frame has no menu: it is empty while that loads, and says in the panel, with a retry, when it did not
// load.
// While the frame is on the page, base.scss gives the body the page colour, which Safari on a phone takes for its status
// bar, and lets no page of the dashboard, a full-screen tool's included, be zoomed by pinching: iOS Safari ignores a
// viewport that forbids zooming, so that is CSS touch-action, which still lets every page scroll.

import type { ReactNode } from 'react';
import { useState } from 'react';

import type { ButtonDefaults } from '@/hooks/useButtonDefaults';
import { TabBarSlotContext } from '@/hooks/useTabBarSlot';
import { DASHBOARD_URL, findPlace } from '@/lib/dashboardModules';
import type { DashboardModule } from '@/lib/dashboardModules';
import Alert from '@/materials/basics/Alert/Alert';
import Media from '@/materials/basics/Media/Media';
import StatusBarFill from '@/materials/basics/StatusBarFill/StatusBarFill';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardMenu from '@/materials/dashboard/DashboardMenu/DashboardMenu';
import type { DashboardMenuProps } from '@/materials/dashboard/DashboardMenu/DashboardMenu';
import DashboardPanel from '@/materials/dashboard/DashboardPanel/DashboardPanel';

// While who you are loads, and on the way to sign in.
type DashboardShellPending = {
	// Which state the frame is in: empty, in the page's colour.
	status: 'pending';
};

// When who you are and what you may open did not load.
type DashboardShellError = {
	// Which state the frame is in: the error in the white panel, with a retry.
	status: 'error';
	// Called by "Opnieuw proberen".
	onRetry: () => void;
};

// Once who you are has loaded.
type DashboardShellSuccess = {
	// Which state the frame is in: the menu, and the open page beside it.
	status: 'success';
	// The menu: the modules with their counts, "Jij", who is signed in, the page it marks and what its buttons do.
	menu: DashboardMenuProps;
	// Whether the browser has a network; without one a banner above the page says so.
	isOnline: boolean;
	// Whether the open page is closed to the viewer: then the panel says it does not exist instead of showing it.
	isClosed: boolean;
	// The page that is open, in its own white panel (DashboardPage).
	children: ReactNode;
};

// Which state the frame is in, with what that state shows.
export type DashboardShellProps = DashboardShellPending | DashboardShellError | DashboardShellSuccess;

// The buttons of the dashboard: small, with the icon before the words, where a button names no size or side of its own.
// The dashboard's layout hands them to the frame and to what opens over it (useButtonDefaults), and Storybook to
// the dashboard's stories; a tool that fills the screen keeps the site's.
export const DASHBOARD_BUTTONS: ButtonDefaults = {
	size: 'small',
	iconPosition: 'start',
};

// The buttons of a page of the dashboard: the dashboard's, with the icon on the side the page's module puts it
// (buttonIconPosition in the map of modules). The dashboard's layout hands them to the open page, and Storybook to a
// page's story.
export const getPageButtons = (modules: DashboardModule[], path: string): ButtonDefaults => {
	const { module } = findPlace(modules, path);

	return {
		...DASHBOARD_BUTTONS,
		iconPosition: module?.buttonIconPosition ?? DASHBOARD_BUTTONS.iconPosition,
	};
};

const DashboardShell = (props: DashboardShellProps) => {
	// The element at the top of the tab bar for the open page's buttons. The tab bar gives it once it is on screen, so on
	// the first render there is none yet, and the header puts its buttons there on the next.
	const [tabBarSlot, setTabBarSlot] = useState<HTMLElement | null>(null);

	if (props.status === 'pending') {
		return <div className="dashboard-shell" />;
	}

	if (props.status === 'error') {
		return (
			<div className="dashboard-shell">
				<main
					className="dashboard-shell-main"
					data-colorset="secondary"
				>
					<DashboardPanel>
						<InlineError
							text="Je gegevens zijn niet geladen. Het dashboard kan pas open als we weten wat je mag."
							onRetry={props.onRetry}
						/>
					</DashboardPanel>
				</main>
			</div>
		);
	}

	const {
		menu,
		isOnline,
		isClosed,
		children,
	} = props;

	return (
		<div className="dashboard-shell">
			<StatusBarFill />
			<DashboardMenu
				{...menu}
				tabBarSlotRef={setTabBarSlot}
			/>

			<TabBarSlotContext.Provider value={tabBarSlot}>
				<main
					className="dashboard-shell-main"
					data-colorset="secondary"
				>
					<div className="dashboard-shell-art">
						<Media
							variant="plain"
							src="/media/dac-logo-cutout.svg"
							alt=""
							size={{
								default: 280,
								tablet: 320,
								desktop: 420,
							}}
							ratio="1by1"
							mode="fit"
						/>
					</div>
					{!isOnline && (
						<Alert
							variant="warning"
							value="Je bent offline. Je ziet wat al geladen was; opslaan lukt weer als je internet hebt."
						/>
					)}
					{isClosed && (
						<DashboardPanel>
							<EmptyState
								size="page"
								amelia="peeking"
								title="Deze pagina bestaat niet"
								text="Amelia heeft overal gezocht, maar hier is niets. Mis je iets? Vraag het in #staff."
								action={{
									value: 'Naar Start',
									url: DASHBOARD_URL,
								}}
							/>
						</DashboardPanel>
					)}
					{!isClosed && children}
				</main>
			</TabBarSlotContext.Provider>
		</div>
	);
};

export default DashboardShell;

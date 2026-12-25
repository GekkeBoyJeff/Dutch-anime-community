'use client';

import type { ReactNode } from 'react';
import { useRef, useState } from 'react';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import type { ButtonDefaults } from '@/hooks/useButtonDefaults';
import { useFrameScroll } from '@/hooks/useFrameScroll';
import { useMediaQuery } from '@/hooks/useMediaQuery';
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

/**
 * DashboardShell is the frame around every page of the dashboard: the menu, and beside it the place of the open page,
 * under a banner without a network, or "Deze pagina bestaat niet" for a page closed to you. The frame stands still and
 * only that place scrolls, below the desktop width also for a finger that starts on a bar (useFrameScroll); it has the
 * measures of the site's panel (SiteFrame) and ends above the tab bar, however high that is (--tab-bar-room). It hands
 * the open page's header the place in the tab bar for its buttons (useTabBarSlot). Until the dashboard knows who you
 * are the frame is empty, and it says so with a retry when that did not load. No page can be zoomed by pinching: iOS
 * Safari ignores a viewport that forbids it, so its stylesheet does it with touch-action, and ToolBar's does the same
 * for a full-screen tool, which has no frame.
 */
const DashboardShell = (props: DashboardShellProps) => {
	// The element at the top of the tab bar for the open page's buttons. The tab bar gives it once it is on screen, so on
	// the first render there is none yet, and the header puts its buttons there on the next.
	const [tabBarSlot, setTabBarSlot] = useState<HTMLElement | null>(null);
	const mainRef = useRef<HTMLElement>(null);
	const frameScroll = useFrameScroll(mainRef);
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);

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
		<div
			className="dashboard-shell"
			{...(isBelowDesktop && frameScroll)}
		>
			<StatusBarFill />
			<DashboardMenu
				{...menu}
				tabBarSlotRef={setTabBarSlot}
			/>

			<TabBarSlotContext.Provider value={tabBarSlot}>
				<main
					ref={mainRef}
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
							tone="warning"
							text="Je bent offline. Je ziet wat al geladen was; opslaan lukt weer als je internet hebt."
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

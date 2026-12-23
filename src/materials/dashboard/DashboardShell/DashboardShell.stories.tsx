// Storybook stories for DashboardShell: the dashboard's frame with its menu and a page in its white panel (Default),
// with the header of a page with two buttons, which below the desktop width are the top row of the tab bar's card
// (WithActions), with two buttons that share that row with their words (WithActionBeside), and with the header of a page
// whose one button is not wide, which floats above the tab bar there (WithFloatingAction). Its state, the network and whether the page is closed to the viewer are in the controls; resize the
// canvas to a phone or a tablet to see the bars at the top and the bottom.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Title from '@/materials/basics/Title/Title';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { DashboardHeaderProps } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import { DASHBOARD_MENU } from '@/materials/dashboard/DashboardMenu/DashboardMenu.stories';
import DashboardPanel from '@/materials/dashboard/DashboardPanel/DashboardPanel';

import DashboardShell from './DashboardShell';

const meta: Meta<typeof DashboardShell> = {
	title: 'Dashboard/DashboardShell',
	component: DashboardShell,
	parameters: {
		layout: 'fullscreen',
		// The dashboard's frame stands on its own, not in the site's frame.
		siteFrame: false,
		docs: {
			// In its own frame on the Docs page: the frame is as high as the screen it stands in.
			story: {
				inline: false,
				height: '40rem',
			},
			description: {
				component: 'The frame around every page of the dashboard: the menu with the modules you may open, and beside it the place of the open page, which brings its own white panel (DashboardPanel) so its header can stand on the page colour above it. On a phone and a tablet only that place scrolls, between the bar at the top and the tab bar at the bottom, whose card grows a row on a page with buttons of its own: the main one wide, the others in a ⋯ menu beside it; a single button that is not wide floats at the right above the tabs instead. Without a network a banner says so; a page closed to the viewer says it does not exist. Before it knows who you are, the frame is empty, or says in the panel that it did not load.',
			},
		},
	},
	args: {
		status: 'success',
		menu: DASHBOARD_MENU,
		isOnline: true,
		isClosed: false,
	},
	// The frame holds the page, which is JSX, so the render puts a title in a page's white panel; everything else comes
	// from args.
	render: (args) => (
		<DashboardShell {...args}>
			<DashboardPanel>
				<Title
					value="Een pagina in het witte paneel"
					size={2}
				/>
			</DashboardPanel>
		</DashboardShell>
	),
};

export default meta;

type Story = StoryObj<typeof DashboardShell>;

// The header of "Geld › Kosten" with two buttons: below the desktop width "Kosten toevoegen" is the wide one in the tab
// bar, with "Exporteren" in the ⋯ menu beside it.
const COSTS_HEADER: DashboardHeaderProps = {
	modules: DASHBOARD_MENU.modules,
	ownModule: DASHBOARD_MENU.ownModule,
	currentPath: '/dashboard/geld/kosten/',
	actions: [
		{
			value: 'Exporteren',
			variant: 'outline',
			icon: 'download',
		},
		{
			value: 'Kosten toevoegen',
			icon: 'plus',
		},
	],
};

// The header of "Geld › Inkomsten" with one button that is not wide: below the desktop width "Inkomst toevoegen" floats
// at the right above the tab bar.
const INCOMES_HEADER: DashboardHeaderProps = {
	modules: DASHBOARD_MENU.modules,
	ownModule: DASHBOARD_MENU.ownModule,
	currentPath: '/dashboard/geld/inkomsten/',
	actions: [
		{
			value: 'Inkomst toevoegen',
			icon: 'plus',
			isWide: false,
		},
	],
};

// The header of someone at a con on a phone: "Bellen" and "Mailen" share the row in the tab bar.
const CONTACT_HEADER: DashboardHeaderProps = {
	modules: DASHBOARD_MENU.modules,
	ownModule: DASHBOARD_MENU.ownModule,
	currentPath: '/dashboard/geld/kosten/',
	title: 'Name Surname',
	avatar: {
		name: 'Name Surname',
	},
	facts: [
		{
			text: 'Programma en panels',
		},
	],
	actions: [
		{
			value: 'Bellen',
			icon: 'phone',
		},
		{
			value: 'Mailen',
			variant: 'outline',
			icon: 'mail',
			mobilePlace: 'beside',
		},
	],
};

export const Default: Story = {};

// The frame holds a page, so the render puts its header on the page colour above an empty white panel, as
// DashboardPage places them; the menu marks the same page.
export const WithActions: Story = {
	args: {
		menu: {
			...DASHBOARD_MENU,
			currentPath: COSTS_HEADER.currentPath,
		},
	},
	render: (args) => (
		<DashboardShell {...args}>
			<DashboardHeader {...COSTS_HEADER} />
			<DashboardPanel>
				<Title
					value="Een pagina in het witte paneel"
					size={2}
				/>
			</DashboardPanel>
		</DashboardShell>
	),
};

// The frame holds a page, so the render puts its header on the page colour above an empty white panel, as
// DashboardPage places them; the menu marks the same page.
export const WithActionBeside: Story = {
	args: {
		menu: {
			...DASHBOARD_MENU,
			currentPath: CONTACT_HEADER.currentPath,
		},
	},
	render: (args) => (
		<DashboardShell {...args}>
			<DashboardHeader {...CONTACT_HEADER} />
			<DashboardPanel>
				<Title
					value="Een pagina in het witte paneel"
					size={2}
				/>
			</DashboardPanel>
		</DashboardShell>
	),
};

// The frame holds a page, so the render puts its header on the page colour above an empty white panel, as
// DashboardPage places them; the menu marks the same page.
export const WithFloatingAction: Story = {
	args: {
		menu: {
			...DASHBOARD_MENU,
			currentPath: INCOMES_HEADER.currentPath,
		},
	},
	render: (args) => (
		<DashboardShell {...args}>
			<DashboardHeader {...INCOMES_HEADER} />
			<DashboardPanel>
				<Title
					value="Een pagina in het witte paneel"
					size={2}
				/>
			</DashboardPanel>
		</DashboardShell>
	),
};

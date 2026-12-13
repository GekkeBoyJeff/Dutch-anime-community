// Storybook stories for DashboardShell: the dashboard's frame with its menu and a page in the white panel (Default), and
// with the header of a page with two buttons, which below the desktop width are the top row of the tab bar's card
// (WithActions). Its state, the network and whether the page is closed to the viewer are in the controls; resize the
// canvas to a phone or a tablet to see the bars at the top and the bottom.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Title from '@/materials/basics/Title/Title';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { DashboardHeaderProps } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import { DASHBOARD_MENU } from '@/materials/dashboard/DashboardMenu/DashboardMenu.stories';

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
				component: 'The frame around every page of the dashboard: the menu with the modules you may open, and the open page in the white panel beside it. On a phone and a tablet only the white panel scrolls, between the bar at the top and the tab bar at the bottom, whose card grows a row on a page with buttons of its own: the main one wide, the others in a ⋯ menu beside it. Without a network a banner says so; a page closed to the viewer says it does not exist. Before it knows who you are, the frame is empty, or says in the panel that it did not load.',
			},
		},
	},
	args: {
		status: 'success',
		menu: DASHBOARD_MENU,
		isOnline: true,
		isClosed: false,
	},
	// The frame holds the page, which is JSX, so the render puts a title in the panel; everything else comes from args.
	render: (args) => (
		<DashboardShell {...args}>
			<Title
				value="Een pagina in het witte paneel"
				size={2}
			/>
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

export const Default: Story = {};

// The frame holds a page's header, so the render puts it in the panel; the menu marks the same page.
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
		</DashboardShell>
	),
};

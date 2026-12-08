// Storybook stories for DashboardSearch: the open search with two members, an event and two things to do.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import DashboardSearch from './DashboardSearch';

const meta: Meta<typeof DashboardSearch> = {
	title: 'Dashboard/DashboardSearch',
	component: DashboardSearch,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The search of the dashboard (⌘K): scopes, results grouped by kind, a preview of the chosen one and the keys. It only finds what your rank may open.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof DashboardSearch>;

export const Default: Story = {
	args: {
		open: true,
		value: '',
		onValueChange: fn(),
		onOpenChange: fn(),
		items: [
			{
				id: 'lid-1',
				kind: 'member',
				title: 'Name Surname',
				detail: '@namesurname · lid sinds maart 2023',
				url: '/dashboard/leden/lid/?id=1',
				tag: {
					value: '1 gele warn',
					tone: 'yellow',
				},
				preview: {
					subtitle: '@namesurname · Lid',
					facts: [
						{
							label: 'Laatst gezien',
							value: 'Vandaag',
						},
						{
							label: 'Tickets',
							value: '3',
						},
						{
							label: 'Gekoppeld',
							value: '@namesurname_alt',
						},
					],
					actions: [
						{
							value: 'Dossier',
							variant: 'outline',
							url: '/dashboard/leden/lid/?id=1',
						},
						{
							value: 'Warn geven',
							url: '/dashboard/leden/lid/?id=1&warn=1',
						},
					],
				},
			},
			{
				id: 'lid-2',
				kind: 'member',
				title: 'namesurname_alt',
				detail: 'Tweede account van Name Surname',
				url: '/dashboard/leden/lid/?id=2',
				tag: {
					value: 'Gekoppeld',
				},
			},
			{
				id: 'evenement-1',
				kind: 'event',
				title: 'Kerst-watchparty',
				detail: 'Za 19 december · concept',
				icon: 'tv',
				url: '/dashboard/evenementen/evenement/?id=kerst-watchparty',
			},
			{
				id: 'doen-1',
				kind: 'action',
				title: 'Warn geven aan Name Surname',
				detail: 'Leden › Name Surname',
				icon: 'flag',
				shortcut: 'W',
				url: '/dashboard/leden/lid/?id=1&warn=1',
			},
			{
				id: 'doen-2',
				kind: 'action',
				title: 'Nieuw evenement',
				detail: 'Evenementen',
				icon: 'calendar',
				shortcut: 'N',
				url: '/dashboard/evenementen/plannen/',
			},
		],
	},
};

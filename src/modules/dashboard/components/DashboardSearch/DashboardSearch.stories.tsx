// Storybook stories for DashboardSearch: the open search with two members, an event and two things to do, and a search
// for a convention with its editions, someone at the con and a document. An ordinary member gets only the scopes they can use.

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
		kinds: ['page', 'member', 'event', 'convention', 'contact', 'document', 'action'],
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

export const Cons: Story = {
	args: {
		open: true,
		value: 'comic',
		kinds: ['page', 'member', 'event', 'convention', 'contact', 'document', 'action'],
		onValueChange: fn(),
		onOpenChange: fn(),
		items: [
			{
				id: 'convention-1',
				kind: 'convention',
				title: 'Dutch Comic Con',
				detail: 'Stand en events · 9 edities · Jaarbeurs Utrecht',
				letterMark: {
					value: 'DCC',
					tone: 'plum',
				},
				url: '/dashboard/cons/conventie/?id=1',
				preview: {
					subtitle: 'Stand en events · Jaarbeurs Utrecht',
					facts: [
						{
							label: 'Volgende editie',
							value: 'Zomer 2027',
						},
						{
							label: 'Bij DAC',
							value: 'Name Surname',
						},
						{
							label: 'Contacten',
							value: '3',
						},
					],
					actions: [
						{
							value: 'Contacten',
							variant: 'outline',
							url: '/dashboard/cons/conventie/?id=1&deel=contacten',
						},
						{
							value: 'Openen',
							icon: 'arrow-right',
							url: '/dashboard/cons/conventie/?id=1',
						},
					],
				},
			},
			{
				id: 'event-1',
				kind: 'event',
				title: 'Dutch Comic Con Zomer 2027',
				detail: 'za 12 jun · live',
				icon: 'calendar',
				url: '/dashboard/evenementen/evenement/?id=1',
			},
			{
				id: 'event-2',
				kind: 'event',
				title: 'Dutch Comic Con Winter 2026',
				detail: 'za 21 nov · live',
				icon: 'calendar',
				url: '/dashboard/evenementen/evenement/?id=2',
			},
			{
				id: 'contact-1',
				kind: 'contact',
				title: 'Name Surname',
				detail: 'Dutch Comic Con · Programma en panels',
				url: '/dashboard/cons/conventie/?id=1&deel=contacten&contact=1',
			},
			{
				id: 'document-1',
				kind: 'document',
				title: 'Handleiding standhouders 2027.pdf',
				detail: 'Dutch Comic Con · Zomer 2027',
				icon: 'file',
				url: '/dashboard/cons/conventie/?id=1&deel=documenten',
			},
		],
	},
};

export const Member: Story = {
	args: {
		open: true,
		value: 'e',
		kinds: ['page', 'event'],
		onValueChange: fn(),
		onOpenChange: fn(),
		items: [
			{
				id: 'event-1',
				kind: 'event',
				title: 'Kerst-watchparty',
				detail: 'za 19 dec · live',
				icon: 'calendar',
				url: '/dashboard/evenementen/evenement/?id=1',
			},
			{
				id: '/dashboard/evenementen/',
				kind: 'page',
				title: 'Evenementen',
				icon: 'calendar',
				url: '/dashboard/evenementen/',
			},
		],
	},
};

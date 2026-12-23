// Storybook stories for MemberLinksTab: the tab "Koppelingen" of a member linked to two others, one of whom left the
// server, as someone who may edit Leden sees it, with "Koppeling toevoegen" and the ⋯ menu (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import MemberLinksTab from './MemberLinksTab';

const meta: Meta<typeof MemberLinksTab> = {
	title: 'Dashboard/Members/MemberLinksTab',
	component: MemberLinksTab,
	parameters: {
		layout: 'padded',
		dashboard: true,
		docs: {
			description: {
				component: 'The tab "Koppelingen" of a dossier: who this member is linked to, what kind and why, with who added it, and beside it what links are for. The same link shows at the other member.',
			},
		},
	},
	args: {
		name: 'Third Member',
		items: [
			{
				id: 5,
				other: {
					id: 4,
					name: 'Fourth Member',
					handle: '@fourthmember',
					isInServer: false,
				},
				kind: 'fight',
				note: 'Ruzie over spoilers in #anime-talk. Niet samen in een voice-kanaal zetten.',
				createdAt: '2026-11-10T22:00:00Z',
				addedBy: 'Name Surname',
				messageUrl: 'https://discord.com/channels/100000000000000001/100000000000000002/100000000000000004',
			},
			{
				id: 3,
				other: {
					id: 6,
					name: 'Sixth Member',
					handle: '@sixthmember',
					isInServer: true,
				},
				kind: 'same_person',
				note: 'Tweede account, zelfde schrijfstijl en dezelfde avatar. Zegt het zelf ook.',
				createdAt: '2026-06-02T18:30:00Z',
				addedBy: 'Second',
			},
		],
		canEdit: true,
		onAdd: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof MemberLinksTab>;

export const Default: Story = {};

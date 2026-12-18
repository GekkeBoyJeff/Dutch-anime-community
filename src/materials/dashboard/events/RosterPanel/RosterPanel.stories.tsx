// Storybook story for RosterPanel: deciding a request, with both ways to decide it. On a phone it is a sheet.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import RosterPanel from './RosterPanel';

const meta: Meta<typeof RosterPanel> = {
	title: 'Dashboard/Events/RosterPanel',
	component: RosterPanel,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'The panel beside a con\'s roster for one thing to decide: who stands in a block, or a request to get out. From a tablet up a card beside the day, on a phone a sheet.',
			},
			story: {
				inline: false,
				height: '28rem',
			},
		},
	},
	args: {
		title: 'Name Surname kan toch niet',
		text: 'Zondag 14:00 – 16:00',
		tag: {
			value: 'Vraag',
			tone: 'yellow',
		},
		children: 'Haal je diegene eruit, dan is het 1 tekort.',
		confirmLabel: 'Uit het rooster',
		action: {
			value: 'Laten staan',
			variant: 'outline',
		},
		onConfirm: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RosterPanel>;

export const Default: Story = {};

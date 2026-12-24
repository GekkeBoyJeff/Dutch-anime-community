import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import LinkConEditionsDialog from './LinkConEditionsDialog';

const meta: Meta<typeof LinkConEditionsDialog> = {
	title: 'Dashboard/Cons/LinkConEditionsDialog',
	component: LinkConEditionsDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		conventionName: 'Dutch Comic Con',
		items: [
			{
				eventId: 41,
				name: 'Dutch Comic Con Winter 2022',
				days: '10 – 11 dec 2022',
				place: 'Jaarbeurs Utrecht',
			},
			{
				eventId: 42,
				name: 'Dutch Comic Con Zomer 2022',
				days: '18 – 19 jun 2022',
				place: 'Jaarbeurs Utrecht',
			},
			{
				eventId: 43,
				name: 'Comic Con Weekend',
				days: '2 – 3 apr 2022',
				place: 'Ahoy, Rotterdam',
			},
		],
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof LinkConEditionsDialog>;

export const Default: Story = {};

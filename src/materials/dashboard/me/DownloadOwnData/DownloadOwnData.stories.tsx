// Storybook stories for DownloadOwnData: the row "Download wat we van je hebben" with its dialog open (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import DownloadOwnData from './DownloadOwnData';

const meta: Meta<typeof DownloadOwnData> = {
	title: 'Dashboard/Me/DownloadOwnData',
	component: DownloadOwnData,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Download wat we van je hebben" on "Jij › Gegevens": the row, and the dialog that asks before the page makes one file with your card, your details and your notifications.',
			},
			story: {
				inline: false,
				height: '28rem',
			},
		},
	},
	args: {
		open: true,
		onOpenChange: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof DownloadOwnData>;

export const Default: Story = {};

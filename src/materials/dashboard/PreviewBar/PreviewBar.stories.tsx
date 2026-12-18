// Storybook story for PreviewBar: above a post that is not live yet, with the way back and the next step.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PreviewBar from './PreviewBar';

const meta: Meta<typeof PreviewBar> = {
	title: 'Dashboard/PreviewBar',
	component: PreviewBar,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The strip above something that is only shown as an example over the screen it came from: it says so, and leads back or on.',
			},
		},
	},
	args: {
		text: 'Voorbeeld · nog niet live',
		actions: [
			{
				variant: 'outline',
				icon: 'arrow-left',
				value: 'Terug naar bewerken',
				onClick: fn(),
			},
			{
				value: 'Publiceren',
				onClick: fn(),
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof PreviewBar>;

export const Default: Story = {};

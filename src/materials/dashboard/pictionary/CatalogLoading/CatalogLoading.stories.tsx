// Storybook stories for CatalogLoading: the card of the stack's size while the anime load, 42% in (Default). Its failed
// look ("De animes laden niet" with "Opnieuw") is `isFailed` in the controls.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import CatalogLoading from './CatalogLoading';

const meta: Meta<typeof CatalogLoading> = {
	title: 'Dashboard/Pictionary/CatalogLoading',
	component: CatalogLoading,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'What Anime Pictionary shows in the place of the stack while the anime load, the first time on a device: a card of the stack\'s size with how far it is; and when they do not load, what to do about it.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		progress: 0.42,
		isFailed: false,
		onRetry: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof CatalogLoading>;

export const Default: Story = {};

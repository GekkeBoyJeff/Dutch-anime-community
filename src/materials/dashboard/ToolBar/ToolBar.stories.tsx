// Storybook stories for ToolBar: the bar of a full-screen tool with its back button, the logo and name, a pill and
// three round buttons, one of which shows its words on a computer (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ToolBar from './ToolBar';

const meta: Meta<typeof ToolBar> = {
	title: 'Dashboard/ToolBar',
	component: ToolBar,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The bar on top of a full-screen tool for the stand or the podium: a round button that leaves it, DAC\'s logo with the tool\'s name, a pill about its state (under the bar below the computer width) and its own round buttons.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ToolBar>;

export const Default: Story = {
	args: {
		action: {
			icon: 'arrow-left',
			ariaLabel: 'Terug naar Apps',
			onClick: fn(),
		},
		title: 'Anime Pictionary',
		tag: {
			value: 'Publieksscherm verbonden',
			tone: 'good',
		},
		actions: [
			{
				value: 'Publieksscherm',
				icon: 'monitor',
				iconPosition: 'start',
				ariaLabel: 'Publieksscherm openen',
				onClick: fn(),
			},
			{
				icon: 'book',
				ariaLabel: 'Bibliotheek',
				onClick: fn(),
			},
			{
				icon: 'sliders',
				ariaLabel: 'Instellingen',
				onClick: fn(),
			},
		],
	},
};

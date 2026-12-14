// Storybook stories for ToolBar: the bar of a full-screen tool with its back button, the logo and name, a pill that can
// be tapped and two buttons, one of which shows its words on a computer (Default); and the bar of a screen in the
// middle of a task, with a clock and its button in place of the name, and the rest under ⋯ (Clock).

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
				component: 'The bar on top of a full-screen tool for the stand or the podium: a round button that leaves it, DAC\'s logo with the tool\'s name or the clock of what runs on it, a pill about its state (under the bar below the computer width) and its own buttons. Every control is as high as a finger\'s tap (44 px).',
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
			ariaLabel: 'Terug naar het dashboard',
			onClick: fn(),
		},
		title: 'Anime Pictionary',
		tag: {
			value: 'Publieksscherm verbonden',
			tone: 'good',
			look: 'control',
		},
		tagAction: {
			ariaLabel: 'Publieksscherm verbonden, openen',
			onClick: fn(),
		},
		actions: [
			{
				value: 'Bibliotheek',
				icon: 'book',
				iconPosition: 'start',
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

export const Clock: Story = {
	args: {
		action: {
			icon: 'close',
			ariaLabel: 'Ronde stoppen',
			onClick: fn(),
		},
		clock: {
			value: '1:12',
			left: 0.8,
			action: {
				value: '30 sec',
				icon: 'plus',
				iconPosition: 'start',
				ariaLabel: '30 seconden erbij',
				onClick: fn(),
			},
		},
		tag: {
			value: 'Live op het publieksscherm',
			tone: 'red',
			look: 'control',
		},
		menuItems: [
			{
				label: 'Instellingen',
				icon: 'sliders',
				onClick: fn(),
			},
			{
				label: 'Publieksscherm opnieuw openen',
				icon: 'monitor',
				onClick: fn(),
			},
		],
	},
};

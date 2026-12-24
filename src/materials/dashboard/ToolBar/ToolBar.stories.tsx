import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ToolBar from './ToolBar';

const meta: Meta<typeof ToolBar> = {
	title: 'Dashboard/ToolBar',
	component: ToolBar,
	parameters: {
		fullScreenTool: true,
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

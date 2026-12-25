import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import EditorBar from './EditorBar';

const meta: Meta<typeof EditorBar> = {
	title: 'Dashboard/EditorBar',
	component: EditorBar,
	args: {
		backUrl: '/dashboard/inhoud/enquetes/',
		backLabel: 'Terug naar de enquêtes',
		title: 'Hoe was Dutch Comic Con zomer?',
		status: 'Concept · opgeslagen',
		tools: [
			{
				variant: 'secondary',
				icon: 'undo',
				ariaLabel: 'Ongedaan maken',
				isDesktopOnly: true,
				onClick: fn(),
			},
			{
				variant: 'secondary',
				icon: 'redo',
				ariaLabel: 'Opnieuw',
				isDesktopOnly: true,
				onClick: fn(),
			},
		],
		menuItems: [
			{
				label: 'Ongedaan maken',
				icon: 'undo',
				onClick: fn(),
			},
		],
		actions: [
			{
				variant: 'outline',
				icon: 'play',
				value: 'Doorlopen',
				onClick: fn(),
			},
			{
				value: 'Versturen',
				onClick: fn(),
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof EditorBar>;

export const Default: Story = {};

export const WithProblem: Story = {
	args: {
		tag: {
			value: '1 regel klopt niet meer',
			tone: 'red',
			icon: 'warning',
		},
	},
};

export const WithMiddle: Story = {
	args: {
		children: 'Computer',
	},
};

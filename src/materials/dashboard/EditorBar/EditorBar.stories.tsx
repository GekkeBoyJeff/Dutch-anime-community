// Storybook stories for EditorBar: a draft that is saved, with undo and redo and its next steps (Default), one with
// something to solve first (WithProblem), and one with something in the middle (WithMiddle).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import EditorBar from './EditorBar';

const meta: Meta<typeof EditorBar> = {
	title: 'Dashboard/EditorBar',
	component: EditorBar,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The bar on top of an editor that fills the screen: back, the name of what is edited and whether it is saved, then the tools and the next steps. Below the width of a computer the next steps stand at the bottom of the screen.',
			},
		},
	},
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

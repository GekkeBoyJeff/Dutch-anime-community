// Storybook stories for EmptyState: Amelia above a short text (Default), a small icon with one button (WithIcon), and
// the full-page form for a page you cannot open (NoAccess).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EmptyState from './EmptyState';

const meta: Meta<typeof EmptyState> = {
	title: 'Components/EmptyState',
	component: EmptyState,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'What shows where a list is empty, a task is done or a page is not yours: Amelia or an icon, a short title, one sentence and at most one button.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EmptyState>;

export const Default: Story = {
	args: {
		amelia: 'peeking',
		title: 'Niets dat op je wacht',
		text: 'Nieuwe aanvragen komen hier te staan.',
	},
};

export const WithIcon: Story = {
	args: {
		icon: 'file',
		text: 'Nog geen notities',
		action: {
			value: 'Notitie maken',
			variant: 'outline',
			icon: 'plus',
		},
	},
};

export const NoAccess: Story = {
	args: {
		size: 'page',
		amelia: 'peeking',
		title: 'Deze pagina bestaat niet',
		text: 'Amelia heeft overal gezocht, maar hier is niets. Mis je iets? Vraag het in #staff.',
		action: {
			value: 'Naar Start',
			url: '/dashboard/',
		},
	},
};

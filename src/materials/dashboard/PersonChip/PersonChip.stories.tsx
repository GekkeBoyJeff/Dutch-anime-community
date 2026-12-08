// Storybook stories for PersonChip: a member (Default), you (Me) and someone without an account, so without a photo
// (WithoutAccount).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PersonChip from './PersonChip';

const meta: Meta<typeof PersonChip> = {
	title: 'Dashboard/PersonChip',
	component: PersonChip,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A person in a row of people, such as who stands on a block of the roster: a small photo (Amelia without one) and a first name.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PersonChip>;

export const Default: Story = {
	args: {
		name: 'Name',
		avatarUrl: '/media/demo-avatar.jpg',
	},
};

export const Me: Story = {
	args: {
		name: 'Jij',
		variant: 'me',
		avatarUrl: '/media/demo-avatar.jpg',
	},
};

export const WithoutAccount: Story = {
	args: {
		name: 'Name',
	},
};

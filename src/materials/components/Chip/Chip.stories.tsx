// Storybook stories for Chip: a person (Default), with a cross that takes them out (Removable), an address in a field
// with the name in front (Address), a filter (Filter), an answer that filters a survey's results (Question), and someone
// switched off (Off).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Chip from './Chip';

const meta: Meta<typeof Chip> = {
	title: 'Components/Chip',
	component: Chip,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'One person or thing in a row of them: a face, an icon or a number, its name, and a cross that takes it out. Dark is for a choice that narrows what shows, where a press anywhere on it takes it off.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Chip>;

export const Default: Story = {
	args: {
		avatar: { src: '/media/demo-avatar.jpg' },
		value: 'Name',
	},
};

export const Removable: Story = {
	args: {
		...Default.args,
		onRemove: fn(),
	},
};

export const Address: Story = {
	args: {
		avatar: { name: 'Second Member' },
		value: 'Second Member',
		sub: 'second@example.com',
		onRemove: fn(),
	},
};

export const Filter: Story = {
	args: {
		value: 'Alleen nieuw',
		tone: 'dark',
		onRemove: fn(),
	},
};

export const Question: Story = {
	args: {
		mark: {
			value: 2,
			tone: 'yellow',
			shape: 'square',
		},
		value: 'Hoe vond je de stand?',
		sub: 'is 4 of 5',
		tone: 'dark',
		onRemove: fn(),
	},
};

export const Off: Story = {
	args: {
		value: 'Third Member',
		isOff: true,
	},
};

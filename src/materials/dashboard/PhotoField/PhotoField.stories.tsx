// Storybook stories for PhotoField: a chosen photo (Default), none yet (Empty), and for someone who may only read
// (Locked).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PhotoField from './PhotoField';

const meta: Meta<typeof PhotoField> = {
	title: 'Dashboard/PhotoField',
	component: PhotoField,
	parameters: {
		layout: 'padded',
		column: 5,
		docs: {
			description: {
				component: 'One photo in a form: the photo with its name, a button to take another and one to take it out, or while there is none an empty frame with a button to choose one.',
			},
		},
	},
	args: {
		media: { src: '/media/spelletjesmiddag.webp' },
		name: 'spelletjesmiddag.webp',
		text: 'Bovenaan de eventpagina en in de agenda',
		onReplace: fn(),
		onRemove: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PhotoField>;

export const Default: Story = {};

export const Empty: Story = {
	args: {
		media: undefined,
		name: 'Nog geen foto',
		text: undefined,
	},
};

export const Locked: Story = {
	args: {
		disabled: true,
	},
};

// Storybook stories for Stamp: a con's badge with its name and season in the circle and its name and day under it
// (Default), the dashed stamp of the next con (Upcoming), and a small stamp as in a row of badges (Small).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Stamp from './Stamp';

const meta: Meta<typeof Stamp> = {
	title: 'Components/Stamp',
	component: Stamp,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A round stamp, such as the badge of a con where a member\'s card was scanned: a short name in a circle, with what it stands for under it. The circle is dashed for a stamp that is still to come; a small stamp holds only its name.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Stamp>;

export const Default: Story = {
	args: {
		value: 'DCC',
		text: 'Winter ’25',
		title: 'DCC winter',
		sub: '14 dec 2025',
	},
};

export const Upcoming: Story = {
	args: {
		label: 'Volgende',
		value: 'DCC',
		text: '21 nov',
		title: 'DCC winter',
		sub: '21 – 22 nov',
		isUpcoming: true,
	},
};

export const Small: Story = {
	args: {
		value: 'DCC’25',
		size: 's',
	},
};

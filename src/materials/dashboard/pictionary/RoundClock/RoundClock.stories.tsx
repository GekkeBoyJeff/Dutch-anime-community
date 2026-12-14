// Storybook stories for RoundClock: a round with 1:12 of its 1:30 left (Default), and a round without a limit, drawn for
// 2:05, without a bar (NoLimit). In its last seconds (isEnding in the controls) the clock turns red.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import RoundClock from './RoundClock';

const meta: Meta<typeof RoundClock> = {
	title: 'Dashboard/Pictionary/RoundClock',
	component: RoundClock,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 6,
		docs: {
			description: {
				component: 'The time a round of Anime Pictionary has left, large, over a bar that empties with it, red in its last seconds; a round without a limit shows the time drawn so far, without a bar.',
			},
		},
	},
	args: {
		clock: {
			seconds: 72,
			left: 0.8,
			isEnding: false,
		},
	},
};

export default meta;

type Story = StoryObj<typeof RoundClock>;

export const Default: Story = {};

export const NoLimit: Story = {
	args: {
		clock: {
			seconds: 125,
			isEnding: false,
		},
	},
};

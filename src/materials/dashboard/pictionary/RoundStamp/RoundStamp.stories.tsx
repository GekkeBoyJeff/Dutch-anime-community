// Storybook stories for RoundStamp: DAC's stamp with Story Con and the day, small as on the last screen of the game
// (Default), and large as on the "Publieksscherm" (Large).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { STORY_ROUND_ANSWER } from '@/materials/dashboard/pictionary/RoundResult/RoundResult.stories';

import RoundStamp from './RoundStamp';

const meta: Meta<typeof RoundStamp> = {
	title: 'Dashboard/Pictionary/RoundStamp',
	component: RoundStamp,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'DAC\'s stamp under the answer of a round of Anime Pictionary: DAC\'s logo beside the event and the day it was played, small on the last screen of the game and large on the "Publieksscherm". Without an event it shows only DAC and the day.',
			},
		},
	},
	args: {
		eventName: STORY_ROUND_ANSWER.eventName,
		day: STORY_ROUND_ANSWER.day,
		size: 's',
	},
};

export default meta;

type Story = StoryObj<typeof RoundStamp>;

export const Default: Story = {};

export const Large: Story = {
	args: {
		size: 'l',
	},
};

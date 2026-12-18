// Storybook stories for EditionProgrammeStep: a programme over two days, with parts for the staff only and one after
// midnight (Default), nothing yet with last time's programme to take over (Empty), and the step before the days are
// chosen (WithoutDays). The page keeps the parts, so adding one here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITION_DAYS } from '@/materials/dashboard/events/EditionDaysStep/EditionDaysStep.stories';

import type { ProgrammePartDraft } from './EditionProgrammeStep';
import EditionProgrammeStep from './EditionProgrammeStep';

const EDITION_PROGRAMME: ProgrammePartDraft[] = [
	{
		key: 'setting-up',
		dayIndex: 0,
		startsAt: '09:00',
		endsAt: '10:00',
		title: 'Opbouw',
		place: 'Stand F12',
		isStaffOnly: true,
	},
	{
		key: 'meet-and-greet',
		dayIndex: 0,
		startsAt: '13:00',
		endsAt: '13:30',
		title: 'Meet & greet',
		place: 'Zaal 2',
		isStaffOnly: false,
	},
	{
		key: 'karaoke',
		dayIndex: 0,
		startsAt: '00:00',
		endsAt: '00:45',
		title: 'Karaoke',
		place: 'Grote zaal',
		isStaffOnly: false,
	},
	{
		key: 'quiz',
		dayIndex: 1,
		startsAt: '15:00',
		endsAt: '15:45',
		title: 'Quiz',
		place: 'Zaal 3',
		isStaffOnly: false,
	},
];

const meta: Meta<typeof EditionProgrammeStep> = {
	title: 'Dashboard/Events/EditionProgrammeStep',
	component: EditionProgrammeStep,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The step "Programma" of a new edition of a con: per day what happens when, between the doors opening and closing, which come from the step "Dagen". Last time\'s programme can be taken over at once. A part is added and changed under its day, on a phone in a sheet.',
			},
		},
	},
	args: {
		days: EDITION_DAYS,
		items: EDITION_PROGRAMME,
		onItemsChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EditionProgrammeStep>;

export const Default: Story = {};

export const Empty: Story = {
	args: {
		items: [],
		latest: {
			name: 'Zomer 2027',
			items: EDITION_PROGRAMME,
		},
	},
};

export const WithoutDays: Story = {
	args: {
		days: [],
		items: [],
	},
};

// Storybook stories for EventPeopleList: the waiting list of a meetup, names with a tag (Default), and what others bring
// to a con, things with who brings them (WithLine).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventPeopleList from './EventPeopleList';

const meta: Meta<typeof EventPeopleList> = {
	title: 'Dashboard/Events/EventPeopleList',
	component: EventPeopleList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'People around an event as rows: a face, a name, a line under it and a tag that says where they stand.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventPeopleList>;

export const Default: Story = {
	args: {
		items: [
			{
				key: '12',
				name: 'Daan',
				tag: {
					value: 'Plek aangeboden',
					tone: 'good',
					isPill: true,
				},
			},
			{
				key: '14',
				name: 'Fleur',
				tag: {
					value: 'Plek 1',
					tone: 'yellow',
					isPill: true,
				},
			},
			{
				key: '15',
				name: 'Sem',
				tag: {
					value: 'Plek 2',
					tone: 'yellow',
					isPill: true,
				},
			},
		],
	},
};

export const WithLine: Story = {
	args: {
		items: [
			{
				key: '3',
				name: 'Tafelkleed',
				sub: 'Bij Daan',
				tag: {
					value: 'Ingepakt',
					tone: 'good',
					isPill: true,
				},
			},
			{
				key: '4',
				name: 'Verlengsnoer',
				sub: 'Bij Fleur',
				tag: {
					value: 'Nog niet',
					tone: 'yellow',
					isPill: true,
				},
			},
		],
	},
};

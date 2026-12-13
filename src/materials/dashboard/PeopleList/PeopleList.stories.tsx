// Storybook stories for PeopleList: the waiting list of a meetup, names with a tag (Default), what others bring to a
// con, things with who brings them (WithLine), and visitors found in the scanner, each counted or with "Tellen"
// (WithButton).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PeopleList from './PeopleList';

const meta: Meta<typeof PeopleList> = {
	title: 'Dashboard/PeopleList',
	component: PeopleList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'People as rows: a face, a name, a line under it, and a tag that says where they stand or a button to act on them.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PeopleList>;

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

export const WithButton: Story = {
	args: {
		items: [
			{
				key: '5',
				name: 'Second Member',
				sub: '@second.member',
				tag: {
					value: 'Geteld 11:42',
					tone: 'good',
					isPill: true,
				},
			},
			{
				key: '6',
				name: 'Third Member',
				sub: '@third.member',
				action: {
					value: 'Tellen',
					onClick: fn(),
				},
			},
		],
	},
};

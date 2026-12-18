// Storybook stories for PeopleList: the waiting list of a meetup, names with a tag (Default), what others bring to a
// con, things with who brings them (WithLine), visitors found in the scanner, each counted or with "Tellen"
// (WithButton), the day's visitors in the scanner, the newest standing out with "Ongedaan" (WithNewRow), the people at
// a con, each opening their contact, with their initials and a button to mail and to call them (WithLink), and the
// mail of a con, each with its mailbox, when it came and an arrow when it opens (WithValue).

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
				component: 'People as rows: a face, a name, a line under it, and a tag that says where they stand or buttons to act on them. A row can open what it is about, and end in a short text and an icon, such as the date of a mail and an arrow.',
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
				actions: [
					{
						value: 'Tellen',
						onClick: fn(),
					},
				],
			},
		],
	},
};

export const WithNewRow: Story = {
	args: {
		items: [
			{
				key: '7',
				name: 'Third Member',
				sub: '@third.member · 11:45',
				isNew: true,
				actions: [
					{
						value: 'Ongedaan',
						variant: 'secondary',
						onClick: fn(),
					},
				],
			},
			{
				key: '8',
				name: 'Second Member',
				sub: '@second.member · 11:42',
				tag: {
					value: '+1',
					tone: 'good',
					isPill: true,
				},
			},
			{
				key: '9',
				name: 'Fourth Member',
				sub: '@fourth.member · 11:38',
				tag: {
					value: '+1',
					tone: 'good',
					isPill: true,
				},
			},
		],
	},
};

export const WithLink: Story = {
	args: {
		items: [
			{
				key: '1',
				avatar: { name: 'Name Surname' },
				name: 'Name Surname',
				sub: 'Standhouders · Jaarbeurs',
				url: '/dashboard/cons/conventie/?id=1&contact=1',
				actions: [
					{
						variant: 'outline',
						icon: 'mail',
						ariaLabel: 'Name Surname mailen',
						url: 'mailto:events@example.com',
					},
					{
						variant: 'outline',
						icon: 'smartphone',
						ariaLabel: 'Name Surname bellen',
						url: 'tel:0301234567',
					},
				],
			},
			{
				key: '2',
				avatar: { name: 'Another Name' },
				name: 'Another Name',
				sub: 'Programma en panels · Dutch Comic Con',
				url: '/dashboard/cons/conventie/?id=1&contact=2',
				actions: [
					{
						variant: 'outline',
						icon: 'mail',
						ariaLabel: 'Another Name mailen',
						url: 'mailto:programma@example.com',
					},
				],
			},
		],
	},
};

export const WithValue: Story = {
	args: {
		items: [
			{
				key: '21',
				avatar: { name: 'Name Surname' },
				name: 'Name Surname',
				sub: 'Standhuur F12, Comic Con zomer · Ja, vrijdag vanaf 14:00. Meld je bij de ingang van Hal 7.',
				url: '/dashboard/berichten/mail/?id=21',
				tag: {
					value: 'info',
					icon: 'at-sign',
				},
				value: 'Vandaag',
				trailingIcon: 'chevron-right',
			},
			{
				key: '23',
				avatar: { name: 'Another Name' },
				name: 'Another Name',
				sub: 'Panels aanmelden voor de zomer',
				tag: {
					value: 'cons',
					icon: 'at-sign',
				},
				value: '28 okt',
			},
		],
	},
};

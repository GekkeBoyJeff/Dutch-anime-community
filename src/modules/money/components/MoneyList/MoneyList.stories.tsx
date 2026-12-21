// Storybook stories for MoneyList: costs and claims per month (Default), and money coming in (Income).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MoneyList from './MoneyList';

const meta: Meta<typeof MoneyList> = {
	title: 'Dashboard/MoneyList',
	component: MoneyList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The costs, claims or incomes of Geld and of one event, per month: the date, what it was, the event and who paid, the category and the amount. A claim that is not paid yet counts in no total.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MoneyList>;

export const Default: Story = {
	args: {
		items: [
			{
				key: 'cost-12',
				date: new Date('2026-11-14'),
				title: 'Busje huren',
				sub: 'Dutch Comic Con winter · DAC-rekening',
				category: {
					value: 'Vervoer',
					color: 'grey',
				},
				amountCents: 18900,
			},
			{
				key: 'claim-4',
				date: new Date('2026-11-09'),
				title: 'Tape en tiewraps',
				sub: 'Dutch Comic Con winter · Name',
				note: {
					text: 'declaratie open',
					tone: 'waiting',
				},
				category: {
					value: 'Declaratie',
					color: 'light-grey',
				},
				amountCents: 2350,
				isPending: true,
				url: '/dashboard/geld/declaraties/declaratie/?id=4',
			},
			{
				key: 'cost-9',
				date: new Date('2026-10-28'),
				title: 'DAC Krant, 200 stuks',
				sub: 'Algemeen · Contant',
				category: {
					value: 'Print',
					color: 'teal',
				},
				amountCents: 6400,
			},
		],
	},
};

export const Income: Story = {
	args: {
		isIncome: true,
		total: 'Samen · 3 inkomsten',
		items: [
			{
				key: 'income-3',
				date: new Date('2026-11-18'),
				title: 'Name Surname',
				sub: 'Ko-fi',
				note: {
					text: 'nog koppelen',
					tone: 'action',
				},
				category: {
					value: 'Ko-fi',
					color: 'pink',
				},
				amountCents: 500,
			},
			{
				key: 'income-2',
				date: new Date('2026-11-02'),
				title: 'Dutch Comic Con',
				sub: 'Dutch Comic Con winter',
				category: {
					value: 'Sponsor',
					color: 'purple',
				},
				amountCents: 25000,
			},
			{
				key: 'income-1',
				date: new Date('2026-10-12'),
				title: 'Name Surname',
				sub: 'Ko-fi',
				category: {
					value: 'Ko-fi',
					color: 'pink',
				},
				amountCents: 1000,
			},
		],
	},
};

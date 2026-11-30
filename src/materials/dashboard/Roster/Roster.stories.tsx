// Storybook stories for Roster: two con days side by side (Default), and one day across the width as on "Start"
// (Today).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Roster from './Roster';

const meta: Meta<typeof Roster> = {
	title: 'Dashboard/Roster',
	component: Roster,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The roster of a con: per day its blocks of 2 hours with who stands there. Your blocks are gold, a gap is red, the block going on now has a dark ring. On a phone one day shows at a time.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Roster>;

export const Default: Story = {
	args: {
		items: [
			{
				title: 'Zaterdag 21 november',
				sub: '10:00 – 18:00 · 4 blokken',
				label: 'Zaterdag',
				blocks: [
					{
						id: 'za-10',
						time: '10:00 – 12:00',
						period: 'past',
						isMine: true,
						people: [
							{
								name: 'Jij',
								variant: 'me',
								avatarUrl: '/media/demo-avatar.jpg',
							},
							{
								name: 'Name Surname',
							},
						],
					},
					{
						id: 'za-12',
						time: '12:00 – 14:00',
						period: 'now',
						isMine: true,
						people: [
							{
								name: 'Jij',
								variant: 'me',
								avatarUrl: '/media/demo-avatar.jpg',
							},
							{
								name: 'Name Surname',
							},
							{
								name: 'Name Surname',
								variant: 'name',
							},
						],
					},
				],
			},
			{
				title: 'Zondag 22 november',
				sub: '10:00 – 17:00 · 4 blokken',
				label: 'Zondag',
				blocks: [
					{
						id: 'zo-14',
						time: '14:00 – 16:00',
						shortBy: 1,
						isSelected: true,
						people: [
							{
								name: 'Name Surname',
							},
							{
								name: 'Name Surname',
							},
						],
					},
					{
						id: 'zo-16',
						time: '16:00 – 17:00',
						people: [
							{
								name: 'Name Surname',
							},
							{
								name: 'Name Surname',
								variant: 'new',
							},
							{
								name: 'Name Surname',
							},
						],
					},
				],
			},
		],
	},
};

// One day across the width, as "Vandaag op de stand" on Start on a con day: the blocks side by side.
export const Today: Story = {
	args: {
		blockLayout: 'row',
		items: [
			{
				title: '',
				label: 'Zaterdag',
				blocks: [
					{
						id: 'za-10',
						time: '10:00 – 12:00',
						period: 'now',
						isMine: true,
						people: [
							{
								name: 'Jij',
								variant: 'me',
								avatarUrl: '/media/demo-avatar.jpg',
							},
							{
								name: 'Name Surname',
							},
							{
								name: 'Name Surname',
							},
						],
					},
					{
						id: 'za-12',
						time: '12:00 – 14:00',
						isMine: true,
						people: [
							{
								name: 'Jij',
								variant: 'me',
								avatarUrl: '/media/demo-avatar.jpg',
							},
							{
								name: 'Name Surname',
							},
							{
								name: 'Name Surname',
							},
						],
					},
					{
						id: 'za-14',
						time: '14:00 – 16:00',
						people: [
							{
								name: 'Name Surname',
							},
							{
								name: 'Name Surname',
							},
							{
								name: 'Name Surname',
							},
						],
					},
					{
						id: 'za-16',
						time: '16:00 – 18:00',
						shortBy: 1,
						people: [
							{
								name: 'Name Surname',
							},
							{
								name: 'Name Surname',
								variant: 'name',
							},
						],
					},
				],
			},
		],
	},
};

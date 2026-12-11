// Storybook stories for AppCard: Anime Pictionary with its drawing scene and a button that opens it (Default), and the
// DAC Photo Booth with its photo scene, not open yet (PhotoBooth). Both stand as wide as on "Apps": half the row from
// the tablet up.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AppCard from './AppCard';

const meta: Meta<typeof AppCard> = {
	title: 'Dashboard/Apps/AppCard',
	component: AppCard,
	parameters: {
		layout: 'padded',
		column: 6,
		docs: {
			description: {
				component: 'One app on "Apps": a picture of it at work, its icon and name, what it does, where you use it, and the button that opens it with a line on how it opens.',
			},
		},
	},
	args: {
		scene: 'pictionary',
		title: 'Anime Pictionary',
		text: 'Kies een anime en een van de drie hints, en teken die. Het publiek raadt welke anime het is.',
		icon: 'edit',
		tone: 'yellow',
		facts: [
			{
				icon: 'presentation',
				value: 'Op de stand en het podium',
			},
			{
				icon: 'monitor',
				value: 'Met een publieksscherm',
			},
		],
		action: {
			value: 'Openen',
			icon: 'arrow-right',
			url: '/dashboard/apps/pictionary/',
		},
		note: 'Opent schermvullend',
	},
};

export default meta;

type Story = StoryObj<typeof AppCard>;

export const Default: Story = {};

export const PhotoBooth: Story = {
	args: {
		scene: 'photo-booth',
		title: 'DAC Photo Booth',
		text: 'Foto’s met de rand en mascottes van DAC. Ze staan meteen in Discord, zodat bezoekers er lid voor worden.',
		icon: 'camera',
		tone: 'purple',
		facts: [
			{
				icon: 'presentation',
				value: 'Op de stand',
			},
			{
				icon: 'tablet',
				value: 'Een tablet met camera',
			},
		],
		action: {
			value: 'Openen',
			icon: 'arrow-up-right',
			disabled: true,
		},
		note: 'Binnenkort',
	},
};

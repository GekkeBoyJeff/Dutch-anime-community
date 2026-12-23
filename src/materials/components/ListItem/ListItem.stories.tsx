// Storybook stories for ListItem: a row that leads on (Default), one with how many it holds (WithCount), a person with
// a tag (Person), with buttons (Actions), a file with a menu (WithMenu), a part of a programme (Time), one that only
// stands there (Muted), a row of settings (Setting), one that removes something (Danger), and the row just added (New).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ListItem from './ListItem';

const meta: Meta<typeof ListItem> = {
	title: 'Components/ListItem',
	component: ListItem,
	parameters: {
		layout: 'padded',
		// A row stands in a list.
		list: true,
		docs: {
			description: {
				component: 'One row of a list: at the start a face, an icon or a time, then a title with a line under it, and at the end a tag, a short text, buttons, a menu or an arrow. It draws the line between itself and the row above it. With a url or onClick the whole row can be pressed.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ListItem>;

export const Default: Story = {
	args: {
		mark: { icon: 'gamepad' },
		title: 'Gamenight',
		sub: 'Elke woensdag · 20:30 · Discord',
		trailingIcon: 'chevron-right',
		url: '/agenda/',
	},
};

export const WithCount: Story = {
	args: {
		mark: { icon: 'folder' },
		title: 'Documenten',
		count: 14,
		sub: 'Per editie; de plattegrond en de handleiding',
		trailingIcon: 'chevron-right',
		url: '/dashboard/cons/',
	},
};

export const Person: Story = {
	args: {
		avatar: { name: 'Second Member' },
		title: 'Second Member',
		sub: '@second.member',
		tag: {
			value: 'Geteld 11:42',
			tone: 'good',
			isPill: true,
		},
	},
};

export const Actions: Story = {
	args: {
		avatar: { name: 'Name Surname' },
		title: 'Name Surname',
		sub: 'Standhouders · Dutch Comic Con',
		actions: [
			{
				variant: 'outline',
				icon: 'mail',
				ariaLabel: 'Name Surname mailen',
				onClick: fn(),
			},
			{
				variant: 'outline',
				icon: 'phone',
				ariaLabel: 'Name Surname bellen',
				onClick: fn(),
			},
		],
		onClick: fn(),
	},
};

export const WithMenu: Story = {
	args: {
		mark: {
			icon: 'file',
			tone: 'orange',
		},
		title: 'Plattegrond hal 7.pdf',
		sub: '880 kB · Name · 4 dec',
		menuItems: [
			{
				label: 'Naam wijzigen',
				icon: 'edit',
				onClick: fn(),
			},
		],
		onClick: fn(),
	},
};

export const Time: Story = {
	args: {
		time: {
			from: '13:00',
			until: '13:30',
		},
		title: 'Meet & greet',
		sub: 'Zaal 2',
	},
};

export const Muted: Story = {
	args: {
		time: { from: '10:00' },
		title: 'Deuren open',
		sub: 'Uit Dagen',
		trailingIcon: 'lock',
		isMuted: true,
	},
};

export const Setting: Story = {
	args: {
		icon: 'bell',
		title: 'Meldingen',
		value: 'Push aan',
		trailingIcon: 'chevron-right',
		url: '/dashboard/jij/meldingen/',
	},
};

export const Danger: Story = {
	args: {
		icon: 'trash',
		title: 'Account verwijderen',
		trailingIcon: 'chevron-right',
		onClick: fn(),
		isDanger: true,
	},
};

export const New: Story = {
	args: {
		avatar: { name: 'Third Member' },
		title: 'Third Member',
		sub: '@third.member · 11:42',
		actions: [{
			value: 'Ongedaan',
			variant: 'secondary',
			onClick: fn(),
		}],
		isNew: true,
	},
};

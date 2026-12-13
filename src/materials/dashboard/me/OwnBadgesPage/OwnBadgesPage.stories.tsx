// Storybook stories for OwnBadgesPage: "Jij › Badges" with three badges over two years and the next con dashed in its
// year (Default), without a badge yet (NoBadges), without a badge and without a con planned (NothingPlanned), and the
// page when loading fails (Failed). Mock Service Worker answers my_badges() and my_next_con() with the same rows as the
// card "Badges".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { BADGES, NEXT_CON } from '@/materials/dashboard/me/BadgeStamps/BadgeStamps.stories';

import OwnBadgesPage from './OwnBadgesPage';

const meta: Meta<typeof OwnBadgesPage> = {
	title: 'Dashboard/Me/OwnBadgesPage',
	component: OwnBadgesPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/badges/',
			},
		},
		msw: [
			http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json(BADGES)),
			http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json(NEXT_CON)),
		],
		docs: {
			description: {
				component: '"Jij › Badges": a stamp for every con where your card was scanned at the DAC stand, by year with the newest year first, and the next con dashed in its year and as "Volgende kans" with "Naar het event". On a laptop the years take two columns and the next chance the third; on a tablet and a phone it stands below them.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnBadgesPage>;

export const Default: Story = {};

export const NoBadges: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json(NEXT_CON)),
		],
	},
};

export const NothingPlanned: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

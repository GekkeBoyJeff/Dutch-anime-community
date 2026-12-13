// Storybook stories for YearOverviewPage: "Geld › Jaaroverzicht" of this year (Default), and the page when loading the
// events fails (Failed). Mock Service Worker answers the events and the year. "Printen of pdf" opens the browser's
// print dialog, so a story never presses it.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MONEY_EVENTS } from '@/materials/dashboard/money/CostsPage/CostsPage.stories';
import { YEAR_ANSWERS } from '@/materials/dashboard/money/YearOverview/YearOverview.stories';

import YearOverviewPage from './YearOverviewPage';

const meta: Meta<typeof YearOverviewPage> = {
	title: 'Dashboard/Money/YearOverviewPage',
	component: YearOverviewPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/geld/jaaroverzicht/',
			},
		},
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
			...YEAR_ANSWERS,
		],
		docs: {
			description: {
				component: '"Geld › Jaaroverzicht": the year on one A4. DAC is no foundation yet, so there is no annual account: costs per con, "Meetups" and "Algemeen", incomes per kind, and saldo op 1 januari + ontvangen − betaald = saldo nu. "Printen of pdf" opens the print dialog with just the overview.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof YearOverviewPage>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

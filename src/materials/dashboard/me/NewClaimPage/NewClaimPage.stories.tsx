// Storybook stories for NewClaimPage: "Jij › Declaraties › Nieuw" before a receipt is picked, with "Foto maken" and the
// upload (Default), and the page when loading the form fails (Failed). Mock Service Worker answers the treasurer's name
// and the events a claim can be for. On a touch screen the camera opens over the page at once.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MONEY_EVENTS } from '@/materials/dashboard/money/CostsPage/CostsPage.stories';

import NewClaimPage from './NewClaimPage';

const meta: Meta<typeof NewClaimPage> = {
	title: 'Dashboard/Me/NewClaimPage',
	component: NewClaimPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/declaraties/nieuw/',
			},
		},
		msw: [
			http.post('*/rest/v1/rpc/treasurer_name', () => HttpResponse.json('Second')),
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
		],
		docs: {
			description: {
				component: '"Jij › Declaraties › Nieuw": claiming back money you paid for DAC. First the photo of the receipt (the camera on a phone, or a photo or pdf), then the amount and the details; the account number is optional, because the treasurer can also pay in cash. "Nieuwe foto en opnieuw indienen" on a rejected claim opens it filled in (?opnieuw=…).',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof NewClaimPage>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

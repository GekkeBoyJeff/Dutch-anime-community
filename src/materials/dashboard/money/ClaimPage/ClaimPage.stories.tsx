// Storybook stories for ClaimPage: an open claim of someone else, with "Afkeuren" and "Goedkeuren" (Default), an
// approved claim without an account number, with "Op betaald zetten" and the line to agree on cash (Approved), a claim
// that does not exist or may not be seen (Missing), and the page when loading fails (Failed). Mock Service Worker
// answers the claim, who claimed and decided, and the link to its receipt.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { CLAIMS, RECEIPT_LINK } from '@/materials/dashboard/money/ClaimsPage/ClaimsPage.stories';
import { MONEY_PEOPLE } from '@/materials/dashboard/money/CostsPage/CostsPage.stories';

import ClaimPage from './ClaimPage';

// One claim as the expense_claims table gives it with .maybeSingle(): a list with one row.
const OPEN_CLAIM = CLAIMS.filter((claim) => claim.id === 34);
const APPROVED_CLAIM = CLAIMS.filter((claim) => claim.id === 32);

const meta: Meta<typeof ClaimPage> = {
	title: 'Dashboard/Money/ClaimPage',
	component: ClaimPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/geld/declaraties/declaratie/',
				query: { id: '34' },
			},
		},
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json(OPEN_CLAIM)),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
		docs: {
			description: {
				component: 'One claim in "Geld › Declaraties": its receipt, its details and its steps, with "Afkeuren", "Goedkeuren" or "Op betaald zetten" depending on where it stands. Without an account number it says to agree on cash; on your own claim it says someone else decides.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ClaimPage>;

export const Default: Story = {};

export const Approved: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '32' },
			},
		},
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json(APPROVED_CLAIM)),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

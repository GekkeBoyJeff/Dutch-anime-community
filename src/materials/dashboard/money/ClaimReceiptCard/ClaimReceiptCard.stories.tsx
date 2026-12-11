// Storybook stories for ClaimReceiptCard: the card "Bon" of a claim's own page with a pdf receipt and "Openen"
// (Default), and the card when the receipt's link fails to load, without "Openen" (Failed). Mock Service Worker answers
// the link.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { RECEIPT_LINK } from '@/materials/dashboard/money/ClaimsPage/ClaimsPage.stories';

import ClaimReceiptCard from './ClaimReceiptCard';

const meta: Meta<typeof ClaimReceiptCard> = {
	title: 'Dashboard/Money/ClaimReceiptCard',
	component: ClaimReceiptCard,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
		docs: {
			description: {
				component: 'The card "Bon" of a claim\'s own page in "Geld › Declaraties": the receipt, with "Openen" to see it full size in a new tab once its link has loaded. The card and the receipt read the same link.',
			},
			story: {
				inline: false,
				height: '20rem',
			},
		},
	},
	args: {
		path: '3/bon-flyers.pdf',
	},
};

export default meta;

type Story = StoryObj<typeof ClaimReceiptCard>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

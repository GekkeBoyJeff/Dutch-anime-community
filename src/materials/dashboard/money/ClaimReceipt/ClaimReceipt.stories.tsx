// Storybook stories for ClaimReceipt: a receipt that is a pdf, shown as a file with its name, which opens full size in a
// new tab (Default), and the receipt when its link fails to load (Failed). Mock Service Worker answers the link.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { RECEIPT_LINK } from '@/materials/dashboard/money/ClaimsPage/ClaimsPage.stories';

import ClaimReceipt from './ClaimReceipt';

const meta: Meta<typeof ClaimReceipt> = {
	title: 'Dashboard/Money/ClaimReceipt',
	component: ClaimReceipt,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
		docs: {
			description: {
				component: 'The receipt of a claim: its photo, or a file icon with a pdf\'s name, which opens full size in a new tab. The bucket is private, so it loads a signed link that works for an hour; until then only the file\'s name shows.',
			},
			story: {
				inline: false,
				height: '16rem',
			},
		},
	},
	args: {
		path: '3/bon-flyers.pdf',
	},
};

export default meta;

type Story = StoryObj<typeof ClaimReceipt>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

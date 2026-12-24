// Storybook stories for BlockFields: the fields of the block "Tekst met beeld", in its groups "Kop", "Tekst", "Feiten",
// "Knoppen", "Beeld" and "Vlak", with the ⋯ menu in its head (Default), and the fields of "Vragen", with the link under
// its intro and its list of questions (Questions). "Kiezen" or "Vervangen" opens the media library, whose photos Mock
// Service Worker answers.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { FAQ_BLOCK } from '@/modules/content/components/BlockList/BlockList.stories';
import { BLOCK_MENU_ITEMS, MEDIA_TEXT_BLOCK } from '@/modules/content/contentStoryData';
import { MEDIA } from '@/modules/content/pages/MediaPage/MediaPage.stories';

import BlockFields from './BlockFields';

const meta: Meta<typeof BlockFields> = {
	title: 'Dashboard/Content/BlockFields',
	component: BlockFields,
	parameters: {
		layout: 'padded',
		dashboard: true,
		column: 4,
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
		],
		docs: {
			description: {
				component: 'The fields of the chosen block, on the right of the page editor: its name and what is in it on top, then its fields in groups, each drawn by its kind (a text, an address, a link, a photo, a list …).',
			},
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
	args: {
		block: MEDIA_TEXT_BLOCK,
		canEdit: true,
		menuItems: BLOCK_MENU_ITEMS,
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BlockFields>;

export const Default: Story = {};

export const Questions: Story = {
	args: {
		block: FAQ_BLOCK,
	},
};

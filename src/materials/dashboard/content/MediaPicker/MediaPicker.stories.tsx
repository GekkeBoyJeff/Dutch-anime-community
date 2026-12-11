// Storybook stories for MediaPicker: "Kies een foto" open, with the upload on top and the three photos of the library
// (Default), and the dialog when the library does not load (Failed). Mock Service Worker answers the library.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { MEDIA } from '@/materials/dashboard/content/MediaPage/MediaPage.stories';

import MediaPicker from './MediaPicker';

const meta: Meta<typeof MediaPicker> = {
	title: 'Dashboard/Content/MediaPicker',
	component: MediaPicker,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
		],
		docs: {
			description: {
				component: '"Kies een foto": the media library in a dialog, newest first, with an upload on top. The photo fields of a block, a post and a page\'s settings open it; a new upload is chosen at once.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		open: true,
		onClose: fn(),
		onPick: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof MediaPicker>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

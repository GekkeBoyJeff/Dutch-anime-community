// Storybook stories for MediaPage: "Inhoud › Media" with the upload on top and three photos, one of a con (Default), the
// library without photos (Empty), and the page when loading fails (Failed). Mock Service Worker answers the photos and
// the events a photo can belong to. A click on a photo opens its drawer, which loads nothing. "Verwijderen" removes the
// two photos nothing shows; the photo of the con is still on a page and a post, so the database refuses it and the
// dialog lists where it is.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_CHOICES } from '@/materials/dashboard/content/BlockEventField/BlockEventField.stories';
import type { Tables } from '@/types/database.types';

import MediaPage from './MediaPage';

// The photos of the library, newest first, as the media table gives them. An uploaded photo is a file in the media
// bucket, whose address Storybook cannot answer; a path that starts with "/" is a file of the site itself, which
// Storybook serves, so every photo here is one of those.
export const MEDIA: Tables<'media'>[] = [
	{
		id: 3,
		path: '/media/dac-stand.webp',
		file_name: 'stand-animecon.jpg',
		alt: 'De stand van DAC op Animecon',
		event_id: 3,
		created_at: '2026-11-22T16:40:00Z',
		uploaded_by: 1,
	},
	{
		id: 2,
		path: '/media/demo.png',
		file_name: 'kerst-banner.png',
		alt: null,
		event_id: null,
		created_at: '2026-11-12T09:05:00Z',
		uploaded_by: 3,
	},
	{
		id: 1,
		path: '/media/demo-photo.jpg',
		file_name: 'meetup-groep.jpg',
		alt: 'Een groep leden op een meetup',
		event_id: null,
		created_at: '2026-10-04T18:30:00Z',
		uploaded_by: 1,
	},
];

// Where the photo of the con is used, as media_uses() gives it.
const MEDIA_USES = [
	{
		kind: 'page',
		id: 4,
		title: 'Op de con',
	},
	{
		kind: 'post',
		id: 12,
		title: 'Bedankt voor Animecon',
	},
];

const meta: Meta<typeof MediaPage> = {
	title: 'Dashboard/Content/MediaPage',
	component: MediaPage,
	excludeStories: ['MEDIA'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/media/',
			},
		},
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENT_CHOICES)),
			// The database refuses to remove the photo of the con (id=eq.3), with the code of a row that is still in use,
			// and removes the others.
			http.delete('*/rest/v1/media', ({ request }) => {
				const isPhotoInUse = new URL(request.url).searchParams.get('id') === 'eq.3';

				if (isPhotoInUse) {
					return HttpResponse.json({
						code: '23503',
						message: 'This photo is still on a page or a post; take it out there first',
					}, { status: 409 });
				}

				return new HttpResponse(null, { status: 204 });
			}),
			http.post('*/rest/v1/rpc/media_uses', () => HttpResponse.json(MEDIA_USES)),
		],
		docs: {
			description: {
				component: '"Inhoud › Media": the photos the pages and posts of the site use, newest first, with an upload on top. A photo opens in a drawer to say what is on it, change its event or remove it; a photo a page or a post still shows is not removed, and a dialog lists where it is.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MediaPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENT_CHOICES)),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

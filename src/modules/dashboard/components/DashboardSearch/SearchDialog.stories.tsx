import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { delay } from 'msw';
import { http, HttpResponse } from 'msw/http';
import { expect, fn, screen, waitFor } from 'storybook/test';

import { OYABUN_VIEWER_MAP } from '@/materials/materialsStoryData';
import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import SearchDialog from './SearchDialog';

// The events whose name holds "con", as the events table gives them, the latest first.
const FOUND_EVENTS = [
	{
		id: 12,
		name: 'Dutch Comic Con Zomer 2027',
		starts_at: '2027-06-12T08:00:00Z',
		status: 'published',
	},
	{
		id: 11,
		name: 'Dutch Comic Con Winter 2026',
		starts_at: '2026-11-21T09:00:00Z',
		status: 'published',
	},
];

const meta: Meta<typeof SearchDialog> = {
	title: 'Dashboard/SearchDialog',
	component: SearchDialog,
	parameters: {
		layout: 'fullscreen',
		// No member and no one at a con holds "con"; the convention is found without its editions and its contact at DAC.
		// The events come a second later, so the search shows that it is looking.
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', async () => {
				await delay(1000);

				return HttpResponse.json(FOUND_EVENTS);
			}),
			http.get('*/rest/v1/conventions', () => HttpResponse.json([
				{
					...LOADED_CONVENTION.convention,
					contact_member_id: null,
					con_editions: [],
				},
			])),
			http.get('*/rest/v1/convention_contacts', () => HttpResponse.json([])),
			http.get('*/rest/v1/convention_documents', () => HttpResponse.json([])),
		],
	},
	args: {
		// The Oyabun, who may search every module.
		map: OYABUN_VIEWER_MAP,
		open: true,
		onOpenChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SearchDialog>;

// Typing "con": the pages of the menu that match show at once, under "Zoeken…" until the database answers; then the
// convention and the events it found come above them, and what you can do below.
export const Default: Story = {
	play: async ({ userEvent }) => {
		await userEvent.type(screen.getByPlaceholderText('Zoeken'), 'con');
		await expect(await screen.findByText('Zoeken…')).toBeVisible();
		await expect(screen.getByRole('option', { name: 'Cons' })).toBeVisible();
		await waitFor(() => expect(screen.getByRole('option', { name: /Dutch Comic Con Zomer 2027/ })).toBeVisible(), { timeout: 3000 });
		await expect(screen.getByRole('option', { name: /Jaarbeurs Utrecht/ })).toBeVisible();
	},
};

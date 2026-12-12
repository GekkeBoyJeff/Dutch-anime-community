// Storybook stories for CostDrawer: the "Kosten toevoegen" panel, open, for a new cost on an event.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import CostDrawer from './CostDrawer';

const meta: Meta<typeof CostDrawer> = {
	title: 'Dashboard/Money/CostDrawer',
	component: CostDrawer,
	args: {
		onClose: fn(),
	},
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'Kosten toevoegen or aanpassen: a panel from the right with the amount, what it was, the event or Algemeen, the category, the date, how it was paid and the invoice. The page saves or removes it; while it does, that button shows a spinner (isSaving, isRemoving) and the other one is off.',
			},
			// An open drawer covers the page, so the story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 720,
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof CostDrawer>;

export const Default: Story = {
	args: {
		open: true,
		isSaving: false,
		isRemoving: false,
		defaultEventId: 1,
		events: new Map([
			[
				1,
				{
					id: 1,
					name: 'Dutch Comic Con winter',
					kind: 'con',
					startsAt: new Date('2026-11-21'),
					endsAt: new Date('2026-11-22'),
				},
			],
			[
				2,
				{
					id: 2,
					name: 'Meetup Utrecht',
					kind: 'meetup',
					startsAt: new Date('2026-12-06'),
				},
			],
		]),
	},
};

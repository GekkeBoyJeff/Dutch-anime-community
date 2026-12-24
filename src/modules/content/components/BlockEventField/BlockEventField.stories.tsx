import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { EVENT_ROWS } from '@/modules/events/pages/EventPage/EventPage.stories';

import BlockEventField from './BlockEventField';

// The events "Inhoud" chooses from, newest first as eventChoicesQuery asks them: the events of "Evenementen", with a
// meetup far ahead, a draft, and the cons and evenings that were.
export const EVENT_CHOICES = EVENT_ROWS.toSorted((first, second) => (second.starts_at ?? '').localeCompare(first.starts_at ?? ''));

const meta: Meta<typeof BlockEventField> = {
	title: 'Dashboard/Content/BlockEventField',
	component: BlockEventField,
	excludeStories: ['EVENT_CHOICES'],
	parameters: {
		dashboard: true,
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENT_CHOICES)),
		],
		docs: {
			story: {
				inline: false,
				height: '24rem',
			},
		},
	},
	args: {
		label: 'Evenement',
		hint: 'Een gepubliceerd evenement, komend of geweest.',
		value: 'meetup-utrecht',
		disabled: false,
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BlockEventField>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

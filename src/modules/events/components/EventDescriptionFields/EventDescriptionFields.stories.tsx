// Storybook story for EventDescriptionFields: both texts of an event filled in (Default). The page keeps the event, so
// typing here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';

import EventDescriptionFields from './EventDescriptionFields';

const meta: Meta<typeof EventDescriptionFields> = {
	title: 'Dashboard/Events/EventDescriptionFields',
	component: EventDescriptionFields,
	parameters: {
		layout: 'padded',
		column: 5,
		docs: {
			description: {
				component: 'The two texts of an event: the short description for lists and the description for its page.',
			},
		},
	},
	args: {
		value: {
			...EMPTY_EVENT_DRAFT,
			shortDescription: 'Drie dagen anime in Den Haag, met onze eigen stand.',
			description: 'Kom langs voor een spel, een praatje of een tekening. Onze stand staat in de hal bij de artists.',
		},
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EventDescriptionFields>;

export const Default: Story = {};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';

import EventDescriptionFields from './EventDescriptionFields';

const meta: Meta<typeof EventDescriptionFields> = {
	title: 'Dashboard/Events/EventDescriptionFields',
	component: EventDescriptionFields,
	parameters: {
		column: 5,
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

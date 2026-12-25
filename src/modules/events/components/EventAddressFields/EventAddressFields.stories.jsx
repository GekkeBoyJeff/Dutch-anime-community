import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';

import EventAddressFields from './EventAddressFields';

const meta: Meta<typeof EventAddressFields> = {
	title: 'Dashboard/Events/EventAddressFields',
	component: EventAddressFields,
	parameters: {
		column: 5,
	},
	args: {
		value: {
			...EMPTY_EVENT_DRAFT,
			hasPrivateAddress: true,
			address: 'Straatnaam 1, Den Haag',
		},
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EventAddressFields>;

export const Default: Story = {};

export const WithoutAddress: Story = {
	args: {
		value: EMPTY_EVENT_DRAFT,
	},
};

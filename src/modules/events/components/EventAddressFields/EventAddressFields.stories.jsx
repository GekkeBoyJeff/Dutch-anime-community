import { fn } from 'storybook/test';

import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';

import EventAddressFields from './EventAddressFields';

const meta = {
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

export const Default = {};

export const WithoutAddress = {
	args: {
		value: EMPTY_EVENT_DRAFT,
	},
};

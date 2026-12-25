import { CON_TODAY } from '@/modules/events/eventsStoryData';

import ConOverview from './ConOverview';

const meta = {
	title: 'Dashboard/Events/ConOverview',
	component: ConOverview,
	args: {
		edition: CON_TODAY,
		contactName: 'Name Surname',
	},
};

export default meta;

export const Default = {};

export const Draft = {
	args: {
		edition: {
			...CON_TODAY,
			loaded: {
				...CON_TODAY.loaded,
				event: {
					...CON_TODAY.loaded.event,
					status: 'concept',
					photo_path: null,
				},
			},
		},
	},
};

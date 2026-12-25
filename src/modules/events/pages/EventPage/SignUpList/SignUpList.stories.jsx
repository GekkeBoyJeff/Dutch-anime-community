import { MEETUP_PEOPLE } from '@/modules/events/eventsStoryData';

import SignUpList from './SignUpList';

const meta = {
	title: 'Dashboard/Events/SignUpList',
	component: SignUpList,
	args: {
		eventName: 'Meetup Utrecht',
		limit: 4,
		items: MEETUP_PEOPLE,
	},
};

export default meta;

export const Default = {};

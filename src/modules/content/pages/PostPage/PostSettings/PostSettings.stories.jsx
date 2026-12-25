import { fn } from 'storybook/test';

import { formatDaysWithMonth } from '@/lib/formatDates';
import { NEWS_POST, PARTNER_POST, PARTNERSHIP_ROW, THANK_YOU_POST } from '@/modules/content/contentStoryData';
import { CON_EVENT, EVENTS } from '@/modules/events/eventsStoryData';

import PostSettings from './PostSettings';

// The events a post can be about, as the post's loader names them with their days: the meetup far ahead and the con of
// today.
const EVENT_OPTIONS = [EVENTS[1], CON_EVENT.event].map((event) => {
	const days = formatDaysWithMonth(event.starts_at, event.ends_at ?? event.starts_at);

	return {
		id: event.id,
		name: event.name,
		days,
		label: `${event.name} · ${days}`,
	};
});

const meta = {
	title: 'Dashboard/Content/PostSettings',
	component: PostSettings,
	parameters: {
		dashboard: true,
		column: 4,
		docs: {
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		post: NEWS_POST,
		partnership: null,
		events: EVENT_OPTIONS,
		canEdit: true,
		onChange: fn(),
		onPartnershipChange: fn(),
		onChooseEvent: fn(),
	},
};

export default meta;

export const Default = {};

export const Partnership = {
	args: {
		post: PARTNER_POST,
		partnership: {
			amountCents: PARTNERSHIP_ROW.amount_cents,
			liveUntil: PARTNERSHIP_ROW.live_until,
		},
	},
};

export const ThankYou = {
	args: {
		post: THANK_YOU_POST,
	},
};

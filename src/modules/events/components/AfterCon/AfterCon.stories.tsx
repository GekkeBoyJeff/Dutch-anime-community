import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { COST_ANSWERS } from '@/modules/events/components/EventCosts/EventCosts.stories';
import { CON_TODAY, TODAY_DAY } from '@/modules/events/eventsStoryData';
import { CON_SURVEY } from '@/modules/surveys/components/ConSurvey/ConSurvey.stories';

import AfterCon from './AfterCon';

// The 214 cards scanned at the con, as the scans table gives them to "Na afloop" (is_first_visit): one in six there for
// the first time.
const SCANS = Array.from({ length: 214 }, (_, index) => ({
	is_first_visit: index % 6 === 0,
}));

// The scans per hour of the day the stand is open, as scans_per_hour() gives them; together the 214 above.
const SCANS_PER_HOUR = [12, 25, 38, 41, 33, 29, 22, 14].map((scans, index) => ({
	day: TODAY_DAY.day,
	hour: 10 + index,
	scans,
}));

// What "Na afloop" asks besides the costs: the con's scans, the scans per hour, the number of scans at the con before
// it (a HEAD count in content-range, which a browser shows a script only when access-control-expose-headers names it),
// the survey about the con (.maybeSingle(), so a list) and the treasurer's first name.
export const AFTER_CON_ANSWERS = [
	http.get('*/rest/v1/scans', () => HttpResponse.json(SCANS)),
	http.head('*/rest/v1/scans', () => new HttpResponse(null, {
		headers: {
			'content-range': '*/180',
			'access-control-expose-headers': 'content-range',
		},
	})),
	http.post('*/rest/v1/rpc/scans_per_hour', () => HttpResponse.json(SCANS_PER_HOUR)),
	http.get('*/rest/v1/surveys', () => HttpResponse.json(CON_SURVEY)),
	http.post('*/rest/v1/rpc/treasurer_name', () => HttpResponse.json('Second')),
];

const meta: Meta<typeof AfterCon> = {
	title: 'Dashboard/Events/AfterCon',
	component: AfterCon,
	// AFTER_CON_ANSWERS is shared data, not a story: EventPage asks the same on "Na afloop".
	excludeStories: ['AFTER_CON_ANSWERS'],
	parameters: {
		dashboard: true,
		msw: [...AFTER_CON_ANSWERS, ...COST_ANSWERS],
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		edition: CON_TODAY,
		canOpenContent: true,
		canEditContent: true,
	},
};

export default meta;

type Story = StoryObj<typeof AfterCon>;

export const Default: Story = {};

export const NoSurvey: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([])),
			...AFTER_CON_ANSWERS,
			...COST_ANSWERS,
		],
	},
};

export const DraftSurvey: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([
				{
					...CON_SURVEY[0],
					status: 'draft',
					response_count: 0,
					sent_at: null,
					sent_by: null,
				},
			])),
			...AFTER_CON_ANSWERS,
			...COST_ANSWERS,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

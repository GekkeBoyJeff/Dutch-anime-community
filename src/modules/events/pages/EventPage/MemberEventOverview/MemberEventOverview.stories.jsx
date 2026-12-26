import { fn } from 'storybook/test';

import { THREE_FACES } from '@/materials/materialsStoryData';
import { HOST_NAMES, MEETUP, PROGRAMME } from '@/modules/events/eventsStoryData';

import MemberEventOverview from './MemberEventOverview';

// The meetup with room for four, as its page loads it for the viewer: three with a spot, whose faces show, one offered
// to the first who waited, and the viewer second of the two still waiting.
const DETAILS = {
	loaded: {
		...MEETUP,
		event: {
			...MEETUP.event,
			description: 'We beginnen met een quiz over de anime van dit seizoen en spelen daarna bordspellen.',
			signup_limit: 4,
			bring_along: 'Een spel dat je graag speelt',
			age_note: '18+',
		},
		signedUp: 3,
		offered: 1,
		waiting: 2,
		isFull: true,
		ownStatus: 'waitlist',
		ownPlace: 2,
	},
	programme: PROGRAMME,
	faces: THREE_FACES,
	names: HOST_NAMES,
	edition: null,
};

const meta = {
	title: 'Dashboard/Events/MemberEventOverview',
	component: MemberEventOverview,
	parameters: {
		// The sign-up card's sheets and the programme save by themselves.
		dashboard: true,
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		details: DETAILS,
		onSignUpSheetChange: fn(),
	},
};

export default meta;

export const Default = {};

export const OutsideTheServer = {
	args: {
		details: {
			...DETAILS,
			faces: [],
		},
	},
};

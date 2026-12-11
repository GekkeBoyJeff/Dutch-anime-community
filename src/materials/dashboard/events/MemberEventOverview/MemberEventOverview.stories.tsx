// Storybook stories for MemberEventOverview: a member's "Overzicht" of the full meetup, where they wait second on the
// waiting list, with the picture of its kind and what it is, their place on the list, who comes, "Goed om te weten" and
// the programme (Default). Never confirm "Van de wachtlijst af" in its sheet: it saves.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HOST_NAMES, PROGRAMME } from '@/materials/dashboard/events/ProgrammeCard/ProgrammeCard.stories';
import { MEETUP } from '@/materials/dashboard/events/SignUpCard/SignUpCard.stories';
import { MEETUP_PEOPLE } from '@/materials/dashboard/events/SignupList/SignupList.stories';

import MemberEventOverview from './MemberEventOverview';

const meta: Meta<typeof MemberEventOverview> = {
	title: 'Dashboard/Events/MemberEventOverview',
	component: MemberEventOverview,
	parameters: {
		layout: 'padded',
		// The sign-up card's sheets and the programme save by themselves.
		dashboard: true,
		docs: {
			description: {
				component: 'A member\'s "Overzicht" of an event: the photo and what it is on the left, the sign-up card, who comes and "Goed om te weten" on the right, and the programme under it. The event team sees its own overview instead.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		// The meetup with room for four, as its page loads it for the viewer: three with a spot, one offered to the first
		// who waited, and the viewer second of the two still waiting.
		details: {
			loaded: {
				...MEETUP,
				event: {
					...MEETUP.event,
					description: 'We beginnen met een quiz over de anime van dit seizoen en spelen daarna bordspellen.',
					signup_limit: 4,
					bring_along: 'Een spel dat je graag speelt',
					age_note: 'Vanaf 16 jaar',
				},
				signedUp: 3,
				offered: 1,
				waiting: 2,
				isFull: true,
				ownStatus: 'waitlist',
				ownPlace: 2,
			},
			programme: PROGRAMME,
			people: MEETUP_PEOPLE,
			names: HOST_NAMES,
			convention: null,
		},
		onSignUpSheetChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof MemberEventOverview>;

export const Default: Story = {};

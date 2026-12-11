// Storybook stories for SignupList: "Aanmeldingen" of the full meetup, with the three who have a spot, the spot offered
// to the first who waited and the two still waiting (Default). "Exporteren" downloads a csv file made in the browser.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { SignupPerson } from './SignupList';
import SignupList from './SignupList';

// Everyone on the meetup's list in the order they signed up, as the event's loader gives them: three with a spot, a
// spot offered to the first who waited, and two still waiting, the viewer (member 1) second.
export const MEETUP_PEOPLE: SignupPerson[] = [
	{
		memberId: 2,
		name: 'Second Member',
		rank: 'event_manager',
		status: 'signed_up',
		since: '2026-11-21T10:00:00Z',
	},
	{
		memberId: 3,
		name: 'Third Member',
		rank: 'stand_staff',
		status: 'signed_up',
		since: '2026-11-21T11:00:00Z',
	},
	{
		memberId: 4,
		name: 'Fourth Member',
		rank: 'member',
		status: 'signed_up',
		since: '2026-11-21T12:00:00Z',
	},
	{
		memberId: 6,
		name: 'Sixth Member',
		rank: 'member',
		status: 'offered',
		since: '2026-11-22T09:00:00Z',
	},
	{
		memberId: 5,
		name: 'Fifth Member',
		rank: 'member',
		status: 'waitlist',
		since: '2026-11-23T09:00:00Z',
	},
	{
		memberId: 1,
		name: 'Name Surname',
		rank: 'oyabun',
		status: 'waitlist',
		since: '2026-11-23T20:00:00Z',
	},
];

const meta: Meta<typeof SignupList> = {
	title: 'Dashboard/Events/SignupList',
	component: SignupList,
	// MEETUP_PEOPLE is shared data, not a story: a member's view of the same meetup lists them too.
	excludeStories: ['MEETUP_PEOPLE'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The "Aanmeldingen" tab of an event, for the event team: who comes (name, rank, since when), the waiting list in order, and an export as a csv file.',
			},
		},
	},
	args: {
		eventName: 'Meetup Utrecht',
		limit: 4,
		items: MEETUP_PEOPLE,
	},
};

export default meta;

type Story = StoryObj<typeof SignupList>;

export const Default: Story = {};

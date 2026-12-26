import SignUpList from './SignUpList';

// Everyone on the meetup's list in the order they signed up, as the event's loader gives them: three with a spot, a
// spot offered to the first who waited, and two still waiting, the viewer (member 1) second.
const MEETUP_PEOPLE = [
	{
		id: 2,
		name: 'Second Member',
		rank: 'event_manager',
		status: 'signed_up',
		since: '2026-11-21T10:00:00Z',
	},
	{
		id: 3,
		name: 'Third Member',
		rank: 'stand_staff',
		status: 'signed_up',
		since: '2026-11-21T11:00:00Z',
	},
	{
		id: 4,
		name: 'Fourth Member',
		rank: 'member',
		status: 'signed_up',
		since: '2026-11-21T12:00:00Z',
	},
	{
		id: 6,
		name: 'Sixth Member',
		rank: 'member',
		status: 'offered',
		since: '2026-11-22T09:00:00Z',
	},
	{
		id: 5,
		name: 'Fifth Member',
		rank: 'member',
		status: 'waitlist',
		since: '2026-11-23T09:00:00Z',
	},
	{
		id: 1,
		name: 'Name Surname',
		rank: 'oyabun',
		status: 'waitlist',
		since: '2026-11-23T20:00:00Z',
	},
];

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

// Storybook stories for SignupList: "Aanmeldingen" of the full meetup, with the three who have a spot, the spot offered
// to the first who waited and the two still waiting (Default). "Exporteren" downloads a csv file made in the browser.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MEETUP_PEOPLE } from '@/modules/events/eventsStoryData';

import SignupList from './SignupList';

const meta: Meta<typeof SignupList> = {
	title: 'Dashboard/Events/SignupList',
	component: SignupList,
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

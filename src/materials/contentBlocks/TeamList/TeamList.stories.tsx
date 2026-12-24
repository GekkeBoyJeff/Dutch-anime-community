// Storybook stories for the TeamList block. Default shows the editor's startProps with example people in place of what
// loadTeam reads from Supabase; WithHeading the same team under a head, as lower on a page.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TEAM_PEOPLE } from '@/modules/members/membersStoryData';

import TeamList from './TeamList';
import { teamListEditor } from './TeamList.editor';

const meta: Meta<typeof TeamList> = {
	title: 'ContentBlocks/Lijsten/TeamList',
	component: TeamList,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The people who run DAC, per group: how many they are, what the group does and what each of its roles does, beside the people as rows with their face, name, role and the first two lines of what they wrote about themselves. Hovering a row shows all of it in a dark balloon, with a site role held besides ("Ook redacteur"); a click opens the person’s member card large, from where the rest of the team is one click or arrow key away. A group without people is left out.',
			},
		},
	},
	args: {
		items: TEAM_PEOPLE,
	},
};

export default meta;

type Story = StoryObj<typeof TeamList>;

export const Default: Story = {
	args: teamListEditor.startProps,
};

export const WithHeading: Story = {
	args: {
		...teamListEditor.startProps,
		heading: {
			label: 'Het team',
			title: 'Wie wat doet.',
			link: {
				value: 'Het hele team',
				url: '/team/',
			},
		},
	},
};

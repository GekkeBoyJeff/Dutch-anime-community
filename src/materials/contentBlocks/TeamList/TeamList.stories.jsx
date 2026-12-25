import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TEAM_PEOPLE } from '@/modules/members/membersStoryData';

import TeamList from './TeamList';
import { teamListEditor } from './TeamList.editor';

const meta: Meta<typeof TeamList> = {
	title: 'ContentBlocks/Lijsten/TeamList',
	component: TeamList,
	parameters: {
		layout: 'fullscreen',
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

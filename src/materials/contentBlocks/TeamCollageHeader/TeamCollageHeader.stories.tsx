import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TEAM_PEOPLE } from '@/modules/members/membersStoryData';

import TeamCollageHeader from './TeamCollageHeader';
import { teamCollageHeaderEditor } from './TeamCollageHeader.editor';

const meta: Meta<typeof TeamCollageHeader> = {
	title: 'ContentBlocks/Koppen/TeamCollageHeader',
	component: TeamCollageHeader,
	parameters: {
		layout: 'fullscreen',
	},
	args: {
		items: TEAM_PEOPLE,
	},
};

export default meta;

type Story = StoryObj<typeof TeamCollageHeader>;

export const Default: Story = {
	args: teamCollageHeaderEditor.startProps,
};

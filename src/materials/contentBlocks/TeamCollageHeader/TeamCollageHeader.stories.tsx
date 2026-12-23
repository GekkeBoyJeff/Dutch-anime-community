// Storybook stories for the TeamCollageHeader block. Default shows it as a new block starts in the page editor (its
// startProps), with example people in place of what loadTeam reads from Supabase.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TEAM_PEOPLE } from '@/materials/contentBlocks/TeamList/TeamList.stories';

import TeamCollageHeader from './TeamCollageHeader';
import { teamCollageHeaderEditor } from './TeamCollageHeader.editor';

const meta: Meta<typeof TeamCollageHeader> = {
	title: 'ContentBlocks/Koppen/TeamCollageHeader',
	component: TeamCollageHeader,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The head of Het team: the words in the middle and the faces of the team floating around them, one of each role first, each a square print with the first name and the role under it, and Amelia peeking up from the bottom edge. A phone shows three faces in a row above the words, with only the names; a tablet four; a desktop six. The buttons jump to the groups further down the page.',
			},
		},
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

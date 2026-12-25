import { TEAM_PEOPLE } from '@/modules/members/membersStoryData';

import TeamCollageHeader from './TeamCollageHeader';
import { teamCollageHeaderEditor } from './TeamCollageHeader.editor';

const meta = {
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

export const Default = {
	args: teamCollageHeaderEditor.startProps,
};

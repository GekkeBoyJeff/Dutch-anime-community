import { TEAM_PEOPLE } from '@/modules/members/membersStoryData';

import TeamList from './TeamList';
import { teamListEditor } from './TeamList.editor';

const meta = {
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

export const Default = {
	args: teamListEditor.startProps,
};

export const WithHeading = {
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

import { fn } from 'storybook/test';

import { buildFinishCardUrl } from '@/lib/urls/buildOwnUrls';
import { MEMBER_CARD } from '@/modules/members/membersStoryData';

import FinishCardFrame from './FinishCardFrame';

const meta = {
	title: 'Dashboard/Me/FinishCardFrame',
	component: FinishCardFrame,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
	},
	args: {
		card: MEMBER_CARD,
		caption: 'Je kaart verandert mee',
		position: {
			number: 3,
			count: 4,
		},
		title: 'Wat is je favoriete anime?',
		backUrl: buildFinishCardUrl('foto'),
		canLeave: true,
		actions: [
			{
				value: 'Verder',
				type: 'submit',
			},
			{
				variant: 'text-underline',
				value: 'Ik heb geen favoriet',
				onClick: fn(),
			},
		],
		onSubmit: fn(),
	},
};

export default meta;

export const Default = {};

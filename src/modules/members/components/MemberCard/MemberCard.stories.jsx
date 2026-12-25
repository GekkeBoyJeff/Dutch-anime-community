import { MEMBER_CARD } from '@/modules/members/membersStoryData';

import MemberCard from './MemberCard';

const meta = {
	title: 'Components/MemberCard',
	component: MemberCard,
	parameters: {
		layout: 'centered',
	},
	args: MEMBER_CARD,
};

export default meta;

export const Default = {};

export const SizeM = {
	args: {
		size: 'm',
	},
};

export const Moderator = {
	args: {
		rank: 'yakuza',
		rankLabel: 'Yakuza',
		favoriteAnime: 'Mob Psycho 100',
		visits: 12,
	},
};

export const Supporter = {
	args: {
		tier: 'kaikei',
	},
};

export const Interactive = {
	args: {
		isInteractive: true,
		dragHint: 'Sleep om je kaart te draaien',
	},
};

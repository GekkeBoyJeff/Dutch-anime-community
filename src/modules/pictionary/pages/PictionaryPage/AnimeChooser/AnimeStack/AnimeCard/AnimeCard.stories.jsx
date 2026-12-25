import { ATTACK_ON_TITAN } from '@/modules/pictionary/pictionaryStoryData';

import AnimeCard from './AnimeCard';

const meta = {
	title: 'Dashboard/Pictionary/AnimeCard',
	component: AnimeCard,
	parameters: {
		column: 4,
	},
	args: {
		anime: ATTACK_ON_TITAN,
	},
};

export default meta;

export const Default = {};

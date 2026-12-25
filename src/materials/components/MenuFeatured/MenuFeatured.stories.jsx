import { TEAM_FEATURED, WATCH_PARTY_FEATURED } from '@/materials/materialsStoryData';

import MenuFeatured from './MenuFeatured';

const meta = {
	title: 'Components/MenuFeatured',
	component: MenuFeatured,
	parameters: {
		column: 4,
	},
};

export default meta;

export const Default = {
	args: WATCH_PARTY_FEATURED,
};

export const Faces = {
	args: TEAM_FEATURED,
};

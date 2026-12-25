import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import ConventionOverview from './ConventionOverview';

const meta = {
	title: 'Dashboard/Cons/ConventionOverview',
	component: ConventionOverview,
	parameters: {
		dashboard: true,
	},
	args: {
		convention: LOADED_CONVENTION,
	},
};

export default meta;

export const Default = {};

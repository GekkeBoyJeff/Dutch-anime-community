import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import ConventionContactFacts from './ConventionContactFacts';

const meta = {
	title: 'Dashboard/Cons/ConventionContactFacts',
	component: ConventionContactFacts,
	parameters: {
		column: 4,
	},
	args: {
		contact: LOADED_CONVENTION.people[1],
	},
};

export default meta;

export const Default = {};

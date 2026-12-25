import EventPublishChecklist from './EventPublishChecklist';

const meta = {
	title: 'Dashboard/Events/EventPublishChecklist',
	component: EventPublishChecklist,
	parameters: {
		column: 5,
	},
	args: {
		kind: 'meetup',
		missing: {
			whenAndWhere: false,
			photo: true,
		},
		spots: '10',
		layout: 'card',
	},
};

export default meta;

export const Default = {};

export const List = {
	args: {
		spots: undefined,
		layout: 'list',
	},
};

import Link from './Link';

const meta = {
	title: 'Basics/Link',
	component: Link,
};

export default meta;

export const Default = {
	args: {
		url: '/agenda',
		value: 'Agenda',
		icon: 'arrow-right',
	},
};

export const WithIcon = {
	args: {
		url: '/agenda',
		value: 'Kalender',
		icon: 'calendar',
		iconPosition: 'start',
	},
};


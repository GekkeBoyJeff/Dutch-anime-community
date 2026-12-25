import Breadcrumb from './Breadcrumb';

const meta = {
	title: 'Basics/Breadcrumb',
	component: Breadcrumb,
};

export default meta;

export const Default = {
	args: {
		items: [
			{
				value: 'Evenementen',
				url: '/dashboard/evenementen/',
			},
			{ value: 'Dutch Comic Con winter' },
		],
		icon: 'chevron-right',
	},
};


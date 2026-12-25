import Checkbox from './Checkbox';

const meta = {
	title: 'Forms/Checkbox',
	component: Checkbox,
	args: {
		label: 'Ik ga akkoord met de huisregels',
	},
};

export default meta;

export const Default = {};

export const Row = {
	args: {
		variant: 'row',
		label: 'Name Surname',
		description: 'Treinkaartje',
		detail: '€ 18,40',
		checked: true,
	},
};

export const Card = {
	args: {
		variant: 'card',
		label: 'Pictionary',
		checked: true,
	},
};

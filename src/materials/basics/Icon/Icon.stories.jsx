import Icon from './Icon';
import { ICON_NAMES } from './icons';

const meta = {
	title: 'Basics/Icon',
	component: Icon,
	argTypes: {
		name: {
			control: 'select',
			options: ICON_NAMES,
		},
	},
};

export default meta;

export const Default = {
	args: {
		name: 'arrow-right',
	},
};

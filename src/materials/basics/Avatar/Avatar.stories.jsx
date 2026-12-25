import Avatar from './Avatar';

// The five sizes, smallest first, for the size control.
const SIZES = [24, 32, 40, 48, 64];

const meta = {
	title: 'Basics/Avatar',
	component: Avatar,
	argTypes: {
		size: {
			control: 'inline-radio',
			options: SIZES,
		},
	},
};

export default meta;

export const Default = {
	args: {
		src: '/media/demo-avatar.jpg',
		name: 'Name Surname',
		alt: 'Name Surname',
		size: 40,
	},
};

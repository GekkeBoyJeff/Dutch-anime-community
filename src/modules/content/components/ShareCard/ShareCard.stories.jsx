import ShareCard from './ShareCard';

const meta = {
	title: 'Components/ShareCard',
	component: ShareCard,
	parameters: {
		layout: 'centered',
	},
	args: {
		logoUrl: '/media/dac-logo-cutout.svg',
		mascotUrl: '/media/amelia-zwaait-640.webp',
	},
};

export default meta;

export const Default = {
	args: {
		titleLines: ['Samen naar', 'Dutch Comic', 'Con winter'],
		titleSize: 87,
		label: 'Con',
	},
};

export const Page = {
	args: {
		titleLines: ['Over DAC'],
		titleSize: 150,
	},
};

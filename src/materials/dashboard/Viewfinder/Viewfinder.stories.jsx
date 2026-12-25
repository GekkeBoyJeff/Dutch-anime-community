import Viewfinder from './Viewfinder';

const meta = {
	title: 'Dashboard/Viewfinder',
	component: Viewfinder,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
		docs: {
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		videoRef: { current: null },
		hint: 'Leg de bon plat en houd hem in het kader',
	},
};

export default meta;

export const Default = {};

export const CameraOff = {
	args: {
		icon: 'camera',
	},
};

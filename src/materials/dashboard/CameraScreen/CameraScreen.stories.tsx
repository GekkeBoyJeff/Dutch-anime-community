// Storybook stories for CameraScreen: the dark screen over the whole dashboard with its close bar, holding a
// Viewfinder (Default). Storybook has no camera, so the picture stays empty.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Viewfinder from '@/materials/dashboard/Viewfinder/Viewfinder';

import CameraScreen from './CameraScreen';

const meta: Meta<typeof CameraScreen> = {
	title: 'Dashboard/CameraScreen',
	component: CameraScreen,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A dark screen over the whole dashboard, like a phone\'s own camera: the bar with the close button and what the screen is for, and under it what the camera shows.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		title: 'Foto van je bon',
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof CameraScreen>;

export const Default: Story = {
	render: (args) => (
		<CameraScreen {...args}>
			<Viewfinder
				videoRef={{ current: null }}
				hint="Leg de bon plat en houd hem in het kader"
			/>
		</CameraScreen>
	),
};

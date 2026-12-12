// Storybook stories for CameraScreen: the camera's screen with its bar (close, what it is for, a pill and a round
// button), holding a Viewfinder (Default): dark on a phone and a tablet, a light page on a computer. Storybook has no
// camera, so the picture stays empty.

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
				component: 'The screen of a camera over the whole dashboard: on a phone and a tablet a dark screen the picture fills, like a phone\'s own camera; on a computer a light page with the camera in a panel of its own. A bar with the close button, what the screen is for, a pill and one round button, and under it what the camera shows.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		title: 'Kaart scannen',
		onClose: fn(),
		tag: { value: 'Dutch Comic Con winter · 63 vandaag' },
		action: {
			icon: 'user-search',
			ariaLabel: 'Zoek op gebruikersnaam',
			onClick: fn(),
		},
	},
};

export default meta;

type Story = StoryObj<typeof CameraScreen>;

export const Default: Story = {
	render: (args) => (
		<CameraScreen {...args}>
			<Viewfinder
				videoRef={{ current: null }}
				hint="Houd de QR-code van de kaart in het kader"
			/>
		</CameraScreen>
	),
};

// Storybook stories for ReceiptCamera: the viewfinder over the whole screen with its frame, the shutter and the button
// that picks a photo or pdf from the phone (Default). The browser asks for the camera; refused or missing, the video
// stays dark and onUnavailable is called, which is what the controls then show.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ReceiptCamera from './ReceiptCamera';

const meta: Meta<typeof ReceiptCamera> = {
	title: 'Dashboard/Me/ReceiptCamera',
	component: ReceiptCamera,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The viewfinder for the photo of a receipt on "Jij › Declaraties › Nieuw", over the whole screen like a phone\'s own camera: the back camera with a frame to hold the receipt in, a round button that takes the photo, and a button to pick a photo or pdf that is already on the phone. The photo is taken in the browser, so nothing leaves the phone until the claim is sent.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		onFile: fn(),
		onClose: fn(),
		onUnavailable: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ReceiptCamera>;

export const Default: Story = {};

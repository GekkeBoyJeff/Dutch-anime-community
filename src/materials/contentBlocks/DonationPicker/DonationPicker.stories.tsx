// Storybook stories for the DonationPicker block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DonationPicker from './DonationPicker';
import { donationPickerEditor } from './DonationPicker.editor';

const meta: Meta<typeof DonationPicker> = {
	title: 'ContentBlocks/Formulieren/DonationPicker',
	component: DonationPicker,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The opening section of Steun DAC: why to give, a member card that takes the rim of the amount being chosen, and the white card to choose an amount and go to Ko-fi. Paper by default, or Butter.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof DonationPicker>;

export const Default: Story = {
	args: donationPickerEditor.startProps,
};

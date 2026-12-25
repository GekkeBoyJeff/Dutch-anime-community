import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DonationPicker from './DonationPicker';
import { donationPickerEditor } from './DonationPicker.editor';

const meta: Meta<typeof DonationPicker> = {
	title: 'ContentBlocks/Formulieren/DonationPicker',
	component: DonationPicker,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof DonationPicker>;

export const Default: Story = {
	args: donationPickerEditor.startProps,
};

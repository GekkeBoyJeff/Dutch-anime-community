// Storybook story for MailBanner: the picture with DAC's leaves and name on yellow under every closing (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MailBanner from './MailBanner';

const meta: Meta<typeof MailBanner> = {
	title: 'Dashboard/Messages/MailBanner',
	component: MailBanner,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The picture with DAC\'s leaves and name on yellow that mail-sync puts under every closing, at its size in the mail (349 by 80) or smaller where the space is narrower. The answer in "Berichten" shows it under a closing, and "Berichten › Afsluiting" under the closing in its field and in the mail as it is received.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MailBanner>;

export const Default: Story = {};

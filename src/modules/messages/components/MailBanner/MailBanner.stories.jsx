import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MailBanner from './MailBanner';

const meta: Meta<typeof MailBanner> = {
	title: 'Dashboard/Messages/MailBanner',
	component: MailBanner,
};

export default meta;

type Story = StoryObj<typeof MailBanner>;

export const Default: Story = {};

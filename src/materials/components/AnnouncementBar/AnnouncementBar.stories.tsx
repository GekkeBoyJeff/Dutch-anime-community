import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import AnnouncementBar from './AnnouncementBar';

const meta: Meta<typeof AnnouncementBar> = {
	title: 'Components/AnnouncementBar',
	component: AnnouncementBar,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'One line of news above the site\'s menu. The `lead` is bold; the link is optional.',
			},
		},
	},
	args: {
		lead: 'Dutch Comic Con winter',
		text: '· kom langs bij stand 4.112',
		action: {
			value: 'Bekijk',
			url: '/evenementen',
		},
	},
};

export default meta;

type Story = StoryObj<typeof AnnouncementBar>;

export const Default: Story = {};

export const WithoutLink: Story = {
	args: {
		action: undefined,
	},
};

export const OnlyText: Story = {
	args: {
		lead: undefined,
		text: 'De site is vanavond even traag door onderhoud.',
		action: undefined,
	},
};

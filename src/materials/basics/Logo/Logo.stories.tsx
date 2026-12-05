import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Logo from './Logo';

const meta: Meta<typeof Logo> = {
	title: 'Basics/Logo',
	component: Logo,
	parameters: {
		docs: {
			description: {
				component: 'One organisation\'s logo, as heavy as the logos beside it whatever its shape: a wide logo comes out lower and a round one smaller.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Logo>;

export const Default: Story = {
	args: {
		media: {
			src: '/media/demo-logo-animecon.svg',
			alt: 'AnimeCon',
		},
	},
};

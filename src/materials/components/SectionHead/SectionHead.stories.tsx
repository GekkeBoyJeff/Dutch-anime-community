import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SectionHead from './SectionHead';

const meta: Meta<typeof SectionHead> = {
	title: 'Components/SectionHead',
	component: SectionHead,
};

export default meta;

type Story = StoryObj<typeof SectionHead>;

export const Default: Story = {
	args: {
		label: 'Nieuws',
		title: 'Wat er speelt.',
		intro: 'Van DAC en van de cons en groepen waarmee we samenwerken.',
		link: {
			value: 'Al het nieuws',
			url: '/nieuws/',
		},
	},
};

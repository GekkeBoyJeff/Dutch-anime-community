import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { demoImage } from '@/materials/materialsStoryData';

import PhotoPlaceholder from './PhotoPlaceholder';

const meta: Meta<typeof PhotoPlaceholder> = {
	title: 'Components/PhotoPlaceholder',
	component: PhotoPlaceholder,
	argTypes: {
		name: {
			control: 'inline-radio',
			options: [undefined, 'online', 'creative', 'dusk', 'clay', 'butter', 'sage'],
		},
	},
};

export default meta;

type Story = StoryObj<typeof PhotoPlaceholder>;

export const Default: Story = {
	args: {
		name: 'dusk',
		ratio: '16by10',
	},
};

export const Online: Story = {
	args: {
		name: 'online',
		ratio: '1by1',
	},
};

export const WithPhoto: Story = {
	args: {
		media: demoImage,
		name: 'dusk',
		ratio: '16by10',
	},
};

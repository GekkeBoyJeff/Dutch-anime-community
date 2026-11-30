import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PhotoPlaceholder from './PhotoPlaceholder';

const meta: Meta<typeof PhotoPlaceholder> = {
	title: 'Components/PhotoPlaceholder',
	component: PhotoPlaceholder,
	parameters: {
		docs: {
			description: {
				component: 'What shows where a photo is missing, in the same frame as Media: a TV on lilac for something online, Amelia waving on lilac for something creative, and on the site Amelia on a soft colour (dusk, clay, butter, sage). Without a name only the grey frame shows.',
			},
		},
	},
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

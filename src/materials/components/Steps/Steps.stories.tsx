import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Steps from './Steps';

const meta: Meta<typeof Steps> = {
	title: 'Components/Steps',
	component: Steps,
	parameters: {
		docs: {
			description: {
				component: 'Where you are in a task of a few steps, e.g. uploading a file. The current step is underlined and the ones before it have a check. The steps are not links.',
			},
		},
	},
	args: {
		ariaLabel: 'Stappen van het uploaden',
		items: ['Bestand', 'Controle', 'Opgeslagen'],
	},
};

export default meta;

type Story = StoryObj<typeof Steps>;

export const Default: Story = {
	args: {
		current: 0,
	},
};

export const SecondStep: Story = {
	args: {
		current: 1,
	},
};

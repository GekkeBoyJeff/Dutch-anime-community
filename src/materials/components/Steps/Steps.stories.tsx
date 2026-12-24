import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Steps from './Steps';

const meta: Meta<typeof Steps> = {
	title: 'Components/Steps',
	component: Steps,
	args: {
		ariaLabel: 'Stappen van het uploaden',
		items: [
			{ value: 'Bestand' },
			{ value: 'Controle' },
			{ value: 'Opgeslagen' },
		],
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

export const SkippedStep: Story = {
	args: {
		ariaLabel: "Pagina's van de enquête",
		items: [
			{ value: 'Pagina 1' },
			{
				value: 'Pagina 2',
				isSkipped: true,
			},
			{ value: 'Pagina 3' },
			{ value: 'Bedankt' },
		],
		current: 2,
	},
};

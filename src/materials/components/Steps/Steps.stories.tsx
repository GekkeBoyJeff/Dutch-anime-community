// Storybook stories for Steps: the three steps of uploading a file, on the first (Default) and on the second
// (SecondStep), and the pages of a survey being walked through, where an answer skipped the second page (SkippedStep).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Steps from './Steps';

const meta: Meta<typeof Steps> = {
	title: 'Components/Steps',
	component: Steps,
	parameters: {
		docs: {
			description: {
				component: 'Where you are in a task of a few steps, e.g. uploading a file or walking through a survey. The step you are on stands out, the ones before it have a check, and a step the task skips is struck through. The steps are not links.',
			},
		},
	},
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

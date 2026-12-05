// Storybook stories for InlineError: a failed load with its retry.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import InlineError from './InlineError';

const meta: Meta<typeof InlineError> = {
	title: 'Components/InlineError',
	component: InlineError,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A failed load, small and in place where the data should have been, with "Opnieuw proberen".',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof InlineError>;

export const Default: Story = {
	args: {
		text: 'Ruilen en voorstellen zijn niet geladen. De aantallen kunnen te laag zijn.',
		onRetry: () => {},
	},
};
